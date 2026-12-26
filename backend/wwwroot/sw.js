self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : 'New message' };
  }

  const title = data.title || 'Dikshi Support';
  const body = String(data.body || 'New message').slice(0, 140);
  const url = data.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clients) => {
      const anyFocused = clients.some((c) => c.focused && c.visibilityState === 'visible');
      if (anyFocused) return;

      if (self.navigator?.setAppBadge) {
        self.navigator.setAppBadge().catch(() => {});
      }

      return self.registration.showNotification(title, {
        body,
        icon: '/images/app-icon.png?v=4',
        badge: '/images/app-icon.png?v=4',
        tag: data.tag || 'dikshi-chat-push',
        renotify: true,
        vibrate: [200, 100, 200],
        data: { url },
      });
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  const targetUrl = event.notification?.data?.url || '/';
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.includes(targetUrl)) {
          return client.focus();
        }
      }
      if (clients.length > 0) return clients[0].focus();
      return self.clients.openWindow(targetUrl);
    })
  );
});
