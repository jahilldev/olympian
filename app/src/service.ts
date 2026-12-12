import createClient from 'openapi-fetch';
import type {
  ApprovalChoice,
  ConnectionChange,
  ConnectionInput,
  SignInInput,
  FileEntry,
  FlowChanges,
  FlowInput,
  JobInput,
  Location,
  MemoryStoreName,
  Outgoing,
  WatchInput,
  ProjectChanges,
  RunEvent,
  SessionChanges,
} from './model';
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

/** Starts a chat, in a project when one is named, approving by itself when that was chosen. */
export function createSession(projectId: string | null, approvesUnasked: boolean) {
  return client.POST('/api/chat/sessions', {
    body: { ...(projectId ? { projectId } : {}), approvesUnasked },
  });
}

export function listProjects() {
  return client.GET('/api/projects');
}

export function createProject(name: string) {
  return client.POST('/api/projects', { body: { name } });
}

export function getProject(projectId: string) {
  return client.GET('/api/projects/{projectId}', { params: { path: { projectId } } });
}

export function updateProject(projectId: string, changes: ProjectChanges) {
  return client.PATCH('/api/projects/{projectId}', {
    params: { path: { projectId } },
    body: changes,
  });
}

export function deleteProject(projectId: string) {
  return client.DELETE('/api/projects/{projectId}', { params: { path: { projectId } } });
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

export function sendMessage(
  sessionId: string,
  outgoing: Outgoing,
  context: { model: string | null; location: Location | null },
) {
  return client.POST('/api/chat/sessions/{sessionId}/messages', {
    params: { path: { sessionId } },
    body: {
      message: outgoing.text,
      ...(outgoing.images.length > 0 ? { images: outgoing.images } : {}),
      ...(outgoing.files.length > 0 ? { files: outgoing.files } : {}),
      ...(context.model ? { model: context.model } : {}),
      ...(context.location ? { location: context.location } : {}),
      ...(outgoing.mode ? { mode: outgoing.mode } : {}),
    },
  });
}

/** Where the app loads one of a stored message's images from. */
export function messageImageUrl(sessionId: string, messageId: string, index: number): string {
  return `/api/chat/sessions/${encodeURIComponent(sessionId)}/messages/${encodeURIComponent(messageId)}/images/${index}`;
}

export function compactSession(sessionId: string, thorough: boolean) {
  return client.POST('/api/chat/sessions/{sessionId}/compact', {
    params: { path: { sessionId } },
    body: { thorough },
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

export function createWatch(watch: WatchInput) {
  return client.POST('/api/schedule/jobs/watch', { body: watch });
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

/** A picture on the web, as the app shows it: a small copy kept in the folder named. */
export function webImageUrl(url: string, folder: string): string {
  return `/api/images/web?${new URLSearchParams({ url, folder }).toString()}`;
}

/** A picture in the workspace, as the app shows it. */
export function workspaceImageUrl(path: string): string {
  return `/api/images/file?path=${encodeURIComponent(path)}`;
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

/**
 * Puts files into a workspace folder and resolves with what was saved, or null when the upload
 * was refused. A form upload, which the typed client does not send.
 */
export async function uploadFiles(path: string, files: File[]): Promise<FileEntry[] | null> {
  const form = new FormData();

  files.forEach((file) => form.append('files', file, file.name));

  const response = await fetch(`/api/files?path=${encodeURIComponent(path)}`, {
    method: 'POST',
    body: form,
  }).catch(() => null);

  return response?.ok ? ((await response.json()) as FileEntry[]) : null;
}

export function deleteFile(path: string) {
  return client.DELETE('/api/files', { params: { query: { path } } });
}

export function getModelOverview() {
  return client.GET('/api/model');
}

export function searchMessages(searchText: string) {
  return client.GET('/api/chat/sessions/search', { params: { query: { q: searchText } } });
}

export function rewindSession(sessionId: string, messageId: string) {
  return client.POST('/api/chat/sessions/{sessionId}/rewind', {
    params: { path: { sessionId } },
    body: { messageId },
  });
}

export function answerApproval(sessionId: string, choice: ApprovalChoice) {
  return client.POST('/api/chat/sessions/{sessionId}/approval', {
    params: { path: { sessionId } },
    body: { choice },
  });
}

export function keepJobRun(jobId: string, ranAt: string) {
  return client.POST('/api/schedule/jobs/{jobId}/runs/{ranAt}/file', {
    params: { path: { jobId, ranAt } },
  });
}

export function getLoad() {
  return client.GET('/api/health/load');
}

export function getSystem() {
  return client.GET('/api/health/system');
}

export function getCharacter() {
  return client.GET('/api/character');
}

export function saveCharacter(text: string) {
  return client.PUT('/api/character', { body: { text } });
}

export function resetCharacter() {
  return client.DELETE('/api/character');
}

export function getActivity() {
  return client.GET('/api/activity');
}

export function getInbox() {
  return client.GET('/api/inbox');
}

export function listConnections() {
  return client.GET('/api/connections');
}

export function addConnection(connection: ConnectionInput) {
  return client.POST('/api/connections', { body: connection });
}

export function listConnectionSuggestions() {
  return client.GET('/api/connections/suggestions');
}

export function changeConnection(name: string, change: ConnectionChange) {
  return client.PATCH('/api/connections/{name}', { params: { path: { name } }, body: change });
}

export function startSignIn(signIn: SignInInput) {
  return client.POST('/api/connections/sign-ins', { body: signIn });
}

export function getSignIn(name: string) {
  return client.GET('/api/connections/sign-ins/{name}', { params: { path: { name } } });
}

export function sendSignInRedirect(name: string, url: string) {
  return client.POST('/api/connections/sign-ins/{name}/redirect', {
    params: { path: { name } },
    body: { url },
  });
}

export function cancelSignIn(name: string) {
  return client.DELETE('/api/connections/sign-ins/{name}', { params: { path: { name } } });
}

export function removeConnection(name: string) {
  return client.DELETE('/api/connections/{name}', { params: { path: { name } } });
}

export function getVoice() {
  return client.GET('/api/voice');
}

/** The words in a recording, or null when it could not be transcribed. A form upload, as `uploadFiles` is. */
export async function transcribe(recording: Blob): Promise<string | null> {
  const form = new FormData();

  form.append('recording', recording, 'recording.wav');

  const response = await fetch('/api/voice/transcription', { method: 'POST', body: form }).catch(
    () => null,
  );

  return response?.ok ? ((await response.json()) as { text: string }).text : null;
}

/** Text read aloud, as audio to play, or null when it could not be spoken. The route answers with sound, not JSON. */
export async function speak(text: string, signal: AbortSignal): Promise<Blob | null> {
  const response = await fetch('/api/voice/speech', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal,
  }).catch(() => null);

  return response?.ok ? response.blob() : null;
}

export function listFlows() {
  return client.GET('/api/flows');
}

export function createFlow(flow: FlowInput) {
  return client.POST('/api/flows', { body: flow });
}

export function updateFlow(flowId: string, changes: FlowChanges) {
  return client.PATCH('/api/flows/{flowId}', { params: { path: { flowId } }, body: changes });
}

export function deleteFlow(flowId: string) {
  return client.DELETE('/api/flows/{flowId}', { params: { path: { flowId } } });
}

export function listFlowRuns(flowId: string) {
  return client.GET('/api/flows/{flowId}/runs', { params: { path: { flowId } } });
}

export function runFlow(flowId: string) {
  return client.POST('/api/flows/{flowId}/run', {
    params: { path: { flowId } },
    body: { source: 'app' },
  });
}

export function stopFlowRun(flowId: string, runId: string) {
  return client.POST('/api/flows/{flowId}/runs/{runId}/stop', {
    params: { path: { flowId, runId } },
  });
}

export function getThinking() {
  return client.GET('/api/thinking');
}

export function saveThinking(keepEarlierThinking: boolean) {
  return client.PUT('/api/thinking', { body: { keepEarlierThinking } });
}

export function searchCloudModels(query: string) {
  return client.GET('/api/model/cloud/search', { params: { query: { query } } });
}

export function getCloudCredit() {
  return client.GET('/api/model/cloud/credit');
}

export function saveCloudKey(key: string) {
  return client.PUT('/api/model/cloud/key', { body: { key } });
}

export function removeCloudKey() {
  return client.DELETE('/api/model/cloud/key');
}

export function shortlistCloudModel(id: string) {
  return client.POST('/api/model/cloud/shortlist', { body: { id } });
}

export function unlistCloudModel(id: string) {
  return client.POST('/api/model/cloud/shortlist/remove', { body: { id } });
}

export function answerFlowHandover(
  handover: { flowId: string; runId: string; targetFlowId: string },
  start: boolean,
) {
  return client.POST('/api/flows/{flowId}/runs/{runId}/handover', {
    params: { path: { flowId: handover.flowId, runId: handover.runId } },
    body: { targetFlowId: handover.targetFlowId, start },
  });
}
