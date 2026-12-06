import type { z } from 'zod';
import type { pushSubscriptionSchema } from './notify.schema.js';

export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;

export interface PushNotification {
  title: string;
  body: string;
  /** The in-app path the notification opens. */
  path: string;
  /** Set while a reply is still being written: the notification then offers to stop it. */
  stopSessionId?: string;
  /** Set when a reply waits to be allowed something: the notification then offers to allow or deny it. */
  approvalSessionId?: string;
  /** Set when a flow waits for a go-ahead: the notification then offers to give it or skip it. */
  handover?: { flowId: string; runId: string; targetFlowId: string };
}

export const SUBSCRIPTIONS_FILE = 'push-subscriptions.json';

export const DEFAULT_VAPID_SUBJECT = 'mailto:olympian@localhost';

export const NOTIFICATION_BODY_LENGTH = 160;

/** A push service answers one of these once the browser has dropped the subscription. */
export const GONE_STATUSES = [404, 410];
