import { z } from 'zod';

export const pushSubscriptionSchema = z.object({
  endpoint: z.url(),
  keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
});

export const pushUnsubscribeSchema = z.object({ endpoint: z.url() });

export const pushKeySchema = z.object({
  publicKey: z
    .string()
    .nullable()
    .describe('Null when the server has no VAPID keys, so push is off'),
});

export const storedSubscriptionsSchema = z.array(pushSubscriptionSchema);
