import { describe, expect, it } from 'vitest';
import { EMPTY_DRAFT, type Draft, type RunEvent } from '../model';
import {
  applyRunEvent,
  caughtUp,
  draftParts,
  groupStatus,
  runningTool,
  stepGroups,
  thoughtTail,
  toolIcon,
  toolLabel,
  workIcons,
  workSummary,
} from './run';

function draftAfter(events: RunEvent[], from: Draft = EMPTY_DRAFT): Draft {
  return events.reduce(applyRunEvent, from);
}

describe('applyRunEvent', () => {
  it('builds the reply from text as it is written', () => {
    expect(
      draftAfter([
        { type: 'delta', text: 'Rain ' },
        { type: 'delta', text: 'until noon.' },
      ]).entries,
    ).toEqual([{ kind: 'text', text: 'Rain until noon.' }]);
  });

  it('keeps what was written, thought and done in the order it happened', () => {
    const draft = draftAfter([
      { type: 'thinking', text: 'They want ' },
      { type: 'thinking', text: 'today.' },
      { type: 'delta', text: 'Let me check.' },
      { type: 'tool', name: 'web_search', status: 'started', preview: 'leeds weather' },
      { type: 'tool', name: 'web_search', status: 'completed', preview: null },
      { type: 'delta', text: 'Rain.' },
    ]);

    expect(draft.entries).toEqual([
      { kind: 'thinking', text: 'They want today.' },
      { kind: 'text', text: 'Let me check.' },
      { kind: 'tool', name: 'web_search', status: 'completed', detail: 'leeds weather' },
      { kind: 'text', text: 'Rain.' },
    ]);
  });

  it('opens an entry when a tool starts and settles it when the tool ends', () => {
    const draft = draftAfter([
      { type: 'tool', name: 'web_search', status: 'started', preview: 'leeds weather' },
      { type: 'tool', name: 'web_fetch', status: 'started', preview: null },
      { type: 'tool', name: 'web_search', status: 'completed', preview: null },
      { type: 'tool', name: 'web_fetch', status: 'failed', preview: 'timeout' },
    ]);

    expect(draft.entries).toEqual([
      { kind: 'tool', name: 'web_search', status: 'completed', detail: 'leeds weather' },
      { kind: 'tool', name: 'web_fetch', status: 'failed', detail: 'timeout' },
    ]);
  });

  it('starts again when the server replays the run from its first event', () => {
    const halfWritten = draftAfter([{ type: 'delta', text: 'Rain ' }]);

    expect(
      draftAfter(
        [
          { type: 'started', runId: null },
          { type: 'delta', text: 'Rain ' },
        ],
        halfWritten,
      ).entries,
    ).toEqual([{ kind: 'text', text: 'Rain ' }]);
  });

  it('takes the stored answer over the words being written, and keeps the work before them', () => {
    const streamed = draftAfter([
      { type: 'delta', text: 'Let me check.' },
      { type: 'tool', name: 'web_search', status: 'completed', preview: null },
      { type: 'delta', text: 'Rain until noon' },
    ]);
    const completed = applyRunEvent(streamed, { type: 'completed', content: 'Rain until noon.' });

    expect(draftParts(completed).answer).toBe('Rain until noon.');
    expect(draftParts(completed).work).toHaveLength(2);
    expect(applyRunEvent(streamed, { type: 'completed', content: '' })).toBe(streamed);
  });

  it('records why a run failed', () => {
    expect(applyRunEvent(EMPTY_DRAFT, { type: 'failed', message: 'Stopped' }).failure).toBe(
      'Stopped',
    );
  });
});

describe('draftParts', () => {
  it('reads the words being written as the answer until a tool follows them', () => {
    const writing = draftAfter([{ type: 'delta', text: 'Let me check.' }]);
    const searching = applyRunEvent(writing, {
      type: 'tool',
      name: 'web_search',
      status: 'started',
      preview: null,
    });

    expect(draftParts(writing)).toEqual({ work: [], answer: 'Let me check.' });
    expect(draftParts(searching).answer).toBe('');
    expect(runningTool(draftParts(searching).work)).toBe('web_search');
    expect(runningTool(draftParts(writing).work)).toBeNull();
  });
});

describe('toolLabel', () => {
  it('uses the listed label, the browser label for any browser tool, else the tool name in words', () => {
    expect(toolLabel('web_search')).toBe('Searching the web');
    expect(toolLabel('browser_click')).toBe('Using the browser');
    expect(toolLabel('image_generate')).toBe('Image generate');
  });
});

describe('workSummary', () => {
  it('names each kind of work once, and says so when there was only thought', () => {
    expect(
      workSummary(
        ['web_search', 'web_fetch', 'web_extract', 'web_search'].map((name) => ({
          kind: 'tool' as const,
          name,
          status: 'completed' as const,
          detail: null,
        })),
      ),
    ).toBe('Searching the web · Reading a page');
    expect(workSummary([{ kind: 'thinking', text: 'Hm.' }])).toBe('Thought it through');
  });
});

describe('steps as they are drawn', () => {
  const search = (detail: string, status: 'started' | 'completed' | 'failed' = 'completed') =>
    ({ kind: 'tool', name: 'web_search', status, detail }) as const;

  it('gathers tools of one kind that follow one another, and keeps a thought between them', () => {
    const groups = stepGroups([
      search('dark flow'),
      search('cold spot'),
      { kind: 'thinking', text: 'Two leads.' },
      search('phantom time'),
      { kind: 'tool', name: 'web_fetch', status: 'completed', detail: 'https://example.org' },
      { kind: 'tool', name: 'web_extract', status: 'completed', detail: 'https://example.com' },
    ]);

    expect(
      groups.map((group) =>
        group.kind === 'tools' ? [group.label, group.tools.length] : 'thought',
      ),
    ).toEqual([
      ['Searching the web', 2],
      'thought',
      ['Searching the web', 1],
      ['Reading a page', 2],
    ]);
  });

  it('pictures each tool, and each kind once for the folded line', () => {
    expect(toolIcon('web_search')).toBe('search');
    expect(toolIcon('browser_click')).toBe('globe');
    expect(toolIcon('image_generate')).toBe('bolt');
    expect(workIcons([search('a'), search('b'), { kind: 'thinking', text: 'x' }])).toEqual([
      'search',
    ]);
  });

  it('says a group is going while any tool is, and failed only when all were', () => {
    expect(groupStatus([search('a'), search('b', 'started')])).toBe('started');
    expect(groupStatus([search('a', 'failed'), search('b')])).toBe('completed');
    expect(groupStatus([search('a', 'failed')])).toBe('failed');
  });

  it('shows the line a thought has reached', () => {
    expect(thoughtTail('First idea.\nNow checking dates.\n')).toBe('Now checking dates.');
    expect(thoughtTail('')).toBe('');
  });
});

describe('caughtUp', () => {
  const draft = (entries: Draft['entries']): Draft => ({ ...EMPTY_DRAFT, entries });
  const shown = draft([
    { kind: 'thinking', text: 'Looking at listings' },
    { kind: 'tool', name: 'browser_navigate', status: 'completed', detail: null },
    { kind: 'text', text: 'Three houses' },
  ]);

  it('holds back a replay with fewer entries than the reply shown', () => {
    expect(caughtUp(draft([{ kind: 'thinking', text: 'Looking at listings' }]), shown)).toBe(false);
  });

  it('holds back a replay whose last words are shorter than those shown', () => {
    expect(
      caughtUp(draft([...shown.entries.slice(0, 2), { kind: 'text', text: 'Three' }]), shown),
    ).toBe(false);
  });

  it('shows a replay that has reached or passed the reply shown', () => {
    expect(caughtUp(shown, shown)).toBe(true);
    expect(caughtUp(draft([...shown.entries, { kind: 'thinking', text: 'Next' }]), shown)).toBe(
      true,
    );
  });

  it('shows a replay at once when nothing is shown, or when it waits on an approval', () => {
    expect(caughtUp(EMPTY_DRAFT, null)).toBe(true);
    expect(
      caughtUp(
        { ...EMPTY_DRAFT, approval: { command: 'rm', description: 'Deletes', choices: ['once'] } },
        shown,
      ),
    ).toBe(true);
  });
});
