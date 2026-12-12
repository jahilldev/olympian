import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { ActivityService } from '../activity/activity.service.js';
import { parseSchema } from '../common/schema.utility.js';
import { FilesService } from '../files/files.service.js';
import { HelpersService } from '../helpers/helpers.service.js';
import { ImagesService } from '../images/images.service.js';
import { isInside } from '../files/files.utility.js';
import { HermesConfig } from '../hermes/hermes.config.js';
import { EMPTY, Observable, ReplaySubject, Subject, finalize, interval, map, merge } from 'rxjs';
import { ModelService } from '../model/model.service.js';
import { NotifyService } from '../notify/notify.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { ScheduleService } from '../schedule/schedule.service.js';
import { UsageService } from '../usage/usage.service.js';
import { notificationBody } from '../notify/notify.utility.js';
import {
  locationInstructions,
  messageContent,
  messageWithFiles,
  turnInstructions,
  latestReplyFiles,
  researchInstructions,
  isFillingContext,
  latestContextTokens,
  contextAfterCompaction,
  awaitsHelpersResults,
} from './chat.utility.js';
import {
  APPROVAL_NOTICE_TITLE,
  DEFAULT_NOTIFICATION_TITLE,
  HERMES_CACHE_DIRECTORY,
  IMAGE_CONTENT_TYPES,
  LONG_RUN_NOTICE_BODY,
  LONG_RUN_NOTICE_MS,
  type Message,
  type ActiveRun,
  type ApprovalInput,
  type MessageSendInput,
  type RewindInput,
  type RunEvent,
  type SearchHit,
  type Session,
  type SessionCreateInput,
  type SessionPlaces,
  type SessionUpdateInput,
  type SteerInput,
  CHANGE_PING_INTERVAL_MS,
  SESSION_BUSY_MESSAGE,
  SESSION_DELETE_ATTEMPTS,
  SESSION_DELETE_RETRY_MS,
  type ChatChange,
  type ChatModes,
  type ContextEstimates,
  type ReplyMode,
  type WaitingApproval,
  type CompactInput,
  REPLY_REASONING,
  STANDARD_REASONING,
  RESEARCH_DIRECTORY,
  type ModelLoad,
  HELPERS_CONTINUE_DELAYS_MS,
  HELPERS_CONTINUE_MESSAGE,
  HELPERS_STARTUP_DELAY_MS,
  HELPERS_STARTUP_WINDOW_MS,
} from './chat.model.js';
import { ChatConfig } from './chat.config.js';
import { chatModesSchema, contextEstimatesSchema, unaskedChatsSchema } from './chat.schema.js';
import { MessageImagesQuery } from './query/message-images.hermes.js';
import { SessionCompactMutation } from './query/session-compact.hermes.js';
import { MessageRewindMutation } from './query/message-rewind.hermes.js';
import { MessageSearchQuery } from './query/message-search.hermes.js';
import { RunApprovalMutation } from './query/run-approval.hermes.js';
import { RunPendingApprovalQuery } from './query/run-pending-approval.hermes.js';
import { RunSteerMutation } from './query/run-steer.hermes.js';
import { RunStopMutation } from './query/run-stop.hermes.js';
import { SessionChatMutation } from './query/session-chat.hermes.js';
import { SessionDeleteMutation } from './query/session-delete.hermes.js';
import { SessionMessagesQuery } from './query/session-messages.hermes.js';
import { SessionReadQuery, type StoredSession } from './query/session-read.hermes.js';
import { SessionWriteMutation } from './query/session-write.hermes.js';

/**
 * Conversations with the assistant. Hermes stores the sessions and writes the replies; this
 * service holds each run's connection to Hermes so the run outlives the phone that started it.
 */
@Injectable()
export class ChatService implements OnApplicationBootstrap {
  private readonly logger = new Logger(ChatService.name);

  private readonly activeRuns = new Map<string, ActiveRun>();

  private readonly compactions = new Map<string, Promise<void>>();

  private readonly changes = new Subject<ChatChange>();

  /** The chats that approve by themselves, read once and kept as they change. */
  private unaskedChats: Promise<Set<string>> | null = null;
  private chatModes: Promise<ChatModes> | null = null;
  private contextEstimates: Promise<ContextEstimates> | null = null;

  constructor(
    private readonly config: ChatConfig,
    private readonly sessionRead: SessionReadQuery,
    private readonly sessionWrite: SessionWriteMutation,
    private readonly sessionDelete: SessionDeleteMutation,
    private readonly sessionMessages: SessionMessagesQuery,
    private readonly sessionChat: SessionChatMutation,
    private readonly runSteer: RunSteerMutation,
    private readonly runStop: RunStopMutation,
    private readonly messageImages: MessageImagesQuery,
    private readonly messageSearch: MessageSearchQuery,
    private readonly messageRewind: MessageRewindMutation,
    private readonly sessionCompact: SessionCompactMutation,
    private readonly runApproval: RunApprovalMutation,
    private readonly runPendingApproval: RunPendingApprovalQuery,
    private readonly activity: ActivityService,
    private readonly notify: NotifyService,
    private readonly model: ModelService,
    private readonly usage: UsageService,
    private readonly projects: ProjectsService,
    private readonly files: FilesService,
    private readonly images: ImagesService,
    private readonly helpers: HelpersService,
    private readonly schedule: ScheduleService,
    private readonly hermesConfig: HermesConfig,
  ) {
    this.helpers
      .followFinished()
      .subscribe((sessionId) => void this.continueAfterHelpers(sessionId));
  }

  /** Answers the helpers' results a restart left unanswered, once the gateway is up again. */
  onApplicationBootstrap(): void {
    setTimeout(() => void this.continueUnansweredHelpers(), HELPERS_STARTUP_DELAY_MS).unref();
  }

  async listSessions(): Promise<Session[]> {
    const [storedSessions, places] = await Promise.all([
      this.sessionRead.getRecent(),
      this.sessionPlaces(),
    ]);

    return storedSessions.map((storedSession) => this.session(storedSession, places));
  }

  /** @throws NotFoundException when the session does not exist. */
  async getSession(sessionId: string) {
    const [storedSession, messages] = await Promise.all([
      this.sessionRead.getById(sessionId),
      this.sessionMessages.getLatest(sessionId),
    ]);

    if (!storedSession) {
      throw new NotFoundException('Session not found');
    }

    const [replyStats, places] = await Promise.all([
      this.usage.forSession(sessionId),
      this.sessionPlaces(),
    ]);

    return {
      ...this.session(storedSession, places),
      messages: await Promise.all(
        messages.map(async (message) => ({
          ...(await this.withWorkspaceFiles(message)),
          stats: replyStats[message.id] ?? null,
        })),
      ),
    };
  }

  /** Messages whose text matches, newest first, each with the title of the chat it is in. */
  async search(searchText: string): Promise<SearchHit[]> {
    const [matchingMessages, storedSessions] = await Promise.all([
      this.messageSearch.matching(searchText),
      this.sessionRead.getRecent(),
    ]);
    const titles = new Map(
      storedSessions.map((storedSession) => [
        storedSession.id,
        storedSession.title ?? storedSession.preview,
      ]),
    );

    return matchingMessages.flatMap((matchingMessage) =>
      titles.has(matchingMessage.sessionId)
        ? { ...matchingMessage, title: titles.get(matchingMessage.sessionId) ?? null }
        : [],
    );
  }

  /**
   * Takes a session back to before one of its user messages, so that message can be sent again,
   * changed or not. The message and everything after it are removed for good.
   *
   * @throws ConflictException while a reply is being written, or when Hermes refuses.
   */
  async rewind(sessionId: string, input: RewindInput): Promise<void> {
    if (this.activeRuns.has(sessionId)) {
      throw new ConflictException('Wait for the reply to finish, or stop it');
    }

    const refusal = await this.messageRewind.rewindTo(sessionId, input.messageId);

    if (refusal) {
      throw new ConflictException(refusal);
    }

    await this.usage.forget(sessionId);
    this.changes.next({ type: 'session', sessionId, running: false });
  }

  /**
   * Starts replacing the session's earlier turns with a summary of them, to make room in the
   * model's context. The model writes the summary, which takes minutes, so this returns at once
   * and the change is announced when it is done. A message sent meanwhile is answered once it
   * is. The figures of the replies are dropped: the turns that are kept get new ids.
   *
   * @throws ConflictException while a reply is being written or a compaction is under way.
   */
  compact(sessionId: string, input: CompactInput): void {
    if (this.activeRuns.has(sessionId) || this.compactions.has(sessionId)) {
      throw new ConflictException('Wait for the reply to finish, or stop it');
    }

    this.compactions.set(sessionId, this.finishCompaction(sessionId, input.thorough));
    this.changes.next({ type: 'session', sessionId, running: false });
  }

  /** Never rejects: a message sent meanwhile waits on this, and is answered either way. */
  private async finishCompaction(sessionId: string, thorough: boolean): Promise<void> {
    const contextTokens = latestContextTokens(
      await this.usage.forSession(sessionId).catch(() => ({})),
    );
    const outcome = await this.sessionCompact
      .compact(sessionId, thorough)
      .catch((error: Error) => ({ refusal: error.message, tokensRemoved: null }));

    if (outcome.refusal) {
      this.logger.warn(`Could not compact ${sessionId}: ${outcome.refusal}`);
    } else {
      // The figures kept describe the chat before it was made shorter, so they go, and an
      // estimate stands in for how full it is until the next reply measures it.
      await this.usage.forget(sessionId).catch(() => null);
      await this.keepContextEstimate(
        sessionId,
        contextAfterCompaction(contextTokens, outcome.tokensRemoved),
      ).catch(() => null);
    }

    this.compactions.delete(sessionId);
    this.changes.next({ type: 'session', sessionId, running: this.activeRuns.has(sessionId) });
  }

  /**
   * @throws NotFoundException when the project the chat is started in does not exist, or Hermes
   *   created nothing it could name.
   */
  async createSession(input: SessionCreateInput): Promise<Session> {
    const project = input.projectId ? await this.projects.get(input.projectId) : null;
    const approvesUnasked = input.approvesUnasked ?? project?.approvesUnasked ?? false;
    const sessionId = await this.sessionWrite.create(input.title);

    if (sessionId && input.projectId) {
      await this.projects.addSession(input.projectId, sessionId);
    }

    if (sessionId && approvesUnasked) {
      await this.setApprovesUnasked(sessionId, true);
    }

    this.changes.next({ type: 'sessions' });

    return this.storedSession(sessionId);
  }

  /**
   * Renames or pins a chat, or moves it to another project. Hermes keeps the title and the pin;
   * which project a chat is in is kept by the projects, so a move never reaches Hermes.
   *
   * @throws NotFoundException when the project it is moved into does not exist.
   */
  async updateSession(sessionId: string, input: SessionUpdateInput): Promise<Session> {
    const { projectId, approvesUnasked, ...hermesChanges } = input;

    if (projectId !== undefined) {
      await this.projects.moveSession(sessionId, projectId);
    }

    if (approvesUnasked !== undefined) {
      await this.setApprovesUnasked(sessionId, approvesUnasked);
    }

    if (Object.keys(hermesChanges).length > 0) {
      await this.sessionWrite.update(sessionId, hermesChanges);
    }

    this.changes.next({ type: 'sessions' });

    return this.storedSession(sessionId);
  }

  /** Copies a session into a new one that can go a different way, in the same project. */
  async duplicateSession(sessionId: string): Promise<Session> {
    const copyId = await this.sessionWrite.fork(sessionId);
    const projectId = (await this.projects.sessionProjects()).get(sessionId);

    if (copyId && projectId) {
      await this.projects.addSession(projectId, copyId);
    }

    this.changes.next({ type: 'sessions' });

    return this.storedSession(copyId);
  }

  /** The chats the local model is answering now; one a cloud model answers is not among them. */
  private localRunSessionIds(): string[] {
    return [...this.activeRuns].flatMap(([sessionId, run]) => (run.cloud ? [] : sessionId));
  }

  /**
   * How many chats have the local model now, answered or made shorter, and how many more conversations
   * it can take on. A scheduled job asks this before each of its own calls and waits while
   * there is no room: one more conversation than the model has places for makes each read
   * everything again whenever it gets a turn.
   */
  modelLoad(): ModelLoad {
    const running = new Set([...this.localRunSessionIds(), ...this.compactions.keys()]).size;

    return { running, free: Math.max(0, this.model.slots() - running) };
  }

  /**
   * Deletes a session, stopping its reply first if one is being written.
   *
   * @throws ConflictException when Hermes still holds the session for the stopped reply after
   *   every attempt; the session is then still there, and can be deleted a moment later.
   */
  async deleteSession(sessionId: string): Promise<void> {
    await this.stopRun(sessionId);
    await this.deleteWhenReleased(sessionId);
    await this.usage.forget(sessionId);
    await this.files.forgetOrigin(sessionId);
    await this.projects.forgetSession(sessionId);
    await this.setApprovesUnasked(sessionId, false);
    this.changes.next({ type: 'sessions' });
  }

  /**
   * Starts a reply to a message and returns once Hermes has accepted the turn. The reply is read
   * in the background; follow it with `followRun`. A chat that is being made shorter is answered
   * as soon as that is done.
   *
   * @throws ConflictException when the session is already writing a reply.
   * @throws HttpException with Hermes' status when it refuses the turn.
   */
  async sendMessage(sessionId: string, input: MessageSendInput): Promise<void> {
    if (this.activeRuns.has(sessionId)) {
      throw new ConflictException('A reply is already being written in this session');
    }

    const run: ActiveRun = {
      events: new ReplaySubject<RunEvent>(),
      abort: new AbortController(),
      cloud: false,
      model: input.model,
      viewers: 0,
      runId: null,
      approval: null,
      startedAt: Date.now(),
      usage: null,
      longRunNotice: null,
    };

    this.activeRuns.set(sessionId, run);

    try {
      await this.compactions.get(sessionId);
      run.cloud = input.model ? await this.model.isCloudModel(input.model) : false;

      const attachedFiles = (input.files ?? []).map((path) => this.files.agentPath(path));
      const replyEvents = await this.sessionChat.stream(
        sessionId,
        {
          content: messageContent(messageWithFiles(input.message, attachedFiles), input.images),
          model: input.model,
          provider: input.model ? await this.model.providerFor(input.model) : undefined,
          instructions: turnInstructions([
            input.location ? locationInstructions(input.location) : null,
            await this.projects.instructionsFor(sessionId),
            input.mode === 'research'
              ? researchInstructions(this.files.agentPath(RESEARCH_DIRECTORY))
              : null,
          ]),
          reasoning: input.mode ? REPLY_REASONING[input.mode] : STANDARD_REASONING,
        },
        run.abort.signal,
      );

      await this.keepChatMode(sessionId, input.mode ?? null);
      run.longRunNotice = setTimeout(
        () => void this.notifyStillWorking(sessionId, run),
        LONG_RUN_NOTICE_MS,
      );
      void this.relayRun({ sessionId, run, replyEvents });
      this.changes.next({ type: 'session', sessionId, running: true });
    } catch (error) {
      this.activeRuns.delete(sessionId);
      throw error;
    }
  }

  /**
   * Every change from now on, for a copy of the app to stay current without reloading. Nothing
   * is replayed: a copy that connects late reads the list once and follows from there.
   */
  followChanges(): Observable<ChatChange> {
    return merge(
      this.changes,
      this.projects.followChanges().pipe(map((): ChatChange => ({ type: 'projects' }))),
      this.helpers.followChanges().pipe(map((): ChatChange => ({ type: 'sessions' }))),
      interval(CHANGE_PING_INTERVAL_MS).pipe(map((): ChatChange => ({ type: 'ping' }))),
    );
  }

  /**
   * Has a chat act on its helpers' results once Hermes has added them. Hermes leaves the turn
   * after them to the client, so without this the chat would wait for the person to type.
   */
  private async continueAfterHelpers(sessionId: string): Promise<void> {
    for (const delay of HELPERS_CONTINUE_DELAYS_MS) {
      await new Promise((resolve) => setTimeout(resolve, delay));

      if (this.helpers.forSession(sessionId).length > 0) {
        return;
      }

      if (!this.activeRuns.has(sessionId) && (await this.answerHelpersResults(sessionId))) {
        return;
      }
    }
  }

  private async continueUnansweredHelpers(): Promise<void> {
    const since = Date.now() - HELPERS_STARTUP_WINDOW_MS;
    const recentSessions = (await this.listSessions().catch(() => [])).filter(
      (session) => !session.running && Date.parse(session.lastActiveAt ?? '') > since,
    );

    for (const session of recentSessions) {
      await this.answerHelpersResults(session.id);
    }
  }

  /** Sends the word to act on the helpers' results, when they are the chat's newest message. */
  private async answerHelpersResults(sessionId: string): Promise<boolean> {
    try {
      if (!awaitsHelpersResults(await this.sessionMessages.getLatest(sessionId))) {
        return false;
      }

      await this.sendMessage(sessionId, {
        message: HELPERS_CONTINUE_MESSAGE,
        mode: (await this.readChatModes())[sessionId] ?? undefined,
      });

      return true;
    } catch (error) {
      this.logger.warn(`Could not answer the helpers of ${sessionId}: ${(error as Error).message}`);

      return false;
    }
  }

  /** Whether any reply is being written, which a restart of Hermes would end. */
  /** Every approval a reply is stopped at just now, across all chats. */
  waitingApprovals(): WaitingApproval[] {
    return [...this.activeRuns].flatMap(([sessionId, run]) =>
      run.approval
        ? {
            sessionId,
            detail: run.approval.command ?? run.approval.description,
            choices: run.approval.choices,
          }
        : [],
    );
  }

  isBusy(): boolean {
    return this.activeRuns.size > 0;
  }

  /** The session's run from its first event, then live; empty when nothing is running. */
  followRun(sessionId: string): Observable<RunEvent> {
    const run = this.activeRuns.get(sessionId);

    if (!run) {
      return EMPTY;
    }

    run.viewers += 1;

    return run.events.pipe(
      finalize(() => {
        run.viewers -= 1;
      }),
    );
  }

  /**
   * Hands the running reply a new instruction without stopping it; Hermes reads it before its
   * next step.
   *
   * @throws ConflictException when the session has no run that can be steered.
   */
  async steerRun(sessionId: string, input: SteerInput): Promise<void> {
    const runId = this.activeRuns.get(sessionId)?.runId;

    if (!runId) {
      throw new ConflictException('Nothing is running in this session');
    }

    await this.runSteer.steer(runId, input.message);
  }

  /**
   * Answers what the running reply is waiting to be allowed to do.
   *
   * @throws ConflictException when the session's run is not waiting for an answer.
   */
  async answerApproval(sessionId: string, input: ApprovalInput): Promise<void> {
    const run = this.activeRuns.get(sessionId);

    if (!run?.runId || !run.approval) {
      throw new ConflictException('Nothing is waiting for an answer in this session');
    }

    const asked = run.approval;

    await this.runApproval.answer(
      run.runId,
      input.choice,
      await this.runPendingApproval.forRun(run.runId),
    );
    await this.activity.noteAnswer(sessionId, asked, input.choice);
  }

  /**
   * Stops the session's run, if any: Hermes is told to interrupt it, and the connection that
   * reads it is closed, which is what ends it for everyone watching.
   */
  async stopRun(sessionId: string): Promise<void> {
    const run = this.activeRuns.get(sessionId);

    if (run?.runId) {
      // A run that has just ended refuses the stop; closing the connection below covers it.
      await this.runStop.stop(run.runId).catch(() => null);
    }

    run?.abort.abort();
  }

  /** Deletes a session, trying again while Hermes holds it for a reply that is being stopped. */
  private async deleteWhenReleased(sessionId: string): Promise<void> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        await this.sessionDelete.deleteById(sessionId);

        return;
      } catch (error) {
        const held = error instanceof HttpException && error.getStatus() === HttpStatus.CONFLICT;

        if (!held) {
          throw error;
        }

        if (attempt === SESSION_DELETE_ATTEMPTS) {
          throw new ConflictException(SESSION_BUSY_MESSAGE);
        }

        await new Promise((resolve) => setTimeout(resolve, SESSION_DELETE_RETRY_MS));
      }
    }
  }

  private async relayRun(relay: {
    sessionId: string;
    run: ActiveRun;
    replyEvents: AsyncIterable<RunEvent>;
  }): Promise<void> {
    const { sessionId, run, replyEvents } = relay;
    let reply = '';

    try {
      for await (const event of replyEvents) {
        if (event.type === 'started') {
          run.runId = event.runId;
        }

        if (event.type === 'completed') {
          reply = event.content;
        }

        if (event.type === 'usage') {
          run.usage = event;
          continue;
        }

        if (event.type === 'tool') {
          void this.activity.noteTool(sessionId, event);
        }

        if (event.type === 'approval') {
          run.approval = event;
          this.changes.next({ type: 'session', sessionId, running: true });
          void this.settleOrNotify(sessionId, run);
        } else if (run.approval) {
          // Hermes says nothing when an approval is answered or times out; the run moving on is the sign.
          run.approval = null;
          this.changes.next({ type: 'session', sessionId, running: true });
          run.events.next({ type: 'approval-settled' });
        }

        if (event.type !== 'done') {
          run.events.next(event);
        }
      }
    } catch (error) {
      const message = run.abort.signal.aborted ? 'Stopped' : 'The connection to Hermes was lost';

      if (!run.abort.signal.aborted) {
        this.logger.warn(`Run for session ${sessionId} ended early: ${(error as Error).message}`);
      }

      run.events.next({ type: 'failed', message });
    }

    // Removed before `done` goes out, so a client that reloads the session on `done` never finds
    // it still marked as running. Viewers are counted first: completing the stream drops them.
    this.activeRuns.delete(sessionId);

    if (run.longRunNotice) {
      clearTimeout(run.longRunNotice);
    }

    const watched = run.viewers > 0;

    // Before `done`, so the session a client reloads on it already carries the figures.
    const contextTokens = await this.recordReply(sessionId, run).catch((error: Error) => {
      this.logger.warn(`Could not keep the figures of a reply: ${error.message}`);

      return null;
    });

    if (reply && isFillingContext(contextTokens, this.model.contextTokens())) {
      this.compact(sessionId, { thorough: false });
    }

    run.events.next({ type: 'done' });
    run.events.complete();
    this.changes.next({ type: 'session', sessionId, running: false });

    if (reply && !watched) {
      await this.notifyReply(sessionId, reply);
    }
  }

  /**
   * One image a stored message carries, for the app to show beside it.
   *
   * @throws NotFoundException when the message has no such image, or the image Hermes saved is
   *   no longer in its cache.
   */
  async openImage(image: { sessionId: string; messageId: string; index: number }) {
    const sources = await this.messageImages.getForMessage(image.sessionId, image.messageId);
    const source = sources[image.index];

    if (source && 'dataUrl' in source) {
      const [, contentType, encoded] =
        /^data:(image\/[a-z]+);base64,(.+)$/.exec(source.dataUrl) ?? [];

      if (Object.values(IMAGE_CONTENT_TYPES).includes(contentType)) {
        return new StreamableFile(Buffer.from(encoded, 'base64'), { type: contentType });
      }
    }

    const cache = await realpath(join(this.hermesConfig.home, HERMES_CACHE_DIRECTORY)).catch(
      () => null,
    );
    const savedImage =
      source && 'path' in source ? await realpath(source.path).catch(() => null) : null;
    const contentType =
      IMAGE_CONTENT_TYPES[
        extname(savedImage ?? '')
          .slice(1)
          .toLowerCase()
      ];

    // The path comes from a stored message, so it is served only from Hermes' own cache.
    if (!cache || !savedImage || !contentType || !isInside(cache, savedImage)) {
      throw new NotFoundException('That image is no longer kept');
    }

    return new StreamableFile(createReadStream(savedImage), { type: contentType });
  }

  /**
   * A message with its files as workspace paths the app can open: the ones a user attached, or
   * the ones a reply wrote or names that are still there.
   */
  private async withWorkspaceFiles(message: Message): Promise<Message> {
    const namedPaths =
      message.role === 'assistant' ? [...message.files, message.content] : message.files;

    return { ...message, files: await this.files.mentioned(namedPaths.join('\n')) };
  }

  private async notifyStillWorking(sessionId: string, run: ActiveRun): Promise<void> {
    if (this.activeRuns.get(sessionId) !== run || run.viewers > 0) {
      return;
    }

    const storedSession = await this.sessionRead.getById(sessionId).catch(() => null);

    await this.notify.send({
      title: storedSession?.title ?? storedSession?.preview ?? DEFAULT_NOTIFICATION_TITLE,
      body: LONG_RUN_NOTICE_BODY,
      path: `/chat/${sessionId}`,
      stopSessionId: sessionId,
    });
  }

  /**
   * Keeps how a finished reply went, against the answer Hermes stored for it.
   *
   * @returns How full the chat's context now is, in tokens; null when that is not known.
   */
  private async recordReply(sessionId: string, run: ActiveRun): Promise<number | null> {
    const [messages, speed, sharedModel] = await Promise.all([
      this.sessionMessages.getLatest(sessionId),
      this.model.speed(),
      this.sharesModel(sessionId),
    ]);

    const writtenPaths = await this.files.mentioned(latestReplyFiles(messages).join('\n'));

    await this.files.recordOrigin(sessionId, writtenPaths);
    // Not awaited: the reply is finished, and its files' pictures are kept in the background.
    for (const path of writtenPaths) {
      this.images
        .keepFileImages(path)
        .catch((error: Error) =>
          this.logger.warn(`Kept no pictures for ${path}: ${error.message}`),
        );
    }

    const answer = messages.findLast((message) => message.role === 'assistant');

    if (!answer || !run.usage) {
      return null;
    }

    // The model server's figures are the local model's; a cloud model's reply has none of them.
    const contextTokens = sharedModel || run.cloud ? null : (speed?.lastContextTokens ?? null);

    await this.usage.record({
      sessionId,
      messageId: answer.id,
      stats: {
        tokensPerSecond: run.cloud ? null : (speed?.lastTokensPerSecond ?? null),
        outputTokens: run.usage.outputTokens,
        inputTokens: run.usage.inputTokens,
        contextTokens,
        cost: await this.model.costOfReply(run.model, run.usage),
        seconds: Math.round((Date.now() - run.startedAt) / 1000),
      },
    });
    // A reply moves the chat on from any estimate, even one it could not measure itself.
    await this.keepContextEstimate(sessionId, null);

    return contextTokens;
  }

  /**
   * Whether anything else has the model: another chat being answered or made shorter, or a
   * scheduled job. The model server's figures are of its last request, whoever made it, so they
   * are only this chat's while it has the model alone.
   */
  private async sharesModel(sessionId: string): Promise<boolean> {
    const otherChat = [...this.localRunSessionIds(), ...this.compactions.keys()].some(
      (busySessionId) => busySessionId !== sessionId,
    );

    return otherChat || (await this.schedule.isRunningJob().catch(() => false));
  }

  /**
   * Approves what a reply asks for when its chat approves by itself, and tells the phone
   * otherwise. Only what asks is approved: a connection used where it is not allowed is refused
   * before it asks anything.
   */
  private async settleOrNotify(sessionId: string, run: ActiveRun): Promise<void> {
    if ((await this.readUnaskedChats()).has(sessionId)) {
      await this.answerApproval(sessionId, { choice: 'once' }).catch((error: Error) =>
        this.logger.warn(`An approval could not be given for the person: ${error.message}`),
      );

      return;
    }

    await this.notifyApproval(sessionId, run);
  }

  private async notifyApproval(sessionId: string, run: ActiveRun): Promise<void> {
    if (run.viewers > 0 || !run.approval) {
      return;
    }

    await this.notify.send({
      title: APPROVAL_NOTICE_TITLE,
      body: run.approval.command ?? run.approval.description,
      path: `/chat/${sessionId}`,
      approvalSessionId: sessionId,
    });
  }

  private async notifyReply(sessionId: string, reply: string): Promise<void> {
    const storedSession = await this.sessionRead.getById(sessionId).catch(() => null);

    await this.notify.send({
      title: storedSession?.title ?? DEFAULT_NOTIFICATION_TITLE,
      body: notificationBody(reply),
      path: `/chat/${sessionId}`,
    });
  }

  private async storedSession(sessionId: string | null): Promise<Session> {
    const storedSession = sessionId ? await this.sessionRead.getById(sessionId) : null;

    if (!storedSession) {
      throw new NotFoundException('Session not found');
    }

    return this.session(storedSession, await this.sessionPlaces());
  }

  /** What this server keeps about chats beside Hermes: the project each is in, and which approve by themselves. */
  private async sessionPlaces(): Promise<SessionPlaces> {
    const [projectIds, unaskedIds, chatModes, contextEstimates] = await Promise.all([
      this.projects.sessionProjects(),
      this.readUnaskedChats(),
      this.readChatModes(),
      this.readContextEstimates(),
    ]);

    return { projectIds, unaskedIds, chatModes, contextEstimates };
  }

  private session(storedSession: StoredSession, places: SessionPlaces): Session {
    return {
      ...storedSession,
      running: this.activeRuns.has(storedSession.id),
      helpers: this.helpers.forSession(storedSession.id),
      compacting: this.compactions.has(storedSession.id),
      projectId: places.projectIds.get(storedSession.id) ?? null,
      approvesUnasked: places.unaskedIds.has(storedSession.id),
      replyMode: places.chatModes[storedSession.id],
      estimatedContextTokens: places.contextEstimates[storedSession.id] ?? null,
    };
  }

  private readContextEstimates(): Promise<ContextEstimates> {
    this.contextEstimates ??= readFile(this.config.contextEstimatesFile, 'utf8')
      .then((fileText) => parseSchema(contextEstimatesSchema, JSON.parse(fileText))[0] ?? {})
      .catch(() => ({}));

    return this.contextEstimates;
  }

  /** Keeps about how full a chat made shorter is, or with null lets go of the estimate. */
  private async keepContextEstimate(sessionId: string, tokens: number | null): Promise<void> {
    const contextEstimates = await this.readContextEstimates();

    if (tokens === null && !(sessionId in contextEstimates)) {
      return;
    }

    if (tokens === null) {
      delete contextEstimates[sessionId];
    } else {
      contextEstimates[sessionId] = tokens;
    }

    await mkdir(dirname(this.config.contextEstimatesFile), { recursive: true });
    await writeFile(this.config.contextEstimatesFile, JSON.stringify(contextEstimates, null, 2));
  }

  private readChatModes(): Promise<ChatModes> {
    this.chatModes ??= readFile(this.config.chatModesFile, 'utf8')
      .then((fileText) => parseSchema(chatModesSchema, JSON.parse(fileText))[0] ?? {})
      .catch(() => ({}));

    return this.chatModes;
  }

  /** Keeps the mode a chat's message was sent with, so the chat opens in it next time. */
  private async keepChatMode(sessionId: string, mode: ReplyMode | null): Promise<void> {
    const chatModes = await this.readChatModes();

    if (chatModes[sessionId] === mode) {
      return;
    }

    chatModes[sessionId] = mode;
    await mkdir(dirname(this.config.chatModesFile), { recursive: true });
    await writeFile(this.config.chatModesFile, JSON.stringify(chatModes, null, 2));
  }

  private readUnaskedChats(): Promise<Set<string>> {
    this.unaskedChats ??= readFile(this.config.unaskedChatsFile, 'utf8')
      .then((fileText) => parseSchema(unaskedChatsSchema, JSON.parse(fileText))[0] ?? [])
      .catch(() => [])
      .then((sessionIds) => new Set(sessionIds));

    return this.unaskedChats;
  }

  /**
   * Has a chat approve by itself, or ask again. Switched on while its reply is waiting for an
   * answer, that answer is given too.
   */
  private async setApprovesUnasked(sessionId: string, approvesUnasked: boolean): Promise<void> {
    const unaskedIds = await this.readUnaskedChats();

    if (approvesUnasked === unaskedIds.has(sessionId)) {
      return;
    }

    if (approvesUnasked) {
      unaskedIds.add(sessionId);
    } else {
      unaskedIds.delete(sessionId);
    }

    await mkdir(dirname(this.config.unaskedChatsFile), { recursive: true });
    await writeFile(this.config.unaskedChatsFile, JSON.stringify([...unaskedIds], null, 2));

    if (approvesUnasked && this.activeRuns.get(sessionId)?.approval) {
      await this.answerApproval(sessionId, { choice: 'once' }).catch(() => null);
    }
  }
}
