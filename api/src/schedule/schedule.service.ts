import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { HermesConfig } from '../hermes/hermes.config.js';
import type { FileEntry } from '../files/files.model.js';
import { FilesService } from '../files/files.service.js';
import { NotifyService } from '../notify/notify.service.js';
import { notificationBody } from '../notify/notify.utility.js';
import { JobDeleteMutation } from './query/job-delete.hermes.js';
import { JobListQuery } from './query/job-list.hermes.js';
import { JobWriteMutation } from './query/job-write.hermes.js';
import {
  JOB_ID_PATTERN,
  JOB_OUTPUT_PATH,
  JOB_RUN_LIMIT,
  JOB_WATCH_INTERVAL_MS,
  WATCHES_DIRECTORY,
  type Job,
  type JobCreateInput,
  type JobRun,
  type JobUpdateInput,
  type WatchCreateInput,
} from './schedule.model.js';
import {
  jobFailed,
  jobsRunSince,
  runFileName,
  runResponse,
  runTimeFromFileName,
  watchName,
  watchOutcome,
  watchPrompt,
  watchStateFileName,
} from './schedule.utility.js';

/**
 * Scheduled tasks. Hermes owns the jobs and runs them; this service edits them, reads what each
 * run wrote, and announces a finished run to the phone.
 */
@Injectable()
export class ScheduleService {
  private readonly logger = new Logger(ScheduleService.name);

  private readonly lastRunByJob = new Map<string, string | null>();

  constructor(
    private readonly jobList: JobListQuery,
    private readonly jobWrite: JobWriteMutation,
    private readonly jobDelete: JobDeleteMutation,
    private readonly hermesConfig: HermesConfig,
    private readonly notify: NotifyService,
    private readonly files: FilesService,
  ) {}

  listJobs(): Promise<Job[]> {
    return this.jobList.getAll();
  }

  /** Whether a job is running now, and so may be calling the model. */
  async isRunningJob(): Promise<boolean> {
    return (await this.jobList.getAll()).some((job) => job.running);
  }

  createJob(input: JobCreateInput): Promise<Job> {
    return this.jobWrite.create(input);
  }

  /**
   * Starts a watch: a job that checks one thing on a schedule, keeps what it found in a workspace
   * file, and is only announced when that changes.
   */
  createWatch(input: WatchCreateInput): Promise<Job> {
    const stateFile = this.files.agentPath(
      join(WATCHES_DIRECTORY, watchStateFileName(input.subject, new Date())),
    );

    return this.jobWrite.create({
      name: watchName(input.subject),
      schedule: input.schedule,
      prompt: watchPrompt(input.subject, stateFile),
    });
  }

  updateJob(jobId: string, input: JobUpdateInput): Promise<Job> {
    return this.jobWrite.update(this.validJobId(jobId), input);
  }

  pauseJob(jobId: string): Promise<Job> {
    return this.jobWrite.pause(this.validJobId(jobId));
  }

  resumeJob(jobId: string): Promise<Job> {
    return this.jobWrite.resume(this.validJobId(jobId));
  }

  runJobNow(jobId: string): Promise<Job> {
    return this.jobWrite.trigger(this.validJobId(jobId));
  }

  async deleteJob(jobId: string): Promise<void> {
    await this.jobDelete.deleteById(this.validJobId(jobId));
    this.lastRunByJob.delete(jobId);
  }

  /** The job's most recent runs, newest first, read from the files Hermes writes. */
  async listRuns(jobId: string): Promise<JobRun[]> {
    const outputDirectory = join(
      this.hermesConfig.home,
      ...JOB_OUTPUT_PATH,
      this.validJobId(jobId),
    );
    const fileNames = await readdir(outputDirectory).catch(() => [] as string[]);
    const newestFirst = fileNames
      .filter((fileName) => runTimeFromFileName(fileName) !== null)
      .sort()
      .reverse()
      .slice(0, JOB_RUN_LIMIT);

    return Promise.all(
      newestFirst.map(async (fileName) => {
        const output = runResponse(await readFile(join(outputDirectory, fileName), 'utf8'));

        return {
          ranAt: runTimeFromFileName(fileName) ?? '',
          output,
          files: await this.files.mentioned(output),
        };
      }),
    );
  }

  /**
   * Puts what one run replied into the workspace as a file, so a chat can be started about it.
   *
   * @throws NotFoundException when the job has no run at that time.
   */
  async keepRun(jobId: string, ranAt: string): Promise<FileEntry> {
    const fileName = runFileName(ranAt);
    const outputFileText = fileName
      ? await readFile(
          join(this.hermesConfig.home, ...JOB_OUTPUT_PATH, this.validJobId(jobId), fileName),
          'utf8',
        ).catch(() => null)
      : null;

    if (!fileName || outputFileText === null) {
      throw new NotFoundException('Run not found');
    }

    const jobs = await this.jobList.getAll();
    const jobName = jobs.find((job) => job.id === jobId)?.name || 'Scheduled task';

    return this.files.keepText(`${jobName} ${fileName}`, runResponse(outputFileText));
  }

  /** Announces each job that has run since the last look. */
  @Interval(JOB_WATCH_INTERVAL_MS)
  async announceFinishedRuns(): Promise<void> {
    const jobs = await this.jobList.getAll().catch((error: Error) => {
      this.logger.debug(`Could not read jobs: ${error.message}`);

      return null;
    });

    if (!jobs) {
      return;
    }

    const finishedJobs = jobsRunSince(this.lastRunByJob, jobs);

    for (const job of jobs) {
      this.lastRunByJob.set(job.id, job.lastRunAt);
    }

    for (const job of finishedJobs) {
      const body = await this.runSummary(job);

      if (body !== null) {
        await this.notify.send({
          title: jobFailed(job) ? `${job.name} failed` : job.name,
          body,
          path: `/schedule/${job.id}`,
        });
      }
    }
  }

  /** What to say about a job's latest run; null for a watch that found nothing new. */
  private async runSummary(job: Job): Promise<string | null> {
    if (jobFailed(job)) {
      return job.lastError ?? 'The run failed';
    }

    const [latestRun] = await this.listRuns(job.id);

    if (!latestRun) {
      return 'Finished';
    }

    if (job.watch === null) {
      return notificationBody(latestRun.output);
    }

    const outcome = watchOutcome(latestRun.output);

    return outcome.changed ? notificationBody(outcome.summary || latestRun.output) : null;
  }

  /** The id becomes a path segment on disk and in Hermes' URL, so it is checked before either. */
  private validJobId(jobId: string): string {
    if (!JOB_ID_PATTERN.test(jobId)) {
      throw new NotFoundException('Job not found');
    }

    return jobId;
  }
}
