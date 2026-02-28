const CACHE_NAME = 'fiche-paie-v3';
const FILES_TO_CACHE = [
    './',
    './index.html'
];

// Installazione
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            return cache.addAll(FILES_TO_CACHE);
        })
    );
    self.skipWaiting();
});

// Attivazione: elimina cache vecchie
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys.filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            );
        })
    );
    self.clients.claim();
});

// Fetch: CACHE FIRST per tutto
self.addEventListener('fetch', event => {
    // Ignora richieste non-GET
    if (event.request.method !== 'GET') return;

    event.respondWith(
        caches.open(CACHE_NAME).then(cache => {
            return cache.match(event.request).then(cached => {
                // Aggiorna cache in background (stale-while-revalidate)
                const fetchPromise = fetch(event.request).then(response => {
                    if (response && response.status === 200) {
                        cache.put(event.request, response.clone());
                    }
                    return response;
                }).catch(() => null);

                // Serve subito dalla cache se disponibile
                if (cached) return cached;

                // Altrimenti aspetta la rete
                return fetchPromise.then(response => {
                    if (response) return response;
                    // Fallback finale: index.html
                    return caches.match('./index.html');
                });
            });
        })
    );
});
