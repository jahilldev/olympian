import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { chmod, mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { serverSentEvents } from '../src/chat/chat.utility.js';
import { startStubHermes, type StubHermes } from './stub-hermes.js';

const API_KEY = 'test-key-0123456789abcdef';

/** Stands for `hermes -p olympian olympian …`: the plugin's two commands, answering as it prints. */
const PLUGIN_STUB = `#!/bin/sh
case "$4" in
  search)
    echo '{"hits":[{"session_id":"api_1","message_id":2,"role":"assistant","snippet":"...>>>Rain<<< until noon.","timestamp":1800000010},{"session_id":"deleted","message_id":9,"role":"user","snippet":">>>Rain<<<","timestamp":1}]}'
    ;;
  rewind)
    if [ "$6" = "1" ]; then echo '{"removed":2}'; else echo '{"error":"That is not one of your messages"}'; fi
    ;;
  connectors)
    echo '{"entries":[{"name":"docs","description":"Library docs.","url":"https://docs.example/mcp","auth":"none"},{"name":"tasks","description":"Tasks.","url":"https://tasks.example/mcp","auth":"oauth"},{"name":"bank","description":"Money.","url":"https://bank.example/mcp","auth":"setup"}]}'
    ;;
  sign-in)
    echo '{"auth_url":"https://tasks.example/authorize?state=s1"}'
    while read redirect; do
      case "$redirect" in
        *state=s1*) echo '{"status":"approved"}'; exit 0 ;;
        *) echo '{"refused":"OAuth callback state mismatch"}' ;;
      esac
    done
    ;;
  sign-out)
    echo '{"removed":true}'
    ;;
esac
`;

async function runEvents(baseUrl: string, sessionId: string): Promise<{ type: string }[]> {
  const response = await fetch(`${baseUrl}/api/chat/sessions/${sessionId}/run`);
  const events: { type: string }[] = [];

  for await (const serverSentEvent of serverSentEvents(response.body!)) {
    events.push(JSON.parse(serverSentEvent.data));
  }

  return events;
}

describe('Olympian API over a stub Hermes', () => {
  let app: INestApplication;
  let hermes: StubHermes;
  let baseUrl: string;

  beforeAll(async () => {
    hermes = await startStubHermes(API_KEY);

    const hermesHome = await mkdtemp(join(tmpdir(), 'olympian-hermes-'));
    const outputDirectory = join(hermesHome, 'cron', 'output', 'aaaaaaaaaaaa');

    await mkdir(outputDirectory, { recursive: true });
    await writeFile(join(outputDirectory, '2026-12-04_08-00-00.md'), 'Yesterday');
    await writeFile(
      join(outputDirectory, '2026-12-05_08-00-00.md'),
      'Saved to /workspace/reports/week.md',
    );
    await mkdir(join(hermesHome, 'cache', 'documents'), { recursive: true });
    await writeFile(join(hermesHome, 'cache', 'documents', 'photo.png'), 'not really a png');

    process.env.HERMES_API_URL = hermes.url;
    process.env.HERMES_API_KEY = API_KEY;
    process.env.GITHUB_API_URL = hermes.url;
    process.env.MODEL_URL = hermes.url;
    process.env.MODEL_KEY = API_KEY;
    process.env.MODEL_NAME = 'large-model';
    process.env.MODEL_SLOTS = '2';
    process.env.MODEL_CONTEXT = '131072';
    process.env.HERMES_HOME = hermesHome;
    process.env.WORKSPACE_DIR = await mkdtemp(join(tmpdir(), 'olympian-workspace-'));
    await mkdir(join(process.env.WORKSPACE_DIR, 'reports'));
    await writeFile(join(process.env.WORKSPACE_DIR, 'reports', 'week.md'), '# Week');
    await symlink('/etc/hostname', join(process.env.WORKSPACE_DIR, 'way-out'));
    process.env.DATA_DIR = await mkdtemp(join(tmpdir(), 'olympian-data-'));
    await mkdir(join(hermesHome, 'logs'));
    await writeFile(
      join(hermesHome, 'logs', 'errors.log'),
      [
        '2026-12-05 09:00:00,100 WARNING [api_1] agent.tool_executor: Tool terminal returned error',
        '2026-12-05 09:00:01,100 ERROR gateway.run: Model call failed',
        'Traceback (most recent call last):',
        '2026-12-05 09:00:02,100 ERROR gateway.run: Model call failed',
      ].join('\n'),
    );
    await writeFile(
      join(hermesHome, 'config.yaml'),
      [
        'model:',
        '  default: large-model',
        'providers:',
        '  custom:',
        '    extra_body:',
        '      chat_template_kwargs:',
        '        preserve_thinking: false',
        '',
      ].join('\n'),
    );
    await writeFile(join(hermesHome, 'hermes-stub'), PLUGIN_STUB);
    await chmod(join(hermesHome, 'hermes-stub'), 0o755);
    process.env.HERMES_COMMAND = join(hermesHome, 'hermes-stub');
    // Never the real unit: connecting a service restarts whatever this names.
    process.env.HERMES_GATEWAY_UNIT = 'olympian-e2e-no-such-unit.service';
    process.env.VOICE_TRANSCRIPTION_MODEL = 'listening-model';
    process.env.VOICE_SPEECH_MODEL = 'speaking-model';
    process.env.VAPID_PUBLIC_KEY = '';
    process.env.ALLOWED_LOGINS = '';

    const { AppModule } = await import('../src/app.module.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');
    baseUrl = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await app.close();
    await hermes.close();
  });

  it('reports the gateway as reachable', async () => {
    await request(baseUrl).get('/api/health').expect(200, { hermes: true });
  });

  it("shows a chat's helpers while they work, a helper's own helpers among them", async () => {
    const asPlugin = { authorization: `Bearer ${API_KEY}` };
    const helpers = async () =>
      (await request(baseUrl).get('/api/chat/sessions/api_1').expect(200)).body.helpers;

    await request(baseUrl)
      .post('/api/helpers/hooks/started')
      .send({ parentSessionId: 'api_1', childSessionId: 'child_1', goal: 'Read up' })
      .expect(403);
    await request(baseUrl)
      .post('/api/helpers/hooks/started')
      .set(asPlugin)
      .send({ parentSessionId: 'api_1', childSessionId: 'child_1', goal: 'Read up on Doggerland' })
      .expect(204);
    await request(baseUrl)
      .post('/api/helpers/hooks/started')
      .set(asPlugin)
      .send({ parentSessionId: 'child_1', childSessionId: 'child_2', goal: 'Find maps' })
      .expect(204);

    expect((await helpers()).map((helper: { goal: string }) => helper.goal)).toEqual([
      'Read up on Doggerland',
      'Find maps',
    ]);

    await request(baseUrl)
      .post('/api/helpers/hooks/stopped')
      .set(asPlugin)
      .send({ childSessionId: 'child_1' })
      .expect(204);
    await request(baseUrl)
      .post('/api/helpers/hooks/stopped')
      .set(asPlugin)
      .send({ childSessionId: 'child_2' })
      .expect(204);

    expect(await helpers()).toEqual([]);
  });

  it('lists sessions and reads one with its messages oldest first', async () => {
    const list = await request(baseUrl).get('/api/chat/sessions').expect(200);

    expect(list.body).toEqual([
      {
        id: 'api_1',
        title: 'Leeds weather',
        preview: 'Weather in Leeds?',
        lastActiveAt: '2027-01-15T08:00:00.000Z',
        running: false,
        helpers: [],
        compacting: false,
        pinned: false,
        projectId: null,
        approvesUnasked: false,
        tokens: 1500,
        estimatedContextTokens: null,
      },
    ]);

    const detail = await request(baseUrl).get('/api/chat/sessions/api_1').expect(200);

    expect(detail.body.messages.map((message: { content: string }) => message.content)).toEqual([
      'Weather in Leeds?',
      'Rain until noon.',
    ]);
  });

  it('keeps a missing session a 404 and rejects an empty message', async () => {
    await request(baseUrl).get('/api/chat/sessions/missing').expect(404);
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: ' ' })
      .expect(400);
  });

  it('holds a run, replays it to a late viewer, and refuses a second message meanwhile', async () => {
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: 'Weather in Leeds?' })
      .expect(202);

    const whileRunning = await request(baseUrl).get('/api/chat/sessions/api_1').expect(200);

    expect(whileRunning.body.running).toBe(true);
    expect((await request(baseUrl).get('/api/chat/sessions/running').expect(200)).body).toEqual({
      running: 1,
      free: 1,
    });
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: 'Again' })
      .expect(409);

    await request(baseUrl)
      .post('/api/chat/sessions/api_1/steer')
      .send({ message: 'Use Celsius' })
      .expect(204);
    expect(hermes.requests).toContain('POST /v1/runs/run_1/steer');

    const lateViewer = runEvents(baseUrl, 'api_1');

    setTimeout(() => hermes.finishStream(), 50);

    expect(await lateViewer).toEqual([
      { type: 'started', runId: 'run_1' },
      { type: 'tool', name: 'web_search', status: 'started', preview: 'leeds weather' },
      { type: 'delta', text: 'Rain ' },
      { type: 'delta', text: 'until noon.' },
      { type: 'completed', content: 'Rain until noon.' },
      { type: 'done' },
    ]);

    const afterwards = await request(baseUrl).get('/api/chat/sessions/api_1').expect(200);

    expect(afterwards.body.running).toBe(false);
    expect(afterwards.body.messages.at(-1).stats).toMatchObject({
      tokensPerSecond: 51.3,
      outputTokens: 300,
      inputTokens: 1200,
    });
    expect(afterwards.body.messages[0].stats).toBeNull();
    expect(await runEvents(baseUrl, 'api_1')).toEqual([]);
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/steer')
      .send({ message: 'Too late' })
      .expect(409);
  });

  it('pins and duplicates a session, and refuses an image that is not one', async () => {
    const pinned = await request(baseUrl)
      .patch('/api/chat/sessions/api_1')
      .send({ pinned: true })
      .expect(200);

    expect(pinned.body.id).toBe('api_1');
    await request(baseUrl).post('/api/chat/sessions/api_1/duplicate').expect(201);
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: 'Look', images: ['data:text/html;base64,PGI+'] })
      .expect(400);
  });

  it('lists the workspace, downloads a file, and keeps a reader inside it', async () => {
    const root = await request(baseUrl).get('/api/files').expect(200);

    expect(root.body.entries.map((entry: { name: string }) => entry.name)).toContain('reports');

    const folder = await request(baseUrl).get('/api/files?path=reports').expect(200);

    expect(folder.body.entries).toMatchObject([
      { name: 'week.md', path: 'reports/week.md', size: 6 },
    ]);

    const download = await request(baseUrl)
      .get('/api/files/content?path=reports/week.md')
      .expect(200);

    expect(download.headers['content-disposition']).toContain('attachment');
    expect(download.headers['content-type']).toBe('application/octet-stream');
    await request(baseUrl).get('/api/files/content?path=../../etc/hostname').expect(404);
    await request(baseUrl).get('/api/files/content?path=way-out').expect(404);
    await request(baseUrl).get('/api/files?path=%2Fetc').expect(404);
  });

  it('reads memory as empty, saves entries in the file Hermes reads, and holds the limit', async () => {
    const empty = await request(baseUrl).get('/api/memory').expect(200);

    expect(empty.body.user).toEqual({ entries: [], used: 0, limit: 1375 });

    const saved = await request(baseUrl)
      .put('/api/memory')
      .send({ store: 'user', entries: ['Lives in Somerset', 'Prefers short answers'] })
      .expect(200);

    expect(saved.body.user.entries).toHaveLength(2);
    expect(await readFile(join(process.env.HERMES_HOME!, 'memories', 'USER.md'), 'utf8')).toBe(
      'Lives in Somerset\n§\nPrefers short answers',
    );
    await request(baseUrl)
      .put('/api/memory')
      .send({ store: 'user', entries: ['x'.repeat(1400)] })
      .expect(400);
  });

  it('takes uploads into the workspace under safe names, numbers a clash, and deletes a file', async () => {
    const first = await request(baseUrl)
      .post('/api/files?path=uploads')
      .attach('files', Buffer.from('one'), '../../escape.txt')
      .expect(201);
    const second = await request(baseUrl)
      .post('/api/files?path=uploads')
      .attach('files', Buffer.from('two'), 'escape.txt')
      .expect(201);

    expect(first.body).toMatchObject([{ name: 'escape.txt', path: 'uploads/escape.txt', size: 3 }]);
    expect(second.body).toMatchObject([{ path: 'uploads/escape-2.txt' }]);
    await request(baseUrl)
      .post('/api/files?path=../outside')
      .attach('files', Buffer.from('x'), 'x.txt')
      .expect(400);
    await request(baseUrl).delete('/api/files?path=uploads/escape-2.txt').expect(204);
    await request(baseUrl).delete('/api/files?path=uploads/escape-2.txt').expect(404);
    await request(baseUrl).delete('/api/files?path=reports').expect(404);
  });

  it('keeps what another app shares and opens a chat that carries it', async () => {
    const shared = await request(baseUrl)
      .post('/api/files/share')
      .field('title', 'A page')
      .field('url', 'https://example.com')
      .attach('files', Buffer.from('%PDF'), 'paper.pdf')
      .expect(303);
    const opening = new URL(shared.headers.location, baseUrl).searchParams;

    expect(opening.get('text')).toBe('A page\nhttps://example.com');
    expect(opening.getAll('file')).toEqual(['uploads/paper.pdf']);
  });

  it('sends attached files as paths the assistant can open, with the model asked for', async () => {
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: 'Summarise this', files: ['uploads/paper.pdf'], model: 'small-model' })
      .expect(202);
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(hermes.lastChatBody()).toEqual({
      message: 'Summarise this\n\n[File attached at: /workspace/uploads/paper.pdf]',
      model: 'small-model',
      provider: 'custom',
      require_model_lock: true,
      model_options: { reasoning: { effort: 'low' } },
    });
    await request(baseUrl).post('/api/chat/sessions/api_1/stop').expect(204);
    await new Promise((resolve) => setTimeout(resolve, 50));
  });

  it('shows a stored message with its attached file and serves its image only from the cache', async () => {
    const savedImage = join(process.env.HERMES_HOME!, 'cache', 'documents', 'photo.png');

    hermes.storedUserText.value = [
      'Look',
      `[Image attached at: ${savedImage}]\n[screenshot]`,
      '[Image attached at: /etc/hostname]',
      '[File attached at: /workspace/uploads/paper.pdf]',
    ].join('\n\n');

    const detail = await request(baseUrl).get('/api/chat/sessions/api_1').expect(200);

    expect(detail.body.messages[0]).toMatchObject({
      content: 'Look',
      images: 2,
      files: ['uploads/paper.pdf'],
    });

    const image = await request(baseUrl)
      .get('/api/chat/sessions/api_1/messages/1/images/0')
      .expect(200);

    expect(image.headers['content-type']).toBe('image/png');
    await request(baseUrl).get('/api/chat/sessions/api_1/messages/1/images/1').expect(404);
    await request(baseUrl).get('/api/chat/sessions/api_1/messages/1/images/5').expect(404);
    hermes.storedUserText.value = 'Weather in Leeds?';
  });

  it('reports the models on offer, which is loaded and which is busy', async () => {
    const overview = await request(baseUrl).get('/api/model').expect(200);

    expect(overview.body).toEqual({
      reachable: true,
      default: 'large-model',
      contextTokens: 131072,
      models: [
        { id: 'small-model', loaded: false, busy: false },
        { id: 'large-model', loaded: true, busy: true },
      ],
      cloud: { connected: false, models: [] },
    });
  });

  it('keeps the cloud shortlist and key apart from the local models, and refuses a short key', async () => {
    await request(baseUrl).put('/api/model/cloud/key').send({ key: 'short' }).expect(400);

    const unlisted = await request(baseUrl)
      .post('/api/model/cloud/shortlist/remove')
      .send({ id: 'vendor/model' })
      .expect(200);

    expect(unlisted.body.cloud).toEqual({ connected: false, models: [] });
    expect((await request(baseUrl).delete('/api/model/cloud/key').expect(200)).body.cloud).toEqual({
      connected: false,
      models: [],
    });
    expect((await request(baseUrl).get('/api/model/cloud/credit').expect(200)).body).toEqual({
      remaining: null,
    });
  });

  it('lists the installed skills', async () => {
    const skills = await request(baseUrl).get('/api/skills').expect(200);

    expect(skills.body).toEqual([
      { name: 'arxiv', description: 'Search papers', category: 'research' },
    ]);
  });

  it('stops a run by telling Hermes and closing its connection', async () => {
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: 'Weather in Leeds?' })
      .expect(202);

    const viewer = runEvents(baseUrl, 'api_1');

    await request(baseUrl).post('/api/chat/sessions/api_1/stop').expect(204);
    await hermes.streamClosed;

    expect(hermes.requests).toContain('POST /v1/runs/run_1/stop');
    expect((await viewer).slice(-2)).toEqual([
      { type: 'failed', message: 'Stopped' },
      { type: 'done' },
    ]);
  });

  it('creates and pauses a job, and reads its runs newest first', async () => {
    const created = await request(baseUrl)
      .post('/api/schedule/jobs')
      .send({ name: 'Morning news', schedule: 'every day 8am', prompt: 'Summarise the news' })
      .expect(201);

    expect(created.body).toMatchObject({
      id: 'aaaaaaaaaaaa',
      schedule: 'every day 8am',
      paused: false,
    });

    const paused = await request(baseUrl).post('/api/schedule/jobs/aaaaaaaaaaaa/pause').expect(200);

    expect(paused.body.paused).toBe(true);

    const runStarted = { jobId: 'aaaaaaaaaaaa', sessionId: 'local-abc' };

    expect(created.body.runSessionId).toBeNull();
    await request(baseUrl).post('/api/schedule/hooks/run-started').send(runStarted).expect(403);
    await request(baseUrl)
      .post('/api/schedule/hooks/run-started')
      .set({ authorization: `Bearer ${API_KEY}` })
      .send(runStarted)
      .expect(204);
    expect((await request(baseUrl).get('/api/schedule/jobs').expect(200)).body).toMatchObject([
      { id: 'aaaaaaaaaaaa', runSessionId: 'local-abc' },
    ]);

    const runs = await request(baseUrl).get('/api/schedule/jobs/aaaaaaaaaaaa/runs').expect(200);

    expect(runs.body).toEqual([
      {
        ranAt: '2026-12-05T08:00:00',
        output: 'Saved to /workspace/reports/week.md',
        files: ['reports/week.md'],
      },
      { ranAt: '2026-12-04T08:00:00', output: 'Yesterday', files: [] },
    ]);
  });

  it('starts a watch as a job told to say only what changed', async () => {
    const created = await request(baseUrl)
      .post('/api/schedule/jobs/watch')
      .send({ subject: 'The price of the Fuji X100VI', schedule: 'every day 8am' })
      .expect(201);

    expect(created.body).toMatchObject({
      name: 'The price of the Fuji X100VI',
      watch: 'The price of the Fuji X100VI',
    });
    expect(created.body.prompt).toMatch(
      /\/workspace\/watches\/the-price-of-the-fuji-x100vi-\w+\.md/,
    );
    await request(baseUrl).post('/api/schedule/jobs/watch').send({ subject: ' ' }).expect(400);
  });

  it('asks the model to think a little for Standard, skip thinking for a quick reply, and write a report when researching', async () => {
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: 'Which is nearer, Bath or Bristol?' })
      .expect(202);
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(hermes.lastChatBody()).toEqual({
      message: 'Which is nearer, Bath or Bristol?',
      model_options: { reasoning: { effort: 'low' } },
    });
    await request(baseUrl).post('/api/chat/sessions/api_1/stop').expect(204);
    await new Promise((resolve) => setTimeout(resolve, 50));

    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: 'What is the capital of France?', mode: 'quick' })
      .expect(202);
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(hermes.lastChatBody()).toEqual({
      message: 'What is the capital of France?',
      model_options: { reasoning: { enabled: false } },
    });
    await request(baseUrl).post('/api/chat/sessions/api_1/stop').expect(204);
    await new Promise((resolve) => setTimeout(resolve, 50));

    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: 'How do heat pumps compare?', mode: 'research' })
      .expect(202);
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(hermes.lastChatBody()).toMatchObject({
      model_options: { reasoning: { effort: 'high' } },
      instructions: expect.stringContaining('/workspace/research'),
    });
    await request(baseUrl).post('/api/chat/sessions/api_1/stop').expect(204);
    await new Promise((resolve) => setTimeout(resolve, 50));

    const sessions = (await request(baseUrl).get('/api/chat/sessions').expect(200)).body;

    expect(sessions.find((session: { id: string }) => session.id === 'api_1')).toMatchObject({
      replyMode: 'research',
    });
  });

  it("keeps whether the model rereads earlier turns' thinking, and refuses while a reply is being written", async () => {
    const profileConfig = join(process.env.HERMES_HOME!, 'config.yaml');

    await request(baseUrl).get('/api/thinking').expect(200, { keepEarlierThinking: false });
    await request(baseUrl)
      .put('/api/thinking')
      .send({ keepEarlierThinking: true })
      .expect(200, { keepEarlierThinking: true });

    expect(await readFile(profileConfig, 'utf8')).toContain('        preserve_thinking: true\n');
    await request(baseUrl).get('/api/thinking').expect(200, { keepEarlierThinking: true });
    await request(baseUrl).put('/api/thinking').send({ keepEarlierThinking: 'yes' }).expect(400);

    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: 'Still there?' })
      .expect(202);
    await new Promise((resolve) => setTimeout(resolve, 50));
    await request(baseUrl).put('/api/thinking').send({ keepEarlierThinking: false }).expect(409);
    await request(baseUrl).post('/api/chat/sessions/api_1/stop').expect(204);
    await new Promise((resolve) => setTimeout(resolve, 50));

    await request(baseUrl).put('/api/thinking').send({ keepEarlierThinking: false }).expect(200);
    expect(await readFile(profileConfig, 'utf8')).toContain('        preserve_thinking: false\n');
  });

  it('starts making a chat shorter, and refuses while a reply is being written', async () => {
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: 'Still there?' })
      .expect(202);
    await request(baseUrl).post('/api/chat/sessions/api_1/compact').send({}).expect(409);
    await request(baseUrl).post('/api/chat/sessions/api_1/stop').expect(204);
    await new Promise((resolve) => setTimeout(resolve, 50));
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/compact')
      .send({ thorough: true })
      .expect(202);
  });

  it('runs a flow step by step in a chat of its own, and records how each went', async () => {
    await request(baseUrl).post('/api/flows').send({ name: 'No steps', steps: [] }).expect(400);

    const created = await request(baseUrl)
      .post('/api/flows')
      .send({
        name: 'Weather digest',
        projectId: null,
        trigger: { type: 'manual' },
        steps: [
          { id: 'look', name: 'Look', prompt: 'Find the forecast.', mode: 'quick' },
          { id: 'write', name: 'Write', prompt: 'Write it up.', mode: 'thorough' },
        ],
        endings: [{ type: 'file' }],
      })
      .expect(201);
    const flowId = created.body.id as string;

    expect(created.body.latestRun).toBeNull();

    const queued = await request(baseUrl).post(`/api/flows/${flowId}/run`).send({}).expect(201);

    expect(queued.body).toMatchObject({ status: 'queued', startedBy: 'By hand' });
    await new Promise((resolve) => setTimeout(resolve, 100));

    const [underWay] = (await request(baseUrl).get('/api/flows').expect(200)).body;

    expect(underWay.latestRun).toMatchObject({ status: 'running', sessionId: 'api_1' });
    expect(underWay.latestRun.steps.map((step: { status: string }) => step.status)).toEqual([
      'running',
      'waiting',
    ]);
    expect(underWay.sessionIds).toEqual(['api_1']);
    expect(hermes.lastChatBody().message).toContain(
      'Step 1 of 2 of the flow "Weather digest": Look.',
    );

    hermes.finishStream();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(hermes.lastChatBody().message).toContain('Working from the steps so far:\nWrite it up.');
    hermes.finishStream();
    await new Promise((resolve) => setTimeout(resolve, 100));

    const [finished] = (await request(baseUrl).get(`/api/flows/${flowId}/runs`).expect(200)).body;

    expect(finished.status).toBe('done');
    expect(finished.steps.map((step: { output: string }) => step.output)).toEqual([
      'Rain until noon.',
      'Rain until noon.',
    ]);
    expect(finished.files).toEqual([expect.stringMatching(/^flows\/weather-digest-.*\.md$/)]);
    await request(baseUrl).post(`/api/flows/${flowId}/runs/${finished.id}/stop`).expect(200);
    await request(baseUrl).delete(`/api/flows/${flowId}`).expect(204);
    expect((await request(baseUrl).get('/api/flows').expect(200)).body).toEqual([]);
  });

  it('hands a flow on to another once it has the go-ahead, and never in a circle', async () => {
    const step = { id: 'only', name: 'Only', prompt: 'Do it.', mode: 'quick' };
    const flowBody = { projectId: null, trigger: { type: 'manual' }, steps: [step] };
    const second = await request(baseUrl)
      .post('/api/flows')
      .send({ ...flowBody, name: 'Second', endings: [] })
      .expect(201);
    const secondId = second.body.id as string;
    const first = await request(baseUrl)
      .post('/api/flows')
      .send({
        ...flowBody,
        name: 'First',
        endings: [{ type: 'flow', flowId: secondId, askFirst: true }],
      })
      .expect(201);
    const firstId = first.body.id as string;

    await request(baseUrl)
      .patch(`/api/flows/${secondId}`)
      .send({ endings: [{ type: 'flow', flowId: firstId }] })
      .expect(400);

    const started = await request(baseUrl)
      .post(`/api/flows/${firstId}/run`)
      .send({ source: 'chat', input: 'The new model' })
      .expect(201);

    expect(started.body.startedBy).toBe('A chat');
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(hermes.lastChatBody().message).toContain('<report>\nThe new model\n</report>');
    await request(baseUrl).post(`/api/flows/${firstId}/run`).send({ source: 'chat' }).expect(409);
    hermes.finishStream();
    await new Promise((resolve) => setTimeout(resolve, 100));

    const [asking] = (await request(baseUrl).get(`/api/flows/${firstId}/runs`).expect(200)).body;

    expect(asking.status).toBe('done');
    expect(asking.handovers).toEqual([
      { flowId: secondId, name: 'Second', status: 'asking', runId: null, note: null },
    ]);
    expect((await request(baseUrl).get('/api/inbox').expect(200)).body.items).toEqual([
      {
        kind: 'handover',
        flowId: firstId,
        runId: asking.id,
        targetFlowId: secondId,
        flowName: 'First',
        targetName: 'Second',
        detail: 'Rain until noon.',
      },
    ]);
    expect((await request(baseUrl).get(`/api/flows/${secondId}/runs`).expect(200)).body).toEqual(
      [],
    );

    const answered = await request(baseUrl)
      .post(`/api/flows/${firstId}/runs/${asking.id}/handover`)
      .send({ targetFlowId: secondId, start: true })
      .expect(200);

    expect(answered.body.handovers[0]).toMatchObject({ status: 'started', note: null });
    expect((await request(baseUrl).get('/api/inbox').expect(200)).body.items).toEqual([]);
    await new Promise((resolve) => setTimeout(resolve, 100));

    const [handedOn] = (await request(baseUrl).get(`/api/flows/${secondId}/runs`).expect(200)).body;

    expect(handedOn).toMatchObject({ id: answered.body.handovers[0].runId, startedBy: 'First' });
    expect(handedOn.depth).toBe(1);
    expect(hermes.lastChatBody().message).toContain('<report>\nRain until noon.\n</report>');
    hermes.finishStream();
    await new Promise((resolve) => setTimeout(resolve, 100));
    await request(baseUrl).delete(`/api/flows/${secondId}`).expect(204);
    expect((await request(baseUrl).get('/api/flows').expect(200)).body[0].endings).toEqual([]);
    await request(baseUrl).delete(`/api/flows/${firstId}`).expect(204);
  });

  it('starts a flow when its address is called, and when its repository publishes a release', async () => {
    const step = { id: 'only', name: 'Only', prompt: 'Do it.', mode: 'quick' };
    const flowBody = { projectId: null, steps: [step], endings: [] };
    const key = 'ab'.repeat(16);
    const called = await request(baseUrl)
      .post('/api/flows')
      .send({ ...flowBody, name: 'Called', trigger: { type: 'hook', key } })
      .expect(201);
    const calledId = called.body.id as string;

    await request(baseUrl)
      .post(`/api/flows/hooks/${'cd'.repeat(16)}`)
      .send({})
      .expect(404);

    const start = await request(baseUrl)
      .post(`/api/flows/hooks/${key}`)
      .send({ door: 'open' })
      .expect(202);

    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(hermes.lastChatBody().message).toContain('<report>\n{\n  "door": "open"\n}\n</report>');
    hermes.finishStream();
    await new Promise((resolve) => setTimeout(resolve, 100));

    const [calledRun] = (await request(baseUrl).get(`/api/flows/${calledId}/runs`).expect(200))
      .body;

    expect(calledRun).toMatchObject({ id: start.body.runId, startedBy: 'A web call' });
    await request(baseUrl).delete(`/api/flows/${calledId}`).expect(204);
    await request(baseUrl)
      .post('/api/flows')
      .send({ ...flowBody, name: 'Bad', trigger: { type: 'release', repository: 'no-slash' } })
      .expect(400);

    const released = await request(baseUrl)
      .post('/api/flows')
      .send({
        ...flowBody,
        name: 'Released',
        trigger: { type: 'release', repository: 'acme/tool' },
      })
      .expect(201);
    const releasedId = released.body.id as string;
    const { FlowsService } = await import('../src/flows/flows.service.js');
    const flows = app.get(FlowsService);
    const releasedRuns = async () =>
      (await request(baseUrl).get(`/api/flows/${releasedId}/runs`).expect(200)).body;

    await flows.checkReleases();
    expect(await releasedRuns()).toEqual([]);
    hermes.releaseTag.value = 'v2';
    await flows.checkReleases();
    await flows.checkReleases();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(await releasedRuns()).toMatchObject([{ startedBy: 'acme/tool v2' }]);
    expect(hermes.lastChatBody().message).toContain(
      'acme/tool published the release v2 (v2).\n\nhttps://github.test/acme/tool/v2\n\nFaster.',
    );
    hermes.finishStream();
    await new Promise((resolve) => setTimeout(resolve, 100));
    await request(baseUrl).delete(`/api/flows/${releasedId}`).expect(204);
  });

  it('asks whether a step left its condition true, and fails the run when it cannot tell', async () => {
    const guarded = await request(baseUrl)
      .post('/api/flows')
      .send({
        name: 'Guarded',
        projectId: null,
        trigger: { type: 'manual' },
        steps: [
          { id: 'look', name: 'Look', prompt: 'Look.', mode: 'quick', continueIf: 'it rained' },
          { id: 'tell', name: 'Tell', prompt: 'Tell.', mode: 'quick' },
        ],
        endings: [],
      })
      .expect(201);
    const guardedId = guarded.body.id as string;

    expect(guarded.body.steps[1].continueIf).toBeNull();
    await request(baseUrl).post(`/api/flows/${guardedId}/run`).send({}).expect(201);
    await hermes.finishNextStream();
    await vi.waitFor(() =>
      expect(hermes.lastChatBody().message).toContain('decide whether this holds'),
    );
    expect(hermes.lastChatBody().message).toContain('\n\nit rained\n\n');
    await hermes.finishNextStream();

    const guardedRuns = async () =>
      (await request(baseUrl).get(`/api/flows/${guardedId}/runs`).expect(200)).body;

    await vi.waitFor(async () => expect((await guardedRuns())[0].status).toBe('failed'));

    const [unclear] = await guardedRuns();

    expect(unclear).toMatchObject({
      status: 'failed',
      error: 'Look: it could not be told whether the flow should go on',
      endedEarly: null,
    });
    expect(unclear.steps.map((step: { status: string }) => step.status)).toEqual([
      'done',
      'waiting',
    ]);
    await request(baseUrl).delete(`/api/flows/${guardedId}`).expect(204);
  });

  it('refuses a job id that is not one of Hermes ids', async () => {
    await request(baseUrl).get('/api/schedule/jobs/..%2F..%2Fetc/runs').expect(404);
  });

  it('stops for an approval, passes the answer on, and settles when the run moves on', async () => {
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/approval')
      .send({ choice: 'once' })
      .expect(409);

    hermes.asksApproval.value = true;
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: 'Clean up', location: { latitude: 51.01549, longitude: -3.10681 } })
      .expect(202);
    hermes.asksApproval.value = false;

    const viewer = runEvents(baseUrl, 'api_1');

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(hermes.lastChatBody().instructions).toContain('latitude 51.015, longitude -3.107');
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/approval')
      .send({ choice: 'always-and-forever' })
      .expect(400);
    expect((await request(baseUrl).get('/api/inbox').expect(200)).body.items).toEqual([
      {
        kind: 'approval',
        sessionId: 'api_1',
        detail: 'rm -rf build',
        choices: ['once', 'session', 'deny'],
      },
    ]);
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/approval')
      .send({ choice: 'once' })
      .expect(204);
    expect((await request(baseUrl).get('/api/activity').expect(200)).body.entries[0]).toMatchObject(
      {
        sessionId: 'api_1',
        service: null,
        action: 'command',
        detail: 'rm -rf build',
        approval: 'once',
        outcome: 'completed',
      },
    );
    expect(hermes.requests).toContain('POST /v1/runs/run_1/approval');
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/rewind')
      .send({ messageId: '1' })
      .expect(409);
    hermes.finishStream();

    expect((await viewer).slice(3, 6)).toEqual([
      {
        type: 'approval',
        command: 'rm -rf build',
        description: 'Deletes a folder',
        choices: ['once', 'session', 'deny'],
      },
      { type: 'approval-settled' },
      { type: 'delta', text: 'until noon.' },
    ]);
  });

  it('approves for the person in a chat that approves by itself, and asks again once it does not', async () => {
    const unasked = await request(baseUrl)
      .patch('/api/chat/sessions/api_1')
      .send({ approvesUnasked: true })
      .expect(200);

    expect(unasked.body.approvesUnasked).toBe(true);

    const approvalsBefore = hermes.requests.filter((sent) => sent.endsWith('/approval')).length;

    hermes.asksApproval.value = true;
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: 'Clean up again' })
      .expect(202);
    hermes.asksApproval.value = false;
    await new Promise((resolve) => setTimeout(resolve, 150));

    expect(hermes.requests.filter((sent) => sent.endsWith('/approval')).length).toBe(
      approvalsBefore + 1,
    );
    expect((await request(baseUrl).get('/api/activity').expect(200)).body.entries[0]).toMatchObject(
      { sessionId: 'api_1', approval: 'once' },
    );
    hermes.finishStream();
    await new Promise((resolve) => setTimeout(resolve, 50));

    const asking = await request(baseUrl)
      .patch('/api/chat/sessions/api_1')
      .send({ approvesUnasked: false })
      .expect(200);

    expect(asking.body.approvesUnasked).toBe(false);
  });

  it('finds messages in chats that still exist, with the match marked', async () => {
    const hits = await request(baseUrl).get('/api/chat/sessions/search?q=rain').expect(200);

    expect(hits.body).toEqual([
      {
        sessionId: 'api_1',
        messageId: '2',
        title: 'Leeds weather',
        role: 'assistant',
        parts: [
          { text: '...', match: false },
          { text: 'Rain', match: true },
          { text: ' until noon.', match: false },
        ],
        sentAt: '2027-01-15T08:00:10.000Z',
      },
    ]);
    await request(baseUrl).get('/api/chat/sessions/search?q=').expect(400);
  });

  it('goes back to a message, and says why when Hermes refuses', async () => {
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/rewind')
      .send({ messageId: '1' })
      .expect(204);

    const refused = await request(baseUrl)
      .post('/api/chat/sessions/api_1/rewind')
      .send({ messageId: '2' })
      .expect(409);

    expect(refused.body.message).toBe('That is not one of your messages');
  });

  it('keeps a run as a workspace file a chat can open', async () => {
    const kept = await request(baseUrl)
      .post('/api/schedule/jobs/aaaaaaaaaaaa/runs/2026-12-04T08:00:00/file')
      .expect(201);

    expect(kept.body.path).toBe('uploads/Morning news 2026-12-04_08-00-00.md');
    expect(await readFile(join(process.env.WORKSPACE_DIR!, kept.body.path), 'utf8')).toBe(
      'Yesterday',
    );
    await request(baseUrl)
      .post('/api/schedule/jobs/aaaaaaaaaaaa/runs/2026-01-01T00:00:00/file')
      .expect(404);
  });

  it('reports memory, both services and the log with a repeated problem counted once', async () => {
    const system = await request(baseUrl).get('/api/health/system').expect(200);

    expect(system.body.memory.totalBytes).toBeGreaterThan(system.body.memory.availableBytes);

    const load = await request(baseUrl).get('/api/health/load').expect(200);

    expect(Object.keys(load.body)).toEqual(['memory', 'gpu', 'speed']);
    expect(load.body.speed).toEqual({
      generating: true,
      liveTokensPerSecond: 48,
      lastTokensPerSecond: 51.3,
      lastContextTokens: 36476,
      lastSecondsToFirstToken: 1.2,
    });
    expect(load.body.memory.totalBytes).toBe(system.body.memory.totalBytes);
    expect(system.body.services).toEqual([
      { name: 'Assistant', running: true, detail: null },
      { name: 'Model server', running: true, detail: 'large-model' },
    ]);
    expect(system.body.problems).toMatchObject([
      { level: 'error', source: 'gateway.run', message: 'Model call failed', count: 2 },
      { level: 'warning', source: 'agent.tool_executor', count: 1 },
    ]);
  });

  it('changes the character where Hermes reads it, and restores the one it ships with', async () => {
    const shipped = await request(baseUrl).get('/api/character').expect(200);

    expect(shipped.body).toMatchObject({ changed: false, limit: 8000 });
    expect(shipped.body.text).not.toBe('');

    const changed = await request(baseUrl)
      .put('/api/character')
      .send({ text: 'Be brief.' })
      .expect(200);

    expect(changed.body).toMatchObject({ text: 'Be brief.', changed: true });
    expect(await readFile(join(process.env.HERMES_HOME!, 'SOUL.md'), 'utf8')).toBe('Be brief.\n');
    await request(baseUrl).put('/api/character').send({ text: ' ' }).expect(400);

    const restored = await request(baseUrl).delete('/api/character').expect(200);

    expect(restored.body).toEqual(shipped.body);
  });

  it('connects a service that answers, writes it where Hermes reads it, and removes it', async () => {
    const service = { name: 'notes', url: `${hermes.url}/mcp` };

    const refused = await request(baseUrl).post('/api/connections').send(service).expect(400);

    expect(refused.body.message).toBe('That service refused the request. Check the token.');
    await request(baseUrl)
      .post('/api/connections')
      .send({ name: 'nowhere', url: 'http://127.0.0.1:9/mcp' })
      .expect(400);

    const connected = await request(baseUrl)
      .post('/api/connections')
      .send({ ...service, token: API_KEY })
      .expect(201);

    expect(connected.body).toEqual([
      {
        ...service,
        account: null,
        usedIn: { everywhere: false, general: false, projectIds: [] },
        readsUnasked: false,
        secured: true,
        askFirst: true,
        enabled: true,
        signIn: false,
        clientSetup: null,
      },
    ]);

    const suggestions = await request(baseUrl).get('/api/connections/suggestions').expect(200);

    expect(suggestions.body.map((suggestion: { name: string }) => suggestion.name)).toEqual([
      'gmail',
      'google-calendar',
      'github',
      'docs',
      'tasks',
    ]);
    expect(suggestions.body[0]).toMatchObject({
      name: 'gmail',
      signIn: true,
      client: { redirectUri: 'http://localhost:8976/callback' },
    });
    expect(suggestions.body[4]).toMatchObject({ signIn: true, tokenHint: null, client: null });

    const profileConfig = join(process.env.HERMES_HOME!, 'config.yaml');
    const written = await readFile(profileConfig, 'utf8');

    expect(written).toContain('model:\n  default: large-model\n');
    expect(written).toContain('mcp_servers:\n  "notes":\n');
    expect(written).toContain(`Bearer ${API_KEY}`);
    expect(written).toContain('    enabled: true\n    trust: untrusted\n');

    const trusted = await request(baseUrl)
      .patch('/api/connections/notes')
      .send({ askFirst: false, enabled: false })
      .expect(200);

    expect(trusted.body[0]).toMatchObject({ askFirst: false, enabled: false });
    expect(await readFile(profileConfig, 'utf8')).toContain('    enabled: false\n    headers:');

    const toolUse = { toolName: 'mcp__notes__read', sessionId: '' };
    const asPlugin = { authorization: `Bearer ${API_KEY}` };

    await request(baseUrl).post('/api/connections/hooks/tool-use').send(toolUse).expect(403);
    expect(
      (
        await request(baseUrl)
          .post('/api/connections/hooks/tool-use')
          .set(asPlugin)
          .send(toolUse)
          .expect(200)
      ).body,
    ).toMatchObject({ allowed: false, message: expect.stringContaining('"notes" is not allowed') });
    expect((await request(baseUrl).get('/api/activity').expect(200)).body.entries[0]).toMatchObject(
      { service: 'notes', action: 'read', outcome: 'denied', sessionId: null },
    );

    const placed = await request(baseUrl)
      .patch('/api/connections/notes')
      .send({ account: 'Mine', usedIn: { general: true, projectIds: [] } })
      .expect(200);

    expect(placed.body[0]).toMatchObject({ account: 'Mine', usedIn: { general: true } });
    await request(baseUrl)
      .post('/api/connections/hooks/tool-use')
      .set(asPlugin)
      .send(toolUse)
      .expect(200, { allowed: true, message: null });
    await request(baseUrl)
      .post('/api/connections/hooks/tool-use')
      .set(asPlugin)
      .send({ toolName: 'terminal' })
      .expect(200, { allowed: true, message: null });
    await request(baseUrl)
      .post('/api/connections/hooks/read-question')
      .set(asPlugin)
      .send(toolUse)
      .expect(200, { answered: false });
    await request(baseUrl).patch('/api/connections/notes').send({ readsUnasked: true }).expect(200);
    await request(baseUrl)
      .post('/api/connections/hooks/read-question')
      .set(asPlugin)
      .send(toolUse)
      .expect(200, { answered: true });
    await request(baseUrl).patch('/api/connections/notes').send({}).expect(400);
    await request(baseUrl).patch('/api/connections/absent').send({ enabled: true }).expect(404);
    await request(baseUrl)
      .post('/api/connections')
      .send({ ...service, token: API_KEY })
      .expect(409);

    // Hermes rewrites its config when it saves a setting: comments go and its keys land at the end.
    const rewrittenByHermes =
      (await readFile(profileConfig, 'utf8')).replace(/^# ── Connections.*\n/m, '') +
      'gateway:\n  mode: x\n';

    await writeFile(profileConfig, rewrittenByHermes);
    await request(baseUrl).delete('/api/connections/notes').expect(200, []);
    expect(await readFile(profileConfig, 'utf8')).toBe(
      [
        'model:',
        '  default: large-model',
        'providers:',
        '  custom:',
        '    extra_body:',
        '      chat_template_kwargs:',
        '        preserve_thinking: false',
        '',
        'gateway:',
        '  mode: x',
        '',
      ].join('\n'),
    );
    await request(baseUrl).delete('/api/connections/notes').expect(404);
  });

  it('connects a service by signing in, taking the address a phone was sent back to', async () => {
    const tasks = { name: 'tasks', url: `${hermes.url}/mcp` };

    await request(baseUrl)
      .post('/api/connections/sign-ins')
      .send({ name: 'nowhere', url: 'http://127.0.0.1:9/mcp' })
      .expect(400);

    const signIn = await request(baseUrl).post('/api/connections/sign-ins').send(tasks).expect(201);

    expect(signIn.body).toEqual({
      name: 'tasks',
      authUrl: 'https://tasks.example/authorize?state=s1',
      status: 'pending',
      error: null,
    });
    await request(baseUrl).get('/api/connections/sign-ins/absent').expect(404);
    await request(baseUrl)
      .post('/api/connections/sign-ins/tasks/redirect')
      .send({ url: 'http://127.0.0.1:1/callback?code=c&state=other' })
      .expect(200);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect((await request(baseUrl).get('/api/connections/sign-ins/tasks')).body.status).toBe(
      'pending',
    );
    await request(baseUrl)
      .post('/api/connections/sign-ins/tasks/redirect')
      .send({ url: 'http://127.0.0.1:1/callback?code=c&state=s1' })
      .expect(200);
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect((await request(baseUrl).get('/api/connections/sign-ins/tasks')).body.status).toBe(
      'approved',
    );
    expect((await request(baseUrl).get('/api/connections').expect(200)).body).toEqual([
      {
        ...tasks,
        account: null,
        usedIn: { everywhere: false, general: false, projectIds: [] },
        readsUnasked: false,
        secured: false,
        askFirst: true,
        enabled: true,
        signIn: true,
        clientSetup: null,
      },
    ]);
    expect(await readFile(join(process.env.HERMES_HOME!, 'config.yaml'), 'utf8')).toContain(
      '    trust: untrusted\n    auth: oauth\n',
    );
    await request(baseUrl).post('/api/connections/sign-ins').send(tasks).expect(409);
    await request(baseUrl).delete('/api/connections/sign-ins/tasks').expect(204);
    await request(baseUrl).delete('/api/connections/tasks').expect(200, []);
  });

  it('lists what a scheduled task did with a connected service, as the plugin reports it', async () => {
    const used = { jobId: 'job-1', toolName: 'mcp__notes__add_note', detail: '{"text":"milk"}' };

    await request(baseUrl)
      .post('/api/activity/hooks/job-tool')
      .send({ ...used, failed: false })
      .expect(403);
    await request(baseUrl)
      .post('/api/activity/hooks/job-tool')
      .set('Authorization', `Bearer ${API_KEY}`)
      .send({ ...used, toolName: 'terminal', failed: false })
      .expect(204);
    await request(baseUrl)
      .post('/api/activity/hooks/job-tool')
      .set('Authorization', `Bearer ${API_KEY}`)
      .send({ ...used, failed: true, error: 'Not approved.', runId: 'run-1' })
      .expect(204);

    const { entries } = (await request(baseUrl).get('/api/activity').expect(200)).body;
    const jobEntries = entries.filter((entry: { jobId: string | null }) => entry.jobId !== null);

    expect(jobEntries).toMatchObject([
      {
        sessionId: null,
        jobId: 'job-1',
        service: 'notes',
        action: 'add_note',
        detail: '{"text":"milk"}',
        approval: null,
        outcome: 'failed',
        error: 'Not approved.',
      },
    ]);
  });

  it('transcribes a recording and reads text aloud on the model server', async () => {
    await request(baseUrl).get('/api/voice').expect(200, { transcription: true, speech: true });

    const transcript = await request(baseUrl)
      .post('/api/voice/transcription')
      .attach('recording', Buffer.from('RIFF'), 'speech.wav')
      .expect(200);

    expect(transcript.body).toEqual({ text: 'Weather in Leeds?' });
    await request(baseUrl).post('/api/voice/transcription').expect(400);

    const speech = await request(baseUrl)
      .post('/api/voice/speech')
      .send({ text: 'Rain until noon.' })
      .expect(200)
      .expect('Content-Type', /audio\/mpeg/);

    expect(speech.body.toString()).toBe('spoken');
  });

  it('tells every open copy of the app when a reply begins and ends, and when the list changes', async () => {
    const listening = new AbortController();
    const response = await fetch(`${baseUrl}/api/chat/sessions/changes`, {
      signal: listening.signal,
    });
    const changes: object[] = [];
    const reading = (async () => {
      for await (const serverSentEvent of serverSentEvents(response.body!)) {
        changes.push(JSON.parse(serverSentEvent.data));
      }
    })().catch(() => undefined);

    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: 'Weather in Leeds?' })
      .expect(202);
    hermes.finishStream();
    await new Promise((resolve) => setTimeout(resolve, 100));
    await request(baseUrl).patch('/api/chat/sessions/api_1').send({ pinned: true }).expect(200);
    await new Promise((resolve) => setTimeout(resolve, 100));
    listening.abort();
    await reading;

    expect(changes).toEqual([
      { type: 'session', sessionId: 'api_1', running: true },
      { type: 'session', sessionId: 'api_1', running: false },
      { type: 'sessions' },
    ]);
  });

  it('keeps a project: its folder, its notes, and what its chats are told each turn', async () => {
    await request(baseUrl).post('/api/projects').send({ name: ' ' }).expect(400);
    await request(baseUrl)
      .post('/api/chat/sessions')
      .send({ projectId: 'no-such-project' })
      .expect(404);

    const created = await request(baseUrl)
      .post('/api/projects')
      .send({ name: 'Kitchen refit', instructions: 'Prices in pounds.' })
      .expect(201);

    expect(created.body).toMatchObject({
      id: 'kitchen-refit',
      folder: 'projects/kitchen-refit',
      chats: 0,
      notes: '',
    });

    const workspace = await request(baseUrl).get('/api/files').query({ path: 'projects' });

    expect(workspace.body.entries).toMatchObject([{ name: 'kitchen-refit', directory: true }]);

    await request(baseUrl)
      .patch('/api/projects/kitchen-refit')
      .send({ name: 'Kitchen', notes: '5 Dec: oak worktops chosen.' })
      .expect(200);
    for (const folderName of ['kitchen', 'kitchen-refit']) {
      expect(
        await readFile(
          join(process.env.WORKSPACE_DIR!, 'projects', folderName, 'NOTES.md'),
          'utf8',
        ),
      ).toBe('5 Dec: oak worktops chosen.');
    }

    const renamed = await request(baseUrl).get('/api/projects/kitchen-refit');
    const renamedWorkspace = await request(baseUrl).get('/api/files').query({ path: 'projects' });

    expect(renamed.body).toMatchObject({ name: 'Kitchen', folder: 'projects/kitchen' });
    expect(renamedWorkspace.body.entries).toMatchObject([{ name: 'kitchen', directory: true }]);
    await request(baseUrl)
      .patch('/api/projects/kitchen-refit')
      .send({ name: 'Kitchen refit' })
      .expect(200);
    expect((await request(baseUrl).get('/api/projects/kitchen-refit')).body.folder).toBe(
      'projects/kitchen-refit',
    );
    await request(baseUrl).patch('/api/projects/kitchen-refit').send({ name: 'Kitchen' });

    const session = await request(baseUrl)
      .post('/api/chat/sessions')
      .send({ projectId: 'kitchen-refit' })
      .expect(201);

    expect(session.body.projectId).toBe('kitchen-refit');
    expect(session.body.approvesUnasked).toBe(false);
    await request(baseUrl)
      .patch('/api/projects/kitchen-refit')
      .send({ approvesUnasked: true })
      .expect(200);

    const unaskedSession = await request(baseUrl)
      .post('/api/chat/sessions')
      .send({ projectId: 'kitchen-refit' })
      .expect(201);

    expect(unaskedSession.body.approvesUnasked).toBe(true);
    await request(baseUrl)
      .delete(`/api/chat/sessions/${unaskedSession.body.id as string}`)
      .expect(204);

    const sessionAddress = `/api/chat/sessions/${session.body.id as string}`;
    const movedOut = await request(baseUrl).patch(sessionAddress).send({ projectId: null });

    expect(movedOut.body.projectId).toBeNull();
    await request(baseUrl).patch(sessionAddress).send({ projectId: 'no-such-project' }).expect(404);
    expect(
      (await request(baseUrl).patch(sessionAddress).send({ projectId: 'kitchen-refit' })).body
        .projectId,
    ).toBe('kitchen-refit');

    const listed = await request(baseUrl).get('/api/projects').expect(200);

    expect(listed.body).toMatchObject([{ id: 'kitchen-refit', name: 'Kitchen', chats: 1 }]);
    await request(baseUrl).post('/api/projects').send({ name: 'Garden' }).expect(201);
    await request(baseUrl).patch('/api/projects/garden').send({ pinned: true }).expect(200);
    await request(baseUrl).patch('/api/projects/garden').send({ replyMode: 'loud' }).expect(400);
    expect(
      (
        await request(baseUrl)
          .patch('/api/projects/garden')
          .send({ replyMode: 'thorough' })
          .expect(200)
      ).body,
    ).toMatchObject({ replyMode: 'thorough' });

    const pinnedFirst = await request(baseUrl).get('/api/projects');

    expect(pinnedFirst.body).toMatchObject([
      { id: 'garden', pinned: true },
      { id: 'kitchen-refit', pinned: false },
    ]);
    await request(baseUrl).delete('/api/projects/garden').expect(204);

    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: 'Which worktops?' })
      .expect(202);
    await new Promise((resolve) => setTimeout(resolve, 50));

    const instructions = hermes.lastChatBody().instructions as string;

    expect(instructions).toContain('the project "Kitchen"');
    expect(instructions).toContain('starting with /workspace/projects/kitchen/,');
    expect(instructions).toContain('Prices in pounds.');
    expect(instructions).toContain('5 Dec: oak worktops chosen.');
    hermes.finishStream();
    await new Promise((resolve) => setTimeout(resolve, 100));

    await request(baseUrl).delete('/api/projects/kitchen-refit').expect(204);
    await request(baseUrl).get('/api/projects/kitchen-refit').expect(404);

    const emptied = await request(baseUrl).get('/api/files').query({ path: 'projects' });

    expect(emptied.body.entries.map((entry: { name: string }) => entry.name)).not.toContain(
      'kitchen',
    );
    await mkdir(join(process.env.WORKSPACE_DIR!, 'projects', 'kitchen-refit'));

    const remade = await request(baseUrl)
      .post('/api/projects')
      .send({ name: 'Kitchen refit' })
      .expect(201);

    expect(remade.body).toMatchObject({ id: 'kitchen-refit-2', notes: '' });
    await request(baseUrl).delete('/api/projects/kitchen-refit-2').expect(204);

    const afterwards = await request(baseUrl).get('/api/chat/sessions/api_1').expect(200);

    expect(afterwards.body.projectId).toBeNull();
    await rm(join(process.env.WORKSPACE_DIR!, 'projects', 'kitchen-refit'), { recursive: true });
  });

  it("keeps a chat's proposed instructions from every chat until they are approved", async () => {
    const address = '/api/projects/reading';

    await request(baseUrl)
      .post('/api/projects')
      .send({ name: 'Reading', instructions: 'Be brief.' })
      .expect(201);

    const chat = await request(baseUrl)
      .post('/api/chat/sessions')
      .send({ projectId: 'reading' })
      .expect(201);
    const propose = (sessionId: string, instructions: string) =>
      request(baseUrl)
        .post('/api/projects/hooks/instructions-proposed')
        .set({ authorization: `Bearer ${API_KEY}` })
        .send({ sessionId, instructions });
    const proposeInChat = (instructions: string) =>
      propose(chat.body.id as string, instructions).expect(200);

    await request(baseUrl)
      .post('/api/projects/hooks/instructions-proposed')
      .send({ sessionId: chat.body.id, instructions: 'Unsigned.' })
      .expect(403);
    await propose(chat.body.id as string, 'x'.repeat(8001)).expect(400);
    expect((await propose('api_no_project', 'Be long.').expect(200)).body).toEqual({
      projectId: null,
    });
    expect((await proposeInChat('Use headings.')).body).toEqual({ projectId: 'reading' });
    expect((await request(baseUrl).get(address)).body).toMatchObject({
      instructions: 'Be brief.',
      proposedInstructions: 'Use headings.',
    });
    expect((await request(baseUrl).get('/api/inbox')).body.items).toContainEqual({
      kind: 'instructions',
      projectId: 'reading',
      projectName: 'Reading',
      detail: 'Use headings.',
    });

    const declined = await request(baseUrl).patch(address).send({ declineProposal: true });

    expect(declined.body).toMatchObject({
      instructions: 'Be brief.',
      proposedInstructions: null,
    });
    await proposeInChat('Use headings.');
    await proposeInChat('Use tables.');

    const olderApproved = await request(baseUrl)
      .patch(address)
      .send({ instructions: 'Use headings.' });

    expect(olderApproved.body).toMatchObject({
      instructions: 'Use headings.',
      proposedInstructions: 'Use tables.',
    });

    const approved = await request(baseUrl).patch(address).send({ instructions: 'Use tables.' });

    expect(approved.body).toMatchObject({
      instructions: 'Use tables.',
      proposedInstructions: null,
    });
    await request(baseUrl).delete(address).expect(204);
  });

  it('puts a job in a project, briefs its runs on it, and lets it use what the project may', async () => {
    const asPlugin = { authorization: `Bearer ${API_KEY}` };
    const jobAddress = '/api/schedule/jobs/aaaaaaaaaaaa';
    const briefing = () =>
      request(baseUrl)
        .post('/api/projects/hooks/job-briefing')
        .set(asPlugin)
        .send({ jobId: 'aaaaaaaaaaaa' })
        .expect(200);

    await request(baseUrl)
      .post('/api/projects')
      .send({ name: 'Kitchen refit', instructions: 'Measure twice.' })
      .expect(201);
    await request(baseUrl).patch(jobAddress).send({ projectId: 'no-such-project' }).expect(404);
    expect((await briefing()).body).toEqual({ instructions: null });

    const placed = await request(baseUrl)
      .patch(jobAddress)
      .send({ projectId: 'kitchen-refit' })
      .expect(200);

    expect(placed.body.projectId).toBe('kitchen-refit');
    expect((await request(baseUrl).get('/api/schedule/jobs').expect(200)).body).toMatchObject([
      { id: 'aaaaaaaaaaaa', projectId: 'kitchen-refit' },
    ]);
    expect((await briefing()).body.instructions).toContain('Measure twice.');
    await request(baseUrl)
      .post('/api/projects/hooks/job-briefing')
      .send({ jobId: 'aaaaaaaaaaaa' })
      .expect(403);

    const takenOut = await request(baseUrl).patch(jobAddress).send({ projectId: null }).expect(200);

    expect(takenOut.body.projectId).toBeNull();

    const projectChat = await request(baseUrl)
      .post('/api/chat/sessions')
      .send({ projectId: 'kitchen-refit' })
      .expect(201);
    const madeIn = (sessionId: string) =>
      request(baseUrl)
        .post('/api/projects/hooks/job-created')
        .set(asPlugin)
        .send({ jobId: 'aaaaaaaaaaaa', sessionId })
        .expect(200);

    expect((await madeIn('api_no_project')).body).toEqual({ projectId: null });
    expect((await madeIn(projectChat.body.id as string)).body).toEqual({
      projectId: 'kitchen-refit',
    });
    expect((await request(baseUrl).get('/api/schedule/jobs').expect(200)).body).toMatchObject([
      { id: 'aaaaaaaaaaaa', projectId: 'kitchen-refit' },
    ]);
  });

  it('deletes a chat once Hermes lets go of it, trying again while it is held', async () => {
    const deletesBefore = hermes.requests.filter((route) => route.startsWith('DELETE')).length;

    hermes.deleteRefusals.value = 2;
    await request(baseUrl).delete('/api/chat/sessions/api_1').expect(204);

    expect(
      hermes.requests.filter((route) => route.startsWith('DELETE')).length - deletesBefore,
    ).toBe(3);
  });

  it('says push is off when the server has no keys', async () => {
    await request(baseUrl).get('/api/notify/key').expect(200, { publicKey: null });
  });
});
