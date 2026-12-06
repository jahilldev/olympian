import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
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
import { UsageService } from '../usage/usage.service.js';
import { FlowsConfig } from './flows.config.js';
import {
  CHAT_START,
  CONDITION_UNCLEAR_ERROR,
  FLOW_ID_BYTES,
  FLOW_RESULTS_DIRECTORY,
  HANDOVER_DECLINED_NOTE,
  HOOK_START,
  MANUAL_START,
  RELEASE_CHECK_INTERVAL_MS,
  STOPPED_ERROR,
  type Flow,
  type FlowCreateInput,
  type FlowFailure,
  type FlowHandover,
  type FlowHandoverEnding,
  type FlowRun,
  type FlowRunStep,
  type FlowStart,
  type FlowStartInput,
  type FlowUpdateInput,
  type StepOutcome,
  type StoredFlow,
  type WaitingHandover,
} from './flows.model.js';
import { flowRunsSchema, seenReleasesSchema, storedFlowsSchema } from './flows.schema.js';
import {
  conditionMessage,
  conditionVerdict,
  flowRuns,
  handoverRefusal,
  hookReport,
  isUnfinished,
  latestFailures,
  leadsBackToItself,
  monthCost,
  queuedRun,
  releaseReport,
  releaseRepository,
  resultFileName,
  retryMessage,
  runChatTitle,
  runCosts,
  runResult,
  runsPastLimit,
  stepMessage,
  waitingHandovers,
  withInterruptedRunsFailed,
  withoutHandoversTo,
} from './flows.utility.js';
import { LatestReleaseQuery } from './query/latest-release.github.js';

/**
 * Flows: a few steps the assistant does one after another, started by hand, from a chat, by a
 * scheduled task or watch, or by another flow, with the result sent on at the end. A run is written in a chat of its own, each
 * step a message in it, so it can be watched as it happens and read afterwards like any chat.
 * Runs go one at a time: the model has few places, and a chat should not wait behind several.
 */
@Injectable()
export class FlowsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(FlowsService.name);

  private flows: Promise<StoredFlow[]> | null = null;

  private runs: Promise<FlowRun[]> | null = null;

  private runQueue: Promise<void> = Promise.resolve();

  private releaseCheck: NodeJS.Timeout | null = null;

  constructor(
    private readonly config: FlowsConfig,
    private readonly chat: ChatService,
    private readonly schedule: ScheduleService,
    private readonly projects: ProjectsService,
    private readonly files: FilesService,
    private readonly notify: NotifyService,
    private readonly latestRelease: LatestReleaseQuery,
    private readonly usage: UsageService,
  ) {}

  onModuleInit(): void {
    this.schedule
      .followFinishedRuns()
      .subscribe((finishedRun) => void this.startFromJob(finishedRun));
    this.releaseCheck = setInterval(() => void this.checkReleases(), RELEASE_CHECK_INTERVAL_MS);
    this.releaseCheck.unref();
    void this.checkReleases();
  }

  onModuleDestroy(): void {
    if (this.releaseCheck) {
      clearInterval(this.releaseCheck);
    }
  }

  async list(): Promise<Flow[]> {
    const [storedFlows, runs, sessionCosts] = await Promise.all([
      this.readFlows(),
      this.readRuns(),
      this.usage.sessionCosts(),
    ]);

    return storedFlows.map((storedFlow) => this.flow(storedFlow, runs, sessionCosts));
  }

  async create(input: FlowCreateInput): Promise<Flow> {
    const storedFlow: StoredFlow = {
      ...input,
      id: randomBytes(FLOW_ID_BYTES).toString('hex'),
      paused: false,
      createdAt: new Date().toISOString(),
    };

    await this.writeFlows([...(await this.readFlows()), storedFlow]);

    return this.flow(storedFlow, await this.readRuns(), await this.usage.sessionCosts());
  }

  /**
   * @throws NotFoundException when there is no such flow.
   * @throws BadRequestException when the flows it starts would lead back to it.
   */
  async update(flowId: string, input: FlowUpdateInput): Promise<Flow> {
    const changedFlow = { ...(await this.stored(flowId)), ...input };
    const storedFlows = await this.readFlows();

    if (leadsBackToItself(storedFlows, flowId, changedFlow.endings)) {
      throw new BadRequestException(
        'The flow it starts would lead back to this one, and never stop',
      );
    }

    await this.writeFlows(
      storedFlows.map((candidate) => (candidate.id === flowId ? changedFlow : candidate)),
    );

    return this.flow(changedFlow, await this.readRuns(), await this.usage.sessionCosts());
  }

  /**
   * Deletes a flow, its runs and the chats they were written in, stopping one that is under way.
   * Files its runs kept stay in the workspace, and no other flow goes on handing to it.
   *
   * @throws NotFoundException when there is no such flow.
   */
  async remove(flowId: string): Promise<void> {
    await this.stored(flowId);

    const runs = await this.readRuns();
    const ownRuns = flowRuns(runs, flowId);

    await this.writeFlows(
      withoutHandoversTo(
        (await this.readFlows()).filter((candidate) => candidate.id !== flowId),
        flowId,
      ),
    );
    await this.writeRuns(runs.filter((run) => run.flowId !== flowId));
    await Promise.all(ownRuns.map((run) => this.deleteRunChat(run)));
  }

  /** Every handover that waits for a go-ahead, across all flows. */
  async waitingHandovers(): Promise<WaitingHandover[]> {
    return waitingHandovers(await this.readFlows(), await this.readRuns());
  }

  /** The flows whose newest run failed. */
  async latestFailures(): Promise<FlowFailure[]> {
    return latestFailures(await this.readFlows(), await this.readRuns());
  }

  /** A flow's runs, newest first. */
  async listRuns(flowId: string): Promise<FlowRun[]> {
    await this.stored(flowId);

    return flowRuns(await this.readRuns(), flowId);
  }

  /**
   * Starts a flow by hand or from a chat, which may give its first step something to work from.
   * It begins once the runs ahead of it have finished.
   *
   * @throws NotFoundException when there is no such flow.
   * @throws ConflictException when a chat starts a flow that is already under way: a step that
   *   starts its own flow would otherwise queue it without end.
   */
  async start(flowId: string, input: FlowStartInput): Promise<FlowRun> {
    const storedFlow = await this.stored(flowId);
    const fromChat = input.source === 'chat';

    if (fromChat && flowRuns(await this.readRuns(), flowId).some(isUnfinished)) {
      throw new ConflictException('That flow is already under way');
    }

    return this.enqueue(storedFlow, {
      startedBy: fromChat ? CHAT_START : MANUAL_START,
      report: input.input || null,
      depth: 0,
    });
  }

  /**
   * Starts the flow whose address was called, giving its first step what the call carried.
   *
   * @throws NotFoundException when no flow that is switched on has that address.
   */
  async startFromHook(key: string, body: unknown): Promise<FlowRun> {
    const storedFlow = (await this.readFlows()).find(
      (candidate) =>
        !candidate.paused && candidate.trigger.type === 'hook' && candidate.trigger.key === key,
    );

    if (!storedFlow) {
      throw new NotFoundException('Flow not found');
    }

    return this.enqueue(storedFlow, { startedBy: HOOK_START, report: hookReport(body), depth: 0 });
  }

  /**
   * Asks GitHub for the newest release of each repository a flow follows, and starts the flows
   * of any that has published one since it was last asked. The first sight of a repository only
   * records what is there, and a paused flow's repository is still followed, so that neither
   * adding a flow nor resuming one starts it for a release that is already old.
   */
  async checkReleases(): Promise<void> {
    const storedFlows = await this.readFlows();
    const repositories = [...new Set(storedFlows.flatMap((flow) => releaseRepository(flow) ?? []))];

    if (repositories.length === 0) {
      return;
    }

    const seenTags = await this.readSeenReleases();

    for (const repository of repositories) {
      const release = await this.latestRelease.forRepository(repository);

      if (!release || seenTags[repository] === release.tag) {
        continue;
      }

      const firstSight = seenTags[repository] === undefined;

      seenTags[repository] = release.tag;
      await this.writeSeenReleases(seenTags);

      if (firstSight) {
        continue;
      }

      const startedFlows = storedFlows.filter(
        (flow) => !flow.paused && releaseRepository(flow) === repository,
      );

      for (const storedFlow of startedFlows) {
        await this.enqueue(storedFlow, {
          startedBy: `${repository} ${release.tag}`,
          report: releaseReport(repository, release),
          depth: 0,
        });
      }
    }
  }

  /**
   * Answers a handover that waited for a go-ahead: starts the flow with the run's result, or
   * leaves it. A handover already answered stays as it is.
   *
   * @throws NotFoundException when the flow has no such run, or the run no such handover.
   */
  async answerHandover(
    handover: { flowId: string; runId: string; targetFlowId: string },
    start: boolean,
  ): Promise<FlowRun> {
    const run = await this.run(handover.flowId, handover.runId);
    const waiting = run.handovers.find((candidate) => candidate.flowId === handover.targetFlowId);

    if (!waiting) {
      throw new NotFoundException('Handover not found');
    }

    if (waiting.status !== 'asking') {
      return run;
    }

    const settled: FlowHandover = start
      ? await this.startHandover(run, waiting)
      : { ...waiting, status: 'skipped', note: HANDOVER_DECLINED_NOTE };

    return this.changeRun(run.id, (current) => ({
      handovers: current.handovers.map((candidate) =>
        candidate.flowId === settled.flowId ? settled : candidate,
      ),
    }));
  }

  /**
   * Stops a run: one that is waiting never begins, and one under way ends at the step it is on.
   *
   * @throws NotFoundException when the flow has no such run.
   */
  async stop(flowId: string, runId: string): Promise<FlowRun> {
    const run = await this.run(flowId, runId);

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
        depth: 0,
      });
    }
  }

  private async enqueue(storedFlow: StoredFlow, start: FlowStart): Promise<FlowRun> {
    const run = queuedRun({
      id: randomBytes(FLOW_ID_BYTES).toString('hex'),
      flow: storedFlow,
      startedBy: start.startedBy,
      queuedAt: new Date(),
      depth: start.depth,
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

      const asked = {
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
      };
      let outcome = await this.doStep(runId, asked);

      if ('failure' in outcome && step.fallbackModel && !(await this.isStopped(runId))) {
        await this.changeStep(runId, step.id, { fellBack: true });
        outcome = await this.doStep(runId, {
          ...asked,
          message: retryMessage(asked.message),
          model: step.fallbackModel,
        });
      }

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

      if (!step.continueIf) {
        continue;
      }

      const check = await this.doStep(runId, {
        sessionId,
        stepId: step.id,
        flowName: storedFlow.name,
        message: conditionMessage(step.continueIf),
        mode: 'quick',
        model: step.model,
      });

      if (await this.isStopped(runId)) {
        return;
      }

      const { verdict, reason } =
        'reply' in check
          ? conditionVerdict(check.reply)
          : { verdict: 'unclear' as const, reason: check.failure };

      if (verdict === 'unclear') {
        await this.fail(runId, storedFlow, `${step.name}: ${CONDITION_UNCLEAR_ERROR}`);

        return;
      }

      if (verdict === 'fails') {
        await this.endEarly(runId, storedFlow, `Ended after “${step.name}”: ${reason}`);

        return;
      }
    }

    await this.finish(runId, storedFlow, result);
  }

  /**
   * Ends a run at a step whose condition did not hold. Nothing is sent on: the endings are for
   * a result, and a flow that had nothing to do has none.
   */
  private async endEarly(runId: string, storedFlow: StoredFlow, endedEarly: string): Promise<void> {
    await this.changeRun(runId, () => ({
      status: 'done',
      endedEarly,
      finishedAt: new Date().toISOString(),
    }));
    await this.letOldRunsGo(storedFlow.id);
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

    await this.handOver(runId, storedFlow);
    await this.letOldRunsGo(storedFlow.id);
  }

  /** Hands a finished run's result to each flow its endings name, or asks before it does. */
  private async handOver(runId: string, storedFlow: StoredFlow): Promise<void> {
    const handoverEndings = storedFlow.endings.filter((ending) => ending.type === 'flow');

    if (handoverEndings.length === 0) {
      return;
    }

    const run = await this.run(storedFlow.id, runId);
    const handovers: FlowHandover[] = [];

    for (const ending of handoverEndings) {
      handovers.push(await this.handover(run, storedFlow, ending));
    }

    await this.changeRun(runId, () => ({ handovers }));
  }

  private async handover(
    run: FlowRun,
    storedFlow: StoredFlow,
    ending: FlowHandoverEnding,
  ): Promise<FlowHandover> {
    const targetFlow = await this.storedOrNull(ending.flowId);
    const waiting: FlowHandover = {
      flowId: ending.flowId,
      name: targetFlow?.name ?? 'A deleted flow',
      status: 'asking',
      runId: null,
      note: null,
    };

    if (!ending.askFirst || handoverRefusal(targetFlow, run.depth) !== null) {
      return this.startHandover(run, waiting);
    }

    await this.notify.send({
      title: `${storedFlow.name} is ready to start ${waiting.name}`,
      body: notificationBody(runResult(run)),
      path: `/flows/${storedFlow.id}`,
      handover: { flowId: storedFlow.id, runId: run.id, targetFlowId: waiting.flowId },
    });

    return waiting;
  }

  /** Starts the flow a handover names with the run's result; says why when it cannot. */
  private async startHandover(run: FlowRun, handover: FlowHandover): Promise<FlowHandover> {
    const [sourceFlow, targetFlow] = await Promise.all([
      this.storedOrNull(run.flowId),
      this.storedOrNull(handover.flowId),
    ]);
    const refusal = handoverRefusal(targetFlow, run.depth);

    if (!targetFlow || refusal !== null) {
      return { ...handover, status: 'failed', note: refusal };
    }

    const startedRun = await this.enqueue(targetFlow, {
      startedBy: sourceFlow?.name ?? 'Another flow',
      report: runResult(run),
      depth: run.depth + 1,
    });

    return { ...handover, status: 'started', runId: startedRun.id, note: null };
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

  private async run(flowId: string, runId: string): Promise<FlowRun> {
    const run = (await this.readRuns()).find(
      (candidate) => candidate.id === runId && candidate.flowId === flowId,
    );

    if (!run) {
      throw new NotFoundException('Run not found');
    }

    return run;
  }

  private async storedOrNull(flowId: string): Promise<StoredFlow | null> {
    return (await this.readFlows()).find((candidate) => candidate.id === flowId) ?? null;
  }

  private async stored(flowId: string): Promise<StoredFlow> {
    const storedFlow = await this.storedOrNull(flowId);

    if (!storedFlow) {
      throw new NotFoundException('Flow not found');
    }

    return storedFlow;
  }

  private flow(
    storedFlow: StoredFlow,
    runs: FlowRun[],
    sessionCosts: Record<string, number>,
  ): Flow {
    const ownRuns = flowRuns(runs, storedFlow.id);
    const costs = runCosts(ownRuns, sessionCosts);

    return {
      ...storedFlow,
      latestRun: ownRuns[0] ?? null,
      sessionIds: ownRuns.flatMap((run) => run.sessionId ?? []),
      runCosts: costs,
      monthCost: monthCost(ownRuns, costs, new Date()),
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

  private async readSeenReleases(): Promise<Record<string, string>> {
    const fileText = await readFile(this.config.seenReleasesFile, 'utf8').catch(() => '{}');

    return parseSchema(seenReleasesSchema, JSON.parse(fileText))[0] ?? {};
  }

  private async writeSeenReleases(seenTags: Record<string, string>): Promise<void> {
    await mkdir(dirname(this.config.seenReleasesFile), { recursive: true });
    await writeFile(this.config.seenReleasesFile, JSON.stringify(seenTags, null, 2), 'utf8');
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
