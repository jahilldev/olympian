import { describe, expect, it } from 'vitest';
import { EMPTY_DRAFT, type Draft, type RunEvent } from '../model';
import { applyRunEvent, toolLabel, toolsSummary } from './run';

function draftAfter(events: RunEvent[], from: Draft = EMPTY_DRAFT): Draft {
  return events.reduce(applyRunEvent, from);
}

describe('applyRunEvent', () => {
  it('builds the reply from text as it is written', () => {
    expect(
      draftAfter([
        { type: 'delta', text: 'Rain ' },
        { type: 'delta', text: 'until noon.' },
      ]).text,
    ).toBe('Rain until noon.');
  });

  it('opens a step when a tool starts and settles it when the tool ends', () => {
    const draft = draftAfter([
      { type: 'tool', name: 'web_search', status: 'started', preview: 'leeds weather' },
      { type: 'tool', name: 'web_fetch', status: 'started', preview: null },
      { type: 'tool', name: 'web_search', status: 'completed', preview: null },
      { type: 'tool', name: 'web_fetch', status: 'failed', preview: 'timeout' },
    ]);

    expect(draft.steps).toEqual([
      { name: 'web_search', status: 'completed', preview: 'leeds weather' },
      { name: 'web_fetch', status: 'failed', preview: 'timeout' },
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
      ).text,
    ).toBe('Rain ');
  });

  it('takes the stored reply over the streamed text, and keeps the streamed text if it is empty', () => {
    const streamed = draftAfter([{ type: 'delta', text: 'Rain until noon' }]);

    expect(applyRunEvent(streamed, { type: 'completed', content: 'Rain until noon.' }).text).toBe(
      'Rain until noon.',
    );
    expect(applyRunEvent(streamed, { type: 'completed', content: '' }).text).toBe(
      'Rain until noon',
    );
  });

  it('records why a run failed', () => {
    expect(applyRunEvent(EMPTY_DRAFT, { type: 'failed', message: 'Stopped' }).failure).toBe(
      'Stopped',
    );
  });
});

describe('toolLabel', () => {
  it('uses the listed label, the browser label for any browser tool, else the tool name in words', () => {
    expect(toolLabel('web_search')).toBe('Searching the web');
    expect(toolLabel('browser_click')).toBe('Using the browser');
    expect(toolLabel('image_generate')).toBe('Image generate');
  });
});

describe('toolsSummary', () => {
  it('names each kind of work once', () => {
    expect(
      toolsSummary(
        ['web_search', 'web_fetch', 'web_extract', 'web_search'].map((name) => ({
          name,
          detail: null,
        })),
      ),
    ).toBe('Searching the web · Reading a page');
  });
});
