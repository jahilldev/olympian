import {
  BROWSER_TOOL_LABEL,
  BROWSER_TOOL_PREFIX,
  EMPTY_DRAFT,
  TOOL_LABELS,
  type Draft,
  type RunEvent,
  type Step,
  type ToolUse,
} from '../model';

/**
 * The draft after one more run event. `started` clears it, because the server replays a run from
 * its first event to anyone who connects late; the final `completed` text replaces what was
 * streamed, since it is the reply as Hermes stored it.
 */
export function applyRunEvent(draft: Draft, event: RunEvent): Draft {
  switch (event.type) {
    case 'started':
      return EMPTY_DRAFT;
    case 'delta':
      return { ...draft, text: draft.text + event.text };
    case 'thinking':
      return { ...draft, thinking: draft.thinking + event.text };
    case 'note':
      return { ...draft, text: `${draft.text}${draft.text ? '\n\n' : ''}${event.text}\n\n` };
    case 'tool':
      return { ...draft, steps: applyStep(draft.steps, event) };
    case 'completed':
      return { ...draft, text: event.content || draft.text };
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
    case 'done':
      return draft;
  }
}

/** A tool that starts adds a step; one that ends settles its most recent open step. */
function applyStep(steps: Step[], event: Extract<RunEvent, { type: 'tool' }>): Step[] {
  const openStepIndex = steps.findLastIndex(
    (step) => step.name === event.name && step.status === 'started',
  );

  if (event.status === 'started' || openStepIndex === -1) {
    return [...steps, { name: event.name, status: event.status, preview: event.preview }];
  }

  return steps.map((step, index) =>
    index === openStepIndex
      ? { ...step, status: event.status, preview: step.preview ?? event.preview }
      : step,
  );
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

/** The tools a reply used as one line of what was done, each label once, in the order first used. */
export function toolsSummary(tools: ToolUse[]): string {
  return [...new Set(tools.map((tool) => toolLabel(tool.name)))].join(' · ');
}
