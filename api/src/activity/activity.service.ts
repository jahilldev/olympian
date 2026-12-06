import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { ApprovalChoice } from '../chat/chat.model.js';
import { parseSchema } from '../common/schema.utility.js';
import { NotifyService } from '../notify/notify.service.js';
import { ScheduleService } from '../schedule/schedule.service.js';
import { ActivityConfig } from './activity.config.js';
import {
  ACTIVITY_DETAIL_LENGTH,
  ACTIVITY_ERROR_LENGTH,
  COMMAND_ACTION,
  type Activity,
  type ActivityEntry,
  type JobToolInput,
  type ToolUse,
} from './activity.model.js';
import { storedActivitySchema } from './activity.schema.js';
import {
  answeredOutcome,
  blockedToolNotice,
  connectionTool,
  withEntry,
} from './activity.utility.js';

/**
 * A record of what was done outside the sandbox: each use of a connected service, by a chat or
 * by a scheduled task, and each command the assistant had to ask about, with how it was answered. Hermes keeps the messages
 * but not who allowed what, so the record is kept here, in the data folder.
 */
@Injectable()
export class ActivityService {
  private entries: Promise<ActivityEntry[]> | null = null;

  /** The use each chat's reply is in the middle of, by chat: the entry an answer belongs to. */
  private readonly openEntryIds = new Map<string, string>();

  /** The run of each task the phone was last told about, by task: a run that tries again tells it once. */
  private readonly noticedRunIds = new Map<string, string>();

  constructor(
    private readonly config: ActivityConfig,
    private readonly notify: NotifyService,
    private readonly schedule: ScheduleService,
  ) {}

  async read(): Promise<Activity> {
    return { entries: (await this.readEntries()).toReversed() };
  }

  /** Notes a tool a reply used, when a connected service provides it: its start, then its end. */
  async noteTool(sessionId: string, toolUse: ToolUse): Promise<void> {
    const tool = connectionTool(toolUse.name);

    if (!tool) {
      return;
    }

    if (toolUse.status === 'started') {
      const entry = await this.add({
        sessionId,
        jobId: null,
        ...tool,
        detail: toolUse.preview,
        approval: null,
        outcome: 'started',
        error: null,
      });

      this.openEntryIds.set(sessionId, entry.id);

      return;
    }

    const openEntryId = this.openEntryIds.get(sessionId);

    this.openEntryIds.delete(sessionId);

    if (openEntryId) {
      await this.change(openEntryId, (entry) => ({
        outcome: entry.outcome === 'denied' ? 'denied' : toolUse.status,
      }));
    }
  }

  /**
   * Notes a service's tool that was refused before it ran, with why: its connection is not
   * allowed where it was reached for. Hermes tells a reply's followers nothing of a tool that
   * never started, so this is the only record of the attempt.
   */
  async noteRefused(sessionId: string | null, toolName: string, reason: string): Promise<void> {
    const tool = connectionTool(toolName);

    if (!tool) {
      return;
    }

    await this.add({
      sessionId,
      jobId: null,
      ...tool,
      detail: null,
      approval: null,
      outcome: 'denied',
      error: reason.slice(0, ACTIVITY_ERROR_LENGTH),
    });
  }

  /**
   * Notes a connected service's tool a scheduled task used. A task runs inside Hermes, where
   * this server sees nothing, so the plugin reports each one once it has returned. One that
   * failed is told to the phone, once for a run: nobody is there to see a task be refused, and a
   * service that asks first refuses every change a task tries.
   */
  async noteJobTool(input: JobToolInput): Promise<void> {
    const tool = connectionTool(input.toolName);

    if (!tool) {
      return;
    }

    await this.add({
      sessionId: null,
      jobId: input.jobId,
      ...tool,
      detail: input.detail,
      approval: null,
      outcome: input.failed ? 'failed' : 'completed',
      error: input.error?.slice(0, ACTIVITY_ERROR_LENGTH) ?? null,
    });

    if (!input.failed || this.noticedRunIds.get(input.jobId) === input.runId) {
      return;
    }

    this.noticedRunIds.set(input.jobId, input.runId);

    const jobs = await this.schedule.listJobs().catch(() => []);

    await this.notify.send({
      ...blockedToolNotice(
        { ...tool, error: input.error },
        jobs.find((job) => job.id === input.jobId)?.name ?? null,
      ),
      path: '/settings/activity',
    });
  }

  /**
   * Notes how an approval was answered. The answer belongs to the service's tool the reply is
   * in the middle of; when there is none it was a command that asked, which is listed by itself.
   */
  async noteAnswer(
    sessionId: string,
    asked: { command: string | null; description: string },
    choice: ApprovalChoice,
  ): Promise<void> {
    const openEntryId = this.openEntryIds.get(sessionId);

    if (openEntryId) {
      await this.change(openEntryId, (entry) => ({
        approval: choice,
        outcome: answeredOutcome(choice, entry.outcome),
      }));

      return;
    }

    await this.add({
      sessionId,
      jobId: null,
      service: null,
      action: COMMAND_ACTION,
      detail: asked.command ?? asked.description,
      approval: choice,
      outcome: answeredOutcome(choice, 'completed'),
      error: null,
    });
  }

  private async add(entry: Omit<ActivityEntry, 'id' | 'at'>): Promise<ActivityEntry> {
    const added: ActivityEntry = {
      ...entry,
      detail: entry.detail?.slice(0, ACTIVITY_DETAIL_LENGTH) ?? null,
      id: randomBytes(6).toString('hex'),
      at: new Date().toISOString(),
    };

    await this.writeEntries(withEntry(await this.readEntries(), added));

    return added;
  }

  private async change(
    entryId: string,
    changes: (entry: ActivityEntry) => Partial<ActivityEntry>,
  ): Promise<void> {
    await this.writeEntries(
      (await this.readEntries()).map((entry) =>
        entry.id === entryId ? { ...entry, ...changes(entry) } : entry,
      ),
    );
  }

  /** Read from the file once, then held: this server is the only writer. */
  private readEntries(): Promise<ActivityEntry[]> {
    this.entries ??= readFile(this.config.activityFile, 'utf8')
      .then((fileText) => parseSchema(storedActivitySchema, JSON.parse(fileText))[0] ?? [])
      .catch(() => []);

    return this.entries;
  }

  private async writeEntries(entries: ActivityEntry[]): Promise<void> {
    this.entries = Promise.resolve(entries);
    await mkdir(dirname(this.config.activityFile), { recursive: true });
    await writeFile(this.config.activityFile, JSON.stringify(entries, null, 2), 'utf8');
  }
}
