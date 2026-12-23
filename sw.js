// sw.js - Service Worker für Wicture PWA
const CACHE_NAME = 'wicture-shell-v13';
const IMAGE_CACHE_NAME = 'wicture-images-v1';
const MAX_IMAGE_CACHE_ENTRIES = 80;
const SUPABASE_STORAGE_PREFIX = 'https://rkmsomwlhlsxfoqueyza.supabase.co/storage/v1/object/public/wicture-images/';

const SHELL_ASSETS = [
    './',
    './index.html',
    './styles.css?v=13',
    './app.js?v=13',
    './manifest.json',
    './icon-192.png',
    './icon-512.png',
    './icon-maskable-512.png',
    './icon.png'
];

async function trimImageCache(cache) {
    try {
        const keys = await cache.keys();
        if (keys.length > MAX_IMAGE_CACHE_ENTRIES) {
            const overflow = keys.length - MAX_IMAGE_CACHE_ENTRIES;
            await Promise.all(keys.slice(0, overflow).map((req) => cache.delete(req)));
        }
    } catch (e) {}
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(SHELL_ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys
                    .filter((key) => key !== CACHE_NAME && key !== IMAGE_CACHE_NAME)
                    .map((key) => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') return;

    // 1) Unveränderliche Wicture-Fotos & Avatare aus Supabase Storage: Cache-First
    if (request.url.startsWith(SUPABASE_STORAGE_PREFIX)) {
        event.respondWith(
            caches.open(IMAGE_CACHE_NAME).then((cache) =>
                cache.match(request).then((cached) => {
                    if (cached) return cached;
                    return fetch(request).then((response) => {
                        if (response && (response.ok || response.type === 'opaque')) {
                            cache.put(request, response.clone()).then(() => trimImageCache(cache));
                        }
                        return response;
                    });
                })
            )
        );
        return;
    }

    // 2) Alle anderen fremden Origins (Supabase REST/Auth/Realtime, CDNs) direkt durchlassen
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    // 3) Navigation / HTML: Network-First mit Cache-Fallback
    if (request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response && response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
                    }
                    return response;
                })
                .catch(() => caches.match(request).then((cached) => cached || caches.match('./index.html')))
        );
        return;
    }

    // 4) Statische Assets (CSS, JS, Icons, Manifest): Cache-First mit Hintergrund-Update
    event.respondWith(
        caches.match(request).then((cached) => {
            const networkFetch = fetch(request).then((response) => {
                if (response && response.ok) {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
                }
                return response;
            }).catch(() => cached);

            return cached || networkFetch;
        })
    );
});

// Web Push Listener (VAPID + Supabase Edge Function)
self.addEventListener('push', (event) => {
    let data = {
        title: 'Wicture',
        body: 'Es gibt etwas Neues in deiner Woche 📸',
        url: './',
        tag: 'wicture-general'
    };
    try {
        if (event.data) data = Object.assign(data, event.data.json());
    } catch (e) {
        if (event.data) data.body = event.data.text();
    }
    event.waitUntil(
        self.registration.showNotification(data.title, {
            body: data.body,
            icon: './icon-192.png',
            badge: './icon-192.png',
            tag: data.tag || 'wicture-general',
            renotify: true,
            data: { url: data.url || './' }
        })
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const rawUrl = (event.notification.data && event.notification.data.url) || './';
    const targetUrl = new URL(rawUrl, self.location.origin).href;
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
            for (const client of windowClients) {
                if (client.url.startsWith(self.location.origin) && 'focus' in client) {
                    if ('navigate' in client) {
                        return client.navigate(targetUrl).then(() => client.focus()).catch(() => client.focus());
                    }
                    return client.focus();
                }
            }
            return clients.openWindow(targetUrl);
        })
    );
});