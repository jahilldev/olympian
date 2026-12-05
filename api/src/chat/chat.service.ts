import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { EMPTY, Observable, ReplaySubject, finalize } from 'rxjs';
import { NotifyService } from '../notify/notify.service.js';
import { notificationBody } from '../notify/notify.utility.js';
import { messageContent } from './chat.utility.js';
import {
  DEFAULT_NOTIFICATION_TITLE,
  type ActiveRun,
  type MessageSendInput,
  type RunEvent,
  type Session,
  type SessionCreateInput,
  type SessionUpdateInput,
  type SteerInput,
} from './chat.model.js';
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

  constructor(
    private readonly sessionRead: SessionReadQuery,
    private readonly sessionWrite: SessionWriteMutation,
    private readonly sessionDelete: SessionDeleteMutation,
    private readonly sessionMessages: SessionMessagesQuery,
    private readonly sessionChat: SessionChatMutation,
    private readonly runSteer: RunSteerMutation,
    private readonly notify: NotifyService,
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

    return { ...this.withRunning(storedSession), messages };
  }

  /** @throws NotFoundException when Hermes created nothing it could name. */
  async createSession(input: SessionCreateInput): Promise<Session> {
    const sessionId = await this.sessionWrite.create(input.title);

    return this.storedSession(sessionId);
  }

  async updateSession(sessionId: string, input: SessionUpdateInput): Promise<Session> {
    await this.sessionWrite.update(sessionId, input);

    return this.storedSession(sessionId);
  }

  /** Copies a session into a new one that can go a different way. */
  async duplicateSession(sessionId: string): Promise<Session> {
    return this.storedSession(await this.sessionWrite.fork(sessionId));
  }

  async deleteSession(sessionId: string): Promise<void> {
    this.stopRun(sessionId);
    await this.sessionDelete.deleteById(sessionId);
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
    };

    this.activeRuns.set(sessionId, run);

    try {
      const replyEvents = await this.sessionChat.stream(
        sessionId,
        messageContent(input.message, input.images),
        run.abort.signal,
      );

      void this.relayRun({ sessionId, run, replyEvents });
    } catch (error) {
      this.activeRuns.delete(sessionId);
      throw error;
    }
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

    const watched = run.viewers > 0;

    run.events.next({ type: 'done' });
    run.events.complete();

    if (reply && !watched) {
      await this.notifyReply(sessionId, reply);
    }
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
