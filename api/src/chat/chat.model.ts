import type { ReplaySubject } from 'rxjs';
import type { z } from 'zod';
import type {
  approvalChoiceSchema,
  approvalSchema,
  chatModesSchema,
  contextEstimatesSchema,
  hermesMessageSchema,
  messageNoticeSchema,
  locationSchema,
  compactSchema,
  replyModeSchema,
  rewindSchema,
  runningSchema,
  searchHitSchema,
  hermesSessionSchema,
  messageSchema,
  messageSendSchema,
  sessionCreateSchema,
  sessionUpdateSchema,
  steerSchema,
  toolUseSchema,
  sessionSchema,
} from './chat.schema.js';

export type SessionCreateInput = z.infer<typeof sessionCreateSchema>;

export type ChatModes = z.infer<typeof chatModesSchema>;

export type ContextEstimates = z.infer<typeof contextEstimatesSchema>;

export type SessionUpdateInput = z.infer<typeof sessionUpdateSchema>;

export type SteerInput = z.infer<typeof steerSchema>;

export type RewindInput = z.infer<typeof rewindSchema>;

export type ApprovalInput = z.infer<typeof approvalSchema>;

export type ApprovalChoice = z.infer<typeof approvalChoiceSchema>;

export type Location = z.infer<typeof locationSchema>;

export type SearchHit = z.infer<typeof searchHitSchema>;

export type ToolUse = z.infer<typeof toolUseSchema>;

export type CompactInput = z.infer<typeof compactSchema>;

export type ModelLoad = z.infer<typeof runningSchema>;

export type ReplyMode = z.infer<typeof replyModeSchema>;

export type MessageSendInput = z.infer<typeof messageSendSchema>;

export type Session = z.infer<typeof sessionSchema>;

export type Message = z.infer<typeof messageSchema>;

export type MessageNotice = z.infer<typeof messageNoticeSchema>;

export type HermesMessage = z.infer<typeof hermesMessageSchema>;

export type HermesSession = z.infer<typeof hermesSessionSchema>;

/** One step of a reply in progress, as the PWA receives it. */
export type RunEvent =
  | { type: 'started'; runId: string | null }
  | { type: 'delta'; text: string }
  | { type: 'thinking'; text: string }
  | { type: 'tool'; name: string; status: ToolStatus; preview: string | null }
  | { type: 'note'; text: string }
  | { type: 'approval'; command: string | null; description: string; choices: ApprovalChoice[] }
  | { type: 'approval-settled' }
  | { type: 'completed'; content: string }
  | { type: 'usage'; inputTokens: number; outputTokens: number }
  | { type: 'failed'; message: string }
  | { type: 'done' };

export type ToolStatus = 'started' | 'completed' | 'failed';

/**
 * Something that changed, told to every open copy of the app so none needs a reload: the list of
 * sessions, or one session, whose reply began, ended or was taken back. It says what to read
 * again, never the data itself. `ping` only keeps the connection from idling out.
 */
export type ChatChange =
  | { type: 'sessions' }
  | { type: 'projects' }
  | { type: 'session'; sessionId: string; running: boolean }
  | { type: 'ping' };

/**
 * How long the model may take to summarise a conversation. A full context took over three
 * minutes on this machine, and a busy model server takes longer.
 */
export const COMPACT_TIMEOUT_MS = 15 * 60_000;

/**
 * How full a chat's context is after a reply for it to be made shorter there and then. Hermes
 * does it itself at three quarters, in the middle of a reply, which is then held up for the
 * minutes the summary takes. This is far enough under that for a long reply to fit in between.
 */
export const SELF_COMPACT_SHARE = 0.6;

export const CHANGE_PING_INTERVAL_MS = 25_000;

/**
 * How often, and how many times, a delete is tried again while Hermes still holds the session
 * for a reply that was just stopped: it lets go a moment after the stop, not with it.
 */
export const SESSION_DELETE_RETRY_MS = 500;

export const SESSION_DELETE_ATTEMPTS = 20;

export const SESSION_BUSY_MESSAGE =
  'Its reply is still being stopped. Try deleting the chat again in a moment.';

export interface ServerSentEvent {
  event: string;
  data: string;
}

/** A reply being written. Its events are kept so a phone that reconnects sees it from the start. */
export interface ActiveRun {
  events: ReplaySubject<RunEvent>;
  abort: AbortController;
  /** Whether a cloud model writes the reply, which then takes none of the local model's places. */
  cloud: boolean;
  /** The model the message named to answer it; undefined leaves it to Hermes. */
  model: string | undefined;
  viewers: number;
  /** Hermes' id for the run, known once it starts; steering is addressed to it. */
  runId: string | null;
  /** What the run is waiting to be allowed to do, until it is answered. */
  approval: Extract<RunEvent, { type: 'approval' }> | null;
  startedAt: number;
  /** What the whole reply read and wrote, once Hermes has counted it. */
  usage: Extract<RunEvent, { type: 'usage' }> | null;
  /** Fires once if the run is still going after a while, to tell a phone that is not watching. */
  longRunNotice: NodeJS.Timeout | null;
}

export const SESSION_LIST_LIMIT = 100;

export const MESSAGE_LIST_LIMIT = 500;

/** Hermes stamps this on sessions the API server creates; cron and CLI sessions carry others. */
export const CHAT_SESSION_SOURCE = 'api_server';

export const THINKING_TOOL_NAME = '_thinking';

export const DEFAULT_NOTIFICATION_TITLE = 'Olympian replied';

/** The argument that says most about a tool call, looked for in this order. */
export const TOOL_DETAIL_ARGUMENTS = [
  'query',
  'url',
  'command',
  'path',
  'prompt',
  'goal',
  'action',
  'code',
];

export const TOOL_DETAIL_LENGTH = 140;

/** The line Hermes leaves where an image was attached, and the bracketed caption that follows it. */
export const ATTACHED_IMAGE_PATTERN = /\n*\[Image attached at: ([^\]\n]+)\](?:\n\[[^\]\n]*\])?/g;

/** A note steered into a run, as Hermes stores it: wrapped in markers that explain it to the model. */
/**
 * What Hermes puts before a scheduled job's prompt in the run's session: how a job must reply,
 * then the time of the run. It is Hermes' word to the model, not anything the person wrote.
 */
export const JOB_PREAMBLE_PATTERN =
  /^\[IMPORTANT: You are running as a scheduled cron job\.[\s\S]*?\[CURRENT RUN TIME:[^\]]*\]\s*/;

export const STEER_NOTE_PATTERN =
  /^\[OUT-OF-BAND USER MESSAGE[^\]]*\]\n([\s\S]*?)\n\[\/OUT-OF-BAND USER MESSAGE\]\s*$/;

/** The line this server leaves in a message for each attached workspace file, in the form Hermes uses for images. */
export const ATTACHED_FILE_PATTERN = /\n*\[File attached at: ([^\]\n]+)\]/g;

/** Tools whose argument is a file they write. */
export const FILE_WRITING_TOOLS = ['write_file', 'patch'];

/** A phone that is not watching is told once a reply has been going this long. */
export const LONG_RUN_NOTICE_MS = 2 * 60_000;

export const LONG_RUN_NOTICE_BODY = 'Still working on this.';

export const APPROVAL_NOTICE_TITLE = 'Olympian needs your permission';

export const APPROVAL_FALLBACK_DESCRIPTION = 'Run a command that needs your permission';

/** The choices Hermes may offer for an approval; anything else it sends is dropped. */
export const APPROVAL_CHOICES: ApprovalChoice[] = ['once', 'session', 'always', 'deny'];

/** The markers the search plugin puts around the words that matched. */
export const SNIPPET_MATCH_PATTERN = />>>([\s\S]*?)<<</g;

/**
 * Decimal places a shared location is sent with: about a hundred metres. Coarse enough that a
 * phone at rest sends the same instructions each turn, so the model's cached conversation holds.
 */
export const LOCATION_PRECISION = 3;

/** What one turn sends to Hermes. */
export interface ChatTurn {
  /** Text, or OpenAI content parts when images are attached. */
  content: unknown;
  model?: string;
  /** What Hermes calls the provider the named model is reached through. */
  provider?: string;
  /** Said to the model for this turn only, and not kept in the conversation. */
  instructions?: string;
  /** How hard the model thinks this turn; absent leaves it as Hermes is configured. */
  reasoning?: TurnReasoning;
}

/** Hermes' own shape for one turn's reasoning: an effort it knows, or none at all. */
export type TurnReasoning = { effort: string } | { enabled: false };

/**
 * What each mode asks of the model. A quick reply does not think first, which is where most of
 * a short answer's wait goes; the other two think as hard as the model server allows.
 */
export const REPLY_REASONING: Record<ReplyMode, TurnReasoning> = {
  quick: { enabled: false },
  thorough: { effort: 'high' },
  research: { effort: 'high' },
};

/**
 * What Standard asks of the model. Sent rather than left to Hermes' configured level, which is
 * `high` and so made Standard the same as Thorough: at `high`, Qwen spends much of a reply
 * second-guessing its plan before it acts.
 */
export const STANDARD_REASONING: TurnReasoning = { effort: 'low' };

/** Where a research report is kept in the workspace when its chat belongs to no project. */
export const RESEARCH_DIRECTORY = 'research';

/** An image a stored message carries: a file Hermes saved, or the data it kept inline. */
export type MessageImageSource = { path: string } | { dataUrl: string };

export const IMAGE_CONTENT_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
};

/** Where Hermes keeps what a message attached, beneath its home. */
export const HERMES_CACHE_DIRECTORY = 'cache';

/** An approval a reply is stopped at, as the inbox lists it. */
export interface WaitingApproval {
  sessionId: string;
  /** The command it wants to run, or what it wants to do in words. */
  detail: string;
  choices: ApprovalChoice[];
}

/** The chats that approve by themselves, in the data folder. */
export const UNASKED_CHATS_FILE = 'unasked-chats.json';

/** The mode each chat's last message was sent with, kept in the data folder. */
export const CHAT_MODES_FILE = 'chat-modes.json';

/** About how much of the context each chat made shorter fills, kept in the data folder. */
export const CONTEXT_ESTIMATES_FILE = 'context-estimates.json';

/** What this server keeps about chats beside Hermes: the project each is in, and which approve by themselves. */
export interface SessionPlaces {
  projectIds: Map<string, string>;
  unaskedIds: Set<string>;
  chatModes: ChatModes;
  contextEstimates: ContextEstimates;
}

/** How Hermes marks the message it adds to a chat with the results of the helpers it handed work to. */
export const HELPERS_FINISHED_DISPLAY_KIND = 'async_delegation_complete';

/**
 * What Olympian sends for a chat to act on its helpers' results. Hermes adds the results to a
 * chat run through its API and leaves the next turn to the client, which a person would
 * otherwise have to start by typing. Matched exactly, to show it as a note and not as theirs.
 */
export const HELPERS_CONTINUE_MESSAGE =
  'Your helpers have finished, and their results are in the message above. Act on them as you planned, then tell me in a short reply what is done and what comes next.';

/**
 * When, after a chat's last helper stops, Olympian looks for their results: Hermes adds them a
 * moment after, and only once a reply being written meanwhile has ended.
 */
export const HELPERS_CONTINUE_DELAYS_MS = [3_000, 10_000, 30_000, 60_000, 120_000, 300_000];

/** How recently a chat must have been active to be continued when this server starts. */
export const HELPERS_STARTUP_WINDOW_MS = 24 * 60 * 60 * 1000;

/** How long after this server starts it looks for chats whose helpers' results went unanswered. */
export const HELPERS_STARTUP_DELAY_MS = 30_000;
