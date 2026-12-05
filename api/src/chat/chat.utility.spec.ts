import { describe, expect, it } from 'vitest';
import type { HermesMessage, ServerSentEvent } from './chat.model.js';
import { conversationMessages, runEvent, serverSentEvents } from './chat.utility.js';

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();

  return new ReadableStream({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)));
      controller.close();
    },
  });
}

async function collect(chunks: string[]): Promise<ServerSentEvent[]> {
  const events: ServerSentEvent[] = [];

  for await (const event of serverSentEvents(streamOf(chunks))) {
    events.push(event);
  }

  return events;
}

function hermesMessage(overrides: Partial<HermesMessage>): HermesMessage {
  return { id: 1, role: 'assistant', content: '', timestamp: 1_800_000_000, ...overrides };
}

describe('serverSentEvents', () => {
  it('joins a frame cut across chunks and drops keepalive comments', async () => {
    const events = await collect([
      'event: assistant.delta\ndata: {"del',
      'ta":"Hi"}\n\n: keepalive\n\nevent: done\ndata: {}\n\n',
    ]);

    expect(events).toEqual([
      { event: 'assistant.delta', data: '{"delta":"Hi"}' },
      { event: 'done', data: '{}' },
    ]);
  });
});

describe('runEvent', () => {
  it('passes on written text', () => {
    expect(runEvent({ event: 'assistant.delta', data: '{"delta":"Hi"}' })).toEqual({
      type: 'delta',
      text: 'Hi',
    });
  });

  it('reads thinking from the tool progress Hermes files under _thinking', () => {
    expect(
      runEvent({ event: 'tool.progress', data: '{"tool_name":"_thinking","delta":"hmm"}' }),
    ).toEqual({ type: 'thinking', text: 'hmm' });
    expect(runEvent({ event: 'tool.progress', data: '{"tool_name":"terminal"}' })).toBeNull();
  });

  it('names a tool and how it ended', () => {
    expect(
      runEvent({ event: 'tool.failed', data: '{"tool_name":"web_search","preview":"timeout"}' }),
    ).toEqual({ type: 'tool', name: 'web_search', status: 'failed', preview: 'timeout' });
  });

  it('skips commentary the stream already carried', () => {
    expect(
      runEvent({ event: 'assistant.commentary', data: '{"text":"x","already_streamed":true}' }),
    ).toBeNull();
  });

  it('reports a failure with Hermes own words, and survives a body that is not JSON', () => {
    expect(runEvent({ event: 'error', data: '{"message":"model offline"}' })).toEqual({
      type: 'failed',
      message: 'model offline',
    });
    expect(runEvent({ event: 'error', data: 'oops' })).toEqual({
      type: 'failed',
      message: 'The run failed',
    });
  });

  it('ignores bookkeeping events', () => {
    expect(runEvent({ event: 'message.started', data: '{}' })).toBeNull();
    expect(runEvent({ event: 'run.completed', data: '{}' })).toBeNull();
  });
});

describe('conversationMessages', () => {
  it('keeps written messages and carries tool names onto the reply that follows', () => {
    const messages = conversationMessages([
      hermesMessage({ id: 1, role: 'user', content: 'Weather in Leeds?' }),
      hermesMessage({
        id: 2,
        content: '',
        tool_calls: [{ function: { name: 'web_search' } }, { function: { name: 'web_fetch' } }],
      }),
      hermesMessage({ id: 3, role: 'tool', content: '{"results":[]}' }),
      hermesMessage({ id: 4, content: [{ type: 'text', text: 'Rain until noon.' }] }),
    ]);

    expect(messages).toEqual([
      {
        id: '1',
        role: 'user',
        content: 'Weather in Leeds?',
        sentAt: '2027-01-15T08:00:00.000Z',
        tools: [],
      },
      {
        id: '4',
        role: 'assistant',
        content: 'Rain until noon.',
        sentAt: '2027-01-15T08:00:00.000Z',
        tools: ['web_search', 'web_fetch'],
      },
    ]);
  });
});
