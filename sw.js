// 자동 업데이트 지원(Network-First) + 오프라인 실행용 서비스 워커
const CACHE = 'yiseo-adventure-v4.9.11';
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
  './sprites/pet_deer.png',
  './sprites/pet_koala.png',
  './sprites/pet_otter.png',
  './sprites/pet_penguin.png',
  './sprites/pet_unicorn.png',
  './sprites/pet_pegasus.png',
  './sprites/pet_evo_wings.png',
  './sprites/pet_evo_halo.png',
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
  './sprites/jump_bg_meadow.png',
  './sprites/jump_cactus.png',
  './sprites/jump_mushroom.png',
  './sprites/jump_cloud_sky.png',
  './sprites/jump_cloud_bad.png',
  './sprites/jump_star.png',
  './sprites/race_smoke.png',
  './sprites/car_bunny.png',
  './sprites/car_lion.png',
  './sprites/car_elephant.png',
  './sprites/car_panda.png',
  './sprites/car_fox.png',
  './sprites/jump_btn.png',
  './sprites/yiseo_jump.png',
  './sprites/y_head_tiara.png',
  './sprites/y_head_ribbon.png',
  './sprites/y_head_bunny.png',
  './sprites/y_head_flower.png',
  './sprites/y_head_beret.png',
  './sprites/y_head_unicorn.png',
  './sprites/y_face_heart.png',
  './sprites/y_face_star.png',
  './sprites/y_face_round.png',
  './sprites/y_face_mask.png',
  './sprites/y_face_rainbow.png',
  './sprites/y_face_cat.png',
  './sprites/y_out_pink.png',
  './sprites/y_out_ice.png',
  './sprites/y_out_sun.png',
  './sprites/y_out_magic.png',
  './sprites/y_out_berry.png',
  './sprites/y_out_fairy.png',
  './sprites/y_wing_butterfly.png',
  './sprites/y_wing_angel.png',
  './sprites/y_wing_cape.png',
  './sprites/y_wing_star.png',
  './sprites/y_wing_bee.png',
  './sprites/y_wing_rainbow.png',
  './sprites/y_hand_wand.png',
  './sprites/y_hand_icecream.png',
  './sprites/y_hand_teddy.png',
  './sprites/y_hand_bouquet.png',
  './sprites/y_hand_balloon.png',
  './sprites/y_hand_umbrella.png',
  './sprites/yiseo_out_pink.png',
  './sprites/yiseo_out_ice.png',
  './sprites/yiseo_out_sun.png',
  './sprites/yiseo_out_magic.png',
  './sprites/yiseo_out_berry.png',
  './sprites/yiseo_out_fairy.png',
  './sync.js',
  './art.js',
  './farm.js',
  './game.js',
  './math_game.js',
  './racing_game.js',
  './hanja_game.js',
  './jump_game.js',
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

// Network-First (HTTP 캐시 재검증 포함): 온라인이면 항상 최신 업데이트를 받아오고 캐시 갱신, 오프라인이면 캐시 사용
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const fetcher = e.request.url.startsWith(self.location.origin)
    ? fetch(e.request.url, { cache: 'no-cache' })
    : fetch(e.request);
  e.respondWith(
    fetcher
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
