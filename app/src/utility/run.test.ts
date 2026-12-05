import { describe, expect, it } from 'vitest';
import { EMPTY_DRAFT, type Draft, type RunEvent } from '../model';
import { applyRunEvent, draftParts, runningTool, toolLabel, workSummary } from './run';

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
