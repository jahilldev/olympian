import type { ReplaySubject } from 'rxjs';
import type { z } from 'zod';
import type {
  hermesMessageSchema,
  hermesSessionSchema,
  messageSchema,
  messageSendSchema,
  sessionCreateSchema,
  sessionRenameSchema,
  sessionSchema,
} from './chat.schema.js';

export type SessionCreateInput = z.infer<typeof sessionCreateSchema>;

export type SessionRenameInput = z.infer<typeof sessionRenameSchema>;

export type MessageSendInput = z.infer<typeof messageSendSchema>;

export type Session = z.infer<typeof sessionSchema>;

export type Message = z.infer<typeof messageSchema>;

export type HermesMessage = z.infer<typeof hermesMessageSchema>;

export type HermesSession = z.infer<typeof hermesSessionSchema>;

/** One step of a reply in progress, as the PWA receives it. */
export type RunEvent =
  | { type: 'started' }
  | { type: 'delta'; text: string }
  | { type: 'thinking'; text: string }
  | { type: 'tool'; name: string; status: ToolStatus; preview: string | null }
  | { type: 'note'; text: string }
  | { type: 'completed'; content: string }
  | { type: 'failed'; message: string }
  | { type: 'done' };

export type ToolStatus = 'started' | 'completed' | 'failed';

export interface ServerSentEvent {
  event: string;
  data: string;
}

/** A reply being written. Its events are kept so a phone that reconnects sees it from the start. */
export interface ActiveRun {
  events: ReplaySubject<RunEvent>;
  abort: AbortController;
  viewers: number;
}

export const SESSION_LIST_LIMIT = 100;

export const MESSAGE_LIST_LIMIT = 500;

/** Hermes stamps this on sessions the API server creates; cron and CLI sessions carry others. */
export const CHAT_SESSION_SOURCE = 'api_server';

export const THINKING_TOOL_NAME = '_thinking';

export const DEFAULT_NOTIFICATION_TITLE = 'Achilles replied';
