// public/sw.js

// ============================================================
// 1. PWA : Cache hors-ligne
// ============================================================
const CACHE_NAME = 'excrypt-v1';
const URLS_TO_CACHE = [
  '/',
  '/accueil',
  '/acheter',
  '/vendre',
  '/dashboard',
  '/messages',
  '/icon-192.png',
  '/icon-512.png',
];

// Installation : mettre en cache les pages principales
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(URLS_TO_CACHE))
  );
  self.skipWaiting();
});

// Activation : nettoyer les anciens caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    )
  );
  self.clients.claim();
});

// Fetch : servir depuis le cache, sinon depuis le réseau
self.addEventListener('fetch', (event) => {
  // On ne cache que les requêtes GET
  if (event.request.method !== 'GET') return;

  // On ignore les requêtes API (on veut du réseau en direct pour la fraîcheur)
  if (event.request.url.includes('/api/')) return;

  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request).then((res) => {
        return caches.open(CACHE_NAME).then((cache) => {
          // On ne met en cache que les réponses valides
          if (res.status === 200) {
            cache.put(event.request, res.clone());
          }
          return res;
        });
      });
    }).catch(() => {
      // En cas d'échec réseau total, on peut servir une page hors-ligne
      if (event.request.mode === 'navigate') {
        return caches.match('/accueil');
      }
    })
  );
});

// ============================================================
// 2. Notifications Push (ton code existant, conservé)
// ============================================================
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
    icon: data.icon || '/icon-192.png',      // ton icône
    badge: data.badge || '/icon-192.png',    // optionnel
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
