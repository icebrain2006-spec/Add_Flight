// 오프라인 실행용 서비스 워커
const CACHE = 'hatchuping-study-v1.4.0';
const FILES = [
  './',
  './index.html',
  './game.js',
  './math_game.js',
  './racing_game.js',
  './hanja_game.js',
  './hanja.js',
  './words.js',
  './quiz.js',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
