// 숫자 모험 (수학 슈팅 & 덧셈·뺄셈 대모험 모듈)
(function (root) {
  'use strict';

  function createMathGame(common) {
    const { W, H, ctx, circle, ellipse, text, panel, button, returnToHub } = common;
    const { quizSpec, makeProblem } = window.MathQuiz;

    // 사운드 호환 래퍼 (함수/객체 모든 방식 완벽 안전 지원)
    const rawSfx = common.sfx || (() => {});
    const sfx = {
      shoot: () => (typeof rawSfx === 'function' ? rawSfx('shoot') : (rawSfx.shoot && rawSfx.shoot())),
      pop:   () => (typeof rawSfx === 'function' ? rawSfx('hit')   : (rawSfx.pop && rawSfx.pop())),
      hurt:  () => (typeof rawSfx === 'function' ? rawSfx('hit')   : (rawSfx.hurt && rawSfx.hurt())),
      item:  () => (typeof rawSfx === 'function' ? rawSfx('correct'): (rawSfx.item && rawSfx.item())),
      clear: () => (typeof rawSfx === 'function' ? rawSfx('win')   : (rawSfx.clear && rawSfx.clear())),
      good:  () => (typeof rawSfx === 'function' ? rawSfx('correct'): (rawSfx.good && rawSfx.good())),
      bad:   () => (typeof rawSfx === 'function' ? rawSfx('hit')   : (rawSfx.bad && rawSfx.bad())),
      click: () => (typeof rawSfx === 'function' ? rawSfx('click') : (rawSfx.click && rawSfx.click()))
    };

    // 그리기 도우미 (수학 슈팅 고유 시그니처 보장)
    function heart(x, y, s) {
      const t = y - s * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, t + s * 0.3);
      ctx.bezierCurveTo(x, t, x - s * 0.5, t, x - s * 0.5, t + s * 0.3);
      ctx.bezierCurveTo(x - s * 0.5, t + s * 0.6, x, t + s * 0.75, x, t + s);
      ctx.bezierCurveTo(x, t + s * 0.75, x + s * 0.5, t + s * 0.6, x + s * 0.5, t + s * 0.3);
      ctx.bezierCurveTo(x + s * 0.5, t, x, t, x, t + s * 0.3);
      ctx.fill();
    }

    function star(x, y, r, rot = 0) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 ? r * 0.45 : r, a = rot + (i * Math.PI) / 5 - Math.PI / 2;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
    }

    function rrect(x, y, w, h, r = 10) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const rnd = (a, b) => a + Math.random() * (b - a);
    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

    const SAVE = 'mathping_v1';
    const save = { level: 1, max: 1, halfReward: false, todayDate: common.getTodayStr(), todayFails: 0 };
    try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch (e) {}
    const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (e) {} };
    const isHalfReward = () => (level < (save.max || 1)) || !!save.halfReward;
    const getRewardPoints = () => (isHalfReward() ? 5 : 10);

    function checkDailyReset() {
      const today = common.getTodayStr();
      if (save.todayDate !== today) {
        save.todayDate = today;
        save.todayFails = 0;
        persist();
      }
    }
    checkDailyReset();

    function getRemainingDailyFails() {
      if (common.isTestMode && common.isTestMode()) return 3;
      checkDailyReset();
      return Math.max(0, 3 - (save.todayFails || 0));
    }

    // 메인 캐릭터 그리기 (나노 바나나 '마법 비행기에 탄 이서'!)
    function drawPlayer(x, y, t, blink) {
      if (blink) return;
      if (common.art && common.art.drawYiseoPlane) {
        common.art.drawYiseoPlane(ctx, x, y, 1.0, t, false);
      } else if (common.art && common.art.drawYiseo) {
        common.art.drawYiseo(ctx, x, y, 1.08, t, false);
      }
    }

    function drawEnemy(e) {
      if (common.art && common.art.drawEnemySprite && common.art.drawEnemySprite(ctx, e.x, e.y, e.r, e.t, e.flash > 0)) return;
      ctx.save(); ctx.translate(e.x, e.y);
      const r = e.r, wob = Math.sin(e.t * 6) * 1.5;
      ctx.fillStyle = e.flash > 0 ? '#ffffff' : e.color;
      circle(0, 0, r); circle(-r * 0.75, r * 0.25 + wob, r * 0.6); circle(r * 0.75, r * 0.25 - wob, r * 0.6); circle(0, -r * 0.6, r * 0.6);
      ctx.fillStyle = '#fff'; circle(-r * 0.35, -r * 0.05, r * 0.28); circle(r * 0.35, -r * 0.05, r * 0.28);
      ctx.fillStyle = '#3a2340'; circle(-r * 0.3, 0, r * 0.14); circle(r * 0.3, 0, r * 0.14);
      ctx.strokeStyle = '#3a2340'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.4); ctx.lineTo(-r * 0.15, -r * 0.25);
      ctx.moveTo(r * 0.6, -r * 0.4); ctx.lineTo(r * 0.15, -r * 0.25); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, r * 0.5, r * 0.18, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.restore();
    }

    function drawBoss(b) {
      if (common.art && common.art.drawBossSprite && common.art.drawBossSprite(ctx, b.x, b.y, b.r, b.t, b.flash > 0)) return;
      ctx.save(); ctx.translate(b.x, b.y);
      const r = b.r;
      ctx.fillStyle = b.flash > 0 ? '#fff' : '#7a5ba8';
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + b.t; circle(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.45, r * 0.5); }
      circle(0, 0, r * 0.8);
      ctx.fillStyle = '#ffd34d'; star(-r * 0.4, -r * 0.75, 9, 0); star(0, -r * 0.9, 11, 0); star(r * 0.4, -r * 0.75, 9, 0);
      ctx.fillStyle = '#fff'; circle(-14, -4, 10); circle(14, -4, 10);
      ctx.fillStyle = '#e0245e'; circle(-12, -2, 5); circle(12, -2, 5);
      ctx.strokeStyle = '#2a1530'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-26, -20); ctx.lineTo(-6, -12); ctx.moveTo(26, -20); ctx.lineTo(6, -12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, 18); ctx.lineTo(-6, 13); ctx.lineTo(0, 18); ctx.lineTo(6, 13); ctx.lineTo(12, 18); ctx.stroke();
      ctx.restore();
    }

    let state = 'title', time = 0;
    let level = save.level;
    let nextAssignedMode = null;
    let player, bullets, enemies, eBullets, items, particles;
    let kills, target, spawnT, fireT, boss, bossSpawned, power, lives, clearT;
    let quiz = null, drag = null;
    let failPrevLevel = 1, modalMsg = '';
    const bgStars = Array.from({ length: 36 }, () => ({ x: rnd(0, W), y: rnd(0, H), s: rnd(3, 8), v: rnd(20, 70), h: Math.random() < 0.4 }));

    const diff = () => Math.min(level, 60);
    const isBossLevel = (lv) => lv % 5 === 0;

    function burst(x, y, color, n = 10) {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, Math.PI * 2), s = rnd(40, 180);
        particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.4, 0.8), color, size: rnd(3, 7), heart: Math.random() < 0.5 });
      }
    }

    function handleHeartDepleted(fromQuiz) {
      checkDailyReset();
      if (!(common.isTestMode && common.isTestMode())) {
        save.todayFails = (save.todayFails || 0) + 1;
      }
      failPrevLevel = level;
      if (fromQuiz) {
        save.max = Math.max(save.max || 1, failPrevLevel);
        level = Math.max(1, level - 1);
        save.level = level;
        save.halfReward = true;
        persist();
        state = 'quizLevelDown';
      } else {
        state = 'over';
        drag = null;
      }
      persist();
    }

    function startLevel(lv) {
      checkDailyReset();
      if (getRemainingDailyFails() <= 0) {
        modalMsg = '오늘의 도전 기회(3회)를 모두 사용했어요!\n내일 다시 만나요 🌙';
        return;
      }
      level = lv; save.level = lv; save.max = Math.max(save.max, lv); persist();
      player = { x: W / 2, y: H - 90, r: 12, inv: 1.5 };
      bullets = []; enemies = []; eBullets = []; items = []; particles = [];
      kills = 0; target = 8 + Math.min(level, 30); spawnT = 0.8; fireT = 0;
      boss = null; bossSpawned = false; power = 0; lives = 3; clearT = 0;
      modalMsg = '';
      state = 'play';
    }

    function spawnEnemy() {
      const types = ['blob'];
      if (level >= 2) types.push('zig');
      if (level >= 3) types.push('shooter');
      if (level >= 6) types.push('fast');
      const type = types[rand(0, types.length - 1)];
      const sp = (55 + diff() * 2.2) * (type === 'fast' ? 1.7 : 1);
      const e = {
        type, x: rnd(30, W - 30), y: -30, r: type === 'fast' ? 13 : 17,
        hp: 1 + Math.floor(level / 8) + (type === 'shooter' ? 1 : 0),
        vy: sp, t: rnd(0, 6), flash: 0, shootT: rnd(1, 2.5),
        color: { blob: '#b9a3e3', zig: '#7fd0c2', shooter: '#f4a07a', fast: '#8fb0f0' }[type],
      };
      e.baseX = clamp(e.x, 70, W - 70);
      enemies.push(e);
    }

    function spawnBoss() {
      bossSpawned = true;
      boss = { x: W / 2, y: -70, r: 44, hp: 25 + level * 3, t: 0, shootT: 2, flash: 0 };
      boss.maxhp = boss.hp;
    }

    function hurt() {
      if (player.inv > 0) return;
      lives--; player.inv = 1.8; power = 0;
      burst(player.x, player.y, '#ff6fae', 16); sfx.hurt();
      if (navigator.vibrate) navigator.vibrate(120);
      if (lives <= 0) {
        handleHeartDepleted(false);
      }
    }

    function killEnemy(e) {
      kills++; burst(e.x, e.y, e.color, 10); sfx.pop();
      const r = Math.random();
      if (r < 0.06) items.push({ x: e.x, y: e.y, type: lives < 5 ? 'heart' : 'star', t: 0 });
      else if (r < 0.14) items.push({ x: e.x, y: e.y, type: 'star', t: 0 });
    }

    function updatePlay(dt) {
      const p = player;
      p.inv = Math.max(0, p.inv - dt);
      power = Math.max(0, power - dt);

      fireT -= dt;
      if (fireT <= 0) {
        fireT = 0.16;
        // 비행기 앞코(기수) 및 파워업 시 양쪽 날개에서 총알 발사!
        if (power > 0) {
          bullets.push({ x: p.x,      y: p.y - 44, vx: 0,   vy: -520, r: 6.5 });
          bullets.push({ x: p.x - 24, y: p.y - 16, vx: -65, vy: -500, r: 6 });
          bullets.push({ x: p.x + 24, y: p.y - 16, vx: 65,  vy: -500, r: 6 });
        } else {
          bullets.push({ x: p.x,      y: p.y - 44, vx: 0,   vy: -520, r: 6.5 });
        }
      }

      if (kills < target) {
        spawnT -= dt;
        if (spawnT <= 0) { spawnEnemy(); spawnT = Math.max(0.35, 1.1 - diff() * 0.012); }
      } else if (isBossLevel(level) && !bossSpawned) spawnBoss();

      for (const b of bullets) { b.x += b.vx * dt; b.y += b.vy * dt; }
      bullets = bullets.filter((b) => b.y > -20 && !b.dead);

      for (const e of enemies) {
        e.t += dt; e.y += e.vy * dt; e.flash -= dt;
        if (e.type === 'zig') e.x = e.baseX + Math.sin(e.t * 3) * 50;
        if (e.type === 'shooter' && e.y > 20 && e.y < H * 0.6) {
          e.shootT -= dt;
          if (e.shootT <= 0) {
            e.shootT = rnd(1.6, 2.8);
            const a = Math.atan2(p.y - e.y, p.x - e.x), s = 130 + diff() * 1.5;
            eBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 6 });
          }
        }
        for (const b of bullets) {
          if (!b.dead && dist2(b, e) < (b.r + e.r) ** 2) {
            b.dead = true; e.hp--; e.flash = 0.08;
            if (e.hp <= 0) { e.dead = true; killEnemy(e); break; }
          }
        }
        if (!e.dead && dist2(p, e) < (p.r + e.r * 0.8) ** 2) { e.dead = true; burst(e.x, e.y, e.color, 8); hurt(); }
      }
      enemies = enemies.filter((e) => !e.dead && e.y < H + 40);

      if (boss) {
        const b = boss;
        b.t += dt; b.flash -= dt;
        if (b.y < 120) b.y += 60 * dt;
        b.x = W / 2 + Math.sin(b.t * 0.9) * 110;
        b.shootT -= dt;
        if (b.shootT <= 0 && b.y >= 100) {
          b.shootT = Math.max(0.9, 2.1 - diff() * 0.015);
          const n = 5 + Math.min(4, Math.floor(level / 20));
          for (let i = 0; i < n; i++) {
            const a = Math.PI / 2 + (i - (n - 1) / 2) * 0.28;
            eBullets.push({ x: b.x, y: b.y + 20, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, r: 7 });
          }
        }
        for (const bl of bullets) {
          if (!bl.dead && dist2(bl, b) < (bl.r + b.r) ** 2) {
            bl.dead = true; b.hp--; b.flash = 0.05;
            if (b.hp <= 0) {
              for (let i = 0; i < 5; i++) burst(b.x + rnd(-30, 30), b.y + rnd(-30, 30), i % 2 ? '#ffd34d' : '#ff7fb6', 14);
              sfx.clear(); boss = null; eBullets = [];
              break;
            }
          }
        }
        if (boss && dist2(p, b) < (p.r + b.r * 0.8) ** 2) hurt();
      }

      for (const b of eBullets) {
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (dist2(b, p) < (b.r + p.r * 0.7) ** 2) { b.dead = true; hurt(); }
      }
      eBullets = eBullets.filter((b) => !b.dead && b.y < H + 20 && b.y > -20 && b.x > -20 && b.x < W + 20);

      for (const it of items) {
        it.t += dt; it.y += 90 * dt;
        if (dist2(it, p) < 30 ** 2) {
          it.dead = true; sfx.item();
          if (it.type === 'heart') lives = Math.min(5, lives + 1); else power = 8;
        }
      }
      items = items.filter((it) => !it.dead && it.y < H + 20);

      if (state === 'play' && kills >= target && (!isBossLevel(level) || (bossSpawned && !boss))) {
        for (const e of enemies) burst(e.x, e.y, e.color, 6);
        enemies = []; eBullets = [];
        if (!isBossLevel(level)) sfx.clear();
        state = 'clear'; clearT = 1.8; drag = null;
      }
    }

    function updateParticles(dt) {
      if (!particles) return;
      for (const pt of particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 120 * dt; pt.life -= dt; }
      particles = particles.filter((pt) => pt.life > 0);
    }

    function startQuiz() {
      level = save.level || 1;
      lives = 2;
      if (!particles) particles = [];
      const spec = quizSpec(level);
      quiz = {
        spec, idx: 0, prob: makeProblem(spec),
        wrong: new Set(), probWrongCount: 0,
        shake: 0, good: 0, msg: ''
      };
      state = 'quiz';
    }

    function answer(v) {
      if (quiz.good > 0 || state !== 'quiz') return;
      if (v === quiz.prob.ans) {
        const pts = getRewardPoints();
        sfx.good(); quiz.good = 0.85; quiz.msg = `정답이에요! +${pts} P ⭐`;
        burst(W / 2, 200, '#ffd34d', 18);
        // 오직 수학 문제 정답일 때만 포인트 지급! (레벨 다운 구간은 절반 +5 P)
        if (common.addPoints) common.addPoints(pts, W / 2, 180);
      } else {
        sfx.bad();
        quiz.wrong.add(v);
        quiz.shake = 0.4;
        quiz.probWrongCount = (quiz.probWrongCount || 0) + 1;
        if (quiz.probWrongCount >= 2) {
          lives--;
          burst(W / 2, 200, '#ff4f9a', 15);
          sfx.hurt();
          if (navigator.vibrate) navigator.vibrate(120);
          if (lives <= 0) {
            handleHeartDepleted(true);
            return;
          } else {
            quiz.msg = '2번 틀려서 하트가 1개 줄었어요! 💔';
          }
        } else {
          quiz.msg = '다시 생각해 볼까요? (2번 틀리면 하트 감소!) 🤔';
          if (navigator.vibrate) navigator.vibrate(80);
        }
      }
    }

    function updateQuiz(dt) {
      if (state !== 'quiz') return;
      quiz.shake = Math.max(0, quiz.shake - dt);
      if (quiz.good > 0) {
        quiz.good -= dt;
        if (quiz.good <= 0) {
          quiz.idx++;
          if (quiz.idx >= quiz.spec.count) {
            save.level = level + 1; save.max = Math.max(save.max || 1, level + 1);
            if (save.level >= save.max) save.halfReward = false;
            persist();
            level = save.level;
            // 레벨 클리어 시 다음 랜덤 게임 배정!
            nextAssignedMode = common.onModeCleared ? common.onModeCleared('math') : 'racing';
            state = 'quizDone'; sfx.clear();
          } else {
            quiz.prob = makeProblem(quiz.spec);
            quiz.wrong = new Set();
            quiz.probWrongCount = 0;
            quiz.msg = '';
          }
        }
      }
    }

    function drawBg(dt) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#5bb8ff'); g.addColorStop(0.55, '#a8e0ff'); g.addColorStop(1, '#e3f7ff');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (common.art) {
        common.art.drawCloud(ctx, ((time * 14) % (W + 80)) - 40, 100, 1.0, 0.85);
        common.art.drawCloud(ctx, ((time * 9 + 190) % (W + 80)) - 40, 230, 0.78, 0.75);
        common.art.drawButterfly(ctx, 42 + Math.sin(time * 1.4) * 14, 150, time, 0.8, 'purple');
        common.art.drawButterfly(ctx, W - 40 + Math.cos(time * 1.2) * 14, 190, time + 1, 0.8, 'warm');
      }
      for (const s of bgStars) {
        s.y += s.v * dt; if (s.y > H + 10) { s.y = -10; s.x = rnd(0, W); }
        ctx.fillStyle = s.h ? 'rgba(255,140,190,0.45)' : 'rgba(255,243,191,0.9)';
        if (s.h) heart(s.x, s.y, s.s * 1.6); else star(s.x, s.y, s.s, time);
      }
    }

    function drawHud() {
      for (let i = 0; i < lives; i++) { ctx.fillStyle = '#ff4f9a'; heart(22 + i * 24, 26, 20); }
      text(`Lv ${level}`, W / 2, 24, 22);
      const bw = 200, bx = (W - bw) / 2, by = 44;
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; rrect(bx, by, bw, 10, 5); ctx.fill();
      let ratio = Math.min(1, kills / target), col = '#ff7fb6';
      if (boss) { ratio = boss.hp / boss.maxhp; col = '#8a5cd6'; }
      ctx.fillStyle = col; rrect(bx, by, Math.max(10, bw * ratio), 10, 5); ctx.fill();
      if (boss) text('보스!', bx + bw + 24, by + 5, 14, '#fff', 'center', '#6a3cb6');
      if (power > 0) { ctx.fillStyle = '#ffd34d'; star(W - 70, 26, 10, time * 3); }
      button(W - 46, 8, 38, 34, 'II', () => { state = 'pause'; drag = null; }, { size: 16, color: '#b48cf0', stroke: '#6a3cb6' });
    }

    function drawGame() {
      for (const it of items) {
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; circle(it.x, it.y, 15);
        if (it.type === 'heart') { ctx.fillStyle = '#ff4f9a'; heart(it.x, it.y + 1, 18); }
        else { ctx.fillStyle = '#ffc61a'; star(it.x, it.y, 12, it.t * 3); }
      }
      for (const e of enemies) drawEnemy(e);
      if (boss) drawBoss(boss);
      ctx.fillStyle = '#ff5fa8';
      for (const b of bullets) heart(b.x, b.y, 13);
      for (const b of eBullets) {
        ctx.fillStyle = '#6a3cb6'; circle(b.x, b.y, b.r);
        ctx.fillStyle = '#c9a8ff'; circle(b.x - 1.5, b.y - 1.5, b.r * 0.45);
      }
      drawPlayer(player.x, player.y, time, player.inv > 0 && Math.floor(time * 15) % 2 === 0);
      for (const pt of particles) {
        ctx.globalAlpha = clamp(pt.life * 1.5, 0, 1); ctx.fillStyle = pt.color;
        if (pt.heart) heart(pt.x, pt.y, pt.size * 1.6); else star(pt.x, pt.y, pt.size, pt.life * 5);
      }
      ctx.globalAlpha = 1;
    }

    function drawTitle() {
      // 상단 홈 버튼 & 보유 포인트
      button(12, 12, 68, 36, '🏠 홈', returnToHub, { size: 15, color: '#9d7ad2', stroke: '#5e3894' });
      const pts = common.getPoints ? common.getPoints() : 0;
      ctx.fillStyle = 'rgba(255,243,191,0.95)';
      rrect(W - 108, 14, 96, 32, 12); ctx.fill();
      text(`⭐ ${pts} P`, W - 60, 30, 14, '#d9480f', 'center', null);

      text('숫자 모험', W / 2, 88, 48, '#fff', 'center', '#c2255c');
      text('덧셈·뺄셈 슈팅 대모험 🚀', W / 2, 138, 22, '#fff8b0', 'center', '#8a5cd6');
      drawPlayer(W / 2, 222 + Math.sin(time * 2.5) * 8, time, false);

      // 귀여운 동물 친구 응원단
      if (common.art && common.getPetProgress) {
        const pet = common.getPetProgress().current;
        common.art.drawPet(ctx, pet.id, 78, 250, 0.95, time, 'happy');
        common.art.drawPet(ctx, 'chick', 282, 252, 0.85, time + 1, 'normal');
      }

      const rem = getRemainingDailyFails();
      ctx.fillStyle = rem > 0 ? '#ff4f9a' : '#a99aad';
      heart(W / 2 - 80, 306, 18);
      text(`오늘 남은 도전 기회: ${rem} / 3회`, W / 2 + 10, 308, 16, rem > 0 ? '#fff' : '#e0d5e5', 'center', rem > 0 ? '#6a3cb6' : '#777');

      // 현재 레벨만 도전 가능 (레벨 선택 불가!)
      if (rem > 0) {
        button(50, 340, 260, 70, `▶ Lv.${level} 출발하기!`, () => startLevel(level), { size: 22, color: '#ff6fa8', stroke: '#c2255c' });
      } else {
        button(50, 340, 260, 70, '내일 만나요 🌙', () => {
          modalMsg = '오늘의 도전 기회(3회)를 모두 사용했어요!\n내일 다시 만나요 🌙';
        }, { color: '#b9aebf', stroke: '#8a7d90' });
      }

      // 안내 카드
      panel(432, 132, 316);
      text(`현재 도전 단계: Lv.${level} (고정)`, W / 2, 460, 16, '#7048e8', 'center', null);
      text('손가락으로 끌어서 슈팅을 클리어한 뒤', W / 2, 488, 13, '#555', 'center', null);
      text('수학 문제를 맞히면 ⭐ +10 포인트!', W / 2, 510, 14, '#d9480f', 'center', null);
      text('문제를 틀려 하트를 잃으면 레벨 다운 후 재도전!', W / 2, 536, 12, '#c2255c', 'center', null);

      if (modalMsg) {
        ctx.fillStyle = 'rgba(40,20,50,0.55)'; ctx.fillRect(0, 0, W, H);
        panel(200, 240);
        modalMsg.split('\n').forEach((line, i) => {
          text(line, W / 2, 260 + i * 32, i === 0 ? 22 : 18, i === 0 ? '#ff4f9a' : '#6a3cb6', 'center', '#fff');
        });
        button(90, 360, 180, 50, '확인', () => { modalMsg = ''; }, { size: 20 });
      }
    }

    function drawQuiz() {
      const q = quiz, pr = q.prob;
      const sx = q.shake > 0 ? Math.sin(q.shake * 60) * 8 : 0;
      for (let i = 0; i < lives; i++) { ctx.fillStyle = '#ff4f9a'; heart(24 + i * 26, 32, 22); }
      text(`Lv ${level}`, W / 2, 32, 22, '#fff', 'center', '#8a5cd6');
      text(`기회: ${getRemainingDailyFails()}/3`, W - 50, 32, 15, '#fff', 'center', '#8a5cd6');

      panel(70, 230);
      text(`Lv ${level} 수학 문제 (${q.idx + 1}/${q.spec.count})`, W / 2, 105, 20, '#fff', 'center', '#8a5cd6');
      if (isHalfReward()) {
        text('⚠️ 레벨 다운 복습 구간: 정답 시 코인 절반 (+5 P)', W / 2, 123, 10.5, '#d9480f', 'center', null, 700);
      }
      const n = q.spec.count, gap = Math.min(26, 280 / n);
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = i < q.idx ? '#ffc61a' : '#e6dcef';
        star(W / 2 - ((n - 1) * gap) / 2 + i * gap, 138, 10, 0);
      }
      const str = `${pr.a} ${pr.op} ${pr.b} = ?`;
      const size = str.length > 13 ? 38 : 48;
      ctx.save(); ctx.translate(sx, 0);
      text(str, W / 2, 205, size, '#ff4f9a', 'center', '#fff');
      ctx.restore();
      if (q.msg) text(q.msg, W / 2, 268, 16, q.good > 0 ? '#ff4f9a' : '#c2306a', 'center', '#fff');

      const colors = ['#ff7fb6', '#7fc8ff', '#ffb35c', '#8edc8a'];
      const strokes = ['#c2306a', '#2f78b8', '#c26a12', '#3d8f39'];
      pr.choices.forEach((v, i) => {
        const bx = 30 + (i % 2) * 155, by = 340 + Math.floor(i / 2) * 110;
        const correctShown = q.good > 0 && v === pr.ans;
        button(bx, by, 145, 90, String(v), () => answer(v), {
          size: 34, disabled: q.wrong.has(v) || (q.good > 0 && !correctShown),
          color: colors[i], stroke: strokes[i],
        });
      });

      // 하단 응원 동물 친구
      if (common.art && common.getPetProgress) {
        const pet = common.getPetProgress().current;
        common.art.drawPet(ctx, pet.id, W / 2, 595, 0.85, time, q.good > 0 ? 'happy' : 'normal');
      }
    }

    function drawQuizLevelDown() {
      drawPlayer(W / 2, 110 + Math.sin(time * 2) * 6, time, false);
      panel(160, 380);
      text('하트 소진! 레벨 다운 😢', W / 2, 205, 26, '#ff4f9a', 'center', '#fff');
      text('문제를 틀려 하트가 모두 소진되었어요.', W / 2, 245, 16, '#6a3cb6', 'center', '#fff');
      text(`레벨 1단계 하향: Lv ${failPrevLevel} ➔ Lv ${level}`, W / 2, 276, 20, '#ff4f9a', 'center', '#fff');
      text('⚠️ 레벨 다운 구간: 획득 코인 절반 (+5 P)', W / 2, 302, 12.5, '#d9480f', 'center', null, 700);
      const rem = getRemainingDailyFails();
      text(`오늘 남은 도전 기회: ${rem} / 3회`, W / 2, 330, 17, rem > 0 ? '#6a3cb6' : '#c2306a', 'center', '#fff');
      if (rem > 0) {
        button(60, 370, 240, 60, `Lv ${level} 다시 게임하기 ▶`, () => startLevel(level));
        button(60, 445, 240, 50, '🏠 홈으로', returnToHub, { color: '#b48cf0', stroke: '#6a3cb6', size: 19 });
      } else {
        text('오늘의 도전 기회(3회)를 모두 사용했어요!', W / 2, 365, 15, '#c2306a', 'center', '#fff');
        text('내일 다시 만나요 🌙', W / 2, 395, 22, '#ff4f9a', 'center', '#fff');
        button(60, 445, 240, 55, '🏠 홈으로', returnToHub, { color: '#b48cf0', stroke: '#6a3cb6', size: 20 });
      }
    }

    function render(dt) {
      time += dt;
      if (state === 'play') updatePlay(dt);
      if (state === 'clear') {
        clearT -= dt;
        if (clearT <= 0) {
          if (common.launchAssignedStudy) common.launchAssignedStudy();
          else startQuiz();
        }
      }
      if (state === 'quiz') updateQuiz(dt);
      if (state === 'play' || state === 'clear' || state === 'quiz') updateParticles(dt);

      drawBg(state === 'pause' || state === 'over' ? 0 : dt);

      if (state === 'title') {
        drawTitle();
      } else if (state === 'play' || state === 'clear' || state === 'pause' || state === 'over') {
        drawGame();
        if (state === 'play') drawHud();
        if (state === 'clear') {
          text(`레벨 ${level} 클리어!`, W / 2, H / 2 - 30, 40, '#fff8b0', 'center', '#ff4f9a');
          const sMeta = (common.getStudyMeta && common.getAssignedStudy) ? common.getStudyMeta(common.getAssignedStudy()) : { name: '수학 퀴즈' };
          text(`이제 ${sMeta.name}를 풀어요!`, W / 2, H / 2 + 20, 20, '#fff', 'center', '#8a5cd6');
        }
        if (state === 'pause') {
          ctx.fillStyle = 'rgba(80,40,100,0.35)'; ctx.fillRect(0, 0, W, H);
          panel(170, 300);
          text('잠깐 쉬어요', W / 2, 230, 36, '#ff4f9a', 'center', '#fff');
          button(70, 320, 220, 60, '계속하기', () => { state = 'play'; });
          button(70, 395, 220, 55, '🏠 홈으로', () => { state = 'title'; returnToHub(); }, { color: '#b48cf0', stroke: '#6a3cb6', size: 20 });
        }
        if (state === 'over') {
          const rem = getRemainingDailyFails();
          ctx.fillStyle = 'rgba(80,40,100,0.35)'; ctx.fillRect(0, 0, W, H);
          panel(170, 300);
          text('아쉬워요!', W / 2, 230, 36, '#ff4f9a', 'center', '#fff');
          text(`하트를 모두 잃었어요! (남은 기회: ${rem}/3)`, W / 2, 280, 15, rem > 0 ? '#6a3cb6' : '#c2306a', 'center', '#fff');
          if (rem > 0) {
            button(70, 330, 220, 55, `Lv ${level} 다시 도전`, () => startLevel(level));
            button(70, 395, 220, 50, '🏠 홈으로', () => { state = 'title'; returnToHub(); }, { color: '#b48cf0', stroke: '#6a3cb6', size: 20 });
          } else {
            text('오늘 3회를 모두 사용했어요!', W / 2, 335, 14, '#c2306a', 'center', '#fff');
            text('내일 다시 만나요 🌙', W / 2, 360, 20, '#ff4f9a', 'center', '#fff');
            button(70, 400, 220, 55, '🏠 홈으로', () => { state = 'title'; returnToHub(); }, { color: '#b48cf0', stroke: '#6a3cb6', size: 20 });
          }
        }
      } else if (state === 'quiz') {
        for (const pt of particles) { ctx.fillStyle = pt.color; star(pt.x, pt.y, pt.size, pt.life * 5); }
        drawQuiz();
      } else if (state === 'quizLevelDown') {
        for (const pt of particles) { ctx.fillStyle = pt.color; star(pt.x, pt.y, pt.size, pt.life * 5); }
        drawQuizLevelDown();
      } else if (state === 'quizDone') {
        drawPlayer(W / 2, 125 + Math.sin(time * 3) * 6, time, false);
        if (common.art && common.getPetProgress) {
          common.art.drawPet(ctx, common.getPetProgress().current.id, 84, 150, 0.9, time, 'happy');
          common.art.drawPet(ctx, 'bunny', 276, 150, 0.9, time + 0.5, 'happy');
        }
        panel(185, 325);
        text('미션 클리어! 🎉', W / 2, 238, 32, '#ff4f9a', 'center', '#fff');
        text('수학 문제를 모두 맞혔어요 💖', W / 2, 282, 17, '#7048e8', 'center', '#fff');
        const nextMeta = common.getModeMeta && nextAssignedMode ? common.getModeMeta(nextAssignedMode) : { icon: '🎲', name: '다음 게임' };
        text(`다음 랜덤 미션: ${nextMeta.icon} ${nextMeta.name}`, W / 2, 318, 16, '#d9480f', 'center', '#fff');
        button(48, 355, 264, 66, `🎲 ${nextMeta.name} 도전하기 ▶`, () => {
          state = 'title';
          if (common.goToAssignedMission) common.goToAssignedMission();
          else returnToHub();
        }, { size: 20, color: '#ff6fa8', stroke: '#c2255c' });
        button(80, 435, 200, 48, '🏠 메인 마을로', () => { state = 'title'; returnToHub(); }, { size: 16, color: '#b48cf0', stroke: '#6a3cb6' });
      }
    }

    function onPointerDown(p) {
      if (state === 'play') {
        drag = { x: p.x, y: p.y };
      }
    }

    function onPointerMove(p) {
      if (!drag || state !== 'play') return;
      player.x = clamp(player.x + (p.x - drag.x) * 1.3, 20, W - 20);
      player.y = clamp(player.y + (p.y - drag.y) * 1.3, 80, H - 30);
      drag.x = p.x; drag.y = p.y;
    }

    function onPointerUp() {
      drag = null;
    }

    function back() {
      if (modalMsg) { modalMsg = ''; return true; }
      if (state === 'play') { state = 'pause'; drag = null; return true; }
      if (state === 'pause') { state = 'play'; return true; }
      if (state === 'over' || state === 'quizLevelDown' || state === 'quizDone') { state = 'title'; returnToHub(); return true; }
      if (state === 'title') { returnToHub(); return true; }
      return false;
    }

    function onEnter() {
      level = save.level;
      state = 'title';
      modalMsg = '';
    }

    return {
      name: 'math',
      get state() { return state; },
      get level() { return level; },
      get lives() { return lives; },
      set lives(v) { lives = v; },
      get quiz() { return quiz; },
      get todayFails() { checkDailyReset(); return save.todayFails; },
      set todayFails(v) { save.todayFails = v; persist(); },
      get remainingDailyFails() { return getRemainingDailyFails(); },
      resetDaily() { save.todayFails = 0; save.todayDate = common.getTodayStr(); persist(); },
      onEnter,
      startLevel,
      startQuiz,
      answer,
      finishLevel() { kills = target; if (isBossLevel(level)) { bossSpawned = true; boss = null; } },
      render,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      back
    };
  }

  root.createMathGame = createMathGame;
})(typeof window !== 'undefined' ? window : globalThis);
