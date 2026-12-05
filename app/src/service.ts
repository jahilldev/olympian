import createClient from 'openapi-fetch';
import type { JobInput, MemoryStoreName, RunEvent, SessionChanges } from './model';
import type { paths } from './schema';
import { serverSentEvents } from './utility/stream';

const client = createClient<paths>({ baseUrl: '' });

/** Normalises an API error body to words a person can read. */
export function errorMessage(error: unknown): string {
  const message = (error as { message?: unknown } | null)?.message;

  if (Array.isArray(message)) {
    return message.join(', ');
  }

  return typeof message === 'string' ? message : 'Something went wrong';
}

export function getHealth() {
  return client.GET('/api/health');
}

export function listSessions() {
  return client.GET('/api/chat/sessions');
}

export function createSession() {
  return client.POST('/api/chat/sessions', { body: {} });
}

export function getSession(sessionId: string) {
  return client.GET('/api/chat/sessions/{sessionId}', { params: { path: { sessionId } } });
}

export function updateSession(sessionId: string, changes: SessionChanges) {
  return client.PATCH('/api/chat/sessions/{sessionId}', {
    params: { path: { sessionId } },
    body: changes,
  });
}

export function duplicateSession(sessionId: string) {
  return client.POST('/api/chat/sessions/{sessionId}/duplicate', {
    params: { path: { sessionId } },
  });
}

export function deleteSession(sessionId: string) {
  return client.DELETE('/api/chat/sessions/{sessionId}', { params: { path: { sessionId } } });
}

export function sendMessage(sessionId: string, message: string, images: string[]) {
  return client.POST('/api/chat/sessions/{sessionId}/messages', {
    params: { path: { sessionId } },
    body: images.length > 0 ? { message, images } : { message },
  });
}

export function steerRun(sessionId: string, message: string) {
  return client.POST('/api/chat/sessions/{sessionId}/steer', {
    params: { path: { sessionId } },
    body: { message },
  });
}

export function stopRun(sessionId: string) {
  return client.POST('/api/chat/sessions/{sessionId}/stop', { params: { path: { sessionId } } });
}

/**
 * The session's run from its first event. The route is a stream, which the OpenAPI document does
 * not describe, so this is the one call made outside the typed client.
 */
export async function* followRun(sessionId: string, signal: AbortSignal): AsyncGenerator<RunEvent> {
  const response = await fetch(`/api/chat/sessions/${encodeURIComponent(sessionId)}/run`, {
    signal,
  });

  if (!response.ok || !response.body) {
    throw new Error(`The run stream answered ${response.status}`);
  }

  for await (const data of serverSentEvents(response.body)) {
    yield JSON.parse(data) as RunEvent;
  }
}

export function listJobs() {
  return client.GET('/api/schedule/jobs');
}

export function createJob(job: JobInput) {
  return client.POST('/api/schedule/jobs', { body: job });
}

export function updateJob(jobId: string, job: Partial<JobInput>) {
  return client.PATCH('/api/schedule/jobs/{jobId}', { params: { path: { jobId } }, body: job });
}

export function deleteJob(jobId: string) {
  return client.DELETE('/api/schedule/jobs/{jobId}', { params: { path: { jobId } } });
}

export function pauseJob(jobId: string) {
  return client.POST('/api/schedule/jobs/{jobId}/pause', { params: { path: { jobId } } });
}

export function resumeJob(jobId: string) {
  return client.POST('/api/schedule/jobs/{jobId}/resume', { params: { path: { jobId } } });
}

export function runJobNow(jobId: string) {
  return client.POST('/api/schedule/jobs/{jobId}/run', { params: { path: { jobId } } });
}

export function listJobRuns(jobId: string) {
  return client.GET('/api/schedule/jobs/{jobId}/runs', { params: { path: { jobId } } });
}

export function getPushKey() {
  return client.GET('/api/notify/key');
}

export function savePushSubscription(subscription: PushSubscriptionJSON) {
  return client.POST('/api/notify/subscriptions', {
    body: {
      endpoint: subscription.endpoint ?? '',
      keys: { p256dh: subscription.keys?.p256dh ?? '', auth: subscription.keys?.auth ?? '' },
    },
  });
}

export function removePushSubscription(endpoint: string) {
  return client.DELETE('/api/notify/subscriptions', { body: { endpoint } });
}

export function listFiles(path: string) {
  return client.GET('/api/files', { params: { query: { path } } });
}

export function fileUrl(path: string): string {
  return `/api/files/content?path=${encodeURIComponent(path)}`;
}

/** A workspace file's bytes. The route answers with a download, which the OpenAPI client cannot read. */
export async function getFileContent(path: string, signal: AbortSignal): Promise<Blob> {
  const response = await fetch(fileUrl(path), { signal });

  if (!response.ok) {
    throw new Error(`The file answered ${response.status}`);
  }

  return response.blob();
}

export function getMemory() {
  return client.GET('/api/memory');
}

export function saveMemory(store: MemoryStoreName, entries: string[]) {
  return client.PUT('/api/memory', { body: { store, entries } });
}

export function listSkills() {
  return client.GET('/api/skills');
}
