import { Injectable } from '@nestjs/common';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseSchema } from '../common/schema.utility.js';
import { UsageConfig } from './usage.config.js';
import type { ReplyStats, StoredStats } from './usage.model.js';
import { storedStatsSchema } from './usage.schema.js';
import { sessionCosts } from './usage.utility.js';

/**
 * How each reply went: how fast it was written, how many tokens it took and how long. Hermes
 * keeps totals for a session but nothing for one reply, so these are kept here, by the id of
 * the reply's answer.
 */
@Injectable()
export class UsageService {
  private stats: Promise<StoredStats> | null = null;

  constructor(private readonly config: UsageConfig) {}

  /** The figures of a session's replies, by the id of each answer. */
  async forSession(sessionId: string): Promise<Record<string, ReplyStats>> {
    const stats = await this.read();

    return stats[sessionId] ?? {};
  }

  /**
   * What cloud models charged for each chat's replies, by chat. A chat that was only ever
   * answered by a local model is absent: nothing was charged for it.
   */
  async sessionCosts(): Promise<Record<string, number>> {
    return sessionCosts(await this.read());
  }

  async record(reply: { sessionId: string; messageId: string; stats: ReplyStats }): Promise<void> {
    const stats = await this.read();

    stats[reply.sessionId] = { ...stats[reply.sessionId], [reply.messageId]: reply.stats };
    await this.write(stats);
  }

  /**
   * Drops a session's figures: when it is deleted, and when it is taken back to an earlier
   * message, which gives every message that is kept a new id.
   */
  async forget(sessionId: string): Promise<void> {
    const stats = await this.read();

    if (sessionId in stats) {
      delete stats[sessionId];
      await this.write(stats);
    }
  }

  /** Read from the file once, then held: this server is the only writer. */
  private read(): Promise<StoredStats> {
    this.stats ??= readFile(this.config.statsFile, 'utf8')
      .then((fileText) => parseSchema(storedStatsSchema, JSON.parse(fileText))[0] ?? {})
      .catch(() => ({}));

    return this.stats;
  }

  private async write(stats: StoredStats): Promise<void> {
    await mkdir(dirname(this.config.statsFile), { recursive: true });
    await writeFile(this.config.statsFile, JSON.stringify(stats), 'utf8');
  }
}
