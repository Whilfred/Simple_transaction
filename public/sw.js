// public/sw.js
// Service Worker : reçoit les push du serveur et affiche la notification système

self.addEventListener('push', function (event) {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: 'ExCrypt', body: event.data ? event.data.text() : '' };
  }

  const title = data.title || 'ExCrypt';
  const options = {
    body: data.body || '',
    icon: data.icon || '/icon-192.png',      // adapte au nom de ton icône
    badge: data.badge || '/badge-72.png',    // optionnel
    data: { url: data.url || '/' },          // où ouvrir au clic
    vibrate: [100, 50, 100],
    tag: data.tag || 'excrypt-notif',        // remplace les notifs du même tag
    renotify: true,
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Au clic sur la notification → ouvre ou focus l'onglet
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});

// (Optionnel) activation immédiate
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
