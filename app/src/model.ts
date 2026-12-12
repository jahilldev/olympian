import type { components } from './schema';
import type { IconName } from './components/Icon/paths';

export type Session = components['schemas']['SessionDto'];

export type SessionDetail = components['schemas']['SessionDetailDto'];

export type Message = SessionDetail['messages'][number];

export type ToolUse = Message['tools'][number];

export type ReplyStats = NonNullable<Message['stats']>;

/**
 * A conversation as it is read: what the user sent, then one reply. A reply is every message the
 * assistant wrote before the user spoke again; the last is the answer and the rest is its work.
 */
export type Turn =
  | { kind: 'user'; message: Message }
  | {
      kind: 'reply';
      /** The answer: the message that is copied, read aloud and written again. */
      answer: Message;
      work: WorkEntry[];
      files: string[];
      /** Every message folded into the reply, so a link to any of them lands here. */
      messageIds: string[];
    };

export type SessionChanges = components['schemas']['SessionUpdateDto'];

export type Project = components['schemas']['ProjectDto'];

export type ProjectDetail = components['schemas']['ProjectDetailDto'];

export type ProjectChanges = components['schemas']['ProjectUpdateDto'];

export type FileListing = components['schemas']['FileListingDto'];

export type FileEntry = FileListing['entries'][number];

export type Memory = components['schemas']['MemoryDto'];

export type MemoryStoreName = keyof Memory;

export type MemoryStore = Memory[MemoryStoreName];

export type ModelOverview = components['schemas']['ModelOverviewDto'];

export type SearchHit = components['schemas']['SearchHitDto'];

export type System = components['schemas']['SystemDto'];

export type Problem = System['problems'][number];

export type Load = components['schemas']['LoadDto'];

export type Character = components['schemas']['CharacterDto'];

export type ActivityEntry = components['schemas']['ActivityDto']['entries'][number];

export type InboxItem = components['schemas']['InboxDto']['items'][number];

/** How often the inbox is read again, for what no announcement tells of: a flow that failed. */
export const INBOX_POLL_MS = 20_000;

export type Connection = components['schemas']['ConnectionDto'];

export type ConnectionInput = components['schemas']['ConnectionCreateDto'];

export type ConnectionChange = components['schemas']['ConnectionUpdateDto'];

export type ConnectionSuggestion = components['schemas']['ConnectionSuggestionDto'];

/** A connected service as the page draws it: the accounts signed in to it, each its own connection. */
export interface ConnectionService {
  name: string;
  url: string;
  accounts: Connection[];
}

/** Another account of a connected service, as its form hands it over. */
export interface NewAccount {
  account: string;
  token: string | null;
  /** A sign-in client of this account's own; null to sign in with the service's first. */
  client: { id: string; secret: string } | null;
}

/** A new connection is used nowhere until the person says where. */
export const USED_NOWHERE: Connection['usedIn'] = {
  everywhere: false,
  general: false,
  projectIds: [],
};

/** The longest name the server takes for a connection. */
export const CONNECTION_NAME_LENGTH = 31;

export type SignIn = components['schemas']['SignInDto'];

export type SignInInput = components['schemas']['SignInStartDto'];

/** How often a sign-in under way is asked whether the service has allowed it. */
export const SIGN_IN_POLL_MS = 2000;

/** How many suggested services are shown before any are searched for. */
export const SUGGESTIONS_SHOWN = 6;

/** Which of listening and speaking the model server does; the phone's own speech does the rest. */
export type Voice = components['schemas']['VoiceDto'];

export type ApprovalChoice = components['schemas']['ApprovalDto']['choice'];

export type Location = NonNullable<components['schemas']['MessageSendDto']['location']>;

/** What a reply is waiting to be allowed to do. */
export interface ApprovalRequest {
  command: string | null;
  description: string;
  choices: ApprovalChoice[];
}

/** A user message taken back into the composer to be changed and sent again. */
export interface MessageEdit {
  messageId: string;
  text: string;
  /** The images it carried, as data URLs. */
  images: string[];
  files: string[];
}

/** What the composer hands over to be sent. */
export interface Outgoing {
  text: string;
  /** Images as data URLs, shown to the model itself. */
  images: string[];
  /** Workspace paths of files already uploaded. */
  files: string[];
  /** How much work the reply is worth; null is the usual amount. */
  mode: ReplyMode | null;
}

/** How full the model's context is in one chat, and whether the chat can be made shorter now. */
export interface ContextUse {
  /** Null while nothing has been measured or estimated: a new chat, or one just made shorter. */
  usedTokens: number | null;
  limitTokens: number;
  /** From 0 to 1; null with `usedTokens`. */
  share: number | null;
  /** Whether `usedTokens` is the server's estimate after the chat was made shorter, not a measure. */
  estimated: boolean;
  compacting: boolean;
  compactable: boolean;
}

export type ContextLevel = 'roomy' | 'filling' | 'full';

export const CONTEXT_FILLING_SHARE = 0.5;

/** Hermes shortens a chat by itself a little past this, in the middle of a reply. */
export const CONTEXT_FULL_SHARE = 0.75;

/** In the ring's own 24-unit box. */
export const CONTEXT_RING_RADIUS = 9;

export type ReplyMode = NonNullable<components['schemas']['MessageSendDto']['mode']>;

/** A choice the composer offers for how a message is answered. */
export interface ReplyModeChoice {
  mode: ReplyMode | null;
  label: string;
  hint: string;
  icon: IconName;
}

export const REPLY_MODE_CHOICES: ReplyModeChoice[] = [
  { mode: null, label: 'Standard', hint: 'Thinks briefly before answering', icon: 'chat' },
  {
    mode: 'quick',
    label: 'Quick',
    hint: 'Answers straight away, without thinking first',
    icon: 'bolt',
  },
  {
    mode: 'thorough',
    label: 'Thorough',
    hint: 'Thinks it through before answering',
    icon: 'thought',
  },
  {
    mode: 'research',
    label: 'Research',
    hint: 'Reads the sources and writes a report to keep',
    icon: 'search',
  },
];

/** What another app shared into this one: the message to start and the files that came with it. */
export interface SharedOpening {
  text: string;
  files: string[];
}

/** One day's token use, for the usage chart. */
export interface DayUsage {
  /** The day as YYYY-MM-DD in the reader's timezone. */
  day: string;
  tokens: number;
}

export type Skill = components['schemas']['SkillDto'];

export type Job = components['schemas']['JobDto'];

export type JobRun = components['schemas']['JobRunDto'];

export type JobInput = components['schemas']['JobCreateDto'];

export type WatchInput = components['schemas']['WatchCreateDto'];

export type CloudModel = components['schemas']['CloudModelDto'];

/** The models there are to choose from, and what choosing one does. */
export interface ModelChoice {
  /** Null while the model server is being asked. */
  overview: ModelOverview | null;
  activeModel: string | null;
  onChoose: (modelId: string) => void;
}

export type Flow = components['schemas']['FlowDto'];

export type FlowInput = components['schemas']['FlowCreateDto'];

export type FlowChanges = components['schemas']['FlowUpdateDto'];

export type FlowTrigger = FlowInput['trigger'];

export type FlowTriggerType = FlowTrigger['type'];

export type FlowStep = FlowInput['steps'][number];

export type FlowEnding = FlowInput['endings'][number];

export type FlowRun = components['schemas']['FlowRunDto'];

export type FlowRunStep = FlowRun['steps'][number];

/** An ending that hands the result to another flow. */
export type FlowHandoverEnding = Extract<FlowEnding, { type: 'flow' }>;

/** An ending that is either chosen or not, with nothing more to say about it. */
export type FlowResultEnding = Exclude<FlowEnding['type'], 'flow'>;

/** How handing a run's result to another flow went. */
export type FlowHandover = FlowRun['handovers'][number];

/** How a flow or one of its steps stands, for the mark beside it. */
export type FlowStanding = 'idle' | 'waiting' | 'running' | 'asking' | 'done' | 'failed';

/** A flow's latest activity in a line, with the standing that colours it. */
export interface FlowActivity {
  standing: FlowStanding;
  line: string;
}

/** Which way a step moves in the flow. */
export type StepMove = 'earlier' | 'later';

/** One step of a reply in progress, as the server relays it. */
export type RunEvent =
  | { type: 'started'; runId: string | null }
  | { type: 'delta'; text: string }
  | { type: 'thinking'; text: string }
  | { type: 'tool'; name: string; status: StepStatus; preview: string | null }
  | { type: 'note'; text: string }
  | { type: 'usage'; inputTokens: number; outputTokens: number }
  | ({ type: 'approval' } & ApprovalRequest)
  | { type: 'approval-settled' }
  | { type: 'completed'; content: string }
  | { type: 'failed'; message: string }
  | { type: 'done' };

export type StepStatus = 'started' | 'completed' | 'failed';

/**
 * Something that changed on the server, perhaps from another device: the list of chats, or one
 * chat, whose reply began, ended or was taken back. It says what to read again.
 */
export type ChatChange =
  | { type: 'sessions' }
  | { type: 'projects' }
  | { type: 'session'; sessionId: string; running: boolean }
  | { type: 'ping' };

export const CHAT_CHANGES_URL = '/api/chat/sessions/changes';

/** One thing that went into a reply, in the order it happened: a thought, a tool, or words written on the way. */
export type WorkEntry =
  | { kind: 'thinking'; text: string }
  | { kind: 'text'; text: string }
  | { kind: 'tool'; name: string; status: StepStatus; detail: string | null };

/** Work as it is laid out: words on their own, and the thoughts and tools between them as one list. */
export type WorkBlock =
  { kind: 'text'; text: string } | { kind: 'steps'; steps: Exclude<WorkEntry, { kind: 'text' }>[] };

/** The reply being written: everything the run has thought, said and done so far, in order. */
export interface Draft {
  entries: WorkEntry[];
  failure: string | null;
  /** What the run is waiting to be allowed to do, until it is answered. */
  approval: ApprovalRequest | null;
}

/** What a workspace file can be shown as without leaving the app. */
export type PreviewKind = 'markdown' | 'text' | 'table' | 'image' | 'pdf' | 'none';

export type FilePreview =
  | { kind: 'markdown' | 'text' | 'table'; text: string }
  | { kind: 'image' | 'pdf'; url: string }
  | { kind: 'none' };

/** Where a file browser can go: into a folder, or to one file. */
export type BrowseTarget = { folder: string } | { file: string };

/** The page a file browser is on, and the workspace folder it does not go above. */
export interface BrowsePlace {
  pagePath: string;
  rootPath: string;
}

export type ProjectTab =
  'chats' | 'flows' | 'schedule' | 'files' | 'notes' | 'instructions' | 'settings';

/** A project's pages. A phone has no room for them all in a row, so some are kept behind a menu there. */
export const PROJECT_TABS: { tab: ProjectTab; label: string; inPhoneMenu: boolean }[] = [
  { tab: 'chats', label: 'Chats', inPhoneMenu: false },
  { tab: 'flows', label: 'Flows', inPhoneMenu: false },
  { tab: 'schedule', label: 'Schedule', inPhoneMenu: false },
  { tab: 'files', label: 'Files', inPhoneMenu: false },
  { tab: 'notes', label: 'Notes', inPhoneMenu: true },
  { tab: 'instructions', label: 'Instructions', inPhoneMenu: true },
  { tab: 'settings', label: 'Settings', inPhoneMenu: true },
];

export const PROJECT_NAME_MAX_LENGTH = 60;

export const PROJECT_INSTRUCTIONS_MAX_LENGTH = 8000;

/** The part of the browser's speech recognition the dictation hook uses. */
export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export type Theme = 'light' | 'dark';

export type PushState = 'unsupported' | 'unavailable' | 'blocked' | 'off' | 'on';

/** Also read by the script in index.html, which applies the theme before first paint. */
export const THEME_STORAGE_KEY = 'olympian:theme';

/** The browser chrome around the app, matching each theme's canvas. */
export const THEME_CHROME_COLOURS: Record<Theme, string> = { light: '#faf8f5', dark: '#0f0d0b' };

export const EMPTY_DRAFT: Draft = {
  entries: [],
  failure: null,
  approval: null,
};

/**
 * How often a reply being written is redrawn. The model writes fifty or more pieces a second
 * and each redraw parses the whole reply so far, so drawing every piece makes a long reply
 * stutter; several a frame-and-a-bit apart read as smooth.
 */
export const DRAFT_REDRAW_INTERVAL_MS = 80;

/**
 * How long a reply's words or thought may stand still before it is said to be working on what
 * comes next. A tool's request is written by the model in full before it is shown, so a long
 * one, such as a file's whole contents, is a minute of work with nothing arriving.
 */
export const DRAFT_STALL_MS = 2500;

/** What a sent message waits on while its chat's earlier turns are being summarised. */
export const MAKING_ROOM_LABEL = 'Making room in this chat';

/** The tallest the message box grows before it scrolls. */
export const COMPOSER_MAX_HEIGHT_PX = 200;

/** From here up a response is the server or the proxy failing, not an answer about the thing asked for. */
export const SERVER_ERROR_STATUS = 500;

/** How long to wait before following a run again after the connection drops mid-reply. */
export const RUN_RETRY_DELAY_MS = 1500;
/**
 * How long a reply followed again is rebuilt out of sight before it is shown however far it has
 * got: long enough for the server's replay to arrive, short enough not to hide a new run.
 */
export const REPLAY_CATCH_UP_MS = 1000;

export const HEALTH_POLL_INTERVAL_MS = 30_000;

export const JOBS_POLL_INTERVAL_MS = 30_000;

/** How often the jobs are read while one is running or has just been asked to run. */
export const JOBS_ACTIVE_POLL_INTERVAL_MS = 4_000;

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

/** The picture that stands for each Hermes tool. A tool not listed shows the general one. */
export const TOOL_ICONS: Record<string, IconName> = {
  web_search: 'search',
  web_fetch: 'globe',
  web_extract: 'globe',
  terminal: 'terminal',
  execute_code: 'terminal',
  read_file: 'file',
  write_file: 'pencil',
  patch: 'pencil',
  search_files: 'folder',
  memory: 'book',
  session_search: 'chat',
  cronjob: 'clock',
  delegate_task: 'person',
  vision_analyze: 'eye',
  todo: 'check',
};

export const BROWSER_TOOL_ICON: IconName = 'globe';

export const FALLBACK_TOOL_ICON: IconName = 'bolt';

/** How many kinds of tool the folded line of a finished reply pictures. */
export const WORK_SUMMARY_ICONS = 4;

/**
 * Steps as they are drawn: a thought, or a run of the same kind of tool as one row with each
 * thing it was asked beneath it, so eight searches read as one search of eight.
 */
export type StepGroup =
  | { kind: 'thinking'; text: string }
  | {
      kind: 'tools';
      label: string;
      icon: IconName;
      tools: Extract<WorkEntry, { kind: 'tool' }>[];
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

/** Tasks worth having, each a starting point that fills a new task's fields to be changed. */
export const TASK_EXAMPLES = [
  {
    name: 'Morning brief',
    schedule: 'every day 7:30am',
    prompt:
      "Write my morning brief. Cover each of these under a short heading, and only where there is something to say: today's weather where I am; what is on today in my calendar, and anything it needs preparing; what is waiting on me in the services you are connected to, such as messages, issues and reviews; and three headlines worth knowing. Leave out any part you cannot find out, without saying so. Keep it under 250 words, the most important first.",
  },
  {
    name: 'Week in review',
    schedule: 'every friday 4pm',
    prompt:
      'Look back over this week: the chats we had, the tasks and flows that ran, and the notes in my projects. Write what got done, what is still open, and the three things most worth doing next week. Keep it under 300 words.',
  },
];

/** What the two kinds of model are called wherever one is chosen, so they are never mistaken. */
export const LOCAL_MODELS_LABEL = 'On this machine';

export const CLOUD_MODELS_LABEL = 'OpenRouter · cloud';

/** How long typing rests before the catalogue is searched. */
export const CLOUD_SEARCH_DELAY_MS = 300;

export const FLOWS_POLL_INTERVAL_MS = 20_000;

/** How often the flows are read while a run is waiting or under way, so each step shows as it turns. */
export const FLOWS_ACTIVE_POLL_INTERVAL_MS = 2_500;

/** The server takes no more steps than this in one flow. */
export const FLOW_STEP_LIMIT = 8;

export const FLOW_TRIGGER_CHOICES: { type: FlowTriggerType; label: string; icon: IconName }[] = [
  { type: 'manual', label: 'By hand', icon: 'play' },
  { type: 'job', label: 'A task or watch', icon: 'clock' },
  { type: 'release', label: 'A release', icon: 'download' },
  { type: 'hook', label: 'A web call', icon: 'link' },
];

/** `owner/repository`, as GitHub names one. */
export const REPOSITORY_PATTERN = /^[\w.-]+\/[\w.-]+$/;

/** How many random bytes make a flow's address unguessable. */
export const HOOK_KEY_BYTES = 16;

export const FLOW_ENDING_CHOICES: { type: FlowResultEnding; label: string; icon: IconName }[] = [
  { type: 'notify', label: 'Notify me', icon: 'bell' },
  { type: 'file', label: 'Keep as a file', icon: 'file' },
];

/** How much thought a step is given. A flow has nobody waiting, so it has no standard mode. */
export const FLOW_STEP_MODES: { mode: FlowStep['mode']; label: string }[] = [
  { mode: 'quick', label: 'Quick' },
  { mode: 'thorough', label: 'Thorough' },
  { mode: 'research', label: 'Research' },
];

export const FLOW_STANDING_LABELS: Record<FlowStanding, string> = {
  idle: 'Not run',
  waiting: 'Waiting',
  running: 'Running',
  asking: 'Needs an answer',
  done: 'Done',
  failed: 'Failed',
};

export const SCHEDULE_PAGE_TITLES: Record<string, string> = {
  '/schedule/new': 'New task',
  '/schedule/watch': 'New watch',
};

export const WATCH_SCHEDULE_EXAMPLES = [
  'every 1h',
  'every 6h',
  'every day 8am',
  'every monday 9am',
];

export const WATCH_EXAMPLES = [
  'The price of the Fuji X100VI at UK retailers',
  'New releases of the Hermes Agent project on GitHub',
  'Whether tickets for the summer festival have gone on sale',
];

export const STARTER_PROMPTS = [
  "What are today's top technology headlines?",
  'Find three well-reviewed restaurants near me for Friday',
  'Remind me every weekday at 8am to check the calendar',
  'Write a script that renames my photos by date',
];

export const MAX_IMAGES = 4;

/** Images are scaled to this longest edge before sending: enough for a model to read a screenshot. */
export const IMAGE_MAX_EDGE = 1280;

export const IMAGE_QUALITY = 0.82;

/** A text file longer than this is shown cut short; the download has all of it. */
export const PREVIEW_TEXT_LIMIT = 200_000;

export const COPIED_NOTICE_MS = 1500;

/** The language each kind of script or data file is coloured as, by extension. */
export const CODE_LANGUAGES: Record<string, string> = {
  py: 'python',
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  sh: 'bash',
  bash: 'bash',
  zsh: 'bash',
  json: 'json',
  jsonl: 'json',
  yaml: 'yaml',
  yml: 'yaml',
  toml: 'ini',
  ini: 'ini',
  html: 'xml',
  xml: 'xml',
  svg: 'xml',
  css: 'css',
  scss: 'scss',
  sql: 'sql',
  go: 'go',
  rs: 'rust',
  java: 'java',
  kt: 'kotlin',
  swift: 'swift',
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  rb: 'ruby',
  php: 'php',
  lua: 'lua',
  r: 'r',
  diff: 'diff',
  patch: 'diff',
};

export const TEXT_FILE_EXTENSIONS = ['txt', 'log', 'env', 'conf', ...Object.keys(CODE_LANGUAGES)];

/** What separates the cells of each kind of table file. */
export const TABLE_FILE_DELIMITERS: Record<string, string> = { csv: ',', tsv: '\t' };

export const TABLE_PREVIEW_ROWS = 200;

/** Past this a file is shown uncoloured: colouring a very long file stalls a phone. */
export const HIGHLIGHT_TEXT_LIMIT = 100_000;

export const PDF_FILE_TYPE = 'application/pdf';

export const IMAGE_FILE_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
};

export const MEMORY_COPY: Record<MemoryStoreName, { title: string; description: string }> = {
  user: { title: 'About you', description: 'Who you are and how you like things done.' },
  notes: {
    title: 'Notes',
    description: 'What Olympian has learnt about its work and this machine.',
  },
};

/** Where a file sent from the composer is kept in the workspace; the server uses the same folder for shares. */
export const UPLOADS_DIRECTORY = 'uploads';

export const MAX_FILES = 10;

export const MODEL_STORAGE_KEY = 'olympian:model';

export const MODEL_POLL_INTERVAL_MS = 10_000;

export const USAGE_DAYS = 14;

export const USAGE_TOP_CHATS = 8;

export const LOCATION_STORAGE_KEY = 'olympian:location';

/** A message is not held up for longer than this waiting on the phone's position. */
export const LOCATION_TIMEOUT_MS = 4000;

/** A position this recent is sent as it is, without asking the phone again. */
export const LOCATION_MAX_AGE_MS = 5 * 60_000;

export const SEARCH_MIN_LENGTH = 2;

export const SEARCH_DEBOUNCE_MS = 300;

/**
 * A label opening a paragraph: one to four words starting with a capital, a colon, then text.
 * Markdown punctuation is not allowed in it, so a line that is already formatted never matches.
 */
export const LEAD_IN_PATTERN = /^([A-Z][A-Za-z'’-]*(?: [A-Za-z'’-]+){0,3}): (?=\S)/;

export const SYSTEM_POLL_INTERVAL_MS = 15_000;

/** How often the System page reads the machine's load while it is open. */
export const LOAD_POLL_INTERVAL_MS = 2000;

/** Three minutes of load at that rate: enough to watch a model load or a reply being written. */
export const LOAD_HISTORY_SAMPLES = 90;

/** The plot's own units; it is stretched to the width it is given. */
export const LOAD_CHART_SIZE = { width: 300, height: 56 };

/** Memory this close to full means the next model load may be slow or fail. */
export const MEMORY_TIGHT_SHARE = 0.9;

/** The rate speech is sent at: what transcription models are trained on. */
export const RECORDING_SAMPLE_RATE = 16_000;

export const MAX_RECORDING_MS = 120_000;

/** The edges of the button a menu opens beside, as the browser measures them. */
/** The scheduled job whose run a session is, when a session is opened to watch one. */
export interface WatchedRun {
  jobId: string;
  jobName: string;
  running: boolean;
}

/** How often a run that is being watched is read again while it goes on. */
export const WATCHED_RUN_POLL_INTERVAL_MS = 3000;

export type MenuEdge = 'left' | 'right';

export interface MenuAnchor {
  top: number;
  bottom: number;
  left: number;
  right: number;
  /** The edge of the button the menu lines up with. */
  edge: MenuEdge;
}

/** How much room a floating menu takes, once it has been drawn. */
export interface MenuSize {
  width: number;
  height: number;
}

/** Where a floating menu is drawn: its top, and how far its right edge is from the screen's. */
export interface MenuPlace {
  top: number;
  right: number;
}

/** The space, in pixels, between a menu and its button, and between a menu and the screen's edge. */
export const MENU_GAP = 6;

export const APPROVAL_LABELS: Record<ApprovalChoice, string> = {
  once: 'Allow once',
  session: 'Allow in this chat',
  always: 'Always allow',
  deny: 'Deny',
};

/** The Files page, which looks through the whole workspace. */
export const WORKSPACE_PLACE: BrowsePlace = { pagePath: '/files', rootPath: '' };

/** A link that leaves the workspace: one with a scheme (`https:`, `mailto:`), from the site root, or to a place in the page. */
export const OUTSIDE_LINK_PATTERN = /^(?:[a-z][a-z\d+.-]*:|\/|#)/i;

/** A reply's answer as it is drawn: its words, and each picture it saved, where the answer put it. */
export type ReplyPart = { kind: 'text'; text: string } | { kind: 'image'; path: string };

/** A line by which Hermes attaches a file it saved to a reply: `MEDIA:` and the file's path. */
export const MEDIA_LINE_PATTERN = /^\s*MEDIA:\s*(\S+)\s*$/;

/** How many of a group's latest requests are listed; the ones before them fold away. */
export const TOOL_GROUP_SHOWN = 4;

/** What a reply is doing while nothing new has arrived, drawn as the last of its steps. */
export interface WaitingStep {
  icon: IconName;
  label: string;
}

/** The share of the text not yet shown that each frame reveals, so the writing keeps pace however fast it arrives. */
export const SMOOTH_TEXT_CATCH_UP = 0.18;

/** How near the end of a chat counts as being at it, for following a reply as it grows. */
export const STICK_TO_BOTTOM_PX = 64;

/** A chat's project while instructions proposed for it wait, with the start of them. */
export interface ProposingProject {
  id: string;
  name: string;
  opening: string;
}

/** A file a page can play as a video, by its extension. */
export const VIDEO_FILE_PATTERN = /\.(?:mp4|m4v|webm|mov|ogv)$/i;

/** A gallery's layout: one picture left of those that failed, two side by side, one large and two beside it, a square of four, or four of more. */
export type GalleryLayout = 'one' | 'two' | 'three' | 'four' | 'many';

/** Where a Markdown text's pictures are kept, and the document a picture's path is read from. */
export interface PicturePlace {
  folder: string;
  documentPath: string | null;
}

export type Helper = Session['helpers'][number];
