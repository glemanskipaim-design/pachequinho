// Service worker do Pachequinho: deixa o app abrir sem internet e instalável como aplicativo.
// - Arquivos do app (HTML, JS, CSS, banco, áudio): rede primeiro, cache se estiver offline. Online nunca serve versão velha.
// - PGlite e bibliotecas de CDN com versão fixa na URL: cache primeiro (são grandes e não mudam).
// - O resto (API da nuvem) passa direto.
const PGLITE = '0.5.16'; // igual ao package.json (há teste)
const CACHE_APP = 'pachequinho-app-v1';
const CACHE_FIXO = `pachequinho-fixo-pglite-${PGLITE}`;
const CDN = 'https://cdn.jsdelivr.net/npm/';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const validos = [CACHE_APP, CACHE_FIXO];
    for (const nome of await caches.keys()) if (!validos.includes(nome)) await caches.delete(nome);
    await self.clients.claim();
  })());
});

const ehFixo = (url) => url.href.startsWith(CDN) || (url.origin === self.location.origin && url.pathname.includes('/node_modules/'));

async function cachePrimeiro(req) {
  const cache = await caches.open(CACHE_FIXO);
  const guardado = await cache.match(req);
  if (guardado) return guardado;
  const resp = await fetch(req);
  if (resp.ok) cache.put(req, resp.clone());
  return resp;
}

async function redePrimeiro(req) {
  const cache = await caches.open(CACHE_APP);
  try {
    // no-cache: revalida sempre (o GitHub Pages manda max-age=600, e módulo velho misturado com novo quebra o app)
    const resp = await fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' });
    if (resp.ok) cache.put(req, resp.clone());
    return resp;
  } catch (erro) {
    const guardado = await cache.match(req, { ignoreSearch: true });
    if (guardado) return guardado;
    if (req.mode === 'navigate') {
      const inicio = await cache.match(new URL('./', self.registration.scope).href);
      if (inicio) return inicio;
    }
    throw erro;
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (ehFixo(url)) return e.respondWith(cachePrimeiro(req));
  if (url.origin === self.location.origin) return e.respondWith(redePrimeiro(req));
});

// Na primeira visita a página carrega antes de o SW assumir; ela manda a lista do que usou para guardar já.
self.addEventListener('message', (e) => {
  if (e.data?.tipo !== 'guardar' || !Array.isArray(e.data.urls)) return;
  e.waitUntil(Promise.all(e.data.urls.map(async (u) => {
    try {
      const url = new URL(u);
      if (url.origin !== self.location.origin && !url.href.startsWith(CDN)) return;
      const cache = await caches.open(ehFixo(url) ? CACHE_FIXO : CACHE_APP);
      if (await cache.match(url.href)) return;
      const resp = await fetch(url.href);
      if (resp.ok) await cache.put(url.href, resp);
    } catch { /* offline ou bloqueado: tenta na próxima visita */ }
  })));
});
