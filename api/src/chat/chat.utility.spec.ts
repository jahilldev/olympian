import { describe, expect, it } from 'vitest';
import {
  HELPERS_CONTINUE_MESSAGE,
  type HermesMessage,
  type ServerSentEvent,
} from './chat.model.js';
import {
  contextAfterCompaction,
  latestContextTokens,
  conversationMessages,
  awaitsHelpersResults,
  latestReplyFiles,
  isFillingContext,
  messageContent,
  messageWithFiles,
  locationInstructions,
  snippetParts,
  toolDetail,
  userMessage,
  runEvent,
  serverSentEvents,
} from './chat.utility.js';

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

  it('reads reasoning as it is thought, from a Hermes that has been made to send it', () => {
    expect(runEvent({ event: 'reasoning.delta', data: '{"delta":"Two leads"}' })).toEqual({
      type: 'thinking',
      text: 'Two leads',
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

  it('asks for an approval with the answers this app knows, and offers two when Hermes names none', () => {
    expect(
      runEvent({
        event: 'approval.request',
        data: '{"command":"rm -rf build","description":"Deletes a folder","choices":["always","once","later"]}',
      }),
    ).toEqual({
      type: 'approval',
      command: 'rm -rf build',
      description: 'Deletes a folder',
      choices: ['once', 'always'],
    });
    expect(runEvent({ event: 'approval.request', data: '{}' })).toMatchObject({
      command: null,
      choices: ['once', 'deny'],
    });
  });

  it('reads the tokens a finished reply took, and nothing when none were counted', () => {
    expect(
      runEvent({
        event: 'run.completed',
        data: '{"usage":{"input_tokens":1200,"output_tokens":300}}',
      }),
    ).toEqual({ type: 'usage', inputTokens: 1200, outputTokens: 300 });
    expect(runEvent({ event: 'run.completed', data: '{"usage":{}}' })).toBeNull();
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
        reasoning: 'They want today.',
        tool_calls: [
          { function: { name: 'web_search', arguments: '{"query":"leeds weather"}' } },
          { function: { name: 'web_fetch' } },
        ],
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
        thinking: null,
        images: 0,
        files: [],
        stats: null,
        notice: null,
      },
      {
        id: '4',
        role: 'assistant',
        content: 'Rain until noon.',
        sentAt: '2027-01-15T08:00:00.000Z',
        tools: [
          { name: 'web_search', detail: 'leeds weather' },
          { name: 'web_fetch', detail: null },
        ],
        thinking: 'They want today.',
        images: 0,
        files: [],
        stats: null,
        notice: null,
      },
    ]);
  });

  it("marks the helpers' results Hermes added, and Olympian's word to act on them", () => {
    const messages = conversationMessages([
      hermesMessage({ id: 1, role: 'user', content: 'Research three topics' }),
      hermesMessage({ id: 2, content: 'Three helpers are on it.' }),
      hermesMessage({
        id: 3,
        role: 'user',
        content: '[ASYNC DELEGATION BATCH COMPLETE — deleg_1]',
        display_kind: 'async_delegation_complete',
      }),
    ]);

    expect(messages.map((message) => message.notice)).toEqual([null, null, 'helpersFinished']);
    expect(awaitsHelpersResults(messages)).toBe(true);

    const continued = conversationMessages([
      hermesMessage({
        id: 3,
        role: 'user',
        content: 'x',
        display_kind: 'async_delegation_complete',
      }),
      hermesMessage({ id: 4, role: 'user', content: HELPERS_CONTINUE_MESSAGE }),
    ]);

    expect(continued.map((message) => message.notice)).toEqual([
      'helpersFinished',
      'helpersContinue',
    ]);
    expect(awaitsHelpersResults(continued)).toBe(false);
  });

  it('gives a message that wrote and then used a tool, the tool to the message after it', () => {
    const messages = conversationMessages([
      hermesMessage({
        id: 1,
        content: 'Let me check.',
        tool_calls: [{ function: { name: 'web_search', arguments: '{"query":"leeds"}' } }],
      }),
      hermesMessage({ id: 2, role: 'tool', content: '{}' }),
      hermesMessage({
        id: 3,
        content: 'Rain until noon.',
        tool_calls: [{ function: { name: 'memory' } }],
      }),
    ]);

    expect(messages.map((message) => message.tools.map((tool) => tool.name))).toEqual([
      [],
      ['web_search', 'memory'],
    ]);
  });

  it('counts the images a message carried', () => {
    const [message] = conversationMessages([
      hermesMessage({
        id: 1,
        role: 'user',
        content: [
          { type: 'text', text: 'What is this?' },
          { type: 'image_url', image_url: { url: 'data:image/png;base64,AAAA' } },
        ],
      }),
    ]);

    expect(message).toMatchObject({ content: 'What is this?', images: 1 });
  });
});

describe('userMessage', () => {
  it("shows a scheduled job's prompt without what Hermes tells every job before it", () => {
    const stored = hermesMessage({
      role: 'user',
      content:
        '[IMPORTANT: You are running as a scheduled cron job. Say "[SILENT]" when nothing is new.]\n\n[CURRENT RUN TIME: Sunday, 2026-12-06 22:31 GMT (UTC+00:00)]\n\nSummarise the news',
    });

    expect(userMessage(stored).content).toBe('Summarise the news');
  });

  it('shows a message without the line Hermes leaves for an attached image, and counts it', () => {
    const stored = hermesMessage({
      role: 'user',
      content:
        'What is this?\n\n[Image attached at: /home/a/.hermes/cache/api_9f.png]\n[screenshot]',
    });

    expect(userMessage(stored)).toEqual({ content: 'What is this?', images: 1, files: [] });
  });

  it('unwraps a note added while a reply was being written', () => {
    const stored = hermesMessage({
      role: 'user',
      content:
        '[OUT-OF-BAND USER MESSAGE — a direct message from the user, delivered once]\nUse Celsius.\n[/OUT-OF-BAND USER MESSAGE]',
    });

    expect(userMessage(stored)).toEqual({ content: 'Use Celsius.', images: 0, files: [] });
  });

  it('names the files attached to a message and shows it without their lines', () => {
    const stored = hermesMessage({
      role: 'user',
      content: messageWithFiles('Summarise this', ['/workspace/uploads/q3.pdf']),
    });

    expect(userMessage(stored)).toEqual({
      content: 'Summarise this',
      images: 0,
      files: ['/workspace/uploads/q3.pdf'],
    });
  });

  it('carries a file a tool wrote onto the reply that follows', () => {
    const messages = conversationMessages([
      hermesMessage({
        id: 1,
        content: '',
        tool_calls: [
          {
            function: {
              name: 'write_file',
              arguments: '{"path":"/workspace/note.md","content":"x"}',
            },
          },
          { function: { name: 'read_file', arguments: '{"path":"/workspace/other.md"}' } },
        ],
      }),
      hermesMessage({ id: 2, content: 'Done.' }),
    ]);

    expect(messages[0].files).toEqual(['/workspace/note.md']);
  });

  it('leaves square brackets a person typed alone', () => {
    const stored = hermesMessage({ role: 'user', content: 'Fix [this] please' });

    expect(userMessage(stored).content).toBe('Fix [this] please');
  });
});

describe('toolDetail', () => {
  it('takes the most telling argument and flattens it to a line', () => {
    expect(toolDetail('{"command":"ls -la\\n  /workspace","timeout":5}')).toBe('ls -la /workspace');
  });

  it('has nothing to say for arguments it cannot read or does not know', () => {
    expect(toolDetail('{"limit":5}')).toBeNull();
    expect(toolDetail('not json')).toBeNull();
    expect(toolDetail(undefined)).toBeNull();
  });
});

describe('messageContent', () => {
  it('stays plain text without images and becomes content parts with them', () => {
    expect(messageContent('Hello')).toBe('Hello');
    expect(messageContent('Look', ['data:image/png;base64,AAAA'])).toEqual([
      { type: 'text', text: 'Look' },
      { type: 'image_url', image_url: { url: 'data:image/png;base64,AAAA' } },
    ]);
  });
});

describe('snippetParts', () => {
  it('splits a snippet at the marks Hermes puts round each match', () => {
    expect(snippetParts('...the >>>rain<<< in >>>Leeds<<<')).toEqual([
      { text: '...the ', match: false },
      { text: 'rain', match: true },
      { text: ' in ', match: false },
      { text: 'Leeds', match: true },
    ]);
    expect(snippetParts('no marks')).toEqual([{ text: 'no marks', match: false }]);
    expect(snippetParts('')).toEqual([]);
  });
});

describe('locationInstructions', () => {
  it('rounds to about a hundred metres, so a street is told and a door is not', () => {
    expect(locationInstructions({ latitude: 51.015494, longitude: -3.106812 })).toContain(
      'latitude 51.015, longitude -3.107.',
    );
  });
});

describe('latestReplyFiles', () => {
  it('gathers what the assistant wrote since the user last spoke', () => {
    const transcript: HermesMessage[] = [
      { id: 1, role: 'user', content: 'Earlier' },
      {
        id: 2,
        role: 'assistant',
        content: '',
        tool_calls: [
          { function: { name: 'write_file', arguments: '{"path":"/workspace/old.md"}' } },
        ],
      },
      { id: 3, role: 'assistant', content: 'Done' },
      { id: 4, role: 'user', content: 'Now the report' },
      {
        id: 5,
        role: 'assistant',
        content: 'Starting',
        tool_calls: [
          { function: { name: 'write_file', arguments: '{"path":"/workspace/report.md"}' } },
          { function: { name: 'read_file', arguments: '{"path":"/workspace/notes.md"}' } },
        ],
      },
      { id: 6, role: 'assistant', content: 'Saved' },
    ];

    expect(latestReplyFiles(conversationMessages(transcript))).toEqual(['/workspace/report.md']);
  });
});

describe('isFillingContext', () => {
  it('is true from six tenths of the window', () => {
    expect(isFillingContext(59_999, 100_000)).toBe(false);
    expect(isFillingContext(60_000, 100_000)).toBe(true);
  });

  it('is false while the figure is not known', () => {
    expect(isFillingContext(null, 100_000)).toBe(false);
  });
});

describe('latestContextTokens', () => {
  const stats = (contextTokens: number | null) => ({
    tokensPerSecond: null,
    outputTokens: 10,
    inputTokens: 100,
    contextTokens,
    cost: null,
    seconds: 3,
  });

  it("reads the figure of the chat's latest measured reply, by message order", () => {
    expect(latestContextTokens({ '9': stats(9000), '12': stats(12000), '10': stats(10000) })).toBe(
      12000,
    );
  });

  it('passes over a later reply that was not measured', () => {
    expect(latestContextTokens({ '9': stats(9000), '12': stats(null) })).toBe(9000);
  });

  it('is null for a chat with no measured reply', () => {
    expect(latestContextTokens({})).toBeNull();
    expect(latestContextTokens({ '3': stats(null) })).toBeNull();
  });
});

describe('contextAfterCompaction', () => {
  it('takes what the summary removed off the last measure', () => {
    expect(contextAfterCompaction(200_000, 150_000)).toBe(50_000);
  });

  it('never goes below nothing', () => {
    expect(contextAfterCompaction(20_000, 30_000)).toBe(0);
  });

  it('is null when either figure is not known', () => {
    expect(contextAfterCompaction(null, 1000)).toBeNull();
    expect(contextAfterCompaction(1000, null)).toBeNull();
  });
});
