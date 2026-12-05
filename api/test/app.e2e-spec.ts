import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { mkdtemp, mkdir, readFile, symlink, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { serverSentEvents } from '../src/chat/chat.utility.js';
import { startStubHermes, type StubHermes } from './stub-hermes.js';

const API_KEY = 'test-key-0123456789abcdef';

async function runEvents(baseUrl: string, sessionId: string): Promise<{ type: string }[]> {
  const response = await fetch(`${baseUrl}/api/chat/sessions/${sessionId}/run`);
  const events: { type: string }[] = [];

  for await (const serverSentEvent of serverSentEvents(response.body!)) {
    events.push(JSON.parse(serverSentEvent.data));
  }

  return events;
}

describe('Achilles API over a stub Hermes', () => {
  let app: INestApplication;
  let hermes: StubHermes;
  let baseUrl: string;

  beforeAll(async () => {
    hermes = await startStubHermes(API_KEY);

    const hermesHome = await mkdtemp(join(tmpdir(), 'achilles-hermes-'));
    const outputDirectory = join(hermesHome, 'cron', 'output', 'aaaaaaaaaaaa');

    await mkdir(outputDirectory, { recursive: true });
    await writeFile(join(outputDirectory, '2026-12-04_08-00-00.md'), 'Yesterday');
    await writeFile(join(outputDirectory, '2026-12-05_08-00-00.md'), 'Today');

    process.env.HERMES_API_URL = hermes.url;
    process.env.HERMES_API_KEY = API_KEY;
    process.env.HERMES_HOME = hermesHome;
    process.env.WORKSPACE_DIR = await mkdtemp(join(tmpdir(), 'achilles-workspace-'));
    await mkdir(join(process.env.WORKSPACE_DIR, 'reports'));
    await writeFile(join(process.env.WORKSPACE_DIR, 'reports', 'week.md'), '# Week');
    await symlink('/etc/hostname', join(process.env.WORKSPACE_DIR, 'way-out'));
    process.env.DATA_DIR = await mkdtemp(join(tmpdir(), 'achilles-data-'));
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

  it('lists sessions and reads one with its messages oldest first', async () => {
    const list = await request(baseUrl).get('/api/chat/sessions').expect(200);

    expect(list.body).toEqual([
      {
        id: 'api_1',
        title: 'Leeds weather',
        preview: 'Weather in Leeds?',
        lastActiveAt: '2027-01-15T08:00:00.000Z',
        running: false,
        pinned: false,
        tokens: 1500,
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

  it('lists the installed skills', async () => {
    const skills = await request(baseUrl).get('/api/skills').expect(200);

    expect(skills.body).toEqual([
      { name: 'arxiv', description: 'Search papers', category: 'research' },
    ]);
  });

  it('stops a run by closing its connection to Hermes', async () => {
    await request(baseUrl)
      .post('/api/chat/sessions/api_1/messages')
      .send({ message: 'Weather in Leeds?' })
      .expect(202);

    const viewer = runEvents(baseUrl, 'api_1');

    await request(baseUrl).post('/api/chat/sessions/api_1/stop').expect(204);
    await hermes.streamClosed;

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

    const runs = await request(baseUrl).get('/api/schedule/jobs/aaaaaaaaaaaa/runs').expect(200);

    expect(runs.body).toEqual([
      { ranAt: '2026-12-05T08:00:00', output: 'Today' },
      { ranAt: '2026-12-04T08:00:00', output: 'Yesterday' },
    ]);
  });

  it('refuses a job id that is not one of Hermes ids', async () => {
    await request(baseUrl).get('/api/schedule/jobs/..%2F..%2Fetc/runs').expect(404);
  });

  it('says push is off when the server has no keys', async () => {
    await request(baseUrl).get('/api/notify/key').expect(200, { publicKey: null });
  });
});
