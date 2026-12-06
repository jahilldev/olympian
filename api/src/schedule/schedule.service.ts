import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { type Observable, Subject } from 'rxjs';
import { parseSchema } from '../common/schema.utility.js';
import { HermesConfig } from '../hermes/hermes.config.js';
import type { FileEntry } from '../files/files.model.js';
import { FilesService } from '../files/files.service.js';
import { ModelService } from '../model/model.service.js';
import { NotifyService } from '../notify/notify.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { notificationBody } from '../notify/notify.utility.js';
import { ScheduleConfig } from './schedule.config.js';
import { storedRunSessionsSchema } from './schedule.schema.js';
import { JobDeleteMutation } from './query/job-delete.hermes.js';
import { JobListQuery } from './query/job-list.hermes.js';
import { JobModelMutation } from './query/job-model.hermes.js';
import { JobWriteMutation } from './query/job-write.hermes.js';
import {
  JOB_ID_PATTERN,
  JOB_OUTPUT_PATH,
  JOB_RUN_LIMIT,
  JOB_WATCH_INTERVAL_MS,
  WATCHES_DIRECTORY,
  type FinishedRun,
  type Job,
  type JobCreateInput,
  type JobPlacing,
  type JobRun,
  type JobUpdateInput,
  type RunStartedInput,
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

  private readonly finishedRuns = new Subject<FinishedRun>();

  private runSessions: Promise<Record<string, string>> | null = null;

  constructor(
    private readonly jobList: JobListQuery,
    private readonly jobWrite: JobWriteMutation,
    private readonly jobDelete: JobDeleteMutation,
    private readonly jobModel: JobModelMutation,
    private readonly model: ModelService,
    private readonly hermesConfig: HermesConfig,
    private readonly notify: NotifyService,
    private readonly files: FilesService,
    private readonly projects: ProjectsService,
    private readonly config: ScheduleConfig,
  ) {}

  async listJobs(): Promise<Job[]> {
    const [jobs, jobProjects, runSessions] = await Promise.all([
      this.jobList.getAll(),
      this.projects.jobProjects(),
      this.readRunSessions(),
    ]);

    return jobs.map((job) => ({
      ...job,
      projectId: jobProjects.get(job.id) ?? null,
      runSessionId: runSessions[job.id] ?? null,
    }));
  }

  /**
   * Keeps which session a job's run is written in, as the run begins. Hermes writes each run as
   * a session of its own and does not say which job's it is, so the plugin tells this server.
   */
  async noteRunStarted(input: RunStartedInput): Promise<void> {
    const runSessions = await this.readRunSessions();

    if (runSessions[input.jobId] !== input.sessionId) {
      await this.writeRunSessions({ ...runSessions, [input.jobId]: input.sessionId });
    }
  }

  /** Read from the file once, then held: this server is the only writer. */
  private readRunSessions(): Promise<Record<string, string>> {
    this.runSessions ??= readFile(this.config.runSessionsFile, 'utf8')
      .then((fileText) => parseSchema(storedRunSessionsSchema, JSON.parse(fileText))[0] ?? {})
      .catch(() => ({}));

    return this.runSessions;
  }

  private async writeRunSessions(runSessions: Record<string, string>): Promise<void> {
    this.runSessions = Promise.resolve(runSessions);
    await mkdir(dirname(this.config.runSessionsFile), { recursive: true });
    await writeFile(this.config.runSessionsFile, JSON.stringify(runSessions, null, 2), 'utf8');
  }

  /**
   * Each run that ends with something to pass on, as it is noticed: a task's reply, or a
   * watch's when what it watches changed. A failed run and an unchanged watch pass nothing on.
   */
  followFinishedRuns(): Observable<FinishedRun> {
    return this.finishedRuns;
  }

  /** Whether a job is running now, and so may be calling the model. */
  async isRunningJob(): Promise<boolean> {
    return (await this.jobList.getAll()).some((job) => job.running);
  }

  /** @throws NotFoundException when the project named is not there. */
  async createJob(input: JobCreateInput): Promise<Job> {
    const { model, projectId, ...jobFields } = input;

    return this.placed(await this.jobWrite.create(jobFields), { model, projectId });
  }

  /**
   * Starts a watch: a job that checks one thing on a schedule, keeps what it found in a workspace
   * file, and is only announced when that changes.
   */
  async createWatch(input: WatchCreateInput): Promise<Job> {
    const stateFile = this.files.agentPath(
      join(WATCHES_DIRECTORY, watchStateFileName(input.subject, new Date())),
    );

    const job = await this.jobWrite.create({
      name: watchName(input.subject),
      schedule: input.schedule,
      prompt: watchPrompt(input.subject, stateFile),
    });

    return this.placed(job, { model: input.model, projectId: input.projectId });
  }

  /** @throws NotFoundException when there is no such job, or the project named is not there. */
  async updateJob(jobId: string, input: JobUpdateInput): Promise<Job> {
    const { model, projectId, ...jobFields } = input;
    const job =
      Object.keys(jobFields).length > 0
        ? await this.jobWrite.update(this.validJobId(jobId), jobFields)
        : (await this.jobList.getAll()).find((candidate) => candidate.id === jobId);

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    return this.placed(job, { model, projectId });
  }

  /**
   * A job once what is kept of it outside Hermes is as asked: the model that runs it and the
   * project it works in. What is left out stays as it was.
   */
  private async placed(job: Job, placing: JobPlacing): Promise<Job> {
    if (placing.projectId !== undefined) {
      await this.projects.moveJob(job.id, placing.projectId);
    }

    const routedJob =
      placing.model === undefined || (placing.model === null && job.model === null)
        ? job
        : await this.withModel(job, placing.model);

    return this.inProject(routedJob);
  }

  private async inProject(job: Job): Promise<Job> {
    return {
      ...job,
      projectId: await this.projects.jobProject(job.id),
      runSessionId: (await this.readRunSessions())[job.id] ?? null,
    };
  }

  /** A job once it is run by the model named, or by the default again when none is. */
  private async withModel(job: Job, model: string | null): Promise<Job> {
    const route = model ? { provider: await this.model.providerFor(model), model } : null;

    return { ...job, model: await this.jobModel.setModel(this.validJobId(job.id), route) };
  }

  async pauseJob(jobId: string): Promise<Job> {
    return this.inProject(await this.jobWrite.pause(this.validJobId(jobId)));
  }

  async resumeJob(jobId: string): Promise<Job> {
    return this.inProject(await this.jobWrite.resume(this.validJobId(jobId)));
  }

  async runJobNow(jobId: string): Promise<Job> {
    return this.inProject(await this.jobWrite.trigger(this.validJobId(jobId)));
  }

  async deleteJob(jobId: string): Promise<void> {
    await this.jobDelete.deleteById(this.validJobId(jobId));
    await this.projects.forgetJob(jobId);

    const { [jobId]: forgotten, ...keptRunSessions } = await this.readRunSessions();

    if (forgotten) {
      await this.writeRunSessions(keptRunSessions);
    }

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
      const [latestRun] = jobFailed(job) ? [] : await this.listRuns(job.id);
      const body = this.runSummary(job, latestRun);

      if (latestRun && body !== null) {
        this.finishedRuns.next({ job, output: latestRun.output });
      }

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
  private runSummary(job: Job, latestRun: JobRun | undefined): string | null {
    if (jobFailed(job)) {
      return job.lastError ?? 'The run failed';
    }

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
