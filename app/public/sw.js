const CACHE = 'olympian-v1';
// Kept out of the cache: a browser reads it when the app is installed, and a kept copy would
// install the app under a name it no longer has.
const MANIFEST_PATH = '/manifest.webmanifest';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add('/')));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))),
      ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // The API is live data and a long-lived stream: it never goes through the cache.
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname === MANIFEST_PATH
  ) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/')));

    return;
  }

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ??
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();

            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }

          return response;
        }),
    ),
  );
});

self.addEventListener('push', (event) => {
  const notification = event.data?.json() ?? {};

  event.waitUntil(
    self.registration.showNotification(notification.title ?? 'Olympian', {
      body: notification.body ?? '',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: notification.path,
      // A reply still being written can be stopped, and one waiting for permission answered,
      // from the notification itself.
      actions: notificationActions(notification),
      requireInteraction: Boolean(notification.approvalSessionId || notification.handover),
      data: {
        path: notification.path ?? '/',
        stopSessionId: notification.stopSessionId,
        approvalSessionId: notification.approvalSessionId,
        handover: notification.handover,
      },
    }),
  );
});

function notificationActions(notification) {
  if (notification.approvalSessionId) {
    return [
      { action: 'allow', title: 'Allow once' },
      { action: 'deny', title: 'Deny' },
    ];
  }

  if (notification.handover) {
    return [
      { action: 'go', title: 'Go ahead' },
      { action: 'skip', title: 'Skip' },
    ];
  }

  return notification.stopSessionId ? [{ action: 'stop', title: 'Stop' }] : [];
}

self.addEventListener('notificationclick', (event) => {
  const path = event.notification.data?.path ?? '/';
  const stopSessionId = event.notification.data?.stopSessionId;
  const approvalSessionId = event.notification.data?.approvalSessionId;

  event.notification.close();

  if ((event.action === 'allow' || event.action === 'deny') && approvalSessionId) {
    event.waitUntil(
      fetch(`/api/chat/sessions/${encodeURIComponent(approvalSessionId)}/approval`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ choice: event.action === 'allow' ? 'once' : 'deny' }),
      }),
    );

    return;
  }

  const handover = event.notification.data?.handover;

  if ((event.action === 'go' || event.action === 'skip') && handover) {
    event.waitUntil(
      fetch(
        `/api/flows/${encodeURIComponent(handover.flowId)}/runs/${encodeURIComponent(handover.runId)}/handover`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetFlowId: handover.targetFlowId,
            start: event.action === 'go',
          }),
        },
      ),
    );

    return;
  }

  if (event.action === 'stop' && stopSessionId) {
    event.waitUntil(
      fetch(`/api/chat/sessions/${encodeURIComponent(stopSessionId)}/stop`, { method: 'POST' }),
    );

    return;
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows[0];

      if (!open) {
        return self.clients.openWindow(path);
      }

      return open.navigate(path).then((client) => (client ?? open).focus());
    }),
  );
});
