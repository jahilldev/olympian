const CACHE = 'achilles-v1';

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
    url.pathname.startsWith('/api/')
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
    self.registration.showNotification(notification.title ?? 'Achilles', {
      body: notification.body ?? '',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: notification.path,
      data: { path: notification.path ?? '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  const path = event.notification.data?.path ?? '/';

  event.notification.close();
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
