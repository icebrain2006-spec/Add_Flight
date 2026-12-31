// 이서의 대모험 - 첨부 캐릭터 기반 비주얼, 동화 초원 테마, 8종 동물 & 악세사리 & 마법 알 그래픽 모듈 (art.js)
(function (root) {
  'use strict';

  // 첨부된 메인 캐릭터 이미지 & 투명 배경 스프라이트 (정면 + 걷기 2프레임) 프리로드
  let heroImg = null, heroReady = false;
  let spriteImg = null, spriteReady = false;
  let walk1Img = null, walk1Ready = false;
  let walk2Img = null, walk2Ready = false;
  let planeImg = null, planeReady = false;
  let carImg = null, carReady = false;
  if (typeof Image !== 'undefined') {
    heroImg = new Image(); heroImg.onload = () => { heroReady = true; }; heroImg.src = 'yiseo_hero.jpg';
    spriteImg = new Image(); spriteImg.onload = () => { spriteReady = true; }; spriteImg.src = 'yiseo_sprite.png';
    walk1Img = new Image(); walk1Img.onload = () => { walk1Ready = true; }; walk1Img.src = 'yiseo_walk1.png';
    walk2Img = new Image(); walk2Img.onload = () => { walk2Ready = true; }; walk2Img.src = 'yiseo_walk2.png';
    planeImg = new Image(); planeImg.onload = () => { planeReady = true; }; planeImg.src = 'yiseo_plane.png';
    carImg = new Image(); carImg.onload = () => { carReady = true; }; carImg.src = 'yiseo_car.png';
  }

  // 나노 바나나 고퀄리티 3D 스프라이트 17종 일괄 프리로더
  const SPRITES = {};
  const SPRITE_LIST = [
    ['yiseo_basket', 'sprites/yiseo_basket.png'],
    ['pet_bunny',    'sprites/pet_bunny.png'],
    ['pet_chick',    'sprites/pet_chick.png'],
    ['pet_cat',      'sprites/pet_cat.png'],
    ['pet_bear',     'sprites/pet_bear.png'],
    ['pet_fox',      'sprites/pet_fox.png'],
    ['pet_puppy',    'sprites/pet_puppy.png'],
    ['pet_panda',    'sprites/pet_panda.png'],
    ['pet_sheep',    'sprites/pet_sheep.png'],
    ['pet_deer',     'sprites/pet_deer.png'],
    ['pet_koala',    'sprites/pet_koala.png'],
    ['pet_otter',    'sprites/pet_otter.png'],
    ['pet_penguin',  'sprites/pet_penguin.png'],
    ['pet_unicorn',  'sprites/pet_unicorn.png'],
    ['pet_pegasus',  'sprites/pet_pegasus.png'],
    ['pet_evo_wings','sprites/pet_evo_wings.png'],
    ['pet_evo_halo', 'sprites/pet_evo_halo.png'],
    ['catch_berry',  'sprites/catch_berry.png'],
    ['catch_peach',  'sprites/catch_peach.png'],
    ['catch_candy',  'sprites/catch_candy.png'],
    ['catch_storm',  'sprites/catch_storm.png'],
    ['enemy_cloud',  'sprites/enemy_cloud.png'],
    ['enemy_boss',   'sprites/enemy_boss.png'],
    ['egg_3d',       'sprites/egg_3d.png'],
    ['heart_gem',    'sprites/heart_gem.png'],
    ['acc_crown',    'sprites/acc_crown.png'],
    ['acc_ribbon',   'sprites/acc_ribbon.png'],
    ['acc_hat',      'sprites/acc_hat.png'],
    ['acc_glasses',  'sprites/acc_glasses.png'],
    ['acc_flower',   'sprites/acc_flower.png'],
    ['acc_scarf',    'sprites/acc_scarf.png'],
    ['jump_bg_meadow', 'sprites/jump_bg_meadow.png'],
    ['jump_cactus',    'sprites/jump_cactus.png'],
    ['jump_mushroom',  'sprites/jump_mushroom.png'],
    ['jump_cloud_sky', 'sprites/jump_cloud_sky.png'],
    ['jump_cloud_bad', 'sprites/jump_cloud_bad.png'],
    ['jump_star',      'sprites/jump_star.png'],
    ['race_smoke',     'sprites/race_smoke.png'],
    ['car_bunny',      'sprites/car_bunny.png'],
    ['car_lion',       'sprites/car_lion.png'],
    ['car_elephant',   'sprites/car_elephant.png'],
    ['car_panda',      'sprites/car_panda.png'],
    ['car_fox',        'sprites/car_fox.png'],
    ['jump_btn',       'sprites/jump_btn.png'],
    ['yiseo_jump',     'sprites/yiseo_jump.png'],
    // 이서 전용 30종 부위별 착용 아이템 (나노 바나나 3D)
    ['y_head_tiara',     'sprites/y_head_tiara.png'],
    ['y_head_ribbon',    'sprites/y_head_ribbon.png'],
    ['y_head_bunny',     'sprites/y_head_bunny.png'],
    ['y_head_flower',    'sprites/y_head_flower.png'],
    ['y_head_beret',     'sprites/y_head_beret.png'],
    ['y_head_unicorn',   'sprites/y_head_unicorn.png'],
    ['y_face_heart',     'sprites/y_face_heart.png'],
    ['y_face_star',      'sprites/y_face_star.png'],
    ['y_face_round',     'sprites/y_face_round.png'],
    ['y_face_mask',      'sprites/y_face_mask.png'],
    ['y_face_rainbow',   'sprites/y_face_rainbow.png'],
    ['y_face_cat',       'sprites/y_face_cat.png'],
    ['y_out_pink',       'sprites/y_out_pink.png'],
    ['y_out_ice',        'sprites/y_out_ice.png'],
    ['y_out_sun',        'sprites/y_out_sun.png'],
    ['y_out_magic',      'sprites/y_out_magic.png'],
    ['y_out_berry',      'sprites/y_out_berry.png'],
    ['y_out_fairy',      'sprites/y_out_fairy.png'],
    ['y_wing_butterfly', 'sprites/y_wing_butterfly.png'],
    ['y_wing_angel',     'sprites/y_wing_angel.png'],
    ['y_wing_cape',      'sprites/y_wing_cape.png'],
    ['y_wing_star',      'sprites/y_wing_star.png'],
    ['y_wing_bee',       'sprites/y_wing_bee.png'],
    ['y_wing_rainbow',   'sprites/y_wing_rainbow.png'],
    ['y_hand_wand',      'sprites/y_hand_wand.png'],
    ['y_hand_icecream',  'sprites/y_hand_icecream.png'],
    ['y_hand_teddy',     'sprites/y_hand_teddy.png'],
    ['y_hand_bouquet',   'sprites/y_hand_bouquet.png'],
    ['y_hand_balloon',   'sprites/y_hand_balloon.png'],
    ['y_hand_umbrella',  'sprites/y_hand_umbrella.png'],
    // 이서 풀바디 의상 착용 스프라이트 6종 (나노 바나나 일체형)
    ['yiseo_out_pink',   'sprites/yiseo_out_pink.png'],
    ['yiseo_out_ice',    'sprites/yiseo_out_ice.png'],
    ['yiseo_out_sun',    'sprites/yiseo_out_sun.png'],
    ['yiseo_out_magic',  'sprites/yiseo_out_magic.png'],
    ['yiseo_out_berry',  'sprites/yiseo_out_berry.png'],
    ['yiseo_out_fairy',  'sprites/yiseo_out_fairy.png']
  ];
  if (typeof Image !== 'undefined') {
    for (const [key, src] of SPRITE_LIST) {
      const im = new Image();
      const rec = { img: im, ready: false };
      im.onload = () => { rec.ready = true; };
      im.src = src;
      SPRITES[key] = rec;
    }
  }
  function getSprite(key) {
    const r = SPRITES[key];
    return (r && r.ready) ? r.img : null;
  }

  // 부화 가능한 귀여운 동물 12종 + 유일 신비의 동물 2종 = 총 14종!
  const ANIMAL_SPECIES = [
    { id: 'bunny',   name: '아기 토끼',    emoji: '🐰', color: '#ff9ec4', desc: '깡총깡총 분홍 귀 토끼' },
    { id: 'chick',   name: '노랑 병아리',  emoji: '🐥', color: '#ffd43b', desc: '삐약삐약 파닥이는 병아리' },
    { id: 'cat',     name: '치즈 고양이',  emoji: '🐱', color: '#ffa94d', desc: '야옹~ 애교쟁이 고양이' },
    { id: 'bear',    name: '꿀벌 아기곰',  emoji: '🐻', color: '#c89d7c', desc: '포근포근 달콤한 아기곰' },
    { id: 'fox',     name: '별빛 여우',    emoji: '🦊', color: '#ff8787', desc: '반짝반짝 큰 귀 사막여우' },
    { id: 'puppy',   name: '복슬 강아지',  emoji: '🐶', color: '#e6b88a', desc: '멍멍! 꼬리 흔드는 강아지' },
    { id: 'panda',   name: '동글 팬더',    emoji: '🐼', color: '#868e96', desc: '대나무 좋아하는 아기 팬더' },
    { id: 'sheep',   name: '구름 아기양',  emoji: '🐑', color: '#a5d8ff', desc: '몽글몽글 솜사탕 아기양' },
    { id: 'deer',    name: '꽃사슴 밤비',  emoji: '🦌', color: '#e8a87c', desc: '분홍 꽃잎을 단 초롱초롱 아기 꽃사슴' },
    { id: 'koala',   name: '포근 코알라',  emoji: '🐨', color: '#adb5bd', desc: '보들보들 사랑스러운 아기 코알라' },
    { id: 'otter',   name: '진주 수달',    emoji: '🦦', color: '#c99768', desc: '반짝이는 진주 조개를 안은 아기 수달' },
    { id: 'penguin', name: '눈꽃 펭귄',    emoji: '🐧', color: '#74c0fc', desc: '뒤뚱뒤뚱 포근한 아기 펭귄' },
    // 신비의 동물 (유일! 중복 부화 불가!)
    { id: 'unicorn', name: '별빛 유니콘',  emoji: '🦄', color: '#e599f7', rarity: 'mythic', unique: true, desc: '무지개 갈기와 황금 뿔의 신비한 유니콘' },
    { id: 'pegasus', name: '구름 페가수스', emoji: '🪽', color: '#74c0fc', rarity: 'mythic', unique: true, desc: '천사 날개로 날아오르는 신비한 페가수스' }
  ];

  // 포인트로 구매/장착 가능한 악세사리 6종
  const ACCESSORIES = [
    { id: 'crown',   name: '황금 왕관',   emoji: '👑', price: 30 },
    { id: 'ribbon',  name: '핑크 리본',   emoji: '🎀', price: 30 },
    { id: 'hat',     name: '마법 모자',   emoji: '🎩', price: 30 },
    { id: 'glasses', name: '별 선글라스', emoji: '🕶️', price: 30 },
    { id: 'flower',  name: '꽃 머리핀',   emoji: '🌸', price: 30 },
    { id: 'scarf',   name: '무지개 목도리', emoji: '🧣', price: 30 }
  ];

  // 이서 전용 5개 부위 × 6종 = 총 30종 3D 꾸미기 아이템 (5레벨마다 3택1 획득!)
  const YISEO_SLOTS = [
    { id: 'head',   name: '머리', emoji: '👑' },
    { id: 'face',   name: '안경', emoji: '🕶️' },
    { id: 'outfit', name: '의상', emoji: '👗' },
    { id: 'wings',  name: '날개', emoji: '🦋' },
    { id: 'hand',   name: '소품', emoji: '🪄' }
  ];

  const YISEO_ITEMS = [
    // 머리장식 (6)
    { id: 'y_head_tiara',     slot: 'head',   name: '프린세스 티아라' },
    { id: 'y_head_ribbon',    slot: 'head',   name: '왕리본 머리띠' },
    { id: 'y_head_bunny',     slot: 'head',   name: '토끼귀 머리띠' },
    { id: 'y_head_flower',    slot: 'head',   name: '꽃 화관' },
    { id: 'y_head_beret',     slot: 'head',   name: '별빛 베레모' },
    { id: 'y_head_unicorn',   slot: 'head',   name: '유니콘 뿔띠' },
    // 안경/얼굴 (6)
    { id: 'y_face_heart',     slot: 'face',   name: '하트 선글라스' },
    { id: 'y_face_star',      slot: 'face',   name: '별빛 선글라스' },
    { id: 'y_face_round',     slot: 'face',   name: '동글이 금테안경' },
    { id: 'y_face_mask',      slot: 'face',   name: '나비 가면' },
    { id: 'y_face_rainbow',   slot: 'face',   name: '무지개 선글라스' },
    { id: 'y_face_cat',       slot: 'face',   name: '고양이 안경' },
    // 공주옷/의상 (6)
    { id: 'y_out_pink',       slot: 'outfit', name: '핑크 공주드레스' },
    { id: 'y_out_ice',        slot: 'outfit', name: '얼음 공주드레스' },
    { id: 'y_out_sun',        slot: 'outfit', name: '해바라기 원피스' },
    { id: 'y_out_magic',      slot: 'outfit', name: '마법소녀 드레스' },
    { id: 'y_out_berry',      slot: 'outfit', name: '딸기 멜빵치마' },
    { id: 'y_out_fairy',      slot: 'outfit', name: '무지개 요정드레스' },
    // 날개/망토 (6)
    { id: 'y_wing_butterfly', slot: 'wings',  name: '요정 나비날개' },
    { id: 'y_wing_angel',     slot: 'wings',  name: '천사 깃털날개' },
    { id: 'y_wing_cape',      slot: 'wings',  name: '핑크 하트망토' },
    { id: 'y_wing_star',      slot: 'wings',  name: '별빛 마법망토' },
    { id: 'y_wing_bee',       slot: 'wings',  name: '꿀벌 투명날개' },
    { id: 'y_wing_rainbow',   slot: 'wings',  name: '무지개 리본날개' },
    // 소품/장난감 (6)
    { id: 'y_hand_wand',      slot: 'hand',   name: '하트 마법봉' },
    { id: 'y_hand_icecream',  slot: 'hand',   name: '딸기 아이스크림' },
    { id: 'y_hand_teddy',     slot: 'hand',   name: '곰돌이 인형' },
    { id: 'y_hand_bouquet',   slot: 'hand',   name: '장미 꽃다발' },
    { id: 'y_hand_balloon',   slot: 'hand',   name: '하트 풍선' },
    { id: 'y_hand_umbrella',  slot: 'hand',   name: '레이스 양산' }
  ];

  function drawYiseoItemIcon(ctx, itemId, x, y, boxSize = 44, locked = false) {
    const sp = getSprite(itemId);
    if (!sp) return false;
    ctx.save();
    ctx.translate(x, y);
    if (locked) {
      ctx.globalAlpha = 0.28;
      ctx.filter = 'brightness(0.18)';
    }
    const ratio = sp.width / Math.max(1, sp.height);
    const drawW = ratio >= 1 ? boxSize : boxSize * ratio;
    const drawH = ratio >= 1 ? boxSize / ratio : boxSize;
    ctx.drawImage(sp, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
    return true;
  }

  // 포즈별 이서 부위 앵커 좌표 (drawH=76 기준 로컬 좌표계)
  const YISEO_ANCHORS = {
    dressed: { headX: 0,    headTopY: -42.5, eyeX: 0,    eyeY: -26.5, backX: 0,    backY: -3, handX: 19,    handY: 1.5, handSide: 1 },
    default: { headX: 1.5,  headTopY: -42.5, eyeX: 1.5,  eyeY: -26.5, backX: 1.0,  backY: -3, handX: 22.5,  handY: -20, handSide: 1 },
    walk1:   { headX: -1.5, headTopY: -42.5, eyeX: -0.5, eyeY: -26.5, backX: -2.0, backY: -3, handX: -17.5, handY: 5,   handSide: -1 },
    walk2:   { headX: 1.5,  headTopY: -42.5, eyeX: 3.5,  eyeY: -26.5, backX: 0.0,  backY: -3, handX: 20.5,  handY: 1.5, handSide: 1 }
  };

  function drawYiseoEquippedLayer(ctx, itemId, t, poseKey = 'default') {
    if (!itemId) return;
    const sp = getSprite(itemId);
    if (!sp) return;
    const item = YISEO_ITEMS.find(i => i.id === itemId);
    if (!item) return;

    const a = YISEO_ANCHORS[poseKey] || YISEO_ANCHORS.default;
    let x = 0, y = 0, w = 26, flapX = 1, rot = 0, flipX = 1;
    let useShadow = true;

    if (item.slot === 'wings') {
      const isCape = itemId === 'y_wing_cape' || itemId === 'y_wing_star';
      x = a.backX;
      y = isCape ? (a.backY + 5) : a.backY;
      w = isCape ? 48 : 60;
      flapX = isCape ? 1 : (0.94 + Math.sin(t * 7.5) * 0.06);
      useShadow = false;
    } else if (item.slot === 'outfit') {
      // 풀바디 의상 스프라이트 로딩 전 폴백
      x = a.backX;
      y = 9.5;
      w = 34;
    } else if (item.slot === 'head') {
      x = a.headX;
      if (itemId === 'y_head_bunny')         { y = a.headTopY + 1.5; w = 27.5; }
      else if (itemId === 'y_head_unicorn')  { y = a.headTopY + 0.5; w = 27.5; }
      else if (itemId === 'y_head_beret')    { x += 1.5; y = a.headTopY + 2.5; w = 31; rot = 0.08; }
      else if (itemId === 'y_head_flower')   { y = a.headTopY + 6.5; w = 29; }
      else if (itemId === 'y_head_ribbon')   { y = a.headTopY + 3.5; w = 27; }
      else                                   { y = a.headTopY + 2;   w = 23; } // tiara
    } else if (item.slot === 'face') {
      x = a.eyeX;
      y = itemId === 'y_face_mask' ? (a.eyeY - 0.5) : a.eyeY;
      w = itemId === 'y_face_mask' ? 25.5 : 23.5;
    } else if (item.slot === 'hand') {
      const s = a.handSide;
      flipX = s;
      if (itemId === 'y_hand_balloon') {
        x = a.handX + 2 * s; y = a.handY - 16.5; w = 22; rot = Math.sin(t * 3.5) * 0.07;
      } else if (itemId === 'y_hand_umbrella') {
        x = a.handX + 2 * s; y = a.handY - 13.5; w = 30; rot = 0.14 * s;
      } else if (itemId === 'y_hand_wand') {
        x = a.handX + 5 * s; y = a.handY - 6.5; w = 19; rot = (0.22 + Math.sin(t * 5) * 0.08) * s;
      } else if (itemId === 'y_hand_icecream') {
        x = a.handX + 1.5 * s; y = a.handY - 7.5; w = 10.5; rot = 0.14 * s;
      } else if (itemId === 'y_hand_teddy') {
        x = a.handX - 1 * s; y = a.handY; w = 18; rot = -0.06 * s;
      } else { // bouquet
        x = a.handX + 1.5 * s; y = a.handY - 5; w = 18.5; rot = 0.16 * s;
      }
    }

    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (flapX !== 1 || flipX !== 1) ctx.scale(flapX * flipX, 1);
    if (useShadow) {
      ctx.shadowColor = 'rgba(45, 22, 40, 0.28)';
      ctx.shadowBlur = 2.5;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 1.2;
    }
    const drawW = w;
    const drawH = drawW * (sp.height / Math.max(1, sp.width));
    ctx.drawImage(sp, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  function circle(ctx, x, y, r) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function ellipse(ctx, x, y, rx, ry, rot = 0) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill();
  }
  function heart(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.beginPath();
    ctx.moveTo(0, -s * 0.2);
    ctx.bezierCurveTo(-s * 0.75, -s * 0.85, -s * 1.35, s * 0.15, 0, s * 0.95);
    ctx.bezierCurveTo(s * 1.35, s * 0.15, s * 0.75, -s * 0.85, 0, -s * 0.2);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  function sparkle(ctx, x, y, r, color = '#fff3bf', alpha = 1) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.quadraticCurveTo(0, 0, 0, r); ctx.quadraticCurveTo(0, 0, -r, 0);
    ctx.quadraticCurveTo(0, 0, 0, -r); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawCloud(ctx, x, y, s = 1, alpha = 0.9) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#ffffff';
    circle(ctx, 0, 0, 18); circle(ctx, -16, 4, 13); circle(ctx, 16, 4, 14);
    circle(ctx, -8, -8, 12); circle(ctx, 9, -7, 13);
    ctx.fillStyle = 'rgba(180, 225, 255, 0.35)';
    ellipse(ctx, 0, 11, 24, 5);
    ctx.restore();
  }

  function drawRainbow(ctx, cx, cy, radius, alpha = 0.26) {
    const colors = ['#ff85c0', '#ffc078', '#ffe066', '#8ce99a', '#74c0fc', '#b197fc'];
    ctx.save(); ctx.globalAlpha = alpha;
    colors.forEach((col, i) => {
      ctx.beginPath();
      ctx.arc(cx, cy, radius - i * 6.5, Math.PI, Math.PI * 2);
      ctx.strokeStyle = col; ctx.lineWidth = 6.5; ctx.stroke();
    });
    ctx.restore();
  }

  function drawFlower(ctx, x, y, r = 6.5, petalCol = '#ff85c0', centerCol = '#ffe066') {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = petalCol;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      circle(ctx, Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, r * 0.56);
    }
    ctx.fillStyle = centerCol;
    circle(ctx, 0, 0, r * 0.46);
    ctx.restore();
  }

  // 첨부 이미지 속 보라/노랑-분홍 나비 애니메이션
  function drawButterfly(ctx, x, y, t, sc = 1, variant = 'purple') {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 5) * 4);
    ctx.scale(sc, sc);
    const flap = 0.65 + Math.abs(Math.sin(t * 11)) * 0.45;
    const c1 = variant === 'purple' ? '#b197fc' : '#ffe066';
    const c2 = variant === 'purple' ? '#e599f7' : '#ff85c0';
    ctx.fillStyle = c1;
    ellipse(ctx, -8 * flap, -4, 9 * flap, 6.5, -0.4);
    ellipse(ctx, 8 * flap, -4, 9 * flap, 6.5, 0.4);
    ctx.fillStyle = c2;
    ellipse(ctx, -6 * flap, 4, 6.5 * flap, 5, 0.35);
    ellipse(ctx, 6 * flap, 4, 6.5 * flap, 5, -0.35);
    ctx.fillStyle = '#5c3d7a';
    ellipse(ctx, 0, 0, 2.2, 6.5);
    ctx.restore();
  }

  // 첨부 캐릭터 이미지 기반 화창한 초원 + 하늘 + 구름 + 돌길 + 꽃 + 나비 배경
  function drawMeadowBackdrop(ctx, W, H, t, opts = {}) {
    const horizonY = opts.horizonY || H * 0.66;
    // 청명한 파란 하늘 그라데이션
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, '#5bb8ff');
    sky.addColorStop(0.55, '#a8e0ff');
    sky.addColorStop(1, '#e3f7ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // 푹신한 구름들
    drawCloud(ctx, ((t * 9) % (W + 100)) - 50, 72, 1.15, 0.92);
    drawCloud(ctx, ((t * 6 + 220) % (W + 100)) - 50, 128, 0.85, 0.85);
    drawCloud(ctx, ((t * 7 + 90) % (W + 100)) - 50, 182, 0.65, 0.72);

    // 먼 산 실루엣 (민트빛 언덕)
    ctx.fillStyle = '#82d9a8';
    ctx.beginPath();
    ctx.ellipse(W * 0.2, horizonY + 15, 160, 72, 0, 0, Math.PI * 2);
    ctx.ellipse(W * 0.82, horizonY + 20, 175, 78, 0, 0, Math.PI * 2);
    ctx.fill();

    // 초록 초원
    const grass = ctx.createLinearGradient(0, horizonY - 10, 0, H);
    grass.addColorStop(0, '#a9e34b');
    grass.addColorStop(0.5, '#82c91e');
    grass.addColorStop(1, '#66a80f');
    ctx.fillStyle = grass;
    ctx.beginPath();
    ctx.ellipse(W / 2, H + 40, W * 0.88, H - horizonY + 85, 0, 0, Math.PI * 2);
    ctx.fill();

    // 구불구불 돌길 (선택적)
    if (opts.showPath) {
      ctx.fillStyle = '#f1e4c3';
      ctx.beginPath();
      ctx.moveTo(W * 0.56, H);
      ctx.quadraticCurveTo(W * 0.68, horizonY + 70, W * 0.52, horizonY + 12);
      ctx.lineTo(W * 0.62, horizonY + 12);
      ctx.quadraticCurveTo(W * 0.80, horizonY + 75, W * 0.76, H);
      ctx.closePath();
      ctx.fill();
    }

    // 초원 위 몽글몽글 덤불 + 알록달록 꽃들
    ctx.fillStyle = '#5c940d';
    circle(ctx, 18, H - 14, 24); circle(ctx, 44, H - 6, 18);
    circle(ctx, W - 18, H - 12, 24); circle(ctx, W - 46, H - 4, 18);
    ctx.fillStyle = '#74b816';
    circle(ctx, 22, H - 20, 18); circle(ctx, W - 22, H - 18, 18);

    drawFlower(ctx, 34, H - 54, 9.5, '#ff8787', '#ffe066');
    drawFlower(ctx, 74, H - 28, 7, '#b197fc', '#ffe066');
    drawFlower(ctx, W - 36, H - 48, 9, '#ff85c0', '#ffe066');
    drawFlower(ctx, W - 82, H - 22, 6.5, '#ffe066', '#ff8787');
    drawFlower(ctx, W * 0.44, H - 24, 6, '#74c0fc', '#fff3bf');

    // 나비 2마리 (opts.butterflyY 지원으로 상단 HUD와 겹치지 않게!)
    const bfY = opts.butterflyY || 96;
    drawButterfly(ctx, 44 + Math.sin(t * 1.2) * 12, bfY + Math.cos(t * 1.8) * 7, t, 0.85, 'purple');
    drawButterfly(ctx, W - 44 + Math.cos(t * 1.3) * 12, bfY + 8 + Math.sin(t * 1.6) * 7, t + 1.2, 0.85, 'warm');
  }

  // 계절(봄/여름/가을/겨울) · 시간(낮/노을/밤: 해/달/별) · 날씨(맑음/비+구름/눈) 랜덤 동적 배경!
  const BG_STARS = Array.from({ length: 24 }, (_, i) => ({
    x: ((i * 53 + 19) % 340) + 10,
    y: ((i * 37 + 14) % 165) + 18,
    r: 1.5 + (i % 3) * 1.1,
    phase: i * 0.7
  }));

  function pickRandomEnv() {
    const seasons = ['spring', 'summer', 'autumn', 'winter'];
    const times = ['day', 'sunset', 'night'];
    const season = seasons[Math.floor(Math.random() * seasons.length)];
    const timeOfDay = times[Math.floor(Math.random() * times.length)];
    const wRoll = Math.random();
    let weather = 'clear';
    if (season === 'winter' && wRoll < 0.55) weather = 'snow';
    else if (season !== 'winter' && wRoll < 0.35) weather = 'rain';
    return { season, timeOfDay, weather };
  }

  function drawDynamicBackdrop(ctx, W, H, t, opts = {}) {
    const horizonY = opts.horizonY || 220;
    const season = opts.season || 'spring';
    const timeOfDay = opts.timeOfDay || 'day';
    const weather = opts.weather || 'clear';

    // 1. 시간대 & 날씨별 하늘 그라데이션
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    if (timeOfDay === 'night') {
      sky.addColorStop(0, '#1c1b47');
      sky.addColorStop(0.6, '#362e73');
      sky.addColorStop(1, '#5e549e');
    } else if (timeOfDay === 'sunset') {
      sky.addColorStop(0, '#748ffc');
      sky.addColorStop(0.5, '#ff8787');
      sky.addColorStop(1, '#ffe066');
    } else if (weather === 'rain') {
      sky.addColorStop(0, '#748ea8');
      sky.addColorStop(0.6, '#9fb6cc');
      sky.addColorStop(1, '#cedce8');
    } else {
      sky.addColorStop(0, '#5bb8ff');
      sky.addColorStop(0.55, '#a8e0ff');
      sky.addColorStop(1, '#e3f7ff');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // 2. 천체 (낮: 해 ☀️ / 노을: 지는 해 + 저녁별 / 밤: 초승달 🌙 + 반짝이는 별 ✨)
    if (timeOfDay === 'night') {
      // 반짝이는 별들
      for (const st of BG_STARS) {
        const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.2 + st.phase));
        sparkle(ctx, st.x, st.y, st.r * 2.1, '#fff3bf', a);
      }
      // 빛나는 초승달
      ctx.save();
      const mx = W - 64, my = 112;
      ctx.fillStyle = 'rgba(255, 243, 191, 0.22)';
      circle(ctx, mx, my, 28 + Math.sin(t * 2) * 2);
      ctx.fillStyle = '#ffe066';
      circle(ctx, mx, my, 18);
      ctx.fillStyle = '#362e73';
      circle(ctx, mx + 7, my - 4, 15.5);
      ctx.restore();
    } else if (timeOfDay === 'day' && weather !== 'rain') {
      // 따스하게 회전하는 해!
      ctx.save();
      const sx = W - 58, sy = 110;
      ctx.translate(sx, sy);
      ctx.rotate(t * 0.4);
      ctx.fillStyle = 'rgba(255, 224, 102, 0.25)';
      circle(ctx, 0, 0, 32 + Math.sin(t * 3) * 3);
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
      ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
        ctx.lineTo(Math.cos(a) * 27, Math.sin(a) * 27);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffd43b';
      circle(ctx, 0, 0, 16);
      ctx.fillStyle = '#fff9db';
      circle(ctx, -4, -4, 6);
      ctx.restore();
    } else if (timeOfDay === 'sunset') {
      // 지는 노을 해 + 저녁별 몇 개
      ctx.fillStyle = 'rgba(255, 169, 77, 0.35)';
      circle(ctx, W * 0.5, horizonY - 12, 42);
      ctx.fillStyle = '#ff922b';
      circle(ctx, W * 0.5, horizonY - 12, 24);
      for (let i = 0; i < 6; i++) {
        const st = BG_STARS[i];
        sparkle(ctx, st.x, st.y, 4, '#fff3bf', 0.5 + 0.4 * Math.sin(t * 3 + i));
      }
    }

    // 3. 구름 (비 날씨에는 먹구름 톤!)
    const cloudCol = weather === 'rain' ? '#adb5bd' : (timeOfDay === 'night' ? '#6c63a8' : '#ffffff');
    function drawThemedCloud(cx, cy, s, alpha) {
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(cx, cy); ctx.scale(s, s);
      ctx.fillStyle = cloudCol;
      circle(ctx, 0, 0, 18); circle(ctx, -16, 4, 13); circle(ctx, 16, 4, 14);
      circle(ctx, -8, -8, 12); circle(ctx, 9, -7, 13);
      ctx.restore();
    }
    drawThemedCloud(((t * 10) % (W + 100)) - 50, 108, 1.05, 0.88);
    drawThemedCloud(((t * 7 + 190) % (W + 100)) - 50, 144, 0.85, 0.82);
    if (weather === 'rain') {
      drawThemedCloud(((t * 13 + 95) % (W + 100)) - 50, 122, 1.15, 0.9);
    }

    // 4. 계절별 먼 산 & 초원 색상
    let hillCol = '#82d9a8', gTop = '#a9e34b', gMid = '#82c91e', gBot = '#66a80f';
    if (season === 'autumn') {
      hillCol = '#e6b87d'; gTop = '#d8c95b'; gMid = '#b8a832'; gBot = '#8f7d20';
    } else if (season === 'winter') {
      hillCol = '#d0ebff'; gTop = '#f8f9fa'; gMid = '#e7f5ff'; gBot = '#d0ebff';
    } else if (season === 'spring') {
      hillCol = '#96f2d7'; gTop = '#b2f2bb'; gMid = '#8ce99a'; gBot = '#69db7c';
    }
    if (timeOfDay === 'night') {
      ctx.save();
    }

    ctx.fillStyle = hillCol;
    ctx.beginPath();
    ctx.ellipse(W * 0.2, horizonY + 15, 160, 68, 0, 0, Math.PI * 2);
    ctx.ellipse(W * 0.82, horizonY + 18, 175, 74, 0, 0, Math.PI * 2);
    ctx.fill();

    const grass = ctx.createLinearGradient(0, horizonY - 10, 0, H);
    grass.addColorStop(0, gTop); grass.addColorStop(0.55, gMid); grass.addColorStop(1, gBot);
    ctx.fillStyle = grass;
    ctx.beginPath();
    ctx.ellipse(W / 2, H + 40, W * 0.88, H - horizonY + 85, 0, 0, Math.PI * 2);
    ctx.fill();

    if (opts.showPath) {
      ctx.fillStyle = season === 'winter' ? '#dee2e6' : '#f1e4c3';
      ctx.beginPath();
      ctx.moveTo(W * 0.56, H);
      ctx.quadraticCurveTo(W * 0.68, horizonY + 75, W * 0.52, horizonY + 12);
      ctx.lineTo(W * 0.62, horizonY + 12);
      ctx.quadraticCurveTo(W * 0.80, horizonY + 80, W * 0.76, H);
      ctx.closePath();
      ctx.fill();
    }

    // 밤에는 초원 살짝 은은한 달빛 틴트
    if (timeOfDay === 'night') {
      ctx.fillStyle = 'rgba(20, 18, 60, 0.24)';
      ctx.fillRect(0, horizonY - 20, W, H - horizonY + 20);
      ctx.restore();
    }

    // 5. 나비 2마리 (상단 HUD 아래, 울타리 위 시원한 하늘 공간에 배치해 100% 잘 보임!)
    if (weather !== 'rain' && season !== 'winter') {
      const bfY = opts.butterflyY || 138;
      drawButterfly(ctx, 56 + Math.sin(t * 1.3) * 18, bfY + Math.cos(t * 1.9) * 9, t, 0.9, 'purple');
      drawButterfly(ctx, W - 56 + Math.cos(t * 1.4) * 18, bfY + 10 + Math.sin(t * 1.7) * 9, t + 1.1, 0.9, 'warm');
    }

    // 6. 계절 꽃잎 / 단풍잎 / 비 / 눈 이펙트!
    if (weather === 'rain') {
      ctx.save();
      ctx.strokeStyle = 'rgba(210, 238, 255, 0.72)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 28; i++) {
        const rx = ((i * 39 + t * -55) % (W + 40) + W + 40) % (W + 40) - 20;
        const ry = ((i * 51 + t * 290) % H);
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 13); ctx.stroke();
      }
      ctx.restore();
    } else if (weather === 'snow' || season === 'winter') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      for (let i = 0; i < 22; i++) {
        const sx = ((i * 47 + Math.sin(t * 1.5 + i) * 18) % W + W) % W;
        const sy = ((i * 63 + t * (28 + (i % 4) * 8)) % H);
        circle(ctx, sx, sy, 2.2 + (i % 3));
      }
    } else if (season === 'spring') {
      // 흩날리는 벚꽃잎 🌸
      ctx.fillStyle = 'rgba(255, 183, 213, 0.85)';
      for (let i = 0; i < 12; i++) {
        const px = ((i * 61 + t * 18 + Math.sin(t * 2 + i) * 16) % (W + 20)) - 10;
        const py = ((i * 79 + t * 26) % H);
        ellipse(ctx, px, py, 4.5, 2.5, t + i);
      }
    } else if (season === 'autumn') {
      // 흩날리는 단풍잎 🍂
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 146, 43, 0.85)' : 'rgba(250, 82, 82, 0.82)';
        const lx = ((i * 57 + t * 16 + Math.cos(t * 1.8 + i) * 18) % (W + 20)) - 10;
        const ly = ((i * 83 + t * 30) % H);
        ellipse(ctx, lx, ly, 5, 3, t * 1.3 + i);
      }
    }
  }

  // 첨부 이미지 원형 초상화 프레임 (보석 테두리 + 부드러운 그림자 + 꽃 장식)
  function drawYiseoPortrait(ctx, cx, cy, r, t = 0) {
    ctx.save();
    // 부드러운 원형 그림자
    ctx.fillStyle = 'rgba(40, 65, 110, 0.16)';
    circle(ctx, cx, cy + 7, r + 4);

    // 은은한 후광 반짝임
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    circle(ctx, cx, cy, r + 9 + Math.sin(t * 3.5) * 2);

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    if (heroReady && heroImg) {
      const sw = heroImg.width;
      const sh = heroImg.height;
      const cropSize = sw;
      const cropY = Math.round((sh - cropSize) * 0.34);
      ctx.drawImage(heroImg, 0, cropY, cropSize, cropSize, cx - r, cy - r, r * 2, r * 2);
    } else {
      ctx.fillStyle = '#a8e0ff';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      drawYiseo(ctx, cx, cy + 6, r / 36, t);
    }
    ctx.restore();

    // 3중 보석 프레임 (골드 + 화이트 + 핑크)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ff85c0';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, r + 3.5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy, r - 2.5, 0, Math.PI * 2); ctx.stroke();

    // 프레임 장식 꽃 & 반짝이
    drawFlower(ctx, cx - r * 0.72, cy + r * 0.68, 7.5, '#ff85c0', '#ffe066');
    drawFlower(ctx, cx + r * 0.76, cy + r * 0.64, 6.5, '#ffe066', '#ff8787');
    sparkle(ctx, cx - r * 0.88, cy - r * 0.56, 8, '#ffe066', 0.8 + Math.sin(t * 4) * 0.2);
    sparkle(ctx, cx + r * 0.90, cy - r * 0.42, 6.5, '#fff3bf', 0.8 + Math.cos(t * 4.5) * 0.2);
    ctx.restore();
  }

  // 인게임 캔버스 캐릭터: 메인 페이지 이서 그림 스프라이트 + 생동감 있는 애니메이션!
  // opts: { facing: 1|-1, walking: bool, action: null|'magic'|'dance', actionP: 0..1 }
  function drawYiseo(ctx, x, y, sc = 1, t = 0, blink = false, opts = {}) {
    if (blink) return;
    if (spriteReady && spriteImg) {
      ctx.save();
      const facing = opts.facing || 1;
      const walking = !!opts.walking;
      const action = opts.action || null;
      const p = opts.actionP || 0; // 0 -> 1 진행률

      // 1) 동작별 바운스 / 회전 / 신축 계산
      let hopY = 0;
      let sx = 1;
      let sy = 1;
      let rot = Math.sin(t * 2.4) * 0.035;

      // 평상시 부드러운 호흡
      const breath = Math.sin(t * 3.4) * 0.03;
      sx = 1 - breath * 0.6;
      sy = 1 + breath;

      if (walking) {
        hopY = Math.abs(Math.sin(t * 8.5)) * 7;
        rot = Math.sin(t * 8.5) * 0.065;
      }

      if (action === 'magic') {
        // 동작 1: ✨ 별 마법봉 팡팡! (점프 + 신나게 흔들기 + 황금 마법 오라)
        hopY = Math.sin(p * Math.PI) * 20;
        rot = Math.sin(p * Math.PI * 6) * 0.14;
        const pulse = 1 + Math.sin(p * Math.PI) * 0.12;
        sx *= pulse; sy *= pulse;
      } else if (action === 'dance') {
        // 동작 2: 💃 빙글빙글 댄스 점프! (하이 점프 + 360도 스핀)
        hopY = Math.sin(p * Math.PI) * 34;
        const spin = Math.cos(p * Math.PI * 2);
        sx *= (Math.abs(spin) < 0.18 ? (spin >= 0 ? 0.18 : -0.18) : spin);
        sy *= (1 + Math.sin(p * Math.PI) * 0.08);
      }

      // 그림자 (높이 뛸수록 작고 연해짐)
      const shadowSc = Math.max(0.55, 1 - hopY / 70);
      ctx.fillStyle = `rgba(60, 40, 80, ${0.18 * shadowSc})`;
      ellipse(ctx, x, y + 30 * sc, 20 * sc * shadowSc, 5.5 * sc * shadowSc);

      // 마법 동작 시 황금 오라 링
      if (action === 'magic') {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 212, 59, ${1 - p})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(x, y - hopY, (24 + p * 38) * sc, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 스프라이트 본체 (걷기 중이면 실제 걷기 2프레임 교대 애니메이션!)
      ctx.translate(x, y - hopY);
      ctx.rotate(rot);
      ctx.scale(sc * facing * sx, sc * sy);

      const eq = opts.equipped || null;
      const dressedKey = (eq && eq.outfit) ? ('yiseo_' + eq.outfit.slice(2)) : null;
      const dressedSp = dressedKey ? getSprite(dressedKey) : null;

      let activeImg = spriteImg;
      let poseKey = 'default';
      if (dressedSp) {
        activeImg = dressedSp;
        poseKey = 'dressed';
      } else if (walking && !action && walk1Ready && walk2Ready) {
        // 왼발/오른발 번갈아 아장아장 걷기 프레임!
        const isStep1 = (Math.floor(t * 5.2) % 2 === 0);
        activeImg = isStep1 ? walk1Img : walk2Img;
        poseKey = isStep1 ? 'walk1' : 'walk2';
      }

      const drawH = 76;
      const drawW = drawH * (activeImg.width / Math.max(1, activeImg.height));

      // 1) 등 뒤 레이어: 날개 / 망토
      if (eq && eq.wings) drawYiseoEquippedLayer(ctx, eq.wings, t, poseKey);

      // 2) 이서 본체 스프라이트 (의상 장착 시 나노 바나나 일체형 풀바디 스프라이트 직접 렌더링!)
      ctx.drawImage(activeImg, -drawW / 2, -drawH * 0.56, drawW, drawH);

      // 3) 앞 레이어: (폴백 의상) -> 머리장식 -> 안경/얼굴 -> 소품
      if (eq) {
        if (eq.outfit && !dressedSp) drawYiseoEquippedLayer(ctx, eq.outfit, t, poseKey);
        if (eq.head)   drawYiseoEquippedLayer(ctx, eq.head, t, poseKey);
        if (eq.face)   drawYiseoEquippedLayer(ctx, eq.face, t, poseKey);
        if (eq.hand)   drawYiseoEquippedLayer(ctx, eq.hand, t, poseKey);
      }

      // 별 마법봉 끝 반짝이 효과 (기본 스프라이트이거나 하트 마법봉 장착 시!)
      const spR = action === 'magic' ? 11 : (5 + Math.sin(t * 7) * 2);
      if (!dressedSp) {
        sparkle(ctx, -drawW * 0.36, -drawH * 0.04, spR, '#fff3bf', 0.85);
      } else if (eq && eq.hand === 'y_hand_wand') {
        sparkle(ctx, 29, -12, spR, '#fff3bf', 0.9);
      }
      if (action === 'magic') {
        sparkle(ctx, -drawW * 0.44, -drawH * 0.18, 7, '#ff85c0', 0.9);
        sparkle(ctx, drawW * 0.25, -drawH * 0.35, 7, '#ffe066', 0.9);
      }

      ctx.restore();
      return;
    }

    // 스프라이트 로딩 전 폴백 벡터 캐릭터
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);

    // 그림자
    ctx.fillStyle = 'rgba(60, 40, 80, 0.14)';
    ellipse(ctx, 0, 29, 16, 4.5);

    // 양갈래 머리 (진갈색 + 핑크 머리끈)
    const hairSw = Math.sin(t * 5) * 0.08;
    ctx.save(); ctx.translate(-14, -4); ctx.rotate(0.25 + hairSw);
    ctx.fillStyle = '#4a3022'; ellipse(ctx, -4, 6, 5.5, 9.5);
    ctx.fillStyle = '#ff6fa8'; ellipse(ctx, -1, 0, 3.2, 2);
    ctx.restore();

    ctx.save(); ctx.translate(14, -4); ctx.rotate(-0.25 - hairSw);
    ctx.fillStyle = '#4a3022'; ellipse(ctx, 4, 6, 5.5, 9.5);
    ctx.fillStyle = '#ff6fa8'; ellipse(ctx, 1, 0, 3.2, 2);
    ctx.restore();

    // 백팩 살짝 보이기
    ctx.fillStyle = '#e8c39e';
    ellipse(ctx, 11, 14, 7, 9);

    // 몸통 (핑크 꽃무늬 상의 + 곰돌이 패치!)
    ctx.fillStyle = '#ff85c0';
    ctx.beginPath();
    ctx.moveTo(-11, 6); ctx.lineTo(11, 6);
    ctx.lineTo(14, 24); ctx.quadraticCurveTo(0, 27, -14, 24);
    ctx.closePath(); ctx.fill();

    // 꽃무늬 도트 장식
    ctx.fillStyle = '#ffe066'; circle(ctx, -8, 13, 2.1); circle(ctx, 8, 19, 2.1);
    ctx.fillStyle = '#74c0fc'; circle(ctx, 8, 12, 2.0); circle(ctx, -7, 20, 2.0);
    ctx.fillStyle = '#ffffff'; circle(ctx, -3, 22, 1.8); circle(ctx, 4, 22, 1.8);

    // 가슴 중앙 곰돌이 패치!
    ctx.fillStyle = '#c89d7c';
    circle(ctx, -3.5, 11.5, 2.3); circle(ctx, 3.5, 11.5, 2.3);
    circle(ctx, 0, 14.5, 4.8);
    ctx.fillStyle = '#fff4e6'; ellipse(ctx, 0, 16, 2.2, 1.6);
    ctx.fillStyle = '#3d2215'; circle(ctx, -1.6, 13.8, 0.8); circle(ctx, 1.6, 13.8, 0.8);

    // 백팩 어깨끈
    ctx.strokeStyle = '#f3d19c'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-7, 7); ctx.lineTo(-9, 21); ctx.moveTo(7, 7); ctx.lineTo(9, 21); ctx.stroke();

    // 왼손(반짝이는 황금 별 마법봉!)
    ctx.save();
    ctx.translate(-17, 11);
    ctx.rotate(-0.28 + Math.sin(t * 6) * 0.08);
    ctx.strokeStyle = '#b07d4f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -10); ctx.stroke();
    // 별 마법봉 헤드
    ctx.fillStyle = '#ff85c0';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? 9 : 4.5;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, -14 + Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, -14 + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe066';
    circle(ctx, 0, -14, 4.2);
    sparkle(ctx, -7, -20, 4.5, '#fff3bf', 0.7 + Math.sin(t * 8) * 0.3);
    ctx.restore();

    // 얼굴
    ctx.fillStyle = '#ffe5d4';
    circle(ctx, 0, -6, 15.5);

    // 진갈색 앞머리 + 둥근 머리통
    ctx.fillStyle = '#4a3022';
    ctx.beginPath();
    ctx.arc(0, -8, 16.5, Math.PI * 0.98, Math.PI * 2.02);
    ctx.lineTo(15, -10);
    ctx.quadraticCurveTo(8, -14, 4, -10);
    ctx.quadraticCurveTo(0, -15, -4, -10);
    ctx.quadraticCurveTo(-9, -14, -15, -10);
    ctx.closePath();
    ctx.fill();

    // 큰 갈색 눈
    ctx.fillStyle = '#3b2114';
    ellipse(ctx, -6, -4, 3.4, 4.4);
    ellipse(ctx, 6, -4, 3.4, 4.4);
    ctx.fillStyle = '#ffffff';
    circle(ctx, -4.9, -5.6, 1.5);
    circle(ctx, 7.1, -5.6, 1.5);
    circle(ctx, -7.0, -2.5, 0.75);
    circle(ctx, 5.0, -2.5, 0.75);

    // 발그레한 볼
    ctx.fillStyle = 'rgba(255, 120, 145, 0.48)';
    ellipse(ctx, -10.5, 1, 3.5, 2.1);
    ellipse(ctx, 10.5, 1, 3.5, 2.1);

    // 환한 웃는 입
    ctx.fillStyle = '#e64980';
    ctx.beginPath();
    ctx.arc(0, 1.2, 4.2, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // 공통 귀여운 동물 얼굴
  function drawCuteFace(ctx, yOff = 0, mood = 'normal', eyeGap = 6.5) {
    if (mood === 'happy') {
      ctx.strokeStyle = '#3d2247'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-eyeGap, yOff, 3.5, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      ctx.beginPath(); ctx.arc(eyeGap, yOff, 3.5, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    } else if (mood === 'sad') {
      ctx.fillStyle = '#3d2247';
      ellipse(ctx, -eyeGap, yOff + 1, 3, 3.6); ellipse(ctx, eyeGap, yOff + 1, 3, 3.6);
      ctx.fillStyle = '#74c0fc';
      circle(ctx, -eyeGap - 3, yOff + 5, 2); circle(ctx, eyeGap + 3, yOff + 5, 2);
    } else {
      ctx.fillStyle = '#3d2247';
      ellipse(ctx, -eyeGap, yOff, 3.3, 4.2); ellipse(ctx, eyeGap, yOff, 3.3, 4.2);
      ctx.fillStyle = '#ffffff';
      circle(ctx, -eyeGap + 1.1, yOff - 1.4, 1.45); circle(ctx, eyeGap + 1.1, yOff - 1.4, 1.45);
    }
    ctx.fillStyle = 'rgba(255, 120, 165, 0.52)';
    ellipse(ctx, -eyeGap - 4.2, yOff + 4.3, 3.4, 2);
    ellipse(ctx, eyeGap + 4.2, yOff + 4.3, 3.4, 2);

    ctx.strokeStyle = '#9c3668'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'happy') {
      ctx.fillStyle = '#ff6b9d'; ctx.arc(0, yOff + 4, 3.1, 0, Math.PI); ctx.fill();
    } else {
      ctx.arc(-1.8, yOff + 4, 1.9, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.arc(1.8, yOff + 4, 1.9, 0.1 * Math.PI, 0.9 * Math.PI);
    }
    ctx.stroke();
  }

  // 6종 입체 악세사리 통합 드로잉 (상점 미리보기와 동물 착용이 100% 동일한 디자인!)
  function renderAccessoryShape(ctx, accId) {
    if (accId === 'crown') {
      // 👑 3D 입체 보석 황금 왕관 (둥근 끝방울 + 보석 3개 + 하단 밴드)
      const g = ctx.createLinearGradient(0, -14, 0, 8);
      g.addColorStop(0, '#fff3bf');
      g.addColorStop(0.45, '#ffd43b');
      g.addColorStop(1, '#f08c00');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#c96f00';
      ctx.lineWidth = 1.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-12, 6);
      ctx.lineTo(-14, -8);
      ctx.lineTo(-6, -1);
      ctx.lineTo(0, -12);
      ctx.lineTo(6, -1);
      ctx.lineTo(14, -8);
      ctx.lineTo(12, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 꼭짓점 황금 구슬 3개
      ctx.fillStyle = '#ffe066';
      circle(ctx, -14, -9.5, 2.5); ctx.stroke();
      circle(ctx, 0, -13.5, 3.0); ctx.stroke();
      circle(ctx, 14, -9.5, 2.5); ctx.stroke();

      // 하단 입체 띠 & 루비·사파이어 보석
      ctx.fillStyle = '#f59f00';
      ctx.fillRect(-11.5, 2.5, 23, 3.5);
      ctx.fillStyle = '#ff4d79'; circle(ctx, 0, 1.5, 2.7);
      ctx.fillStyle = '#4dabf7'; circle(ctx, -7, 2, 2.0); circle(ctx, 7, 2, 2.0);
      ctx.fillStyle = '#ffffff'; circle(ctx, -0.7, 0.7, 0.9);
    } else if (accId === 'ribbon') {
      // 🎀 사랑스러운 3D 핑크 리본 (풍성한 고리 + 매듭 + 찰랑이는 꼬리 2가닥!)
      // 아래로 내려온 리본 꼬리 2가닥
      ctx.fillStyle = '#e64980';
      ctx.strokeStyle = '#a61e4d';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-2, 1); ctx.lineTo(-10, 11); ctx.lineTo(-5, 9.5); ctx.lineTo(-4, 13); ctx.lineTo(0, 3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2, 1); ctx.lineTo(10, 11); ctx.lineTo(5, 9.5); ctx.lineTo(4, 13); ctx.lineTo(0, 3);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // 풍성한 좌우 리본 날개
      const g = ctx.createLinearGradient(0, -9, 0, 6);
      g.addColorStop(0, '#ffadd2');
      g.addColorStop(0.5, '#ff6fa8');
      g.addColorStop(1, '#d6336c');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-6, -10, -16, -9, -15, 0);
      ctx.bezierCurveTo(-15, 8, -6, 7, 0, 1);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(6, -10, 16, -9, 15, 0);
      ctx.bezierCurveTo(15, 8, 6, 7, 0, 1);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // 광택 하이라이트 + 중앙 둥근 매듭
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ellipse(ctx, -8.5, -2.5, 3.2, 1.5, -0.2);
      ellipse(ctx, 8.5, -2.5, 3.2, 1.5, 0.2);
      ctx.fillStyle = '#ff85c0';
      circle(ctx, 0, 0.5, 4.2); ctx.stroke();
      ctx.fillStyle = '#fff0f6';
      circle(ctx, -1, -0.8, 1.3);
    } else if (accId === 'hat') {
      // 🎩 3D 보라 마법사 모자 + 황금 별 띠
      ctx.fillStyle = '#5f3dc4';
      ctx.strokeStyle = '#3b2085'; ctx.lineWidth = 1.4;
      ellipse(ctx, 0, 6, 17, 4.8); ctx.stroke();
      const g = ctx.createLinearGradient(0, -16, 0, 6);
      g.addColorStop(0, '#9775fa'); g.addColorStop(1, '#5f3dc4');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-10, 5); ctx.quadraticCurveTo(-4, -8, 2, -16);
      ctx.quadraticCurveTo(8, -4, 10, 5);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // 황금 띠 + 별 장식
      ctx.fillStyle = '#ffd43b';
      ellipse(ctx, 0, 3.5, 10.2, 2.4);
      sparkle(ctx, 0, 2, 4.5, '#fff3bf', 1);
    } else if (accId === 'glasses') {
      // 🕶️ 진짜 별 모양 황금 선글라스!
      function starLens(cx, cy, r) {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const rr = i % 2 === 0 ? r : r * 0.52;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          if (i === 0) ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
          else ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fillStyle = '#3b235a'; ctx.fill();
        ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        circle(ctx, cx - 2, cy - 2, 1.5);
      }
      ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); ctx.stroke();
      starLens(-8.5, 0, 8.2);
      starLens(8.5, 0, 8.2);
    } else if (accId === 'flower') {
      // 🌸 3D 핑크 벚꽃 머리핀
      drawFlower(ctx, 0, 0, 9.5, '#ff85c0', '#ffe066');
      ctx.fillStyle = '#ffffff'; circle(ctx, -1.2, -1.2, 1.5);
    } else if (accId === 'scarf') {
      // 🧣 3D 무지개 니트 목도리
      ctx.strokeStyle = '#c92a2a'; ctx.lineWidth = 1.2;
      // 아래로 내려온 끝단
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(3, 1, 6, 11); ctx.strokeRect(3, 1, 6, 11);
      ctx.fillStyle = '#ffd43b'; ctx.fillRect(3, 4.5, 6, 3);
      ctx.fillStyle = '#4dabf7'; ctx.fillRect(3, 8, 6, 3);
      // 목을 감싸는 몸통
      const g = ctx.createLinearGradient(-14, 0, 14, 0);
      g.addColorStop(0, '#ff6b6b'); g.addColorStop(0.35, '#ffd43b');
      g.addColorStop(0.68, '#69db7c'); g.addColorStop(1, '#4dabf7');
      ctx.fillStyle = g;
      ellipse(ctx, 0, 0, 14.5, 4.8);
      ctx.stroke();
    }
  }

  // 악세사리 상점 미리보기용 아이콘 (나노 바나나 3D 스프라이트 직접 렌더링 -> 착용 이미지와 100% 동일!)
  function drawAccessoryIcon(ctx, accId, x, y, sc = 1.0) {
    const sp = getSprite('acc_' + accId);
    if (sp) {
      ctx.save();
      ctx.translate(x, y);
      const box = 32 * sc;
      const ratio = sp.width / Math.max(1, sp.height);
      const drawW = ratio >= 1 ? box : box * ratio;
      const drawH = ratio >= 1 ? box / ratio : box;
      ctx.drawImage(sp, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
      return true;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    renderAccessoryShape(ctx, accId);
    ctx.restore();
    return true;
  }

  // 동물 종별 악세사리 정밀 밀착 앵커 (drawH=54 기준)
  const PET_ACC_ANCHORS = {
    bunny: {
      crown:   { x: 0,  y: -18, w: 20 },
      ribbon:  { x: 0,  y: -17, w: 22 },
      hat:     { x: 0,  y: -22, w: 27 },
      glasses: { x: 0,  y: -1,  w: 23 },
      flower:  { x: 8,  y: -15, w: 14 },
      scarf:   { x: 0,  y: 15,  w: 21 }
    },
    chick: {
      crown:   { x: 0,  y: -24, w: 22 },
      ribbon:  { x: 0,  y: -23, w: 23 },
      hat:     { x: 0,  y: -27, w: 28 },
      glasses: { x: 0,  y: -8,  w: 23 },
      flower:  { x: 9,  y: -19, w: 14 },
      scarf:   { x: 0,  y: 11,  w: 21 }
    },
    cat: {
      crown:   { x: -1, y: -23, w: 21 },
      ribbon:  { x: -1, y: -22, w: 22 },
      hat:     { x: -1, y: -26, w: 28 },
      glasses: { x: -1, y: -5,  w: 24 },
      flower:  { x: 9,  y: -19, w: 14 },
      scarf:   { x: -1, y: 14,  w: 21 }
    },
    bear: {
      crown:   { x: 0,  y: -24, w: 22 },
      ribbon:  { x: 0,  y: -23, w: 23 },
      hat:     { x: 0,  y: -27, w: 29 },
      glasses: { x: 0,  y: -5,  w: 24 },
      flower:  { x: 10, y: -19, w: 14 },
      scarf:   { x: 0,  y: 14,  w: 21 }
    },
    fox: {
      crown:   { x: 0,  y: -22, w: 21 },
      ribbon:  { x: 0,  y: -21, w: 22 },
      hat:     { x: 0,  y: -25, w: 28 },
      glasses: { x: 0,  y: -3,  w: 24 },
      flower:  { x: 9,  y: -18, w: 14 },
      scarf:   { x: 0,  y: 14,  w: 21 }
    },
    puppy: {
      crown:   { x: 0,  y: -24, w: 22 },
      ribbon:  { x: 0,  y: -23, w: 23 },
      hat:     { x: 0,  y: -27, w: 29 },
      glasses: { x: 0,  y: -5,  w: 24 },
      flower:  { x: 10, y: -19, w: 14 },
      scarf:   { x: 0,  y: 14,  w: 21 }
    },
    panda: {
      crown:   { x: 0,  y: -24, w: 22 },
      ribbon:  { x: 0,  y: -23, w: 23 },
      hat:     { x: 0,  y: -27, w: 29 },
      glasses: { x: 0,  y: -5,  w: 24 },
      flower:  { x: 10, y: -19, w: 14 },
      scarf:   { x: 0,  y: 14,  w: 21 }
    },
    sheep: {
      crown:   { x: 0,  y: -25, w: 22 },
      ribbon:  { x: 0,  y: -24, w: 23 },
      hat:     { x: 0,  y: -28, w: 29 },
      glasses: { x: -1, y: -5,  w: 23 },
      flower:  { x: 10, y: -19, w: 14 },
      scarf:   { x: -1, y: 14,  w: 21 }
    },
    deer: {
      crown:   { x: 0,  y: -24, w: 20 },
      ribbon:  { x: 0,  y: -23, w: 22 },
      hat:     { x: 0,  y: -27, w: 28 },
      glasses: { x: 0,  y: -5,  w: 24 },
      flower:  { x: -9, y: -20, w: 14 },
      scarf:   { x: 0,  y: 12,  w: 21 }
    },
    koala: {
      crown:   { x: 0,  y: -25, w: 22 },
      ribbon:  { x: 0,  y: -24, w: 23 },
      hat:     { x: 0,  y: -28, w: 29 },
      glasses: { x: 0,  y: -7,  w: 26 },
      flower:  { x: 11, y: -21, w: 14 },
      scarf:   { x: 0,  y: 11,  w: 22 }
    },
    otter: {
      crown:   { x: -1, y: -26, w: 21 },
      ribbon:  { x: -1, y: -25, w: 22 },
      hat:     { x: -1, y: -29, w: 28 },
      glasses: { x: -1, y: -9,  w: 24 },
      flower:  { x: 9,  y: -22, w: 14 },
      scarf:   { x: -1, y: 9,   w: 22 }
    },
    penguin: {
      crown:   { x: 0,  y: -25, w: 21 },
      ribbon:  { x: 0,  y: -24, w: 22 },
      hat:     { x: 0,  y: -28, w: 28 },
      glasses: { x: 0,  y: -9,  w: 24 },
      flower:  { x: 9,  y: -21, w: 14 },
      scarf:   { x: 0,  y: 8,   w: 22 }
    },
    unicorn: {
      crown:   { x: -2, y: -22, w: 18 },
      ribbon:  { x: -2, y: -21, w: 20 },
      hat:     { x: -2, y: -27, w: 26 },
      glasses: { x: -3, y: -4,  w: 24 },
      flower:  { x: 7,  y: -20, w: 14 },
      scarf:   { x: -3, y: 12,  w: 21 }
    },
    pegasus: {
      crown:   { x: 0,  y: -26, w: 20 },
      ribbon:  { x: 0,  y: -25, w: 22 },
      hat:     { x: 0,  y: -29, w: 27 },
      glasses: { x: 0,  y: -6,  w: 24 },
      flower:  { x: 9,  y: -22, w: 14 },
      scarf:   { x: 0,  y: 12,  w: 21 }
    }
  };

  // 동물 악세사리 렌더링 (나노 바나나 3D 스프라이트 + 종별 정밀 밀착 & 접촉 그림자!)
  function drawAccessory(ctx, accId, petId = null) {
    if (!accId) return;
    const sp = getSprite('acc_' + accId);
    if (sp) {
      const speciesMap = (petId && PET_ACC_ANCHORS[petId]) ? PET_ACC_ANCHORS[petId] : PET_ACC_ANCHORS.bear;
      const layout = speciesMap[accId] || { x: 0, y: -23, w: 22 };

      ctx.save();
      ctx.translate(layout.x, layout.y);
      ctx.shadowColor = 'rgba(45, 22, 40, 0.28)';
      ctx.shadowBlur = 2.2;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 1.1;
      const drawW = layout.w;
      const drawH = drawW * (sp.height / Math.max(1, sp.width));
      ctx.drawImage(sp, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
      return;
    }

    const pos = {
      crown:   { x: 0,  y: -25, sc: 0.92 },
      ribbon:  { x: 0,  y: -24, sc: 0.92 },
      hat:     { x: 0,  y: -27, sc: 0.95 },
      glasses: { x: 0,  y: -5,  sc: 0.92 },
      flower:  { x: 11, y: -19, sc: 0.85 },
      scarf:   { x: 0,  y: 9,   sc: 0.95 }
    }[accId] || { x: 0, y: -24, sc: 0.9 };

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.scale(pos.sc, pos.sc);
    renderAccessoryShape(ctx, accId);
    ctx.restore();
  }

  // 8종 동물 통합 그리기 (악세사리 + 터치 동작 'spin' / 'wiggle' 지원!)
  function drawPet(ctx, petId, x, y, sc = 1, t = 0, mood = 'normal', accessory = null, actionOpts = null) {
    ctx.save();
    let hop = Math.abs(Math.sin(t * 4.2)) * (mood === 'happy' ? 7.5 : 3);
    let rot = 0;
    let sx = 1, sy = 1;

    if (actionOpts && actionOpts.action) {
      const p = actionOpts.actionP || 0;
      if (actionOpts.action === 'spin') {
        // 동작 1: 🦘 깡총 하이 점프 + 공중 한 바퀴 스핀!
        hop = Math.sin(p * Math.PI) * 34;
        rot = p * Math.PI * 2;
      } else if (actionOpts.action === 'wiggle') {
        // 동작 2: 🥰 부비부비 씰룩 애교 댄스!
        hop = Math.abs(Math.sin(p * Math.PI * 3)) * 8;
        rot = Math.sin(p * Math.PI * 6) * 0.24;
        sx = 1 + Math.sin(p * Math.PI * 6) * 0.14;
        sy = 1 - Math.sin(p * Math.PI * 6) * 0.10;
      }
    }

    // 그림자 (점프 높이에 연동, 회전 영향 안 받게 먼저 그림)
    const shSc = Math.max(0.5, 1 - hop / 65);
    ctx.fillStyle = `rgba(70, 50, 90, ${0.15 * shSc})`;
    ellipse(ctx, x, y + 21 * sc, 16 * sc * shSc, 4.8 * sc * shSc);

    ctx.translate(x, y - hop);
    ctx.rotate(rot);
    ctx.scale(sc * sx, sc * sy);

    // 나노 바나나 고퀄리티 3D 동물 스프라이트가 있으면 바로 사용! (신비 오라 + Lv.20+ 스페셜 변신 지원!)
    const petSp = getSprite('pet_' + petId);
    const spInfo = ANIMAL_SPECIES.find(s => s.id === petId);
    const isMythic = !!(spInfo && spInfo.rarity === 'mythic');
    const isEvolved = !!(actionOpts && (actionOpts.evolved || (actionOpts.lv >= 20)));

    if (petSp) {
      // 1) 신비의 동물 / Lv.20+ 스페셜 변신 후광 오라 (본체 뒤)
      if (isEvolved || isMythic) {
        const pulse = 1 + Math.sin(t * 4.2) * 0.08;
        const auraR = (isEvolved ? 38 : 31) * pulse;
        const g = ctx.createRadialGradient(0, -2, 6, 0, -2, auraR);
        if (isEvolved) {
          g.addColorStop(0, 'rgba(255, 243, 191, 0.72)');
          g.addColorStop(0.5, 'rgba(255, 182, 225, 0.36)');
          g.addColorStop(0.8, 'rgba(151, 117, 250, 0.16)');
          g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        } else {
          g.addColorStop(0, 'rgba(229, 153, 247, 0.45)');
          g.addColorStop(0.55, 'rgba(116, 192, 252, 0.24)');
          g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        }
        ctx.fillStyle = g;
        circle(ctx, 0, -2, auraR);
      }

      // 2) Lv.20+ 스페셜 변신: 황금 로열 천사 날개 (등 뒤, 부드러운 날갯짓!)
      if (isEvolved) {
        const evoWings = getSprite('pet_evo_wings');
        if (evoWings) {
          const flap = 0.93 + Math.sin(t * 6.5) * 0.08;
          const ww = 72;
          const wh = ww * (evoWings.height / Math.max(1, evoWings.width));
          ctx.save();
          ctx.translate(0, -2);
          ctx.scale(flap, 1);
          ctx.drawImage(evoWings, -ww / 2, -wh / 2, ww, wh);
          ctx.restore();
        }
      }

      // 3) 동물 본체
      const drawH = 54;
      const drawW = drawH * (petSp.width / Math.max(1, petSp.height));
      ctx.drawImage(petSp, -drawW / 2, -drawH * 0.54, drawW, drawH);

      // 4) 장착 악세사리
      if (accessory) {
        drawAccessory(ctx, accessory, petId);
      }

      // 5) Lv.20+ 스페셜 변신: 머리 위 떠다니는 황금 별빛 헤일로 + 공전 반짝이 별!
      if (isEvolved) {
        const evoHalo = getSprite('pet_evo_halo');
        if (evoHalo) {
          const floatY = -33.5 + Math.sin(t * 4.0) * 1.8;
          const hw = 32;
          const hh = hw * (evoHalo.height / Math.max(1, evoHalo.width));
          ctx.save();
          ctx.translate(0, floatY);
          ctx.shadowColor = 'rgba(255, 212, 59, 0.65)';
          ctx.shadowBlur = 5;
          ctx.drawImage(evoHalo, -hw / 2, -hh / 2, hw, hh);
          ctx.restore();
        }
        const orbitCols = ['#ffe066', '#ff85c0', '#74c0fc'];
        for (let i = 0; i < 3; i++) {
          const ang = t * 2.4 + (i * Math.PI * 2) / 3;
          const ox = Math.cos(ang) * 30;
          const oy = -4 + Math.sin(ang) * 14;
          sparkle(ctx, ox, oy, 4.8 + Math.sin(t * 6 + i) * 1.4, orbitCols[i], 0.92);
        }
      } else if (isMythic) {
        // 신비의 동물 고유 반짝이 2개
        sparkle(ctx, -23, -18 + Math.sin(t * 3.5) * 3, 4.2, '#ffe066', 0.85);
        sparkle(ctx, 23, -10 + Math.cos(t * 3.8) * 3, 3.8, '#e599f7', 0.85);
      }

      ctx.restore();
      return;
    }

    if (petId === 'chick') {
      ctx.fillStyle = '#ffd43b'; ellipse(ctx, -2, -19, 3, 6, -0.3); ellipse(ctx, 3, -18, 2.5, 5, 0.35);
      const flap = Math.sin(t * 14) * 0.3;
      ctx.fillStyle = '#fcc419'; ellipse(ctx, -15, 2, 6, 4, -0.4 + flap); ellipse(ctx, 15, 2, 6, 4, 0.4 - flap);
      ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#fab005'; ctx.lineWidth = 1.4;
      ellipse(ctx, 0, 1, 16, 16.5); ctx.stroke();
      ctx.fillStyle = '#fff9db'; ellipse(ctx, 0, 7, 10, 8);
      ctx.fillStyle = '#ff922b'; ellipse(ctx, -6, 18, 4, 2.5); ellipse(ctx, 6, 18, 4, 2.5);
      drawCuteFace(ctx, -3, mood, 6.2);
      ctx.fillStyle = '#ff922b'; ctx.beginPath(); ctx.moveTo(-3.5, 0); ctx.lineTo(3.5, 0); ctx.lineTo(0, 4.5); ctx.closePath(); ctx.fill();
    } else if (petId === 'cat') {
      ctx.strokeStyle = '#ffa94d'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(11, 13); ctx.quadraticCurveTo(22, 6 + Math.sin(t * 6) * 5, 19, -3); ctx.stroke();
      ctx.fillStyle = '#ffb86c';
      ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(-12, -23); ctx.lineTo(-2, -14); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(14, -8); ctx.lineTo(12, -23); ctx.lineTo(2, -14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffc9dc';
      ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(-10.5, -19); ctx.lineTo(-4.5, -13); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(12, -10); ctx.lineTo(10.5, -19); ctx.lineTo(4.5, -13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd8a8'; ellipse(ctx, 0, 11, 13, 10);
      ctx.fillStyle = '#ffc078'; ctx.strokeStyle = '#f76707'; ctx.lineWidth = 1.2;
      ellipse(ctx, 0, -3, 16, 14); ctx.stroke();
      ctx.fillStyle = '#e8590c'; ctx.fillRect(-1.5, -15, 3, 5); ctx.fillRect(-6, -14, 2.5, 4); ctx.fillRect(3.5, -14, 2.5, 4);
      drawCuteFace(ctx, -3, mood, 6.5);
    } else if (petId === 'bear') {
      ctx.fillStyle = '#c89d7c'; circle(ctx, -12, -14, 6.5); circle(ctx, 12, -14, 6.5);
      ctx.fillStyle = '#f3d9c6'; circle(ctx, -12, -14, 3.6); circle(ctx, 12, -14, 3.6);
      ctx.fillStyle = '#c89d7c'; ellipse(ctx, 0, 11, 14, 11);
      ctx.fillStyle = '#ffe066'; ellipse(ctx, 0, 12, 9, 7);
      ctx.fillStyle = '#d4a988'; ctx.strokeStyle = '#9c6e4e'; ctx.lineWidth = 1.3;
      circle(ctx, 0, -3, 15.5); ctx.stroke();
      ctx.fillStyle = '#fff4e6'; ellipse(ctx, 0, 1.5, 6.5, 5);
      ctx.fillStyle = '#5c3a21'; ellipse(ctx, 0, -0.5, 2.6, 1.9);
      drawCuteFace(ctx, -4, mood, 6.5);
    } else if (petId === 'fox') {
      ctx.fillStyle = '#ff922b'; ellipse(ctx, 14, 11, 9, 5, -0.4 + Math.sin(t * 5) * 0.15);
      ctx.fillStyle = '#fff9db'; circle(ctx, 20, 8, 4.2);
      ctx.fillStyle = '#ff8787'; ellipse(ctx, -13, -15, 7, 13, -0.55); ellipse(ctx, 13, -15, 7, 13, 0.55);
      ctx.fillStyle = '#ffe3e3'; ellipse(ctx, -13, -15, 4, 9, -0.55); ellipse(ctx, 13, -15, 4, 9, 0.55);
      ctx.fillStyle = '#ffa8a8'; ellipse(ctx, 0, 11, 12.5, 10);
      ctx.fillStyle = '#ff8787'; ellipse(ctx, 0, -3, 15.5, 13);
      ctx.fillStyle = '#fff5f5'; ellipse(ctx, -6, 2, 7, 6); ellipse(ctx, 6, 2, 7, 6);
      drawCuteFace(ctx, -3, mood, 6.2);
    } else if (petId === 'puppy') {
      ctx.fillStyle = '#d9a773'; ellipse(ctx, -15, -4, 5.5, 10, 0.35); ellipse(ctx, 15, -4, 5.5, 10, -0.35);
      ctx.fillStyle = '#f3d5b5'; ellipse(ctx, 0, 11, 13.5, 10.5);
      ctx.fillStyle = '#ff6b6b'; ellipse(ctx, 0, 7, 10, 2.5);
      ctx.fillStyle = '#fae1c3'; ctx.strokeStyle = '#c89d7c'; ctx.lineWidth = 1.3;
      circle(ctx, 0, -3, 15); ctx.stroke();
      ctx.fillStyle = '#5c3a21'; ellipse(ctx, 0, 0, 2.8, 2);
      drawCuteFace(ctx, -4, mood, 6.2);
    } else if (petId === 'panda') {
      ctx.fillStyle = '#343a40'; circle(ctx, -12, -14, 6); circle(ctx, 12, -14, 6);
      ctx.fillStyle = '#ffffff'; ellipse(ctx, 0, 11, 14, 11);
      ctx.fillStyle = '#343a40'; ellipse(ctx, -11, 10, 4.5, 6); ellipse(ctx, 11, 10, 4.5, 6);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#adb5bd'; ctx.lineWidth = 1.3;
      circle(ctx, 0, -3, 15.5); ctx.stroke();
      ctx.fillStyle = '#343a40'; ellipse(ctx, -6.5, -3, 5, 4, -0.25); ellipse(ctx, 6.5, -3, 5, 4, 0.25);
      ctx.fillStyle = '#ffffff'; circle(ctx, -6, -3.8, 1.8); circle(ctx, 6, -3.8, 1.8);
      ctx.fillStyle = '#343a40'; ellipse(ctx, 0, 1, 2.5, 1.8);
    } else if (petId === 'sheep') {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        circle(ctx, Math.cos(a) * 12, 8 + Math.sin(a) * 8, 7.5);
      }
      ctx.fillStyle = '#ffe5d4'; ellipse(ctx, -14, -4, 5, 3, -0.3); ellipse(ctx, 14, -4, 5, 3, 0.3);
      circle(ctx, 0, -3, 13.5);
      ctx.fillStyle = '#ffffff'; circle(ctx, -5, -14, 6); circle(ctx, 0, -16, 6.5); circle(ctx, 5, -14, 6);
      drawCuteFace(ctx, -3, mood, 5.5);
    } else {
      // 기본: 아기 토끼 (bunny)
      const earWig = Math.sin(t * 5) * 0.08;
      ctx.save(); ctx.translate(-7, -15); ctx.rotate(-0.18 + earWig);
      ctx.fillStyle = '#ffffff'; ellipse(ctx, 0, -10, 5.5, 13);
      ctx.fillStyle = '#ffb3d1'; ellipse(ctx, 0, -10, 3, 9);
      ctx.restore();
      ctx.save(); ctx.translate(7, -15); ctx.rotate(0.18 - earWig);
      ctx.fillStyle = '#ffffff'; ellipse(ctx, 0, -10, 5.5, 13);
      ctx.fillStyle = '#ffb3d1'; ellipse(ctx, 0, -10, 3, 9);
      ctx.restore();
      ctx.fillStyle = '#fff5f9'; ellipse(ctx, 0, 11, 13, 11);
      ctx.fillStyle = '#ff6fa8'; heart(ctx, 0, 8, 5.5);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#ffd0e3'; ctx.lineWidth = 1.5;
      circle(ctx, 0, -3, 15); ctx.stroke();
      ctx.fillStyle = '#ffe3ef'; ellipse(ctx, -7, 20, 4.5, 3); ellipse(ctx, 7, 20, 4.5, 3);
      drawCuteFace(ctx, -3, mood, 6);
    }

    // 장착된 악세사리 표시!
    if (accessory) drawAccessory(ctx, accessory);
    ctx.restore();
  }

  // 신비한 알 그리기 (나노 바나나 3D 마법 알 + 부화 균열!)
  function drawEgg(ctx, x, y, sc = 1, t = 0, crackLevel = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);

    // 그림자
    ctx.fillStyle = 'rgba(70, 50, 90, 0.16)';
    ellipse(ctx, 0, 30, 22, 6);

    const eggSp = getSprite('egg_3d');
    if (eggSp) {
      const drawH = 66;
      const drawW = drawH * (eggSp.width / Math.max(1, eggSp.height));
      ctx.drawImage(eggSp, -drawW / 2, -drawH / 2, drawW, drawH);
      if (crackLevel >= 1) {
        ctx.strokeStyle = '#5f3dc4'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-4, -14); ctx.lineTo(3, -5); ctx.lineTo(-6, 3);
        if (crackLevel >= 2) {
          ctx.lineTo(7, 10); ctx.lineTo(-2, 19);
          ctx.moveTo(3, -5); ctx.lineTo(14, -10);
        }
        ctx.stroke();
      }
      sparkle(ctx, 18, -22, 6, '#ffe066', 0.5 + Math.sin(t * 5) * 0.5);
      ctx.restore();
      return;
    }

    // 알 본체 (부드러운 크림-핑크 그라데이션)
    const g = ctx.createRadialGradient(-8, -10, 4, 0, 0, 34);
    g.addColorStop(0, '#fff9db');
    g.addColorStop(0.6, '#ffe3f1');
    g.addColorStop(1, '#ffc2e2');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.bezierCurveTo(22, -28, 28, 4, 22, 22);
    ctx.bezierCurveTo(16, 32, -16, 32, -22, 22);
    ctx.bezierCurveTo(-28, 4, -22, -28, 0, -30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ff85c0';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 파스텔 물방울 무늬
    ctx.fillStyle = 'rgba(116, 192, 252, 0.55)'; circle(ctx, -10, -4, 5.5);
    ctx.fillStyle = 'rgba(255, 212, 59, 0.65)';  circle(ctx, 9, 4, 6);
    ctx.fillStyle = 'rgba(177, 151, 252, 0.55)'; circle(ctx, -4, 15, 4.5);

    // 광택
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ellipse(ctx, -9, -15, 4.5, 8, 0.4);

    // 금(균열) 연출
    if (crackLevel >= 1) {
      ctx.strokeStyle = '#5f3dc4';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, -14); ctx.lineTo(2, -6); ctx.lineTo(-5, 2);
      if (crackLevel >= 2) {
        ctx.lineTo(6, 9); ctx.lineTo(-2, 18);
        ctx.moveTo(2, -6); ctx.lineTo(13, -10);
      }
      ctx.stroke();
    }

    // 반짝이
    sparkle(ctx, 18, -22, 6, '#ffe066', 0.5 + Math.sin(t * 5) * 0.5);
    ctx.restore();
  }

  // 귀여운 과일/별사탕/먹구름 아이템 (나노 바나나 3D 스프라이트!)
  function drawCatchItem(ctx, type, x, y, r, t) {
    const sp = getSprite('catch_' + type);
    if (sp) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(t * 4) * 0.14);
      const drawH = type === 'storm' ? r * 2.5 : r * 2.35;
      const drawW = drawH * (sp.width / Math.max(1, sp.height));
      ctx.drawImage(sp, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
      return;
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 4) * 0.15);
    if (type === 'berry') {
      ctx.fillStyle = '#ff4d79';
      ctx.beginPath(); ctx.moveTo(0, r);
      ctx.bezierCurveTo(-r * 1.1, r * 0.2, -r * 0.9, -r * 0.8, 0, -r * 0.65);
      ctx.bezierCurveTo(r * 0.9, -r * 0.8, r * 1.1, r * 0.2, 0, r); ctx.fill();
      ctx.fillStyle = '#51cf66'; ellipse(ctx, -4, -r * 0.65, 5, 2.5, -0.3); ellipse(ctx, 4, -r * 0.65, 5, 2.5, 0.3);
      ctx.fillStyle = '#fff3bf'; circle(ctx, -3, -1, 1.3); circle(ctx, 3, -1, 1.3); circle(ctx, 0, 4, 1.3);
    } else if (type === 'peach') {
      ctx.fillStyle = '#ff9ec4'; circle(ctx, -3, 1, r * 0.72); circle(ctx, 3, 1, r * 0.72);
      ctx.fillStyle = '#ffc9dc'; circle(ctx, -3, -2, r * 0.35);
      ctx.fillStyle = '#69db7c'; ellipse(ctx, 5, -r * 0.7, 5, 3, -0.5);
    } else if (type === 'candy') {
      ctx.fillStyle = '#ffd43b'; ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 === 0 ? r : r * 0.5;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff9db'; circle(ctx, -2, -2, r * 0.28);
    } else {
      ctx.fillStyle = '#5c4d7d';
      circle(ctx, 0, 0, r * 0.72); circle(ctx, -r * 0.55, 2, r * 0.52); circle(ctx, r * 0.55, 2, r * 0.52);
      ctx.fillStyle = '#ffffff'; circle(ctx, -4, -1, 3); circle(ctx, 4, -1, 3);
      ctx.fillStyle = '#ff4d4f'; circle(ctx, -4, 0, 1.5); circle(ctx, 4, 0, 1.5);
      ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, r * 0.5); ctx.lineTo(-3, r * 0.95); ctx.lineTo(2, r * 0.95); ctx.lineTo(-1, r * 1.3); ctx.stroke();
    }
    ctx.restore();
  }

  // 숫자 모험 슈팅용: 나노 바나나로 제작한 '마법 비행기에 탄 이서' 스프라이트 + 부스터 애니메이션!
  function drawYiseoPlane(ctx, x, y, sc = 1, t = 0, blink = false) {
    if (blink) return;
    if (planeReady && planeImg) {
      ctx.save();
      const hoverY = Math.sin(t * 7) * 2.5;
      const tilt = Math.sin(t * 4.2) * 0.04;
      ctx.translate(x, y + hoverY);
      ctx.rotate(tilt);
      ctx.scale(sc, sc);

      const drawH = 92;
      const drawW = drawH * (planeImg.width / Math.max(1, planeImg.height));

      // 꼬리 엔진 파스텔 부스터 불꽃
      const flameLen = 11 + Math.sin(t * 36) * 4;
      ctx.fillStyle = 'rgba(255, 212, 59, 0.85)';
      ctx.beginPath();
      ctx.moveTo(-7, drawH * 0.42);
      ctx.lineTo(0, drawH * 0.42 + flameLen);
      ctx.lineTo(7, drawH * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 133, 192, 0.85)';
      ctx.beginPath();
      ctx.moveTo(-4, drawH * 0.42);
      ctx.lineTo(0, drawH * 0.42 + flameLen * 0.65);
      ctx.lineTo(4, drawH * 0.42);
      ctx.closePath();
      ctx.fill();

      // 비행기 탄 이서 스프라이트 본체
      ctx.drawImage(planeImg, -drawW / 2, -drawH / 2, drawW, drawH);

      // 앞코(기수) 총구 발사 반짝임
      sparkle(ctx, 0, -drawH * 0.47, 5 + Math.sin(t * 24) * 2.5, '#fff3bf', 0.85);
      ctx.restore();
      return;
    }
    // 로딩 전 폴백
    drawYiseo(ctx, x, y, sc, t, blink);
  }

  // 영어 레이싱용: 나노 바나나로 제작한 '레이싱카에 탄 이서' 스프라이트 + 드리프트 틸트!
  function drawYiseoCar(ctx, x, y, sc = 1, t = 0, lean = 0) {
    if (carReady && carImg) {
      ctx.save();
      const vibY = Math.sin(t * 28) * 1.1;
      ctx.translate(x, y + vibY);
      ctx.rotate(lean);
      ctx.scale(sc, sc);

      const drawH = 92;
      const drawW = drawH * (carImg.width / Math.max(1, carImg.height));

      // 부드러운 자동차 그림자
      ctx.fillStyle = 'rgba(30, 20, 45, 0.25)';
      ellipse(ctx, 0, drawH * 0.12, drawW * 0.44, drawH * 0.42);

      // 레이싱카 탄 이서 본체
      ctx.drawImage(carImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
      return true;
    }
    return false;
  }

  // 한자 모험 1단계용: 나노 바나나 '바구니 든 이서' 스프라이트!
  function drawYiseoBasket(ctx, x, y, sc = 1, t = 0) {
    const sp = getSprite('yiseo_basket');
    if (sp) {
      ctx.save();
      const hop = Math.abs(Math.sin(t * 6)) * 2.5;
      ctx.translate(x, y - hop);
      ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(60, 40, 80, 0.18)';
      ellipse(ctx, 0, 38, 24, 6);
      const drawH = 92;
      const drawW = drawH * (sp.width / Math.max(1, sp.height));
      ctx.drawImage(sp, -drawW / 2, -drawH * 0.56, drawW, drawH);
      ctx.restore();
      return true;
    }
    return false;
  }

  // 수학 슈팅용: 나노 바나나 3D 심술 구름 몬스터 & 거대 보스 몬스터!
  function drawEnemySprite(ctx, x, y, r, t, isFlash) {
    const sp = getSprite('enemy_cloud');
    if (!sp) return false;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 5) * 0.08);
    if (isFlash) ctx.filter = 'brightness(2.2)';
    const drawH = r * 2.4;
    const drawW = drawH * (sp.width / Math.max(1, sp.height));
    ctx.drawImage(sp, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
    return true;
  }

  function drawBossSprite(ctx, x, y, r, t, isFlash) {
    const sp = getSprite('enemy_boss');
    if (!sp) return false;
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 3) * 4);
    if (isFlash) ctx.filter = 'brightness(2.0)';
    const drawH = r * 2.35;
    const drawW = drawH * (sp.width / Math.max(1, sp.height));
    ctx.drawImage(sp, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
    return true;
  }

  // 12월 크리스마스 시즌 판별 (12월 1일 ~ 12월 31일 자동 활성!)
  function isChristmasSeason() {
    return new Date().getMonth() === 11;
  }

  // 반짝이는 크리스마스 트리 (sprites/xmas_tree.png 존재 시 자동 사용 + 실시간 반짝이 전구 & 별빛!)
  function drawChristmasTree(ctx, x, y, sc = 1, t = 0, tapGlow = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);

    // 1) 눈 쌓인 바닥 부드러운 그림자
    ctx.fillStyle = 'rgba(40, 55, 70, 0.22)';
    ellipse(ctx, 0, 28, 34, 9);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ellipse(ctx, 0, 26, 28, 6);

    const treeSp = getSprite('xmas_tree');
    if (treeSp) {
      const drawH = 116;
      const drawW = drawH * (treeSp.width / Math.max(1, treeSp.height));
      ctx.drawImage(treeSp, -drawW / 2, -drawH + 28, drawW, drawH);
    } else {
      // 2) 따뜻한 갈색 나무 기둥
      const trunkG = ctx.createLinearGradient(-7, 10, 7, 26);
      trunkG.addColorStop(0, '#8d5524');
      trunkG.addColorStop(0.5, '#a66a38');
      trunkG.addColorStop(1, '#5c3317');
      ctx.fillStyle = trunkG;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-7, 10, 14, 17, 3) : ctx.rect(-7, 10, 14, 17);
      ctx.fill();

      // 3) 4단 입체 소나무 가지 + 눈꽃 테두리 (아래 -> 위)
      const tiers = [
        { topY: -22, botY: 16, halfW: 36 },
        { topY: -44, botY: -4, halfW: 30 },
        { topY: -64, botY: -24, halfW: 23 },
        { topY: -82, botY: -46, halfW: 15 }
      ];
      tiers.forEach((tr) => {
        const g = ctx.createLinearGradient(0, tr.topY, 0, tr.botY);
        g.addColorStop(0, '#40c057');
        g.addColorStop(0.55, '#2b8a3e');
        g.addColorStop(1, '#1b5e2a');
        ctx.fillStyle = g;
        ctx.strokeStyle = '#144920';
        ctx.lineWidth = 1.4;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(0, tr.topY);
        ctx.quadraticCurveTo(tr.halfW * 0.55, (tr.topY + tr.botY) * 0.52, tr.halfW, tr.botY - 3);
        ctx.quadraticCurveTo(tr.halfW * 0.5, tr.botY + 5, 0, tr.botY + 2);
        ctx.quadraticCurveTo(-tr.halfW * 0.5, tr.botY + 5, -tr.halfW, tr.botY - 3);
        ctx.quadraticCurveTo(-tr.halfW * 0.55, (tr.topY + tr.botY) * 0.52, 0, tr.topY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 부드러운 눈꽃 하이라이트 (가지 끝 설경!)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.moveTo(-tr.halfW * 0.85, tr.botY - 3);
        ctx.quadraticCurveTo(-tr.halfW * 0.45, tr.botY + 3.5, 0, tr.botY + 1);
        ctx.quadraticCurveTo(tr.halfW * 0.45, tr.botY + 3.5, tr.halfW * 0.85, tr.botY - 3);
        ctx.quadraticCurveTo(tr.halfW * 0.45, tr.botY + 0.5, 0, tr.botY - 1.5);
        ctx.quadraticCurveTo(-tr.halfW * 0.45, tr.botY + 0.5, -tr.halfW * 0.85, tr.botY - 3);
        ctx.closePath();
        ctx.fill();
      });

      // 4) 황금 리본 가랜드 3줄
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      [
        { x1: -11, y1: -54, cx: 2,  cy: -45, x2: 14, y2: -51 },
        { x1: -19, y1: -32, cx: -1, cy: -21, x2: 20, y2: -29 },
        { x1: -27, y1: -8,  cx: 0,  cy: 4,   x2: 28, y2: -5 }
      ].forEach((ga) => {
        ctx.beginPath();
        ctx.moveTo(ga.x1, ga.y1);
        ctx.quadraticCurveTo(ga.cx, ga.cy, ga.x2, ga.y2);
        ctx.stroke();
      });

      // 5) 3D 광택 오너먼트 방울 (빨강·분홍·하늘·골드)
      const baubles = [
        { x: -12, y: -38, r: 4.0, c1: '#ff8787', c2: '#e03131' },
        { x: 10,  y: -42, r: 3.6, c1: '#ffe066', c2: '#f08c00' },
        { x: 16,  y: -15, r: 4.4, c1: '#ffadd2', c2: '#d63384' },
        { x: -18, y: -12, r: 4.3, c1: '#a5d8ff', c2: '#1c7ed6' },
        { x: 0,   y: -26, r: 4.2, c1: '#ff8787', c2: '#c92a2a' },
        { x: -8,  y: 4,   r: 4.5, c1: '#ffe066', c2: '#e67700' },
        { x: 13,  y: 6,   r: 4.2, c1: '#ff8787', c2: '#e03131' },
        { x: -24, y: 7,   r: 3.9, c1: '#ffadd2', c2: '#d63384' },
        { x: 24,  y: 6,   r: 3.8, c1: '#a5d8ff', c2: '#1c7ed6' }
      ];
      baubles.forEach((b) => {
        const bg = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.15, b.x, b.y, b.r);
        bg.addColorStop(0, b.c1);
        bg.addColorStop(1, b.c2);
        ctx.fillStyle = bg;
        circle(ctx, b.x, b.y, b.r);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        circle(ctx, b.x - b.r * 0.32, b.y - b.r * 0.32, b.r * 0.28);
      });

      // 6) 트리 아래 아기자기한 크리스마스 선물 상자 3개
      const gifts = [
        { x: -22, y: 18, w: 14, h: 11, box: '#ff6b6b', rib: '#ffe066' },
        { x: 10,  y: 19, w: 15, h: 10, box: '#74c0fc', rib: '#ff6fa8' },
        { x: -5,  y: 21, w: 12, h: 9,  box: '#ffd43b', rib: '#e03131' }
      ];
      gifts.forEach((gf) => {
        ctx.fillStyle = gf.box;
        ctx.strokeStyle = 'rgba(60,30,40,0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(gf.x, gf.y, gf.w, gf.h, 2) : ctx.rect(gf.x, gf.y, gf.w, gf.h);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = gf.rib;
        ctx.fillRect(gf.x + gf.w / 2 - 1.5, gf.y, 3, gf.h);
        ctx.fillRect(gf.x, gf.y + gf.h / 2 - 1.3, gf.w, 2.6);
      });
    }

    // 7) 실시간 반짝반짝 빛나는 크리스마스 전구 (13개, 색상·위상 교차 반짝임!)
    const lights = [
      { x: 0,   y: -66, col: '#ffe066', glow: 'rgba(255,224,102,' },
      { x: -8,  y: -52, col: '#ff6b6b', glow: 'rgba(255,107,107,' },
      { x: 9,   y: -50, col: '#74c0fc', glow: 'rgba(116,192,252,' },
      { x: -14, y: -33, col: '#ffe066', glow: 'rgba(255,224,102,' },
      { x: 3,   y: -36, col: '#ff85c0', glow: 'rgba(255,133,192,' },
      { x: 16,  y: -30, col: '#69db7c', glow: 'rgba(105,219,124,' },
      { x: -20, y: -17, col: '#ff6b6b', glow: 'rgba(255,107,107,' },
      { x: -4,  y: -14, col: '#ffe066', glow: 'rgba(255,224,102,' },
      { x: 11,  y: -19, col: '#74c0fc', glow: 'rgba(116,192,252,' },
      { x: 22,  y: -8,  col: '#ffe066', glow: 'rgba(255,224,102,' },
      { x: -26, y: 1,   col: '#74c0fc', glow: 'rgba(116,192,252,' },
      { x: 2,   y: 3,   col: '#ff85c0', glow: 'rgba(255,133,192,' },
      { x: 27,  y: 3,   col: '#ff6b6b', glow: 'rgba(255,107,107,' }
    ];
    lights.forEach((lt, i) => {
      const wave = 0.5 + 0.5 * Math.sin(t * 4.8 + i * 1.15);
      const boost = Math.min(1, wave + tapGlow * 0.7);
      const glowR = 5.5 + boost * 6.5;
      const lg = ctx.createRadialGradient(lt.x, lt.y, 0.8, lt.x, lt.y, glowR);
      lg.addColorStop(0, lt.glow + (0.55 + boost * 0.45).toFixed(2) + ')');
      lg.addColorStop(0.55, lt.glow + (0.22 + boost * 0.25).toFixed(2) + ')');
      lg.addColorStop(1, lt.glow + '0)');
      ctx.fillStyle = lg;
      circle(ctx, lt.x, lt.y, glowR);

      ctx.fillStyle = boost > 0.72 ? '#ffffff' : lt.col;
      circle(ctx, lt.x, lt.y, 2.2 + boost * 0.9);
    });

    // 8) 꼭대기 황금 별 (펄스 후광 + 5각 입체 별 + 반짝임!)
    const starY = -85;
    const stPulse = 0.75 + 0.25 * Math.sin(t * 5.2) + tapGlow * 0.4;
    const sg = ctx.createRadialGradient(0, starY, 2, 0, starY, 17 * stPulse);
    sg.addColorStop(0, 'rgba(255, 243, 191, 0.95)');
    sg.addColorStop(0.5, 'rgba(255, 212, 59, 0.45)');
    sg.addColorStop(1, 'rgba(255, 212, 59, 0)');
    ctx.fillStyle = sg;
    circle(ctx, 0, starY, 17 * stPulse);

    ctx.save();
    ctx.translate(0, starY);
    ctx.rotate(Math.sin(t * 2.2) * 0.08);
    ctx.fillStyle = '#ffd43b';
    ctx.strokeStyle = '#e67700';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? 10.5 : 4.8;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff9db';
    circle(ctx, -1.5, -1.5, 2.5);
    ctx.restore();

    sparkle(ctx, -14, starY - 5, 4.5 + Math.sin(t * 6) * 1.5, '#fff3bf', 0.85);
    sparkle(ctx, 15, starY - 2, 3.8 + Math.cos(t * 5.5) * 1.3, '#ffe066', 0.85);

    ctx.restore();
  }

  const api = {
    ANIMAL_SPECIES,
    ACCESSORIES,
    YISEO_SLOTS,
    YISEO_ITEMS,
    isChristmasSeason,
    sparkle,
    drawCloud,
    drawRainbow,
    drawFlower,
    drawButterfly,
    drawMeadowBackdrop,
    pickRandomEnv,
    drawDynamicBackdrop,
    drawChristmasTree,
    drawYiseoPortrait,
    drawYiseo,
    drawYiseoItemIcon,
    drawYiseoPlane,
    drawYiseoCar,
    drawYiseoBasket,
    drawEnemySprite,
    drawBossSprite,
    drawPet,
    drawAccessory,
    drawAccessoryIcon,
    drawEgg,
    drawCatchItem,
    getSprite
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CuteArt = api;
})(typeof window !== 'undefined' ? window : globalThis);
