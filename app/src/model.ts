import type { components } from './schema';

export type Session = components['schemas']['SessionDto'];

export type SessionDetail = components['schemas']['SessionDetailDto'];

export type Message = SessionDetail['messages'][number];

export type Job = components['schemas']['JobDto'];

export type JobRun = components['schemas']['JobRunDto'];

export type JobInput = components['schemas']['JobCreateDto'];

/** One step of a reply in progress, as the server relays it. */
export type RunEvent =
  | { type: 'started' }
  | { type: 'delta'; text: string }
  | { type: 'thinking'; text: string }
  | { type: 'tool'; name: string; status: StepStatus; preview: string | null }
  | { type: 'note'; text: string }
  | { type: 'completed'; content: string }
  | { type: 'failed'; message: string }
  | { type: 'done' };

export type StepStatus = 'started' | 'completed' | 'failed';

export interface Step {
  name: string;
  status: StepStatus;
  preview: string | null;
}

/** The reply being written: everything the run has said and done so far. */
export interface Draft {
  text: string;
  thinking: string;
  steps: Step[];
  failure: string | null;
}

export type Theme = 'light' | 'dark';

export type PushState = 'unsupported' | 'unavailable' | 'blocked' | 'off' | 'on';

/** Also read by the script in index.html, which applies the theme before first paint. */
export const THEME_STORAGE_KEY = 'achilles:theme';

/** The browser chrome around the app, matching each theme's canvas. */
export const THEME_CHROME_COLOURS: Record<Theme, string> = { light: '#faf8f5', dark: '#0f0d0b' };

export const EMPTY_DRAFT: Draft = { text: '', thinking: '', steps: [], failure: null };

/** How long to wait before following a run again after the connection drops mid-reply. */
export const RUN_RETRY_DELAY_MS = 1500;

export const HEALTH_POLL_INTERVAL_MS = 30_000;

export const JOBS_POLL_INTERVAL_MS = 30_000;

/** What each Hermes tool is doing, in words. A tool not listed shows under its own name. */
export const TOOL_LABELS: Record<string, string> = {
  web_search: 'Searching the web',
  web_fetch: 'Reading a page',
  web_extract: 'Reading a page',
  terminal: 'Running a command',
  execute_code: 'Running a script',
  read_file: 'Reading a file',
  write_file: 'Writing a file',
  patch: 'Editing a file',
  search_files: 'Searching files',
  memory: 'Remembering',
  session_search: 'Looking through past chats',
  cronjob: 'Updating the schedule',
  delegate_task: 'Delegating',
  vision_analyze: 'Looking at an image',
  todo: 'Planning',
};

export const BROWSER_TOOL_PREFIX = 'browser_';

export const BROWSER_TOOL_LABEL = 'Using the browser';

export const SCHEDULE_EXAMPLES = [
  'every day 8am',
  'every monday 9am',
  'every 2h',
  '30m',
  '0 18 * * 1-5',
];

export const STARTER_PROMPTS = [
  "What are today's top technology headlines?",
  'Find three well-reviewed restaurants near me for Friday',
  'Remind me every weekday at 8am to check the calendar',
  'Write a script that renames my photos by date',
];
