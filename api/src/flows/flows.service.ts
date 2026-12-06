import { Injectable, Logger, NotFoundException, type OnModuleInit } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { ChatService } from '../chat/chat.service.js';
import { parseSchema } from '../common/schema.utility.js';
import { FilesService } from '../files/files.service.js';
import { NotifyService } from '../notify/notify.service.js';
import { notificationBody } from '../notify/notify.utility.js';
import { ProjectsService } from '../projects/projects.service.js';
import type { FinishedRun } from '../schedule/schedule.model.js';
import { ScheduleService } from '../schedule/schedule.service.js';
import { FlowsConfig } from './flows.config.js';
import {
  FLOW_ID_BYTES,
  FLOW_RESULTS_DIRECTORY,
  MANUAL_START,
  STOPPED_ERROR,
  type Flow,
  type FlowCreateInput,
  type FlowRun,
  type FlowRunStep,
  type FlowStart,
  type FlowUpdateInput,
  type StepOutcome,
  type StoredFlow,
} from './flows.model.js';
import { flowRunsSchema, storedFlowsSchema } from './flows.schema.js';
import {
  flowRuns,
  isUnfinished,
  queuedRun,
  resultFileName,
  runChatTitle,
  runsPastLimit,
  stepMessage,
  withInterruptedRunsFailed,
} from './flows.utility.js';

/**
 * Flows: a few steps the assistant does one after another, started by hand or by a scheduled
 * task or watch, with the result sent on at the end. A run is written in a chat of its own, each
 * step a message in it, so it can be watched as it happens and read afterwards like any chat.
 * Runs go one at a time: the model has few places, and a chat should not wait behind several.
 */
@Injectable()
export class FlowsService implements OnModuleInit {
  private readonly logger = new Logger(FlowsService.name);

  private flows: Promise<StoredFlow[]> | null = null;

  private runs: Promise<FlowRun[]> | null = null;

  private runQueue: Promise<void> = Promise.resolve();

  constructor(
    private readonly config: FlowsConfig,
    private readonly chat: ChatService,
    private readonly schedule: ScheduleService,
    private readonly projects: ProjectsService,
    private readonly files: FilesService,
    private readonly notify: NotifyService,
  ) {}

  onModuleInit(): void {
    this.schedule
      .followFinishedRuns()
      .subscribe((finishedRun) => void this.startFromJob(finishedRun));
  }

  async list(): Promise<Flow[]> {
    const [storedFlows, runs] = await Promise.all([this.readFlows(), this.readRuns()]);

    return storedFlows.map((storedFlow) => this.flow(storedFlow, runs));
  }

  async create(input: FlowCreateInput): Promise<Flow> {
    const storedFlow: StoredFlow = {
      ...input,
      id: randomBytes(FLOW_ID_BYTES).toString('hex'),
      paused: false,
      createdAt: new Date().toISOString(),
    };

    await this.writeFlows([...(await this.readFlows()), storedFlow]);

    return this.flow(storedFlow, await this.readRuns());
  }

  /** @throws NotFoundException when there is no such flow. */
  async update(flowId: string, input: FlowUpdateInput): Promise<Flow> {
    const changedFlow = { ...(await this.stored(flowId)), ...input };
    const storedFlows = await this.readFlows();

    await this.writeFlows(
      storedFlows.map((candidate) => (candidate.id === flowId ? changedFlow : candidate)),
    );

    return this.flow(changedFlow, await this.readRuns());
  }

  /**
   * Deletes a flow, its runs and the chats they were written in, stopping one that is under way.
   * Files its runs kept stay in the workspace.
   *
   * @throws NotFoundException when there is no such flow.
   */
  async remove(flowId: string): Promise<void> {
    await this.stored(flowId);

    const runs = await this.readRuns();
    const ownRuns = flowRuns(runs, flowId);

    await this.writeFlows((await this.readFlows()).filter((candidate) => candidate.id !== flowId));
    await this.writeRuns(runs.filter((run) => run.flowId !== flowId));
    await Promise.all(ownRuns.map((run) => this.deleteRunChat(run)));
  }

  /** A flow's runs, newest first. */
  async listRuns(flowId: string): Promise<FlowRun[]> {
    await this.stored(flowId);

    return flowRuns(await this.readRuns(), flowId);
  }

  /**
   * Starts a flow by hand. It begins once the runs ahead of it have finished.
   *
   * @throws NotFoundException when there is no such flow.
   */
  async start(flowId: string): Promise<FlowRun> {
    return this.enqueue(await this.stored(flowId), { startedBy: MANUAL_START, report: null });
  }

  /**
   * Stops a run: one that is waiting never begins, and one under way ends at the step it is on.
   *
   * @throws NotFoundException when the flow has no such run.
   */
  async stop(flowId: string, runId: string): Promise<FlowRun> {
    const run = (await this.readRuns()).find(
      (candidate) => candidate.id === runId && candidate.flowId === flowId,
    );

    if (!run) {
      throw new NotFoundException('Run not found');
    }

    if (!isUnfinished(run)) {
      return run;
    }

    const stoppedRun = await this.changeRun(runId, () => ({
      status: 'stopped',
      error: STOPPED_ERROR,
      finishedAt: new Date().toISOString(),
    }));

    if (run.sessionId) {
      await this.chat.stopRun(run.sessionId);
    }

    return stoppedRun;
  }

  private async startFromJob(finishedRun: FinishedRun): Promise<void> {
    const storedFlows = await this.readFlows();
    const startedFlows = storedFlows.filter(
      (storedFlow) =>
        !storedFlow.paused &&
        storedFlow.trigger.type === 'job' &&
        storedFlow.trigger.jobId === finishedRun.job.id,
    );

    for (const storedFlow of startedFlows) {
      await this.enqueue(storedFlow, {
        startedBy: finishedRun.job.name,
        report: finishedRun.output,
      });
    }
  }

  private async enqueue(storedFlow: StoredFlow, start: FlowStart): Promise<FlowRun> {
    const run = queuedRun({
      id: randomBytes(FLOW_ID_BYTES).toString('hex'),
      flow: storedFlow,
      startedBy: start.startedBy,
      queuedAt: new Date(),
    });

    await this.writeRuns([...(await this.readRuns()), run]);
    this.runQueue = this.runQueue
      .then(() => this.execute(run.id, start))
      .catch((error: Error) => this.logger.warn(`Run ${run.id} broke: ${error.message}`));

    return run;
  }

  /** Does a run from its first step to its endings, recording each step as it goes. */
  private async execute(runId: string, start: FlowStart): Promise<void> {
    const queued = (await this.readRuns()).find((candidate) => candidate.id === runId);
    const storedFlow = (await this.readFlows()).find(
      (candidate) => candidate.id === queued?.flowId,
    );

    if (!queued || !storedFlow || queued.status !== 'queued') {
      return;
    }

    const startedAt = new Date();
    const sessionId = await this.openRunChat(storedFlow, startedAt);

    await this.changeRun(runId, () => ({
      status: 'running',
      startedAt: startedAt.toISOString(),
      sessionId,
    }));

    let result = '';

    for (const [stepIndex, step] of storedFlow.steps.entries()) {
      await this.changeStep(runId, step.id, {
        status: 'running',
        startedAt: new Date().toISOString(),
      });

      const outcome = await this.doStep(runId, {
        sessionId,
        stepId: step.id,
        flowName: storedFlow.name,
        message: stepMessage({
          flowName: storedFlow.name,
          step,
          position: stepIndex + 1,
          stepCount: storedFlow.steps.length,
          start,
        }),
        mode: step.mode,
        model: step.model,
      });
      const stopped = await this.isStopped(runId);
      const failure = 'failure' in outcome ? outcome.failure : null;

      await this.changeStep(runId, step.id, {
        status: failure === null && !stopped ? 'done' : 'failed',
        finishedAt: new Date().toISOString(),
        output: 'reply' in outcome ? outcome.reply : null,
      });

      if (stopped) {
        return;
      }

      if (failure !== null) {
        await this.fail(runId, storedFlow, `${step.name}: ${failure}`);

        return;
      }

      result = 'reply' in outcome ? outcome.reply : '';
    }

    await this.finish(runId, storedFlow, result);
  }

  /** The chat a run is written in: in the flow's project when that is still there. */
  private async openRunChat(storedFlow: StoredFlow, startedAt: Date): Promise<string> {
    const session = await this.chat.createSession({
      title: runChatTitle(storedFlow.name, startedAt),
    });

    if (storedFlow.projectId) {
      await this.projects.addWorkSession(storedFlow.projectId, session.id).catch(() => null);
    }

    return session.id;
  }

  /** Asks the assistant for one step and waits for its reply. Never rejects. */
  private async doStep(
    runId: string,
    step: {
      sessionId: string;
      stepId: string;
      flowName: string;
      message: string;
      mode: FlowCreateInput['steps'][number]['mode'];
      model: string | null;
    },
  ): Promise<StepOutcome> {
    try {
      await this.chat.sendMessage(step.sessionId, {
        message: step.message,
        mode: step.mode,
        ...(step.model ? { model: step.model } : {}),
      });
    } catch (error) {
      return { failure: (error as Error).message };
    }

    return new Promise<StepOutcome>((resolve) => {
      let outcome: StepOutcome | null = null;

      this.chat.followRun(step.sessionId).subscribe({
        next: (event) => {
          if (event.type === 'completed') {
            outcome = { reply: event.content };
          }

          if (event.type === 'failed') {
            outcome = { failure: event.message };
          }

          // Nobody is watching a flow, so a step that stops to ask says so on the phone.
          if (event.type === 'approval') {
            void this.changeStep(runId, step.stepId, { status: 'asking' });
            void this.notify.send({
              title: `${step.flowName} needs an answer`,
              body: event.command ?? event.description,
              path: `/chat/${step.sessionId}`,
              approvalSessionId: step.sessionId,
            });
          }

          if (event.type === 'approval-settled') {
            void this.changeStep(runId, step.stepId, { status: 'running' });
          }
        },
        complete: () => void this.storedReply(step.sessionId, outcome).then(resolve),
      });
    });
  }

  /**
   * What a step replied. A reply that ended before it could be followed left no event behind,
   * so it is read from the chat, where Hermes stored it.
   */
  private async storedReply(sessionId: string, outcome: StepOutcome | null): Promise<StepOutcome> {
    if (outcome) {
      return outcome;
    }

    const session = await this.chat.getSession(sessionId).catch(() => null);
    const answer = session?.messages.findLast((message) => message.role === 'assistant');

    return answer?.content ? { reply: answer.content } : { failure: 'The step gave no reply' };
  }

  private async finish(runId: string, storedFlow: StoredFlow, result: string): Promise<void> {
    const finishedAt = new Date();
    const keepsFile = storedFlow.endings.some((ending) => ending.type === 'file');
    const keptPath = keepsFile ? await this.keepResult(storedFlow, result, finishedAt) : null;

    await this.changeRun(runId, () => ({
      status: 'done',
      finishedAt: finishedAt.toISOString(),
      files: keptPath ? [keptPath] : [],
    }));

    if (storedFlow.endings.some((ending) => ending.type === 'notify')) {
      await this.notify.send({
        title: storedFlow.name,
        body: notificationBody(result),
        path: `/flows/${storedFlow.id}`,
      });
    }

    await this.letOldRunsGo(storedFlow.id);
  }

  private async fail(runId: string, storedFlow: StoredFlow, error: string): Promise<void> {
    await this.changeRun(runId, () => ({
      status: 'failed',
      error,
      finishedAt: new Date().toISOString(),
    }));
    await this.notify.send({
      title: `${storedFlow.name} failed`,
      body: error,
      path: `/flows/${storedFlow.id}`,
    });
  }

  /** Keeps a result as a file in the flow's project folder, or the workspace's. Null when it cannot. */
  private async keepResult(
    storedFlow: StoredFlow,
    result: string,
    finishedAt: Date,
  ): Promise<string | null> {
    const project = storedFlow.projectId
      ? await this.projects.get(storedFlow.projectId).catch(() => null)
      : null;
    const path = join(
      project?.folder ?? '',
      FLOW_RESULTS_DIRECTORY,
      resultFileName(storedFlow.name, finishedAt),
    );

    return this.files
      .writeText(path, result)
      .then(() => path)
      .catch((error: Error) => {
        this.logger.warn(`Could not keep the result of ${storedFlow.name}: ${error.message}`);

        return null;
      });
  }

  private async letOldRunsGo(flowId: string): Promise<void> {
    const runs = await this.readRuns();
    const oldRuns = runsPastLimit(runs, flowId);

    if (oldRuns.length === 0) {
      return;
    }

    await this.writeRuns(runs.filter((run) => !oldRuns.includes(run)));
    await Promise.all(oldRuns.map((run) => this.deleteRunChat(run)));
  }

  private async deleteRunChat(run: FlowRun): Promise<void> {
    if (run.sessionId) {
      await this.chat.deleteSession(run.sessionId).catch(() => null);
    }
  }

  private async isStopped(runId: string): Promise<boolean> {
    const run = (await this.readRuns()).find((candidate) => candidate.id === runId);

    return !run || run.status === 'stopped';
  }

  /** Changes one run. A run that has been stopped stays stopped, whatever a late step reports. */
  private async changeRun(
    runId: string,
    change: (run: FlowRun) => Partial<FlowRun>,
  ): Promise<FlowRun> {
    const runs = await this.readRuns();
    const run = runs.find((candidate) => candidate.id === runId);

    if (!run) {
      throw new NotFoundException('Run not found');
    }

    const changes = change(run);
    const changedRun: FlowRun =
      run.status === 'stopped'
        ? { ...run, ...changes, status: 'stopped', error: run.error }
        : { ...run, ...changes };

    await this.writeRuns(
      runs.map((candidate) => (candidate.id === runId ? changedRun : candidate)),
    );

    return changedRun;
  }

  private async changeStep(
    runId: string,
    stepId: string,
    changes: Partial<FlowRunStep>,
  ): Promise<void> {
    await this.changeRun(runId, (run) => ({
      steps: run.steps.map((step) => (step.stepId === stepId ? { ...step, ...changes } : step)),
    })).catch(() => null);
  }

  private async stored(flowId: string): Promise<StoredFlow> {
    const storedFlow = (await this.readFlows()).find((candidate) => candidate.id === flowId);

    if (!storedFlow) {
      throw new NotFoundException('Flow not found');
    }

    return storedFlow;
  }

  private flow(storedFlow: StoredFlow, runs: FlowRun[]): Flow {
    const ownRuns = flowRuns(runs, storedFlow.id);

    return {
      ...storedFlow,
      latestRun: ownRuns[0] ?? null,
      sessionIds: ownRuns.flatMap((run) => run.sessionId ?? []),
    };
  }

  /** Read from the file once, then held: this server is the only writer. */
  private readFlows(): Promise<StoredFlow[]> {
    this.flows ??= readFile(this.config.flowsFile, 'utf8')
      .then((fileText) => parseSchema(storedFlowsSchema, JSON.parse(fileText))[0] ?? [])
      .catch(() => []);

    return this.flows;
  }

  private readRuns(): Promise<FlowRun[]> {
    this.runs ??= readFile(this.config.runsFile, 'utf8')
      .then((fileText) => parseSchema(flowRunsSchema, JSON.parse(fileText))[0] ?? [])
      .catch(() => [])
      .then((runs) => withInterruptedRunsFailed(runs, new Date()));

    return this.runs;
  }

  private async writeFlows(storedFlows: StoredFlow[]): Promise<void> {
    this.flows = Promise.resolve(storedFlows);
    await mkdir(dirname(this.config.flowsFile), { recursive: true });
    await writeFile(this.config.flowsFile, JSON.stringify(storedFlows, null, 2), 'utf8');
  }

  private async writeRuns(runs: FlowRun[]): Promise<void> {
    this.runs = Promise.resolve(runs);
    await mkdir(dirname(this.config.runsFile), { recursive: true });
    await writeFile(this.config.runsFile, JSON.stringify(runs, null, 2), 'utf8');
  }
}
