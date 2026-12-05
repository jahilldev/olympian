import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { createReadStream } from 'node:fs';
import { realpath } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { FilesService } from '../files/files.service.js';
import { isInside } from '../files/files.utility.js';
import { HermesConfig } from '../hermes/hermes.config.js';
import { EMPTY, Observable, ReplaySubject, Subject, finalize, interval, map, merge } from 'rxjs';
import { NotifyService } from '../notify/notify.service.js';
import { notificationBody } from '../notify/notify.utility.js';
import { locationInstructions, messageContent, messageWithFiles } from './chat.utility.js';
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
  type SessionUpdateInput,
  type SteerInput,
  CHANGE_PING_INTERVAL_MS,
  type ChatChange,
} from './chat.model.js';
import { MessageImagesQuery } from './query/message-images.hermes.js';
import { MessageRewindMutation } from './query/message-rewind.hermes.js';
import { MessageSearchQuery } from './query/message-search.hermes.js';
import { RunApprovalMutation } from './query/run-approval.hermes.js';
import { RunSteerMutation } from './query/run-steer.hermes.js';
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
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  private readonly activeRuns = new Map<string, ActiveRun>();

  private readonly changes = new Subject<ChatChange>();

  constructor(
    private readonly sessionRead: SessionReadQuery,
    private readonly sessionWrite: SessionWriteMutation,
    private readonly sessionDelete: SessionDeleteMutation,
    private readonly sessionMessages: SessionMessagesQuery,
    private readonly sessionChat: SessionChatMutation,
    private readonly runSteer: RunSteerMutation,
    private readonly messageImages: MessageImagesQuery,
    private readonly messageSearch: MessageSearchQuery,
    private readonly messageRewind: MessageRewindMutation,
    private readonly runApproval: RunApprovalMutation,
    private readonly notify: NotifyService,
    private readonly files: FilesService,
    private readonly hermesConfig: HermesConfig,
  ) {}

  async listSessions(): Promise<Session[]> {
    const storedSessions = await this.sessionRead.getRecent();

    return storedSessions.map((storedSession) => this.withRunning(storedSession));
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

    return {
      ...this.withRunning(storedSession),
      messages: await Promise.all(messages.map((message) => this.withWorkspaceFiles(message))),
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

    this.changes.next({ type: 'session', sessionId, running: false });
  }

  /** @throws NotFoundException when Hermes created nothing it could name. */
  async createSession(input: SessionCreateInput): Promise<Session> {
    const sessionId = await this.sessionWrite.create(input.title);

    this.changes.next({ type: 'sessions' });

    return this.storedSession(sessionId);
  }

  async updateSession(sessionId: string, input: SessionUpdateInput): Promise<Session> {
    await this.sessionWrite.update(sessionId, input);
    this.changes.next({ type: 'sessions' });

    return this.storedSession(sessionId);
  }

  /** Copies a session into a new one that can go a different way. */
  async duplicateSession(sessionId: string): Promise<Session> {
    const copyId = await this.sessionWrite.fork(sessionId);

    this.changes.next({ type: 'sessions' });

    return this.storedSession(copyId);
  }

  async deleteSession(sessionId: string): Promise<void> {
    this.stopRun(sessionId);
    await this.sessionDelete.deleteById(sessionId);
    this.changes.next({ type: 'sessions' });
  }

  /**
   * Starts a reply to a message and returns once Hermes has accepted the turn. The reply is read
   * in the background; follow it with `followRun`.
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
      viewers: 0,
      runId: null,
      approval: null,
      longRunNotice: null,
    };

    this.activeRuns.set(sessionId, run);

    try {
      const attachedFiles = (input.files ?? []).map((path) => this.files.agentPath(path));
      const replyEvents = await this.sessionChat.stream(
        sessionId,
        {
          content: messageContent(messageWithFiles(input.message, attachedFiles), input.images),
          model: input.model,
          instructions: input.location ? locationInstructions(input.location) : undefined,
        },
        run.abort.signal,
      );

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
      interval(CHANGE_PING_INTERVAL_MS).pipe(map((): ChatChange => ({ type: 'ping' }))),
    );
  }

  /** Whether any reply is being written, which a restart of Hermes would end. */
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

    await this.runApproval.answer(run.runId, input.choice);
  }

  /** Stops the session's run, if any. Closing the connection is how Hermes is told to stop. */
  stopRun(sessionId: string): void {
    this.activeRuns.get(sessionId)?.abort.abort();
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

        if (event.type === 'approval') {
          run.approval = event;
          void this.notifyApproval(sessionId, run);
        } else if (run.approval) {
          // Hermes says nothing when an approval is answered or times out; the run moving on is the sign.
          run.approval = null;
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

    return this.withRunning(storedSession);
  }

  private withRunning(storedSession: StoredSession): Session {
    return { ...storedSession, running: this.activeRuns.has(storedSession.id) };
  }
}
