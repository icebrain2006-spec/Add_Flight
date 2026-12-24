// 이서의 대모험 - 마법 농장 & 동물 아바타 육성 모듈 (farm.js)
(function (root) {
  'use strict';

  const EGG_HATCH_COST = 30;
  const FEED_COST = 20;
  const ACC_COST = 30;

  function createFarm(common) {
    const { W, H, ctx, sfx, circle, ellipse, heart, star, rrect, text, panel, button, returnToHub } = common;
    const Art = common.art;

    const SAVE_KEY = 'yiseo_farm_v1';
    const farmSave = {
      eggs: 1,            // 처음 시작할 때 신비한 알 1개 기본 지급!
      animals: [],        // [{ uid, speciesId, name, lv, feedCount, accessory, ownedAcc: [] }]
      totalHatched: 0,
      yiseo: {            // 이서 레벨업 & 30종 부위별 옷장
        lv: 1,
        feedCount: 0,
        ownedItems: [],
        equipped: { head: null, face: null, outfit: null, wings: null, hand: null },
        pendingRewards: []
      }
    };
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        if (typeof raw.eggs === 'number') farmSave.eggs = raw.eggs;
        if (Array.isArray(raw.animals)) farmSave.animals = raw.animals;
        if (typeof raw.totalHatched === 'number') farmSave.totalHatched = raw.totalHatched;
        if (raw.yiseo && typeof raw.yiseo === 'object') {
          if (typeof raw.yiseo.lv === 'number') farmSave.yiseo.lv = Math.max(1, raw.yiseo.lv);
          if (typeof raw.yiseo.feedCount === 'number') farmSave.yiseo.feedCount = Math.max(0, raw.yiseo.feedCount);
          if (Array.isArray(raw.yiseo.ownedItems)) farmSave.yiseo.ownedItems = raw.yiseo.ownedItems;
          if (raw.yiseo.equipped && typeof raw.yiseo.equipped === 'object') {
            farmSave.yiseo.equipped = Object.assign(
              { head: null, face: null, outfit: null, wings: null, hand: null },
              raw.yiseo.equipped
            );
          }
          if (Array.isArray(raw.yiseo.pendingRewards)) farmSave.yiseo.pendingRewards = raw.yiseo.pendingRewards;
        }
      }
    } catch (e) {}

    function persist() {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(farmSave)); } catch (e) {}
      if (window.YiseoSync) window.YiseoSync.scheduleCloudPush();
    }
    persist();

    // 랜덤 계절/시간/날씨 환경 상태 & 동적 확장 월드 카메라
    let env = Art && Art.pickRandomEnv ? Art.pickRandomEnv() : { season: 'spring', timeOfDay: 'day', weather: 'clear' };
    let camX = 0;
    let bgDrag = null; // { startX, startCamX }

    function getWorldW() {
      // 동물이 4마리 이상이면 동물 수에 맞춰 농장 초원이 자동으로 넓어짐! (8마리면 910px)
      return Math.max(W, W + Math.max(0, farmSave.animals.length - 3) * 110);
    }

    function clampCam() {
      const maxCam = Math.max(0, getWorldW() - W);
      camX = Math.max(0, Math.min(maxCam, camX));
    }

    // 드래그 이동 상태 (이서 또는 동물)
    let dragTarget = null; // { kind: 'yiseo' | 'pet', ref, startX, startY, offsetX, offsetY, moved: bool }

    // 농장 내 돌아다니는 이서 캐릭터 & 동물들 런타임 상태
    const yiseo = {
      x: 110, y: 340,
      tx: 185, ty: 375,
      facing: 1,
      walking: false,
      waitT: 1.4,
      action: null,      // 'magic' | 'dance'
      actionT: 0,
      actionDur: 1.35,
      nextActionIdx: 0,
      bubble: '',
      bubbleT: 0
    };
    let roamers = [];
    let selectedUid = 'yiseo';
    let time = 0;
    let modalMsg = '';
    let accShopOpen = false;
    let wardrobeOpen = false;
    let wardrobeSlot = 'head';

    // 화려한 알 부화 애니메이션 & Lv.20 스페셜 진화 배너 & 12월 크리스마스 트리 상태
    let hatchAnim = null; // { t, duration, animal, shells: [], particles: [] }
    let evoBanner = null; // { name, speciesId, t, dur }
    const xmasTree = { x: 64, y: 274, glowT: 0, bubbleT: 0 };
    const isXmas = () => (Art && Art.isChristmasSeason ? Art.isChristmasSeason() : (new Date().getMonth() === 11));
    let particles = [];

    function spawnParticles(x, y, colors, count = 18) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 45 + Math.random() * 145;
        particles.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 30,
          color: colors[i % colors.length],
          size: 4 + Math.random() * 5,
          life: 0.7 + Math.random() * 0.5,
          maxLife: 1.2,
          isHeart: Math.random() < 0.45
        });
      }
    }

    function syncRoamers() {
      const existingMap = new Map(roamers.map(r => [r.uid, r]));
      const ww = getWorldW();
      roamers = farmSave.animals.map((a, idx) => {
        const prev = existingMap.get(a.uid);
        if (prev) return prev;
        // 넓어진 농장 전체에 골고루 여유롭게 배치!
        const spreadX = 65 + ((idx * 115 + 40) % Math.max(200, ww - 130));
        return {
          uid: a.uid,
          x: spreadX,
          y: 280 + ((idx * 53) % 180),
          tx: 55 + Math.random() * Math.max(180, ww - 110),
          ty: 260 + Math.random() * 210,
          waitT: Math.random() * 2,
          happyT: 0,
          action: null,      // 'spin' | 'wiggle'
          actionT: 0,
          actionDur: 1.15,
          nextActionIdx: 0,
          bubble: '',
          bubbleT: 0
        };
      });
      if (!selectedUid) {
        selectedUid = farmSave.animals.length > 0 ? farmSave.animals[0].uid : 'yiseo';
      } else if (selectedUid !== 'yiseo' && !farmSave.animals.some(a => a.uid === selectedUid)) {
        selectedUid = 'yiseo';
      }
      clampCam();
    }
    syncRoamers();

    // 새 알 지급 (게임을 3번 깰 때마다 호출)
    function addEgg(count = 1) {
      farmSave.eggs += count;
      persist();
    }

    // 알 깨기 시작!
    function startHatchEgg() {
      if (hatchAnim) return false;
      if (farmSave.eggs <= 0) {
        modalMsg = '알이 아직 없어요!\n게임을 3번 깨면 새 알을 받아요 🥚';
        return false;
      }
      if (common.getPoints() < EGG_HATCH_COST) {
        modalMsg = `포인트가 부족해요!\n알을 깨려면 ⭐ ${EGG_HATCH_COST} P가 필요해요.\n(현재: ${common.getPoints()} P)`;
        return false;
      }

      // 포인트 사용 (누적 1000점 도달 시 간식 당첨 자동 체크!)
      const spent = common.spendPoints(EGG_HATCH_COST);
      if (!spent) return false;

      farmSave.eggs -= 1;
      farmSave.totalHatched += 1;

      // 미보유 동물 우선 선택 + 신비의 동물(unique: true)은 유일하게 1마리만 등장(중복 불가!)
      const ownedSpecies = new Set(farmSave.animals.map(a => a.speciesId));
      const speciesPool = Art ? Art.ANIMAL_SPECIES : [{ id: 'bunny', name: '아기 토끼', emoji: '🐰' }];
      const unownedMythics = speciesPool.filter(s => s.unique && !ownedSpecies.has(s.id));
      const unownedNormals = speciesPool.filter(s => !s.unique && !ownedSpecies.has(s.id));
      const allNormals = speciesPool.filter(s => !s.unique);

      let chosen;
      if (unownedMythics.length > 0 && (unownedNormals.length === 0 || Math.random() < 0.25)) {
        // 신비의 동물 등장! (보유 후에는 영구 제외되어 절대 중복되지 않음)
        chosen = unownedMythics[Math.floor(Math.random() * unownedMythics.length)];
      } else if (unownedNormals.length > 0) {
        chosen = unownedNormals[Math.floor(Math.random() * unownedNormals.length)];
      } else {
        const fallbackPool = allNormals.length > 0 ? allNormals : speciesPool;
        chosen = fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
      }

      const newAnimal = {
        uid: 'pet_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        speciesId: chosen.id,
        name: chosen.name,
        lv: 1,
        feedCount: 0,
        accessory: null,
        ownedAcc: []
      };
      farmSave.animals.push(newAnimal);
      selectedUid = newAnimal.uid;
      persist();
      syncRoamers();

      // 껍질 파편 초기화
      const shells = Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return {
          x: W / 2, y: H / 2 - 20,
          vx: Math.cos(a) * (120 + Math.random() * 90),
          vy: Math.sin(a) * (120 + Math.random() * 90) - 60,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 12,
          size: 10 + Math.random() * 10
        };
      });

      hatchAnim = {
        t: 0,
        duration: 3.1,
        burstDone: false,
        animal: newAnimal,
        species: chosen,
        shells
      };
      sfx('start');
      return true;
    }

    // 5레벨마다 3택1 선물 후보 3종 뽑기 (미보유 & 서로 다른 부위 우선!)
    function pickYiseoRewardChoices() {
      const all = (Art && Art.YISEO_ITEMS) ? Art.YISEO_ITEMS : [];
      if (all.length === 0) return [];
      const owned = new Set(farmSave.yiseo.ownedItems || []);
      const unowned = all.filter(it => !owned.has(it.id));
      const pool = unowned.length >= 3 ? unowned.slice() : all.slice();

      // 셔플
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }

      const picked = [];
      const usedSlots = new Set();
      // 1차: 서로 다른 부위에서 3개 선별 (안경/리본/공주옷 등 다채롭게!)
      for (const it of pool) {
        if (picked.length >= 3) break;
        if (!usedSlots.has(it.slot)) {
          picked.push(it.id);
          usedSlots.add(it.slot);
        }
      }
      // 2차: 부족하면 남은 후보에서 보충
      for (const it of pool) {
        if (picked.length >= 3) break;
        if (!picked.includes(it.id)) picked.push(it.id);
      }
      return picked;
    }

    // 5레벨 보상 3택1 중 하나 선택!
    function claimYiseoReward(itemId) {
      if (!farmSave.yiseo.pendingRewards || farmSave.yiseo.pendingRewards.length === 0) return false;
      const item = Art && Art.YISEO_ITEMS ? Art.YISEO_ITEMS.find(i => i.id === itemId) : null;
      if (!item) return false;

      if (!Array.isArray(farmSave.yiseo.ownedItems)) farmSave.yiseo.ownedItems = [];
      const alreadyOwned = farmSave.yiseo.ownedItems.includes(itemId);
      if (!alreadyOwned) {
        farmSave.yiseo.ownedItems.push(itemId);
      }
      // 획득 즉시 해당 부위에 예쁘게 자동 착용!
      farmSave.yiseo.equipped[item.slot] = itemId;
      farmSave.yiseo.pendingRewards.shift();
      persist();

      yiseo.action = 'dance';
      yiseo.actionT = 0;
      yiseo.actionDur = 1.4;
      yiseo.bubble = `${item.name} 장착! 💖`;
      yiseo.bubbleT = 2.6;
      spawnParticles(yiseo.x, yiseo.y - 16, ['#ffd43b', '#ff6fa8', '#74c0fc', '#b197fc', '#69db7c'], 32);
      sfx('win');
      return true;
    }

    // 이서 옷장에서 부위별 아이템 장착/해제 토글
    function equipYiseoItem(itemId) {
      const item = Art && Art.YISEO_ITEMS ? Art.YISEO_ITEMS.find(i => i.id === itemId) : null;
      if (!item) return false;
      if (!farmSave.yiseo.ownedItems.includes(itemId)) {
        sfx('click');
        return false;
      }
      const cur = farmSave.yiseo.equipped[item.slot];
      farmSave.yiseo.equipped[item.slot] = (cur === itemId) ? null : itemId;
      persist();
      sfx('click');
      if (farmSave.yiseo.equipped[item.slot]) {
        yiseo.bubble = `${item.name} 예뻐요! ✨`;
        yiseo.bubbleT = 2.0;
        spawnParticles(yiseo.x, yiseo.y - 14, ['#ffd43b', '#ff85c0', '#74c0fc'], 16);
      }
      return true;
    }

    // 선택된 대상(이서 또는 동물)에게 먹이 주기 (동일하게 20 P!)
    function feedSelected() {
      if (selectedUid === 'yiseo') {
        if (common.getPoints() < FEED_COST) {
          modalMsg = `포인트가 부족해요!\n이서 레벨업 먹이는 ⭐ ${FEED_COST} P가 필요해요.`;
          return false;
        }
        if (!common.spendPoints(FEED_COST)) return false;

        const prevLv = farmSave.yiseo.lv || 1;
        farmSave.yiseo.feedCount = (farmSave.yiseo.feedCount || 0) + 1;
        const newLv = 1 + Math.floor(farmSave.yiseo.feedCount / 2);
        farmSave.yiseo.lv = newLv;

        // 5레벨마다 3택1 아이템 선물 생성! (5, 10, 15, 20, ...)
        if (Math.floor(newLv / 5) > Math.floor(prevLv / 5)) {
          const choices = pickYiseoRewardChoices();
          if (choices.length > 0) {
            farmSave.yiseo.pendingRewards.push({ level: newLv, choices });
          }
        }
        persist();

        yiseo.action = newLv > prevLv ? 'dance' : 'magic';
        yiseo.actionT = 0;
        yiseo.actionDur = 1.25;
        yiseo.bubble = newLv > prevLv ? `레벨 업! Lv.${newLv} 🎉` : '냠냠! 힘나요 💖';
        yiseo.bubbleT = 2.2;
        spawnParticles(yiseo.x, yiseo.y - 14, ['#ff6fa8', '#ffd43b', '#ff8787', '#69db7c'], newLv > prevLv ? 28 : 20);
        sfx(newLv > prevLv ? 'win' : 'correct');
        return true;
      }

      const animal = farmSave.animals.find(a => a.uid === selectedUid);
      if (!animal) {
        modalMsg = '먼저 이서나 동물 친구를 터치해 선택해 보세요!';
        return false;
      }
      if (common.getPoints() < FEED_COST) {
        modalMsg = `포인트가 부족해요!\n먹이 주기는 ⭐ ${FEED_COST} P가 필요해요.`;
        return false;
      }
      if (!common.spendPoints(FEED_COST)) return false;

      const prevLv = animal.lv || 1;
      animal.feedCount = (animal.feedCount || 0) + 1;
      animal.lv = 1 + Math.floor(animal.feedCount / 2);
      const justEvolved = prevLv < 20 && animal.lv >= 20;
      persist();

      const r = roamers.find(x => x.uid === animal.uid);
      if (r) {
        r.happyT = justEvolved ? 4.0 : 2.4;
        if (justEvolved) {
          r.action = 'spin';
          r.actionT = 0;
          r.actionDur = 1.6;
          r.bubble = '👑✨ 스페셜 진화 변신!! ✨';
          r.bubbleT = 3.6;
          spawnParticles(r.x, r.y - 12, ['#ffd43b', '#ff6fa8', '#b197fc', '#74c0fc', '#fff3bf'], 48);
          evoBanner = { name: animal.name, speciesId: animal.speciesId, t: 0, dur: 4.0 };
        } else {
          r.bubble = animal.lv >= 20 ? '✨ 반짝반짝 힘나요! 🌟' : '냠냠! 맛있어요 💖';
          r.bubbleT = 2.2;
          spawnParticles(r.x, r.y - 10, ['#ff6fa8', '#ffd43b', '#ff8787', '#69db7c'], 20);
        }
      }
      sfx(justEvolved ? 'win' : 'correct');
      return true;
    }

    // 선택된 동물에게 악세사리 장착/구매 (30 P)
    function equipAccessory(accId) {
      const animal = farmSave.animals.find(a => a.uid === selectedUid);
      if (!animal) return false;
      if (!Array.isArray(animal.ownedAcc)) animal.ownedAcc = [];

      if (animal.ownedAcc.includes(accId)) {
        // 이미 보유한 악세사리는 무료 교체!
        animal.accessory = (animal.accessory === accId) ? null : accId;
        persist();
        sfx('click');
        accShopOpen = false;
        return true;
      }

      if (common.getPoints() < ACC_COST) {
        modalMsg = `포인트가 부족해요!\n악세사리는 ⭐ ${ACC_COST} P가 필요해요.`;
        return false;
      }
      if (!common.spendPoints(ACC_COST)) return false;

      animal.ownedAcc.push(accId);
      animal.accessory = accId;
      persist();

      const r = roamers.find(x => x.uid === animal.uid);
      if (r) {
        r.happyT = 2.5;
        r.bubble = '와! 너무 예뻐요 ✨';
        r.bubbleT = 2.3;
        spawnParticles(r.x, r.y - 15, ['#ffd43b', '#ff85c0', '#74c0fc', '#b197fc'], 24);
      }
      sfx('win');
      accShopOpen = false;
      return true;
    }

    // 농장 울타리 그리기 (확장된 월드 너비 ww 전체에 그림!)
    function drawFence(y, ww) {
      ctx.save();
      ctx.fillStyle = '#fff5eb';
      ctx.strokeStyle = '#d4a373';
      ctx.lineWidth = 1.8;
      ctx.fillRect(0, y + 6, ww, 6); ctx.strokeRect(0, y + 6, ww, 6);
      ctx.fillRect(0, y + 18, ww, 6); ctx.strokeRect(0, y + 18, ww, 6);
      for (let x = 14; x < ww; x += 42) {
        ctx.beginPath();
        ctx.moveTo(x, y + 28); ctx.lineTo(x, y + 2);
        ctx.lineTo(x + 7, y - 5); ctx.lineTo(x + 14, y + 2);
        ctx.lineTo(x + 14, y + 28); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    // 화려한 알 부화 애니메이션 렌더링
    function renderHatchAnimation(dt) {
      hatchAnim.t += dt;
      const t = hatchAnim.t;

      // 어두운 마법 무대 배경
      ctx.fillStyle = 'rgba(25, 15, 45, 0.78)';
      ctx.fillRect(0, 0, W, H);

      const cx = W / 2, cy = H / 2 - 20;

      // 회전하는 무지개 빛줄기 (Sunburst)
      if (t > 0.5) {
        const rayAlpha = Math.min(0.85, (t - 0.5) * 0.9);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * 1.4);
        ctx.globalAlpha = rayAlpha;
        const rayColors = ['#ffd43b', '#ff85c0', '#74c0fc', '#8ce99a', '#b197fc', '#ffa94d'];
        for (let i = 0; i < 12; i++) {
          ctx.rotate((Math.PI * 2) / 12);
          ctx.fillStyle = rayColors[i % rayColors.length];
          ctx.beginPath();
          ctx.moveTo(0, 0); ctx.lineTo(-22, -260); ctx.lineTo(22, -260); ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      if (t < 1.55) {
        // Phase 1 & 2: 알이 크게 흔들리며 금이 감!
        const shakeAmp = t < 0.8 ? 6 : 14;
        const shakeX = Math.sin(t * (t < 0.8 ? 28 : 48)) * shakeAmp;
        const scale = 1.4 + Math.min(0.45, t * 0.3) + Math.sin(t * 20) * 0.05;
        const crack = t > 1.1 ? 2 : (t > 0.5 ? 1 : 0);

        if (Art) Art.drawEgg(ctx, cx + shakeX, cy, scale, t, crack);
        text(t > 1.0 ? '✨ 쩍!! 알이 깨지고 있어요! ✨' : '🥚 두근두근... 무엇이 나올까?', W / 2, cy + 100, 18, '#fff3bf', 'center', '#5f3dc4', 800);

        // 화이트 플래시 직전
        if (t > 1.3) {
          ctx.fillStyle = `rgba(255, 255, 255, ${(t - 1.3) / 0.25})`;
          ctx.fillRect(0, 0, W, H);
        }
      } else {
        // Phase 3: 팡!! 알 껍질 파편 폭발 + 새 동물 등장!
        if (!hatchAnim.burstDone) {
          hatchAnim.burstDone = true;
          sfx('win');
          spawnParticles(cx, cy, ['#ffd43b', '#ff6fa8', '#74c0fc', '#69db7c', '#b197fc'], 42);
        }

        // 날아가는 알 껍질 파편
        for (const sh of hatchAnim.shells) {
          sh.x += sh.vx * dt;
          sh.y += sh.vy * dt;
          sh.vy += 260 * dt;
          sh.rot += sh.vrot * dt;
          ctx.save();
          ctx.translate(sh.x, sh.y);
          ctx.rotate(sh.rot);
          ctx.fillStyle = '#ffe3f1';
          ctx.strokeStyle = '#ff85c0';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, -sh.size); ctx.lineTo(sh.size, sh.size * 0.7); ctx.lineTo(-sh.size * 0.8, sh.size * 0.5);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
        }

        // 새로 태어난 동물!
        const popScale = Math.min(2.1, (t - 1.55) * 4.5);
        if (Art) {
          Art.drawPet(ctx, hatchAnim.animal.speciesId, cx, cy, popScale, t, 'happy');
          Art.sparkle(ctx, cx - 55, cy - 45, 11, '#ffe066', 1);
          Art.sparkle(ctx, cx + 58, cy - 38, 10, '#ff85c0', 1);
        }

        // 축하 카드 (신비의 동물 특별 연출!)
        const isMyth = hatchAnim.species && hatchAnim.species.rarity === 'mythic';
        panel(cy + 78, isMyth ? 156 : 140, 316);
        if (isMyth) {
          text('✨ 전설의 신비 동물 탄생! (유일) ✨', W / 2, cy + 98, 12.5, '#7048e8', 'center', '#fff3bf', 800);
          text(`${hatchAnim.species.emoji} ${hatchAnim.species.name}!`, W / 2, cy + 124, 23, '#d63384', 'center', null, 800);
          text(hatchAnim.species.desc, W / 2, cy + 150, 12.5, '#5f3dc4', 'center', null, 700);
        } else {
          text(`🎉 ${hatchAnim.species.name} 탄생!`, W / 2, cy + 114, 24, '#d63384', 'center', null, 800);
          text(hatchAnim.species.desc, W / 2, cy + 144, 13.5, '#5f3dc4', 'center', null, 700);
        }

        if (t >= 2.2) {
          button(75, cy + (isMyth ? 174 : 162), 210, 44, '농장에서 만나기! 💖', () => {
            hatchAnim = null;
          }, isMyth ? '#845ef7' : '#ff6fa8', '#ffffff');
        }

        // 화이트 플래시 서서히 사라짐
        if (t < 1.85) {
          ctx.fillStyle = `rgba(255, 255, 255, ${1 - (t - 1.55) / 0.3})`;
          ctx.fillRect(0, 0, W, H);
        }
      }
    }

    // 이서 터치 동작 2종 실행 (별 마법봉 팡팡! / 빙글빙글 댄스 점프!)
    function triggerYiseoAction() {
      const actions = ['magic', 'dance'];
      const act = actions[yiseo.nextActionIdx % actions.length];
      yiseo.nextActionIdx++;
      yiseo.action = act;
      yiseo.actionT = 0;
      yiseo.actionDur = 1.35;
      yiseo.walking = false;
      yiseo.waitT = 1.8;

      if (act === 'magic') {
        yiseo.bubble = '반짝반짝 별 마법! ✨';
        yiseo.bubbleT = 1.8;
        spawnParticles(yiseo.x - 18 * yiseo.facing, yiseo.y - 8, ['#ffd43b', '#ff85c0', '#fff3bf', '#74c0fc'], 26);
        sfx('correct');
      } else {
        yiseo.bubble = '이서랑 같이 놀자! 💖';
        yiseo.bubbleT = 1.8;
        spawnParticles(yiseo.x, yiseo.y - 12, ['#ff6fa8', '#b197fc', '#ffe066', '#69db7c'], 24);
        sfx('win');
      }
      return act;
    }

    // 동물 터치 동작 2종 실행 (깡총 한 바퀴 스핀 / 부비부비 씰룩 애교 댄스)
    function triggerAnimalAction(r) {
      const actions = ['spin', 'wiggle'];
      const act = actions[(r.nextActionIdx || 0) % actions.length];
      r.nextActionIdx = (r.nextActionIdx || 0) + 1;
      r.action = act;
      r.actionT = 0;
      r.actionDur = 1.15;
      r.happyT = 1.6;
      r.waitT = 1.5;

      const petData = farmSave.animals.find(a => a.uid === r.uid);
      const isEvo = !!(petData && petData.lv >= 20);
      if (act === 'spin') {
        r.bubble = isEvo ? '✨ 스페셜 변신 파워! 🌟' : '깡총! 신나요! 🎵';
        r.bubbleT = 1.7;
        spawnParticles(r.x, r.y - 10, ['#ffd43b', '#74c0fc', '#ff85c0', '#b197fc'], isEvo ? 30 : 18);
        sfx(isEvo ? 'win' : 'correct');
      } else {
        r.bubble = isEvo ? '반짝반짝 전설의 친구! 💖' : '이서야 좋아해! 💖';
        r.bubbleT = 1.7;
        spawnParticles(r.x, r.y - 10, ['#ff6fa8', '#ffa8a8', '#fff0f6', '#ffd43b'], isEvo ? 26 : 16);
        sfx('click');
      }
      return act;
    }

    function updateRoamers(dt) {
      const ww = getWorldW();
      clampCam();

      // 1. 이서 캐릭터 자유 산책 & 터치 동작 업데이트 (넓어진 농장 전체 산책!)
      if (yiseo.bubbleT > 0) yiseo.bubbleT = Math.max(0, yiseo.bubbleT - dt);
      if (dragTarget && dragTarget.kind === 'yiseo') {
        yiseo.walking = false;
      } else if (yiseo.action) {
        yiseo.actionT += dt;
        if (yiseo.actionT >= yiseo.actionDur) {
          yiseo.action = null;
          yiseo.actionT = 0;
        }
      } else if (yiseo.waitT > 0) {
        yiseo.walking = false;
        yiseo.waitT -= dt;
      } else {
        const dx = yiseo.tx - yiseo.x;
        const dy = yiseo.ty - yiseo.y;
        const d = Math.hypot(dx, dy);
        if (d < 4) {
          yiseo.walking = false;
          yiseo.waitT = 1.6 + Math.random() * 2.2;
          yiseo.tx = 52 + Math.random() * Math.max(180, ww - 104);
          yiseo.ty = 250 + Math.random() * 225;
        } else {
          yiseo.walking = true;
          if (Math.abs(dx) > 2) yiseo.facing = dx >= 0 ? 1 : -1;
          const spd = 38;
          yiseo.x += (dx / d) * spd * dt;
          yiseo.y += (dy / d) * spd * dt;
        }
      }

      // 2. 동물 친구들 자유 이동 & 터치 동작 업데이트 (넓어진 농장 전체!)
      for (const r of roamers) {
        if (r.happyT > 0) r.happyT = Math.max(0, r.happyT - dt);
        if (r.bubbleT > 0) r.bubbleT = Math.max(0, r.bubbleT - dt);
        if (dragTarget && dragTarget.kind === 'pet' && dragTarget.ref === r) continue;
        if (r.action) {
          r.actionT += dt;
          if (r.actionT >= r.actionDur) {
            r.action = null;
            r.actionT = 0;
          }
          continue;
        }

        if (r.waitT > 0) {
          r.waitT -= dt;
        } else {
          const dx = r.tx - r.x;
          const dy = r.ty - r.y;
          const d = Math.hypot(dx, dy);
          if (d < 4) {
            r.waitT = 1.2 + Math.random() * 2.4;
            r.tx = 42 + Math.random() * Math.max(180, ww - 84);
            r.ty = 248 + Math.random() * 235;
            if (Math.random() < 0.25 && r.bubbleT <= 0) {
              const msgs = ['💖', '🎵', '놀아요!', '행복해~'];
              r.bubble = msgs[Math.floor(Math.random() * msgs.length)];
              r.bubbleT = 1.6;
            }
          } else {
            const spd = 28;
            r.x += (dx / d) * spd * dt;
            r.y += (dy / d) * spd * dt;
          }
        }
      }
    }

    function render(dt) {
      time += dt;
      updateRoamers(dt);

      // 파티클 업데이트
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      // 1. 계절 · 시간(해/달/별) · 날씨(비/눈/구름) 동적 농장 배경
      const ww = getWorldW();
      const maxCam = Math.max(0, ww - W);
      if (Art && Art.drawDynamicBackdrop) {
        Art.drawDynamicBackdrop(ctx, W, H, time, {
          horizonY: 214,
          showPath: false,
          butterflyY: 132,
          season: env.season,
          timeOfDay: env.timeOfDay,
          weather: env.weather
        });
      } else if (Art) {
        Art.drawMeadowBackdrop(ctx, W, H, time, { horizonY: 214, showPath: false, butterflyY: 132 });
      }

      // === 확장된 농장 월드 레이어 (카메라 camX 좌우 스크롤 적용!) ===
      ctx.save();
      ctx.translate(-camX, 0);

      // 확장된 월드 울타리 + 곳곳의 초원 꽃밭/돌길 장식
      drawFence(206, ww);
      if (Art) {
        for (let fx = 40; fx < ww; fx += 120) {
          Art.drawFlower(ctx, fx, 480 + ((fx * 7) % 30), 7.5, (fx / 120) % 2 === 0 ? '#ff85c0' : '#ffe066', '#ffffff');
          Art.drawFlower(ctx, fx + 55, 252 + ((fx * 3) % 22), 6, '#b197fc', '#ffe066');
        }
      }

      // 3. 농장 초원 위: 신비한 알(보유 시) + 이서 캐릭터 & 동물 친구들 Y좌표 원근 정렬 렌더링!
      if (Art && farmSave.eggs > 0) {
        Art.drawEgg(ctx, Math.min(ww - 46, 310), 246 + Math.sin(time * 3) * 3, 0.72, time, 0);
        text(`x${farmSave.eggs}`, Math.min(ww - 24, 332), 266, 12, '#d63384', 'center', '#fff', 800);
      }

      // 12월 크리스마스 트리 터치 글로우/말풍선 타이머
      if (xmasTree.glowT > 0) xmasTree.glowT = Math.max(0, xmasTree.glowT - dt);
      if (xmasTree.bubbleT > 0) xmasTree.bubbleT = Math.max(0, xmasTree.bubbleT - dt);

      // 이서 + 모든 동물 + (12월 한정) 반짝이는 크리스마스 트리를 Y좌표 순서대로 앞뒤 정렬!
      const actors = [{ kind: 'yiseo', y: yiseo.y }].concat(roamers.map(r => ({ kind: 'pet', y: r.y, r })));
      if (isXmas()) actors.push({ kind: 'xmasTree', y: xmasTree.y });
      actors.sort((a, b) => a.y - b.y);

      for (const act of actors) {
        if (act.kind === 'xmasTree') {
          if (Art && Art.drawChristmasTree) {
            Art.drawChristmasTree(ctx, xmasTree.x, xmasTree.y, 1.05, time, xmasTree.glowT);
          }
          if (xmasTree.bubbleT > 0) {
            ctx.fillStyle = 'rgba(255,250,240,0.96)';
            rrect(xmasTree.x - 58, xmasTree.y - 118, 116, 24, 12);
            ctx.strokeStyle = '#e03131'; ctx.lineWidth = 1.8; ctx.stroke();
            text('🎄 메리 크리스마스! ✨', xmasTree.x, xmasTree.y - 106, 10, '#c92a2a', 'center', null, 800);
          }
          continue;
        }
        if (act.kind === 'yiseo') {
          const isDragY = dragTarget && dragTarget.kind === 'yiseo';
          const isSelY = selectedUid === 'yiseo';
          if (isSelY) {
            ctx.save();
            ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.ellipse(yiseo.x, yiseo.y + 36, 28, 9.5, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }
          if (Art) {
            Art.drawYiseo(ctx, yiseo.x, yiseo.y - (isDragY ? 8 : 0), isDragY ? 1.4 : 1.32, time, false, {
              facing: yiseo.facing,
              walking: yiseo.walking,
              action: yiseo.action,
              actionP: yiseo.action ? Math.min(1, yiseo.actionT / yiseo.actionDur) : 0,
              equipped: farmSave.yiseo.equipped
            });
          }
          text(`이서 Lv.${farmSave.yiseo.lv} ✨`, yiseo.x, yiseo.y + 52, 11, '#fff3bf', 'center', '#c2255c', 800);
          if (yiseo.bubbleT > 0 && yiseo.bubble) {
            ctx.fillStyle = 'rgba(255,255,255,0.96)';
            rrect(yiseo.x - 62, yiseo.y - 102, 124, 24, 12);
            ctx.strokeStyle = '#ff85c0'; ctx.lineWidth = 1.8; ctx.stroke();
            text(yiseo.bubble, yiseo.x, yiseo.y - 90, 10.5, '#d63384', 'center', null, 700);
          }
          continue;
        }

        const r = act.r;
        const animal = farmSave.animals.find(a => a.uid === r.uid);
        if (!animal) continue;
        const isSel = animal.uid === selectedUid;
        const isDragP = dragTarget && dragTarget.kind === 'pet' && dragTarget.ref === r;

        if (isSel) {
          ctx.save();
          ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(r.x, r.y + 20, 24, 8.5, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }

        const isEvo = animal.lv >= 20;
        const spMeta = Art && Art.ANIMAL_SPECIES ? Art.ANIMAL_SPECIES.find(s => s.id === animal.speciesId) : null;
        const isMyth = !!(spMeta && spMeta.rarity === 'mythic');

        if (Art) {
          const mood = (r.happyT > 0 || r.action || isDragP) ? 'happy' : 'normal';
          const evoBoost = isEvo ? 1.12 : 1.0;
          const sc = (0.98 + Math.min(0.24, (animal.lv - 1) * 0.045)) * evoBoost * (isDragP ? 1.1 : 1);
          Art.drawPet(ctx, animal.speciesId, r.x, r.y - (isDragP ? 8 : 0), sc, time + r.x * 0.05, mood, animal.accessory, {
            action: r.action,
            actionP: r.action ? Math.min(1, r.actionT / r.actionDur) : 0,
            lv: animal.lv,
            evolved: isEvo
          });
        }

        const labelStr = isEvo
          ? `👑✨ ${animal.name} Lv.${animal.lv} ★`
          : (isMyth ? `✨ ${animal.name} Lv.${animal.lv}` : `${animal.name} Lv.${animal.lv}`);
        const labelCol = isEvo ? '#fff3bf' : (isMyth ? '#ffe3f1' : '#ffffff');
        const labelStroke = isEvo ? '#9c36b5' : (isMyth ? '#5f3dc4' : '#4a2350');
        text(labelStr, r.x, r.y + (isEvo ? 38 : 34), isEvo ? 10.5 : 10, labelCol, 'center', labelStroke, 800);

        if (r.bubbleT > 0 && r.bubble) {
          ctx.fillStyle = 'rgba(255,255,255,0.95)';
          rrect(r.x - 46, r.y - 52, 92, 22, 10);
          text(r.bubble, r.x, r.y - 41, 10, '#d63384', 'center', null, 700);
        }
      }

      // 월드 파티클 그리기
      for (const p of particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        if (p.isHeart) heart(p.x, p.y, p.size);
        else circle(p.x, p.y, p.size);
      }
      ctx.globalAlpha = 1;
      ctx.restore(); // === 월드 카메라 끝 ===

      // 넓어진 농장 좌우 스크롤 미니맵 바 표시!
      if (maxCam > 0) {
        const trackW = 160, trackX = (W - trackW) / 2, trackY = 517;
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        rrect(trackX, trackY, trackW, 9, 4.5);
        const thumbW = Math.max(28, trackW * (W / ww));
        const thumbX = trackX + (trackW - thumbW) * (camX / maxCam);
        ctx.fillStyle = '#ff6fa8';
        rrect(thumbX, trackY, thumbW, 9, 4.5);
        text('◀ 배경 밀어 이동 ▶', W / 2, trackY - 9, 9.5, '#ffffff', 'center', 'rgba(50,80,30,0.6)', 700);
        ctx.restore();
      }

      // 2. 슬림 상단 HUD (화면 고정!)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      rrect(10, 8, W - 20, 64, 18);
      ctx.strokeStyle = '#ff9ec4'; ctx.lineWidth = 2.2; ctx.stroke();

      const showXmas = isXmas();
      button(18, 14, showXmas ? 50 : 54, 32, '🏠 홈', returnToHub, '#7048e8', '#ffffff');
      const envEmoji = env.weather === 'rain' ? '🌧️' : (env.timeOfDay === 'night' ? '🌙' : (env.season === 'winter' ? '❄️' : (env.season === 'autumn' ? '🍂' : '☀️')));
      button(showXmas ? 72 : 78, 14, showXmas ? 34 : 38, 32, envEmoji, () => {
        if (Art && Art.pickRandomEnv) env = Art.pickRandomEnv();
        sfx('click');
      }, '#74c0fc', '#ffffff');

      if (showXmas && common.toggleBgm) {
        const bgmOn = common.isBgmEnabled ? common.isBgmEnabled() : true;
        button(110, 14, 34, 32, bgmOn ? '🎵' : '🔇', () => {
          common.toggleBgm();
        }, bgmOn ? '#e03131' : '#adb5bd', '#ffffff');
      }

      text(showXmas ? '🎄 마법 농장' : '마법 농장', showXmas ? 200 : 180, 30, showXmas ? 15.5 : 17, '#d63384', 'center', null, 800);

      ctx.fillStyle = '#fff3bf';
      rrect(W - 102, 15, 84, 30, 12);
      ctx.strokeStyle = '#fcc419'; ctx.lineWidth = 2; ctx.stroke();
      text(`⭐ ${common.getPoints()} P`, W - 60, 30, 13.5, '#d9480f', 'center', null, 800);

      const spent = common.getTotalSpentPoints ? common.getTotalSpentPoints() : 0;
      const snackProg = spent % 1000;
      const barX = 22, barY = 52, barW = W - 44, barH = 11;
      ctx.fillStyle = '#f1f3f5'; rrect(barX, barY, barW, barH, 5.5);
      ctx.fillStyle = '#ffa94d'; rrect(barX, barY, Math.max(8, barW * (snackProg / 1000)), barH, 5.5);
      text(`🍪 ${snackProg} / 1000 P`, W / 2, barY + 5.5, 9, '#5c3d7a', 'center', null, 800);

      // 4. 하단 밀착 컴팩트 컨트롤 바 (y=534..634 -> 캐릭터 놀이 공간 대폭 확대!)
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      rrect(10, 534, W - 20, 98, 22);
      ctx.strokeStyle = '#ffbdd6'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.restore();

      const isYiseoSel = selectedUid === 'yiseo';
      const selAnimal = isYiseoSel ? null : farmSave.animals.find(a => a.uid === selectedUid);
      if (isYiseoSel) {
        const yLv = farmSave.yiseo.lv || 1;
        const nextMilestone = (Math.floor(yLv / 5) + 1) * 5;
        const ownedCnt = (farmSave.yiseo.ownedItems || []).length;
        text(`이서 Lv.${yLv}  ·  Lv.${nextMilestone} 달성 시 🎁 3택1 선물! (${ownedCnt}/30)`, W / 2, 551, 11, '#d63384', 'center', null, 800);
      } else if (selAnimal) {
        const spMeta = Art && Art.ANIMAL_SPECIES ? Art.ANIMAL_SPECIES.find(s => s.id === selAnimal.speciesId) : null;
        const mythTag = (spMeta && spMeta.rarity === 'mythic') ? '✨[신비] ' : '';
        if (selAnimal.lv >= 20) {
          text(`👑✨ ${mythTag}${selAnimal.name} Lv.${selAnimal.lv} · 스페셜 변신 완료! 🌟`, W / 2, 551, 11, '#9c36b5', 'center', null, 800);
        } else {
          text(`${mythTag}${selAnimal.name} Lv.${selAnimal.lv} · Lv.20 달성 시 ✨ 스페셜 변신!`, W / 2, 551, 11, '#5f3dc4', 'center', null, 700);
        }
      } else {
        text(`🥚 알 ${farmSave.eggs}개 보유  ·  이서를 터치해 키워보세요!`, W / 2, 551, 11.5, '#d63384', 'center', null, 700);
      }

      // 가로 3버튼 깔끔하게 하단 밀착 배치!
      const canHatch = farmSave.eggs > 0 && common.getPoints() >= EGG_HATCH_COST;
      button(18, 566, 104, 56, `🥚 알 깨기`, () => {
        startHatchEgg();
      }, canHatch ? '#ff6fa8' : '#ced4da', '#ffffff', `${EGG_HATCH_COST} P (${farmSave.eggs})`);

      const canFeed = (isYiseoSel || !!selAnimal) && common.getPoints() >= FEED_COST;
      button(128, 566, 104, 56, `🍎 먹이주기`, () => {
        feedSelected();
      }, canFeed ? '#51cf66' : '#adb5bd', '#ffffff', `${FEED_COST} P`);

      if (isYiseoSel) {
        const ownedCnt = (farmSave.yiseo.ownedItems || []).length;
        button(238, 566, 104, 56, `👗 이서 옷장`, () => {
          wardrobeOpen = true;
        }, '#f06595', '#ffffff', `보유 ${ownedCnt}/30`);
      } else {
        button(238, 566, 104, 56, `🎀 악세사리`, () => {
          if (!selAnimal) { modalMsg = '먼저 이서나 동물 친구를 선택해 보세요!'; return; }
          accShopOpen = true;
        }, selAnimal ? '#845ef7' : '#adb5bd', '#ffffff', `${ACC_COST} P`);
      }

      // (파티클은 위 월드 레이어에서 이미 렌더링됨)

      // Lv.20 스페셜 진화 변신 축하 배너!
      if (evoBanner) {
        evoBanner.t += dt;
        if (evoBanner.t >= evoBanner.dur) {
          evoBanner = null;
        } else {
          const alpha = evoBanner.t > evoBanner.dur - 0.6 ? (evoBanner.dur - evoBanner.t) / 0.6 : 1;
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
          const by = 84 + Math.sin(evoBanner.t * 6) * 2.5;
          ctx.fillStyle = 'rgba(255, 243, 191, 0.96)';
          rrect(24, by, W - 48, 50, 18);
          ctx.strokeStyle = '#f59f00'; ctx.lineWidth = 3; ctx.stroke();
          text(`👑✨ ${evoBanner.name} Lv.20 스페셜 변신!! ✨`, W / 2, by + 18, 13.5, '#d63384', 'center', null, 800);
          text('황금 천사 날개 & 별빛 헤일로가 빛나요! 🌟', W / 2, by + 37, 11, '#5f3dc4', 'center', null, 700);
          ctx.restore();
        }
      }

      // 이서 부위별 옷장 팝업 (5개 부위 × 6종 = 30종!)
      if (wardrobeOpen && Art && Art.YISEO_SLOTS && Art.YISEO_ITEMS) {
        ctx.fillStyle = 'rgba(20, 15, 40, 0.58)';
        ctx.fillRect(0, 0, W, H);
        panel(58, 526, 336);
        const ownedList = farmSave.yiseo.ownedItems || [];
        text(`👗 이서의 옷장 (${ownedList.length} / ${Art.YISEO_ITEMS.length})`, W / 2, 86, 18, '#d63384', 'center', null, 800);
        text(`이서 Lv.${farmSave.yiseo.lv} · 5레벨마다 3개 중 1개 선물 획득!`, W / 2, 108, 11, '#5f3dc4', 'center', null, 700);

        // 5개 부위 탭 버튼
        const slots = Art.YISEO_SLOTS;
        const tabW = 60, tabGap = 4;
        const tabStartX = (W - (slots.length * tabW + (slots.length - 1) * tabGap)) / 2;
        slots.forEach((sl, idx) => {
          const tx = tabStartX + idx * (tabW + tabGap);
          const isAct = wardrobeSlot === sl.id;
          const hasEq = !!farmSave.yiseo.equipped[sl.id];
          button(tx, 122, tabW, 38, `${sl.emoji}${sl.name}`, () => {
            wardrobeSlot = sl.id;
            sfx('click');
          }, isAct ? '#ff6fa8' : (hasEq ? '#b197fc' : '#ced4da'), '#ffffff');
        });

        // 선택된 부위의 6종 아이템 (2열 × 3행)
        const slotItems = Art.YISEO_ITEMS.filter(it => it.slot === wardrobeSlot);
        slotItems.forEach((it, i) => {
          const col = i % 2, row = Math.floor(i / 2);
          const bx = 26 + col * 156, by = 172 + row * 112;
          const isOwned = ownedList.includes(it.id);
          const isEq = farmSave.yiseo.equipped[it.slot] === it.id;
          const bg = isEq ? '#ff6fa8' : (isOwned ? '#51cf66' : '#dee2e6');
          const sub = isEq ? '장착 중 (터치 해제)' : (isOwned ? '장착하기 ✨' : 'Lv.5마다 선물 🎁');

          button(bx, by, 148, 102, '', () => {
            if (isOwned) equipYiseoItem(it.id);
            else modalMsg = `이서를 5레벨 단위로 키우면\n선물 3개 중 1개로 받을 수 있어요! 🎁`;
          }, bg, '#ffffff');

          // 중앙 원형 아이콘 배경 + 나노 바나나 3D 스프라이트
          ctx.save();
          ctx.fillStyle = isOwned ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.45)';
          circle(bx + 74, by + 36, 26);
          Art.drawYiseoItemIcon(ctx, it.id, bx + 74, by + 36, 44, !isOwned);
          ctx.restore();

          text(it.name, bx + 74, by + 72, 12, isOwned ? '#ffffff' : '#6c757d', 'center', isOwned ? 'rgba(60,20,60,0.35)' : null, 800);
          text(sub, bx + 74, by + 90, 9.5, isOwned ? '#fff9db' : '#868e96', 'center', null, 700);
        });

        button(90, 520, 180, 48, '닫기', () => { wardrobeOpen = false; }, '#adb5bd', '#ffffff');
      }

      // 악세사리 상점 팝업 (동물 친구용)
      if (accShopOpen && selAnimal && Art) {
        ctx.fillStyle = 'rgba(20, 15, 40, 0.55)';
        ctx.fillRect(0, 0, W, H);
        panel(110, 420, 324);
        text(`🎀 ${selAnimal.name} 악세사리 꾸미기`, W / 2, 142, 17, '#7048e8', 'center', null, 800);
        text(`보유 포인트: ⭐ ${common.getPoints()} P (구매 30 P / 보유 시 무료)`, W / 2, 166, 11.5, '#d9480f', 'center', null, 700);

        const owned = selAnimal.ownedAcc || [];
        Art.ACCESSORIES.forEach((acc, i) => {
          const col = i % 2, row = Math.floor(i / 2);
          const bx = 34 + col * 150, by = 190 + row * 86;
          const isOwned = owned.includes(acc.id);
          const isEquipped = selAnimal.accessory === acc.id;
          const bg = isEquipped ? '#ff6fa8' : (isOwned ? '#51cf66' : '#74c0fc');
          const sub = isEquipped ? '장착 중 (해제)' : (isOwned ? '보유 중 (무료)' : `${acc.price} P`);
          // 버튼 본체 + 동물에 실제 씌워지는 것과 100% 동일한 악세사리 아이콘 렌더링!
          button(bx, by, 142, 74, `     ${acc.name}`, () => equipAccessory(acc.id), bg, '#ffffff', `     ${sub}`);
          if (Art.drawAccessoryIcon) {
            ctx.save();
            ctx.fillStyle = 'rgba(255,255,255,0.9)';
            circle(bx + 28, by + 36, 19);
            Art.drawAccessoryIcon(ctx, acc.id, bx + 28, by + 37, 0.92);
            ctx.restore();
          }
        });

        button(90, 464, 180, 48, '닫기', () => { accShopOpen = false; }, '#adb5bd', '#ffffff');
      }

      // 5레벨 달성 3택1 선물 선택 모달!
      if (!hatchAnim && farmSave.yiseo.pendingRewards && farmSave.yiseo.pendingRewards.length > 0 && Art && Art.YISEO_ITEMS) {
        const rew = farmSave.yiseo.pendingRewards[0];
        ctx.fillStyle = 'rgba(22, 12, 46, 0.72)';
        ctx.fillRect(0, 0, W, H);
        panel(120, 396, 336);
        text(`🎁 이서 Lv.${rew.level} 달성 축하! 🎉`, W / 2, 156, 20, '#d63384', 'center', null, 800);
        text('마음에 드는 선물 3개 중 1개를 골라보세요!', W / 2, 184, 12.5, '#5f3dc4', 'center', null, 700);

        const slotMap = new Map((Art.YISEO_SLOTS || []).map(s => [s.id, s]));
        const cardW = 98, cardH = 224, gap = 8;
        const startX = (W - (cardW * 3 + gap * 2)) / 2;
        const cardColors = ['#ff6fa8', '#845ef7', '#20c997'];

        rew.choices.slice(0, 3).forEach((itemId, idx) => {
          const it = Art.YISEO_ITEMS.find(x => x.id === itemId);
          if (!it) return;
          const sl = slotMap.get(it.slot) || { emoji: '✨', name: '' };
          const cx = startX + idx * (cardW + gap);
          const cy = 208;
          button(cx, cy, cardW, cardH, '', () => {
            claimYiseoReward(it.id);
          }, cardColors[idx % 3], '#ffffff');

          // 부위 뱃지
          ctx.save();
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          rrect(cx + 12, cy + 12, cardW - 24, 22, 11);
          text(`${sl.emoji} ${sl.name}`, cx + cardW / 2, cy + 23, 10.5, '#ffffff', 'center', null, 800);

          // 나노 바나나 3D 아이템 아이콘 원형 쇼케이스
          ctx.fillStyle = 'rgba(255,255,255,0.95)';
          circle(cx + cardW / 2, cy + 94, 38);
          Art.drawYiseoItemIcon(ctx, it.id, cx + cardW / 2, cy + 94, 62, false);
          ctx.restore();

          // 아이템 이름 (길면 2줄 분할)
          const words = it.name.split(' ');
          if (words.length >= 2) {
            text(words[0], cx + cardW / 2, cy + 150, 12, '#ffffff', 'center', 'rgba(40,10,50,0.35)', 800);
            text(words.slice(1).join(' '), cx + cardW / 2, cy + 168, 12, '#ffffff', 'center', 'rgba(40,10,50,0.35)', 800);
          } else {
            text(it.name, cx + cardW / 2, cy + 158, 12, '#ffffff', 'center', 'rgba(40,10,50,0.35)', 800);
          }

          ctx.save();
          ctx.fillStyle = '#fff3bf';
          rrect(cx + 14, cy + 184, cardW - 28, 26, 13);
          text('선택! 💖', cx + cardW / 2, cy + 197, 11.5, '#d9480f', 'center', null, 800);
          ctx.restore();
        });

        text('획득한 선물은 바로 착용되고 옷장에 보관돼요!', W / 2, 466, 11, '#868e96', 'center', null, 700);
      }

      // 알 부화 화려한 애니메이션 (최상단)
      if (hatchAnim) {
        renderHatchAnimation(dt);
      }

      // 안내 모달
      if (modalMsg) {
        ctx.fillStyle = 'rgba(0,0,0,0.52)'; ctx.fillRect(0, 0, W, H);
        panel(200, 210);
        modalMsg.split('\n').forEach((l, i) => text(l, W / 2, 245 + i * 26, 15, '#4a2350', 'center', null, 700));
        button(100, 344, 160, 46, '확인', () => { modalMsg = ''; }, '#ff6fa8', '#ffffff');
      }
    }

    function onPointerDown(p) {
      const hasPendingReward = farmSave.yiseo.pendingRewards && farmSave.yiseo.pendingRewards.length > 0;
      if (hatchAnim || accShopOpen || wardrobeOpen || hasPendingReward || modalMsg) return;
      const wx = p.x + camX;

      // 1. 이서 캐릭터 터치/드래그 시작! (터치 시 이서 선택 -> 먹이주기/옷장 이용 가능!)
      if (Math.hypot(wx - yiseo.x, p.y - yiseo.y) < 48) {
        selectedUid = 'yiseo';
        dragTarget = {
          kind: 'yiseo',
          ref: yiseo,
          startX: p.x, startY: p.y,
          offsetX: yiseo.x - wx, offsetY: yiseo.y - p.y,
          moved: false
        };
        return;
      }

      // 2. 농장 동물 터치/드래그 시작!
      for (let i = roamers.length - 1; i >= 0; i--) {
        const r = roamers[i];
        if (Math.hypot(wx - r.x, p.y - r.y) < 36) {
          selectedUid = r.uid;
          dragTarget = {
            kind: 'pet',
            ref: r,
            startX: p.x, startY: p.y,
            offsetX: r.x - wx, offsetY: r.y - p.y,
            moved: false
          };
          return;
        }
      }

      // 2.5. (12월 한정) 크리스마스 트리 터치 시 불빛 반짝임 + 축하 파티클!
      if (isXmas() && Math.abs(wx - xmasTree.x) < 40 && p.y >= xmasTree.y - 96 && p.y <= xmasTree.y + 32) {
        xmasTree.glowT = 1.0;
        xmasTree.bubbleT = 2.6;
        spawnParticles(xmasTree.x, xmasTree.y - 52, ['#ffd43b', '#ff6b6b', '#51cf66', '#ffffff', '#74c0fc'], 28);
        sfx('win');
        return;
      }

      // 3. 빈 배경/초원 터치 시 -> 넓어진 농장 좌우 스크롤 시작!
      if (p.y > 76 && p.y < 530 && getWorldW() > W) {
        bgDrag = { startX: p.x, startCamX: camX };
      }
    }

    function onPointerMove(p) {
      if (bgDrag) {
        camX = bgDrag.startCamX - (p.x - bgDrag.startX);
        clampCam();
        return;
      }
      if (!dragTarget) return;
      if (!dragTarget.moved && Math.hypot(p.x - dragTarget.startX, p.y - dragTarget.startY) >= 8) {
        dragTarget.moved = true;
      }
      if (dragTarget.moved) {
        const ww = getWorldW();
        // 화면 가장자리로 끌면 카메라 자동 패닝
        if (p.x < 36 && camX > 0) camX = Math.max(0, camX - 8);
        else if (p.x > W - 36 && camX < ww - W) camX = Math.min(ww - W, camX + 8);

        const wx = p.x + camX;
        const nx = Math.max(36, Math.min(ww - 36, wx + dragTarget.offsetX));
        const ny = Math.max(232, Math.min(492, p.y + dragTarget.offsetY));
        if (dragTarget.kind === 'yiseo') {
          if (Math.abs(nx - yiseo.x) > 1) yiseo.facing = nx >= yiseo.x ? 1 : -1;
          yiseo.x = nx; yiseo.y = ny;
          yiseo.tx = nx; yiseo.ty = ny;
          yiseo.waitT = 1.6;
        } else {
          dragTarget.ref.x = nx; dragTarget.ref.y = ny;
          dragTarget.ref.tx = nx; dragTarget.ref.ty = ny;
          dragTarget.ref.waitT = 1.5;
        }
      }
    }

    function onPointerUp() {
      if (bgDrag) { bgDrag = null; return; }
      if (!dragTarget) return;
      if (!dragTarget.moved) {
        if (dragTarget.kind === 'yiseo') triggerYiseoAction();
        else triggerAnimalAction(dragTarget.ref);
      } else {
        sfx('click');
      }
      dragTarget = null;
    }

    function back() {
      if (modalMsg) { modalMsg = ''; return true; }
      if (wardrobeOpen) { wardrobeOpen = false; return true; }
      if (accShopOpen) { accShopOpen = false; return true; }
      if (farmSave.yiseo.pendingRewards && farmSave.yiseo.pendingRewards.length > 0) return true;
      if (hatchAnim) return true; // 부화 연출 중엔 백 버튼 무시
      returnToHub();
      return true;
    }

    function onEnter() {
      syncRoamers();
      if (Art && Art.pickRandomEnv) env = Art.pickRandomEnv();
      hatchAnim = null;
      accShopOpen = false;
      wardrobeOpen = false;
      dragTarget = null;
      modalMsg = '';
    }

    return {
      name: 'farm',
      get eggs() { return farmSave.eggs; },
      get animals() { return farmSave.animals; },
      get yiseoProfile() { return farmSave.yiseo; },
      get selectedUid() { return selectedUid; },
      get isHatching() { return !!hatchAnim; },
      get env() { return env; },
      setEnv(nextEnv) { env = Object.assign({}, env, nextEnv); },
      selectYiseo() { selectedUid = 'yiseo'; },
      openWardrobe(slot) { if (slot) wardrobeSlot = slot; wardrobeOpen = true; },
      get yiseoState() { return { x: yiseo.x, y: yiseo.y, walking: yiseo.walking, action: yiseo.action, bubble: yiseo.bubble }; },
      triggerYiseoAction,
      triggerFirstAnimalAction() { return roamers[0] ? triggerAnimalAction(roamers[0]) : null; },
      addEgg,
      startHatchEgg,
      feedSelected,
      equipAccessory,
      claimYiseoReward,
      equipYiseoItem,
      finishHatchNow() { if (hatchAnim) hatchAnim.t = 2.5; },
      onEnter,
      render,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      back,
      resetFarm() {
        farmSave.eggs = 1;
        farmSave.animals = [];
        farmSave.totalHatched = 0;
        farmSave.yiseo = {
          lv: 1,
          feedCount: 0,
          ownedItems: [],
          equipped: { head: null, face: null, outfit: null, wings: null, hand: null },
          pendingRewards: []
        };
        selectedUid = 'yiseo';
        hatchAnim = null;
        wardrobeOpen = false;
        persist();
        syncRoamers();
      }
    };
  }

  root.createFarm = createFarm;
})(typeof window !== 'undefined' ? window : globalThis);
