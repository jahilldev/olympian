import { Injectable, Logger } from '@nestjs/common';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { sendNotification } from 'web-push';
import { parseSchema } from '../common/schema.utility.js';
import { NotifyConfig } from './notify.config.js';
import {
  GONE_STATUSES,
  type PushNotification,
  type PushSubscriptionInput,
} from './notify.model.js';
import { storedSubscriptionsSchema } from './notify.schema.js';

/** Web Push to the devices that asked for it. Subscriptions live in one JSON file. */
@Injectable()
export class NotifyService {
  private readonly logger = new Logger(NotifyService.name);

  constructor(private readonly config: NotifyConfig) {}

  /** The key a browser subscribes with, or null when push is not configured. */
  publicKey(): string | null {
    return this.isConfigured() ? this.config.publicKey : null;
  }

  async subscribe(subscription: PushSubscriptionInput): Promise<void> {
    const subscriptions = await this.readSubscriptions();
    const others = subscriptions.filter((stored) => stored.endpoint !== subscription.endpoint);

    await this.writeSubscriptions([...others, subscription]);
  }

  async unsubscribe(endpoint: string): Promise<void> {
    const subscriptions = await this.readSubscriptions();

    await this.writeSubscriptions(subscriptions.filter((stored) => stored.endpoint !== endpoint));
  }

  /**
   * Sends a notification to every subscribed device. Never throws: a notification is a courtesy,
   * and the run or job it reports has already finished.
   */
  async send(notification: PushNotification): Promise<void> {
    if (!this.isConfigured()) {
      return;
    }

    const subscriptions = await this.readSubscriptions();
    const goneEndpoints: string[] = [];

    await Promise.all(
      subscriptions.map(async (subscription) => {
        try {
          await sendNotification(subscription, JSON.stringify(notification), {
            vapidDetails: {
              subject: this.config.subject,
              publicKey: this.config.publicKey,
              privateKey: this.config.privateKey,
            },
          });
        } catch (error) {
          const statusCode = (error as { statusCode?: number }).statusCode ?? 0;

          if (GONE_STATUSES.includes(statusCode)) {
            goneEndpoints.push(subscription.endpoint);
          } else {
            this.logger.warn(`Push failed (${statusCode}): ${(error as Error).message}`);
          }
        }
      }),
    );

    if (goneEndpoints.length > 0) {
      await this.writeSubscriptions(
        subscriptions.filter((stored) => !goneEndpoints.includes(stored.endpoint)),
      );
    }
  }

  private isConfigured(): boolean {
    return Boolean(this.config.publicKey && this.config.privateKey);
  }

  private async readSubscriptions(): Promise<PushSubscriptionInput[]> {
    const fileText = await readFile(this.config.subscriptionsFile, 'utf8').catch(() => '[]');
    const [subscriptions] = parseSchema(storedSubscriptionsSchema, JSON.parse(fileText));

    return subscriptions ?? [];
  }

  private async writeSubscriptions(subscriptions: PushSubscriptionInput[]): Promise<void> {
    await mkdir(dirname(this.config.subscriptionsFile), { recursive: true });
    await writeFile(this.config.subscriptionsFile, JSON.stringify(subscriptions, null, 2));
  }
}
