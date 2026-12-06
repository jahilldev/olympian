import type { z } from 'zod';
import type { inboxItemSchema, inboxSchema } from './inbox.schema.js';

export type Inbox = z.infer<typeof inboxSchema>;

export type InboxItem = z.infer<typeof inboxItemSchema>;

/** How much of a result or an error an item shows. */
export const INBOX_DETAIL_LENGTH = 280;
