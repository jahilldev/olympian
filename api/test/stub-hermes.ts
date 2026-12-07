import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

export interface StubHermes {
  url: string;
  /** Requests received, as `METHOD path`. */
  requests: string[];
  /** The body of the last chat turn received. */
  lastChatBody: () => Record<string, unknown>;
  /** Text put in the stored user message, to stand for what Hermes keeps. */
  storedUserText: { value: string };
  /** Whether the next chat stream stops to ask before a command. */
  asksApproval: { value: boolean };
  /** The tag GitHub's stand-in gives as the newest release of acme/tool. */
  releaseTag: { value: string };
  /** How many more deletes are refused, as while a stopped turn still holds its session. */
  deleteRefusals: { value: number };
  /** Resolves once the chat stream's client has gone away, as Hermes sees a stop. */
  streamClosed: Promise<void>;
  /** Lets the held chat stream finish. */
  finishStream: () => void;
  /** Finishes the next reply once its stream is open, however long the server takes to ask for it. */
  finishNextStream: () => Promise<void>;
  close: () => Promise<void>;
}

const SESSION = {
  id: 'api_1',
  title: 'Leeds weather',
  preview: 'Weather in Leeds?',
  last_active: 1_800_000_000,
  input_tokens: 1200,
  output_tokens: 300,
};

const JOB = {
  id: 'aaaaaaaaaaaa',
  name: 'Morning news',
  prompt: 'Summarise the news',
  schedule_display: 'every day 8am',
  enabled: true,
  state: 'scheduled',
  next_run_at: '2026-12-06T08:00:00',
  last_run_at: null,
};

function frame(event: string, data: object): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

/** A stand-in for the Hermes gateway's API server, answering in the shapes its source defines. */
export async function startStubHermes(apiKey: string): Promise<StubHermes> {
  const requests: string[] = [];
  const storedUserText = { value: 'Weather in Leeds?' };
  const asksApproval = { value: false };
  const deleteRefusals = { value: 0 };
  const releaseTag = { value: 'v1' };
  let lastChatBody: Record<string, unknown> = {};
  let finishStream = (): void => undefined;
  let streamsOpened = 0;
  let streamsFinished = 0;
  let markStreamClosed = (): void => undefined;
  const streamClosed = new Promise<void>((resolve) => (markStreamClosed = resolve));

  const json = (response: ServerResponse, status: number, body: object): void => {
    response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
  };

  const handle = (request: IncomingMessage, response: ServerResponse): void => {
    const route = `${request.method} ${request.url?.split('?')[0]}`;

    requests.push(route);

    // GitHub is asked without a key, so its stand-in answers before the key is checked.
    if (route === 'GET /repos/acme/tool/releases/latest') {
      return json(response, 200, {
        tag_name: releaseTag.value,
        name: null,
        html_url: `https://github.test/acme/tool/${releaseTag.value}`,
        body: 'Faster.',
      });
    }

    if (request.headers.authorization !== `Bearer ${apiKey}`) {
      return json(response, 401, { error: { message: 'Invalid API key' } });
    }

    switch (route) {
      case 'GET /health/detailed':
        return json(response, 200, { status: 'ok' });
      case 'GET /api/sessions':
        return json(response, 200, { object: 'list', data: [SESSION] });
      case 'GET /api/sessions/api_1':
        return json(response, 200, { object: 'hermes.session', session: SESSION });
      case 'GET /api/sessions/missing':
        return json(response, 404, { error: { message: 'Session not found' } });
      case 'GET /api/sessions/api_1/messages':
        return json(response, 200, {
          object: 'list',
          data: [
            { id: 2, role: 'assistant', content: 'Rain until noon.', timestamp: 1_800_000_010 },
            { id: 1, role: 'user', content: storedUserText.value, timestamp: 1_800_000_000 },
          ],
        });
      case 'POST /api/sessions/api_1/chat/stream': {
        let received = '';

        request.on('data', (chunk: Buffer) => (received += chunk.toString()));
        request.on('end', () => (lastChatBody = JSON.parse(received || '{}')));
        response.writeHead(200, { 'Content-Type': 'text/event-stream' });
        response.write(frame('run.started', { run_id: 'run_1' }));
        response.write(
          frame('tool.started', { tool_name: 'web_search', preview: 'leeds weather' }),
        );
        response.write(frame('assistant.delta', { delta: 'Rain ' }));

        if (asksApproval.value) {
          response.write(
            frame('approval.request', {
              command: 'rm -rf build',
              description: 'Deletes a folder',
              choices: ['once', 'session', 'deny', 'unheard-of'],
            }),
          );
        }

        request.socket.on('close', markStreamClosed);
        streamsOpened += 1;
        finishStream = () => {
          response.write(frame('assistant.delta', { delta: 'until noon.' }));
          response.write(frame('assistant.completed', { content: 'Rain until noon.' }));
          response.write(
            frame('run.completed', { usage: { input_tokens: 1200, output_tokens: 300 } }),
          );
          response.end(frame('done', {}));
        };

        return;
      }
      case 'GET /v1/runs/run_1':
        return json(response, 200, {
          run_id: 'run_1',
          status: 'waiting_for_approval',
          execution_generation: 3,
          pending_controls: [{ prompt_id: 'prompt_1', kind: 'approval' }],
        });
      case 'POST /v1/runs/run_1/approval': {
        let received = '';

        request.on('data', (chunk: Buffer) => (received += chunk.toString()));
        request.on('end', () => {
          const answer = JSON.parse(received || '{}') as Record<string, unknown>;
          const named = answer.request_id === 'prompt_1' && answer.execution_generation === 3;

          // As Hermes does: an answer that does not name the request and its execution is refused.
          json(response, named ? 200 : 400, named ? { resolved: 1 } : { error: 'invalid_params' });
        });

        return;
      }
      case 'GET /stats':
        return json(response, 200, {
          tokens_per_second: 51.3,
          prompt_tokens: 36106,
          output_tokens: 370,
          time_to_first_token: 1.2,
          live: { active_requests: 1, estimated_tokens_per_second: 48 },
        });
      case 'POST /audio/transcriptions':
        return json(response, 200, { text: ' Weather in\nLeeds? ' });
      case 'POST /audio/speech':
        return void response.writeHead(200, { 'Content-Type': 'audio/mpeg' }).end('spoken');
      case 'POST /mcp':
        return json(response, 200, { jsonrpc: '2.0', id: 1, result: {} });
      case 'POST /v1/runs/run_1/steer':
        return json(response, 200, { status: 'queued' });
      case 'POST /v1/runs/run_1/stop':
        return json(response, 200, { run_id: 'run_1', status: 'stopping' });
      case 'DELETE /api/sessions/api_1':
        if (deleteRefusals.value > 0) {
          deleteRefusals.value -= 1;

          return json(response, 409, {
            error: { message: "session 'api_1' has an active turn lease or compression lock" },
          });
        }

        return json(response, 200, { deleted: true });
      case 'POST /api/sessions':
        return json(response, 200, { session: SESSION });
      case 'PATCH /api/sessions/api_1':
        return json(response, 200, { session: { ...SESSION, pinned: true } });
      case 'POST /api/sessions/api_1/fork':
        return json(response, 200, { session: SESSION });
      case 'GET /v1/skills':
        return json(response, 200, {
          object: 'list',
          data: [{ name: 'arxiv', description: 'Search papers', category: 'research' }],
        });
      case 'GET /models':
        return json(response, 200, { data: [{ id: 'small-model' }, { id: 'large-model' }] });
      case 'GET /health':
        return json(response, 200, {
          all_models_loaded: [{ model_name: 'large-model', is_busy: true }],
        });
      case 'GET /api/jobs':
        return json(response, 200, { jobs: [JOB] });
      case 'POST /api/jobs': {
        let received = '';

        request.on('data', (chunk: Buffer) => (received += chunk.toString()));
        request.on('end', () => {
          const { name, prompt } = JSON.parse(received || '{}') as Record<string, unknown>;

          json(response, 200, { job: { ...JOB, name, prompt } });
        });

        return;
      }
      case 'POST /api/jobs/aaaaaaaaaaaa/pause':
        return json(response, 200, { job: { ...JOB, state: 'paused' } });
      default:
        return json(response, 404, { error: 'Not found' });
    }
  };

  const server: Server = createServer(handle);

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    requests,
    lastChatBody: () => lastChatBody,
    storedUserText,
    asksApproval,
    deleteRefusals,
    releaseTag,
    streamClosed,
    finishStream: () => {
      streamsFinished = streamsOpened;
      finishStream();
    },
    finishNextStream: async () => {
      while (streamsOpened === streamsFinished) {
        await new Promise((resolve) => setTimeout(resolve, 5));
      }

      streamsFinished = streamsOpened;
      finishStream();
    },
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}
