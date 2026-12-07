import type { IconName } from '../components/Icon/paths';
import {
  BROWSER_TOOL_ICON,
  BROWSER_TOOL_LABEL,
  BROWSER_TOOL_PREFIX,
  EMPTY_DRAFT,
  FALLBACK_TOOL_ICON,
  TOOL_ICONS,
  TOOL_LABELS,
  type StepGroup,
  type Draft,
  type RunEvent,
  type StepStatus,
  type WorkBlock,
  type WorkEntry,
} from '../model';

/**
 * The draft after one more run event. Entries are kept in the order things happened, so words
 * written before a tool stay before it. `started` clears the draft, because the server replays a
 * run from its first event to anyone who connects late; the final `completed` text replaces the
 * words being written, since it is the answer as Hermes stored it.
 */
export function applyRunEvent(draft: Draft, event: RunEvent): Draft {
  switch (event.type) {
    case 'started':
      return EMPTY_DRAFT;
    case 'delta':
      return { ...draft, entries: appendText(draft.entries, 'text', event.text) };
    case 'thinking':
      return { ...draft, entries: appendText(draft.entries, 'thinking', event.text) };
    case 'note':
      return { ...draft, entries: appendText(draft.entries, 'text', `\n\n${event.text}\n\n`) };
    case 'tool':
      return { ...draft, entries: applyTool(draft.entries, event) };
    case 'completed':
      return event.content
        ? { ...draft, entries: [...draftParts(draft).work, { kind: 'text', text: event.content }] }
        : draft;
    case 'approval':
      return {
        ...draft,
        approval: {
          command: event.command,
          description: event.description,
          choices: event.choices,
        },
      };
    case 'approval-settled':
      return { ...draft, approval: null };
    case 'failed':
      return { ...draft, failure: event.message, approval: null };
    case 'usage':
    case 'done':
      return draft;
  }
}

/** Adds to the entry being written when it is of the same kind, else starts a new one. */
function appendText(entries: WorkEntry[], kind: 'text' | 'thinking', text: string): WorkEntry[] {
  const lastEntry = entries.at(-1);

  return lastEntry?.kind === kind
    ? [...entries.slice(0, -1), { kind, text: lastEntry.text + text }]
    : [...entries, { kind, text }];
}

/** A tool that starts adds an entry; one that ends settles its most recent open entry. */
function applyTool(entries: WorkEntry[], event: Extract<RunEvent, { type: 'tool' }>): WorkEntry[] {
  const openIndex = entries.findLastIndex(
    (entry) => entry.kind === 'tool' && entry.name === event.name && entry.status === 'started',
  );

  if (event.status === 'started' || openIndex === -1) {
    return [
      ...entries,
      { kind: 'tool', name: event.name, status: event.status, detail: event.preview },
    ];
  }

  return entries.map((entry, index) =>
    index === openIndex && entry.kind === 'tool'
      ? { ...entry, status: event.status, detail: entry.detail ?? event.preview }
      : entry,
  );
}

/**
 * A draft as it is drawn: the words being written now are the answer, and everything before
 * them is work. Words stop being the answer once a tool or a thought follows them.
 */
export function draftParts(draft: Draft): { work: WorkEntry[]; answer: string } {
  const lastEntry = draft.entries.at(-1);

  return lastEntry?.kind === 'text'
    ? { work: draft.entries.slice(0, -1), answer: lastEntry.text.trim() }
    : { work: draft.entries, answer: '' };
}

/** The tool a run is using at this moment, or null between tools. */
export function runningTool(work: WorkEntry[]): string | null {
  const openTool = work.findLast((entry) => entry.kind === 'tool' && entry.status === 'started');

  return openTool?.kind === 'tool' ? openTool.name : null;
}

/** What a tool is doing, in words: its listed label, the browser's for any browser tool, else its name. */
export function toolLabel(toolName: string): string {
  if (TOOL_LABELS[toolName]) {
    return TOOL_LABELS[toolName];
  }

  if (toolName.startsWith(BROWSER_TOOL_PREFIX)) {
    return BROWSER_TOOL_LABEL;
  }

  const words = toolName.replace(/_/g, ' ');

  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The picture that stands for a tool: its listed one, the browser's for any browser tool, else the general one. */
export function toolIcon(toolName: string): IconName {
  if (TOOL_ICONS[toolName]) {
    return TOOL_ICONS[toolName];
  }

  return toolName.startsWith(BROWSER_TOOL_PREFIX) ? BROWSER_TOOL_ICON : FALLBACK_TOOL_ICON;
}

/** The picture of each kind of tool a reply used, once each, in the order first used. */
export function workIcons(work: WorkEntry[]): IconName[] {
  return [
    ...new Set(work.flatMap((entry) => (entry.kind === 'tool' ? [toolIcon(entry.name)] : []))),
  ];
}

/**
 * Steps as they are drawn: tools that follow one another and do the same kind of thing become
 * one group, and each thought stands between them where it happened.
 */
export function stepGroups(steps: Exclude<WorkEntry, { kind: 'text' }>[]): StepGroup[] {
  const groups: StepGroup[] = [];

  for (const step of steps) {
    const lastGroup = groups.at(-1);

    if (step.kind === 'thinking') {
      groups.push(step);
    } else if (lastGroup?.kind === 'tools' && lastGroup.label === toolLabel(step.name)) {
      lastGroup.tools.push(step);
    } else {
      groups.push({
        kind: 'tools',
        label: toolLabel(step.name),
        icon: toolIcon(step.name),
        tools: [step],
      });
    }
  }

  return groups;
}

/** How a group of tools stands: still going while any is, failed when all that ran did, else done. */
export function groupStatus(tools: Extract<WorkEntry, { kind: 'tool' }>[]): StepStatus {
  if (tools.some((tool) => tool.status === 'started')) {
    return 'started';
  }

  return tools.every((tool) => tool.status === 'failed') ? 'failed' : 'completed';
}

/** The last line a thought has reached, to show beside it while it is still being thought. */
export function thoughtTail(text: string): string {
  return text.trim().split('\n').at(-1) ?? '';
}

/** A reply's work as one line: each kind of tool once, in the order first used, or that it only thought. */
export function workSummary(work: WorkEntry[]): string {
  const labels = work.flatMap((entry) => (entry.kind === 'tool' ? [toolLabel(entry.name)] : []));

  return [...new Set(labels)].join(' · ') || 'Thought it through';
}

/**
 * Work as it is laid out: words stand alone, and the thoughts and tools between them are one
 * list. Text that is only white space is dropped.
 */
export function workBlocks(work: WorkEntry[]): WorkBlock[] {
  const blocks: WorkBlock[] = [];

  for (const entry of work) {
    const lastBlock = blocks.at(-1);

    if (entry.kind === 'text') {
      if (entry.text.trim()) {
        blocks.push({ kind: 'text', text: entry.text.trim() });
      }
    } else if (lastBlock?.kind === 'steps') {
      lastBlock.steps.push(entry);
    } else {
      blocks.push({ kind: 'steps', steps: [entry] });
    }
  }

  return blocks;
}

/**
 * Whether a reply being rebuilt from the server's replay has reached what is already shown, so it
 * can replace it without the reply shrinking for a moment. The replay is the same run's events
 * from its start, so it has caught up once it has as many entries and its last has as much text.
 */
export function caughtUp(replayed: Draft, shown: Draft | null): boolean {
  if (!shown || replayed.approval || replayed.failure) {
    return true;
  }

  if (replayed.entries.length !== shown.entries.length) {
    return replayed.entries.length > shown.entries.length;
  }

  const replayedLast = replayed.entries.at(-1);
  const shownLast = shown.entries.at(-1);

  if (!replayedLast || !shownLast || replayedLast.kind === 'tool' || shownLast.kind === 'tool') {
    return true;
  }

  return replayedLast.text.length >= shownLast.text.length;
}
