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
      totalHatched: 0
    };
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        if (typeof raw.eggs === 'number') farmSave.eggs = raw.eggs;
        if (Array.isArray(raw.animals)) farmSave.animals = raw.animals;
        if (typeof raw.totalHatched === 'number') farmSave.totalHatched = raw.totalHatched;
      }
    } catch (e) {}

    function persist() {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(farmSave)); } catch (e) {}
    }
    persist();

    // 농장 내 돌아다니는 이서 캐릭터 & 동물들 런타임 상태
    const yiseo = {
      x: 110, y: 335,
      tx: 165, ty: 345,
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
    let selectedUid = null;
    let time = 0;
    let modalMsg = '';
    let accShopOpen = false;

    // 화려한 알 부화 애니메이션 상태
    let hatchAnim = null; // { t, duration, animal, shells: [], particles: [] }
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
      roamers = farmSave.animals.map((a, idx) => {
        const prev = existingMap.get(a.uid);
        if (prev) return prev;
        return {
          uid: a.uid,
          x: 225 - ((idx * 55) % 160),
          y: 315 + ((idx * 43) % 105),
          tx: 70 + Math.random() * (W - 140),
          ty: 290 + Math.random() * 130,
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
      if (!selectedUid && farmSave.animals.length > 0) {
        selectedUid = farmSave.animals[0].uid;
      }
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

      // 미보유 동물 우선 랜덤 선택
      const ownedSpecies = new Set(farmSave.animals.map(a => a.speciesId));
      const speciesPool = Art ? Art.ANIMAL_SPECIES : [{ id: 'bunny', name: '아기 토끼', emoji: '🐰' }];
      const unowned = speciesPool.filter(s => !ownedSpecies.has(s.id));
      const pool = unowned.length > 0 ? unowned : speciesPool;
      const chosen = pool[Math.floor(Math.random() * pool.length)];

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

    // 선택된 동물에게 먹이 주기 (20 P)
    function feedSelected() {
      const animal = farmSave.animals.find(a => a.uid === selectedUid);
      if (!animal) {
        modalMsg = '먼저 알을 깨서 동물 친구를 만나보세요! 🥚';
        return false;
      }
      if (common.getPoints() < FEED_COST) {
        modalMsg = `포인트가 부족해요!\n먹이 주기는 ⭐ ${FEED_COST} P가 필요해요.`;
        return false;
      }
      if (!common.spendPoints(FEED_COST)) return false;

      animal.feedCount = (animal.feedCount || 0) + 1;
      animal.lv = 1 + Math.floor(animal.feedCount / 2);
      persist();

      const r = roamers.find(x => x.uid === animal.uid);
      if (r) {
        r.happyT = 2.4;
        r.bubble = '냠냠! 맛있어요 💖';
        r.bubbleT = 2.2;
        spawnParticles(r.x, r.y - 10, ['#ff6fa8', '#ffd43b', '#ff8787', '#69db7c'], 20);
      }
      sfx('correct');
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

    // 농장 울타리 그리기
    function drawFence(y) {
      ctx.save();
      ctx.fillStyle = '#fff5eb';
      ctx.strokeStyle = '#d4a373';
      ctx.lineWidth = 1.8;
      // 가로 막대 2줄
      ctx.fillRect(0, y + 6, W, 6); ctx.strokeRect(0, y + 6, W, 6);
      ctx.fillRect(0, y + 18, W, 6); ctx.strokeRect(0, y + 18, W, 6);
      // 세로 기둥
      for (let x = 14; x < W; x += 42) {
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

        // 축하 카드
        panel(cy + 78, 140, 310);
        text(`🎉 ${hatchAnim.species.name} 탄생!`, W / 2, cy + 114, 24, '#d63384', 'center', null, 800);
        text(hatchAnim.species.desc, W / 2, cy + 144, 13.5, '#5f3dc4', 'center', null, 700);

        if (t >= 2.2) {
          button(75, cy + 162, 210, 44, '농장에서 만나기! 💖', () => {
            hatchAnim = null;
          }, '#ff6fa8', '#ffffff');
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

      if (act === 'spin') {
        r.bubble = '깡총! 신나요! 🎵';
        r.bubbleT = 1.7;
        spawnParticles(r.x, r.y - 10, ['#ffd43b', '#74c0fc', '#ff85c0'], 18);
        sfx('correct');
      } else {
        r.bubble = '이서야 좋아해! 💖';
        r.bubbleT = 1.7;
        spawnParticles(r.x, r.y - 10, ['#ff6fa8', '#ffa8a8', '#fff0f6'], 16);
        sfx('click');
      }
      return act;
    }

    function updateRoamers(dt) {
      // 1. 이서 캐릭터 자유 산책 & 터치 동작 업데이트
      if (yiseo.bubbleT > 0) yiseo.bubbleT = Math.max(0, yiseo.bubbleT - dt);
      if (yiseo.action) {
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
          yiseo.waitT = 1.8 + Math.random() * 2.4;
          yiseo.tx = 56 + Math.random() * (W - 112);
          yiseo.ty = 285 + Math.random() * 125;
        } else {
          yiseo.walking = true;
          if (Math.abs(dx) > 2) yiseo.facing = dx >= 0 ? 1 : -1;
          const spd = 34;
          yiseo.x += (dx / d) * spd * dt;
          yiseo.y += (dy / d) * spd * dt;
        }
      }

      // 2. 동물 친구들 자유 이동 & 터치 동작 업데이트
      for (const r of roamers) {
        if (r.happyT > 0) r.happyT = Math.max(0, r.happyT - dt);
        if (r.bubbleT > 0) r.bubbleT = Math.max(0, r.bubbleT - dt);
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
            r.waitT = 1.2 + Math.random() * 2.5;
            r.tx = 42 + Math.random() * (W - 84);
            r.ty = 278 + Math.random() * 148;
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

      // 1. 첨부 캐릭터 컨셉의 화창한 동화 농장 배경
      if (Art) Art.drawMeadowBackdrop(ctx, W, H, time, { horizonY: 245, showPath: true });
      drawFence(236);

      // 2. 상단 HUD (홈 버튼 + 보유 포인트 + 간식 당첨 진행바)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      rrect(12, 10, W - 24, 88, 18);
      ctx.strokeStyle = '#ff9ec4'; ctx.lineWidth = 2.5; ctx.stroke();

      button(20, 18, 62, 34, '🏠 홈', returnToHub, '#7048e8', '#ffffff');
      text('🏡 이서의 마법 농장', 175, 30, 16, '#d63384', 'center', null, 800);

      // 보유 포인트 배지
      ctx.fillStyle = '#fff3bf';
      rrect(W - 108, 18, 88, 32, 12);
      ctx.strokeStyle = '#fcc419'; ctx.lineWidth = 2; ctx.stroke();
      text(`⭐ ${common.getPoints()} P`, W - 64, 34, 14, '#d9480f', 'center', null, 800);

      // 간식 당첨까지 남은 사용 포인트 & 다음 알 진행도
      const spent = common.getTotalSpentPoints ? common.getTotalSpentPoints() : 0;
      const snackProg = spent % 1000;
      const barX = 24, barY = 60, barW = W - 48, barH = 12;
      ctx.fillStyle = '#f1f3f5'; rrect(barX, barY, barW, barH, 6);
      ctx.fillStyle = '#ffa94d'; rrect(barX, barY, Math.max(8, barW * (snackProg / 1000)), barH, 6);
      text(`🍪 간식 당첨까지: ${snackProg} / 1000 P 사용`, W / 2, 66, 9.5, '#5c3d7a', 'center', null, 800);

      const cleared = common.getClearedMissions ? common.getClearedMissions() : 0;
      const toNextEgg = 3 - (cleared % 3);
      text(`🥚 보유 알: ${farmSave.eggs}개  |  새 알까지 게임 ${toNextEgg}회 클리어!`, W / 2, 85, 11, '#099268', 'center', null, 700);

      // 3. 농장 초원 위: 신비한 알(보유 시) + 이서 캐릭터 & 동물 친구들 Y좌표 원근 정렬 렌더링!
      if (Art && farmSave.eggs > 0) {
        Art.drawEgg(ctx, W - 50, 272 + Math.sin(time * 3) * 3, 0.78, time, 0);
        text(`x${farmSave.eggs}`, W - 26, 294, 12, '#d63384', 'center', '#fff', 800);
      }

      // 이서 + 모든 동물들을 Y좌표 순서대로 자연스럽게 앞뒤 정렬!
      const actors = [{ kind: 'yiseo', y: yiseo.y }].concat(roamers.map(r => ({ kind: 'pet', y: r.y, r })));
      actors.sort((a, b) => a.y - b.y);

      for (const act of actors) {
        if (act.kind === 'yiseo') {
          if (Art) {
            Art.drawYiseo(ctx, yiseo.x, yiseo.y, 1.32, time, false, {
              facing: yiseo.facing,
              walking: yiseo.walking,
              action: yiseo.action,
              actionP: yiseo.action ? Math.min(1, yiseo.actionT / yiseo.actionDur) : 0
            });
          }
          text('이서 ✨', yiseo.x, yiseo.y + 48, 11, '#fff3bf', 'center', '#c2255c', 800);
          if (yiseo.bubbleT > 0 && yiseo.bubble) {
            ctx.fillStyle = 'rgba(255,255,255,0.96)';
            rrect(yiseo.x - 58, yiseo.y - 98, 116, 24, 12);
            ctx.strokeStyle = '#ff85c0'; ctx.lineWidth = 1.8; ctx.stroke();
            text(yiseo.bubble, yiseo.x, yiseo.y - 86, 10.5, '#d63384', 'center', null, 700);
          }
          continue;
        }

        const r = act.r;
        const animal = farmSave.animals.find(a => a.uid === r.uid);
        if (!animal) continue;
        const isSel = animal.uid === selectedUid;

        // 선택된 동물 발밑 황금 링
        if (isSel) {
          ctx.save();
          ctx.strokeStyle = '#ffd43b';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(r.x, r.y + 18, 22, 8, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (Art) {
          const mood = (r.happyT > 0 || r.action) ? 'happy' : 'normal';
          const sc = 0.95 + Math.min(0.25, (animal.lv - 1) * 0.05);
          Art.drawPet(ctx, animal.speciesId, r.x, r.y, sc, time + r.x * 0.05, mood, animal.accessory, {
            action: r.action,
            actionP: r.action ? Math.min(1, r.actionT / r.actionDur) : 0
          });
        }

        // 이름 & 레벨 태그
        text(`${animal.name} Lv.${animal.lv}`, r.x, r.y + 32, 10, '#ffffff', 'center', '#4a2350', 800);

        // 말풍선
        if (r.bubbleT > 0 && r.bubble) {
          ctx.fillStyle = 'rgba(255,255,255,0.95)';
          rrect(r.x - 46, r.y - 50, 92, 22, 10);
          text(r.bubble, r.x, r.y - 39, 10, '#d63384', 'center', null, 700);
        }
      }

      if (farmSave.animals.length === 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        rrect(36, 320, W - 72, 68, 16);
        text('🥚 알을 깨면 귀여운 동물이 태어나요!', W / 2, 344, 14, '#d63384', 'center', null, 800);
        text('게임을 하고 문제를 맞혀 30P를 모아보세요!', W / 2, 368, 12, '#495057', 'center', null, 600);
      }

      // 4. 하단 육성 액션 컨트롤 패널
      panel(456, 172, 336);
      const selAnimal = farmSave.animals.find(a => a.uid === selectedUid);
      if (selAnimal) {
        text(`선택된 친구: ${selAnimal.name} (친밀도 Lv.${selAnimal.lv})`, W / 2, 478, 13.5, '#5f3dc4', 'center', null, 800);
      } else {
        text('먼저 신비한 알을 깨워 친구를 만나요!', W / 2, 478, 13.5, '#d63384', 'center', null, 800);
      }

      // 버튼 1: 알 깨기 (30P)
      const canHatch = farmSave.eggs > 0 && common.getPoints() >= EGG_HATCH_COST;
      button(24, 496, 312, 52, `🥚 알 깨기 (${EGG_HATCH_COST} P) · 보유 ${farmSave.eggs}개`, () => {
        startHatchEgg();
      }, canHatch ? '#ff6fa8' : '#ced4da', '#ffffff');

      // 버튼 2 & 3: 먹이 주기 (20P) / 악세사리 꾸미기 (30P)
      button(24, 558, 150, 56, `🍎 먹이주기`, () => {
        feedSelected();
      }, selAnimal && common.getPoints() >= FEED_COST ? '#51cf66' : '#adb5bd', '#ffffff', `${FEED_COST} P`);

      button(186, 558, 150, 56, `🎀 악세사리`, () => {
        if (!selAnimal) { modalMsg = '먼저 알을 깨서 동물 친구를 만나보세요! 🥚'; return; }
        accShopOpen = true;
      }, selAnimal ? '#845ef7' : '#adb5bd', '#ffffff', `${ACC_COST} P`);

      // 파티클 그리기
      for (const p of particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        if (p.isHeart) heart(p.x, p.y, p.size);
        else circle(p.x, p.y, p.size);
      }
      ctx.globalAlpha = 1;

      // 악세사리 상점 팝업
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
          button(bx, by, 142, 74, `${acc.emoji} ${acc.name}`, () => equipAccessory(acc.id), bg, '#ffffff', sub);
        });

        button(90, 464, 180, 48, '닫기', () => { accShopOpen = false; }, '#adb5bd', '#ffffff');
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
      if (hatchAnim || accShopOpen || modalMsg) return;

      // 1. 이서 캐릭터 터치 시 귀여운 동작 2종 실행!
      if (Math.hypot(p.x - yiseo.x, p.y - yiseo.y) < 42) {
        triggerYiseoAction();
        return;
      }

      // 2. 농장 동물 터치 시 선택 + 귀여운 동작 2종 실행!
      for (let i = roamers.length - 1; i >= 0; i--) {
        const r = roamers[i];
        if (Math.hypot(p.x - r.x, p.y - r.y) < 34) {
          selectedUid = r.uid;
          triggerAnimalAction(r);
          return;
        }
      }
    }

    function back() {
      if (modalMsg) { modalMsg = ''; return true; }
      if (accShopOpen) { accShopOpen = false; return true; }
      if (hatchAnim) return true; // 부화 연출 중엔 백 버튼 무시
      returnToHub();
      return true;
    }

    function onEnter() {
      syncRoamers();
      hatchAnim = null;
      accShopOpen = false;
      modalMsg = '';
    }

    return {
      name: 'farm',
      get eggs() { return farmSave.eggs; },
      get animals() { return farmSave.animals; },
      get selectedUid() { return selectedUid; },
      get isHatching() { return !!hatchAnim; },
      get yiseoState() { return { x: yiseo.x, y: yiseo.y, action: yiseo.action, bubble: yiseo.bubble }; },
      triggerYiseoAction,
      triggerFirstAnimalAction() { return roamers[0] ? triggerAnimalAction(roamers[0]) : null; },
      addEgg,
      startHatchEgg,
      feedSelected,
      equipAccessory,
      finishHatchNow() { if (hatchAnim) hatchAnim.t = 2.5; },
      onEnter,
      render,
      onPointerDown,
      back,
      resetFarm() {
        farmSave.eggs = 1;
        farmSave.animals = [];
        farmSave.totalHatched = 0;
        selectedUid = null;
        hatchAnim = null;
        persist();
        syncRoamers();
      }
    };
  }

  root.createFarm = createFarm;
})(typeof window !== 'undefined' ? window : globalThis);
