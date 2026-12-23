// 자동 업데이트 지원(Network-First) + 오프라인 실행용 서비스 워커
const CACHE = 'yiseo-adventure-v4.0.2';
const FILES = [
  './',
  './index.html',
  './yiseo_hero.jpg',
  './yiseo_sprite.png',
  './yiseo_walk1.png',
  './yiseo_walk2.png',
  './yiseo_plane.png',
  './yiseo_car.png',
  './sprites/yiseo_basket.png',
  './sprites/pet_bunny.png',
  './sprites/pet_chick.png',
  './sprites/pet_cat.png',
  './sprites/pet_bear.png',
  './sprites/pet_fox.png',
  './sprites/pet_puppy.png',
  './sprites/pet_panda.png',
  './sprites/pet_sheep.png',
  './sprites/catch_berry.png',
  './sprites/catch_peach.png',
  './sprites/catch_candy.png',
  './sprites/catch_storm.png',
  './sprites/enemy_cloud.png',
  './sprites/enemy_boss.png',
  './sprites/egg_3d.png',
  './sprites/heart_gem.png',
  './sprites/acc_crown.png',
  './sprites/acc_ribbon.png',
  './sprites/acc_hat.png',
  './sprites/acc_glasses.png',
  './sprites/acc_flower.png',
  './sprites/acc_scarf.png',
  './sync.js',
  './art.js',
  './farm.js',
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
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network-First: 온라인이면 항상 최신 업데이트를 받아오고 캐시 갱신, 오프라인이면 캐시 사용
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
