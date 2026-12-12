import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { type Observable, Subject } from 'rxjs';
import {
  HELPERS_CHECK_INTERVAL_MS,
  type Helper,
  type HelperStartedInput,
  type HelperStoppedInput,
  type RunningHelper,
} from './helpers.model.js';
import { ActiveDelegationsQuery } from './query/active-delegations.hermes.js';

/**
 * The helpers a chat has handed work to. Hermes runs them in the background once the chat's turn
 * has ended, and its API says nothing of them, so the Olympian plugin says here as each starts
 * and stops. Kept in memory: a helper outlives no restart of the gateway, and the gateway is
 * asked while any are shown whether it still runs one.
 */
@Injectable()
export class HelpersService implements OnModuleDestroy {
  private readonly running = new Map<string, RunningHelper>();

  private readonly changes = new Subject<void>();

  private readonly finished = new Subject<string>();

  private check: NodeJS.Timeout | null = null;

  constructor(private readonly activeDelegations: ActiveDelegationsQuery) {}

  start(input: HelperStartedInput): void {
    const sessionId = this.running.get(input.parentSessionId)?.sessionId ?? input.parentSessionId;

    this.running.set(input.childSessionId, {
      sessionId,
      goal: input.goal,
      startedAt: new Date().toISOString(),
    });
    this.changes.next();
    this.checkWhileRunning();
  }

  stop(input: HelperStoppedInput): void {
    const stopped = this.running.get(input.childSessionId);

    if (!stopped) {
      return;
    }

    this.running.delete(input.childSessionId);
    this.changes.next();

    if (this.forSession(stopped.sessionId).length === 0) {
      this.finished.next(stopped.sessionId);
    }
  }

  /** The helpers at work for a chat, the first started first. */
  forSession(sessionId: string): Helper[] {
    return [...this.running.values()]
      .filter((helper) => helper.sessionId === sessionId)
      .map(({ goal, startedAt }) => ({ goal, startedAt }));
  }

  /** Names each chat whose last helper at work has stopped. */
  followFinished(): Observable<string> {
    return this.finished;
  }

  /** Fires whenever a helper starts or stops. */
  followChanges(): Observable<void> {
    return this.changes;
  }

  onModuleDestroy(): void {
    this.stopChecking();
  }

  private checkWhileRunning(): void {
    this.check ??= setInterval(() => void this.forgetLostHelpers(), HELPERS_CHECK_INTERVAL_MS);
  }

  private async forgetLostHelpers(): Promise<void> {
    if (this.running.size === 0) {
      this.stopChecking();

      return;
    }

    if ((await this.activeDelegations.count()) === 0) {
      const sessionIds = new Set([...this.running.values()].map((helper) => helper.sessionId));

      this.running.clear();
      sessionIds.forEach((sessionId) => this.finished.next(sessionId));
      this.changes.next();
      this.stopChecking();
    }
  }

  private stopChecking(): void {
    if (this.check) {
      clearInterval(this.check);
      this.check = null;
    }
  }
}
