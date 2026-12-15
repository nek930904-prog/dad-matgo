const CACHE_NAME = 'dad-matgo-v4';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/back.webp',
  './assets/bonus1.webp',
  './assets/bonus2.webp',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

// 1월~12월 48장 화투패 전부 오프라인 캐시 목록에 자동 등록
const CARD_ASSETS = [];
for (let m = 1; m <= 12; m++) {
  const mm = String(m).padStart(2, '0');
  for (let i = 1; i <= 4; i++) {
    CARD_ASSETS.push(`./assets/c${mm}_${i}.webp`);
  }
}

const ALL_ASSETS = [...CORE_ASSETS, ...CARD_ASSETS];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ALL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // HTML은 온라인일 때 최신 버전 자동 반영, 오프라인일 때 캐시 사용!
  if (event.request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
    event.respondWith(
      fetch(event.request).then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
        }
        return res;
      }).catch(() => caches.match(event.request).then((c) => c || caches.match('./index.html')))
    );
    return;
  }
  // 화투패 이미지 등은 초고속 캐시 우선!
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
        }
        return res;
      });
    })
  );
});
