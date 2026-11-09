// 수학핑 슈팅 - 세로형 슈팅 + 덧셈/뺄셈 학습 게임
(() => {
  'use strict';
  const W = 360, H = 640;
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');
  const { quizSpec, makeProblem } = window.MathQuiz;
  let scale = 1;

  let lastW = 0, lastH = 0;
  function resize() {
    const w = innerWidth || document.documentElement.clientWidth || document.body.clientWidth || W;
    const h = innerHeight || document.documentElement.clientHeight || document.body.clientHeight || H;
    if (w <= 0 || h <= 0) return;
    lastW = w; lastH = h;
    const dpr = window.devicePixelRatio || 1;
    const s = Math.min(w / W, h / H);
    cv.style.width = Math.round(W * s) + 'px';
    cv.style.height = Math.round(H * s) + 'px';
    cv.width = Math.round(W * s * dpr);
    cv.height = Math.round(H * s * dpr);
    scale = (W * s * dpr) / W;
    console.log(`Canvas resized: ${cv.width}x${cv.height}, scale=${scale}`);
  }
  addEventListener('resize', resize);
  addEventListener('orientationchange', () => setTimeout(resize, 100));
  window.addEventListener('load', resize);
  resize();

  // ---------- 유틸 ----------
  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

  // ---------- 저장 ----------
  const SAVE = 'mathping_v1';
  function getTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  const save = { level: 1, max: 1, todayDate: getTodayStr(), todayFails: 0 };
  try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch (e) { /* ignore */ }
  const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (e) { /* ignore */ } };

  const MAX_DAILY_FAILS = 3;
  function checkDailyReset() {
    const today = getTodayStr();
    if (save.todayDate !== today) {
      save.todayDate = today;
      save.todayFails = 0;
      persist();
    }
  }
  checkDailyReset();

  function getRemainingDailyFails() {
    checkDailyReset();
    return Math.max(0, MAX_DAILY_FAILS - (save.todayFails || 0));
  }

  // ---------- 소리 ----------
  let actx = null;
  function unlockAudio() {
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      else if (actx.state === 'suspended') actx.resume();
    } catch (e) { /* ignore */ }
  }
  function beep(freq, dur = 0.08, type = 'square', vol = 0.04, delay = 0) {
    if (!actx) return;
    const t0 = actx.currentTime + delay;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(actx.destination);
    o.start(t0); o.stop(t0 + dur);
  }
  const sfx = {
    pop: () => beep(520, 0.07, 'triangle', 0.05),
    hurt: () => beep(150, 0.3, 'sawtooth', 0.07),
    item: () => { beep(660, 0.08, 'sine', 0.06); beep(990, 0.12, 'sine', 0.06, 0.08); },
    good: () => { beep(523, 0.1, 'sine', 0.08); beep(659, 0.1, 'sine', 0.08, 0.1); beep(784, 0.18, 'sine', 0.08, 0.2); },
    bad: () => beep(200, 0.25, 'triangle', 0.08),
    clear: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.15, 'triangle', 0.07, i * 0.12)),
  };

  // ---------- 그리기 도우미 ----------
  function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function ellipse(x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill(); }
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
    ctx.closePath(); ctx.fill();
  }
  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function text(str, x, y, size, color = '#fff', align = 'center', stroke = '#c2306a') {
    ctx.font = `bold ${size}px "Jua","Malgun Gothic",sans-serif`;
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    if (stroke) { ctx.lineWidth = Math.max(3, size / 6); ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(str, x, y); }
    ctx.fillStyle = color; ctx.fillText(str, x, y);
  }

  // 플레이어: 하트 요정 "핑" (오리지널 캐릭터)
  function drawPlayer(x, y, t, blink) {
    if (blink) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(1.3, 1.3);
    const f = Math.sin(t * 22) * 0.25;
    ctx.fillStyle = 'rgba(170,225,255,0.85)';
    ellipse(-19, 6, 13, 7, -0.6 + f); ellipse(19, 6, 13, 7, 0.6 - f);
    ctx.fillStyle = 'rgba(210,240,255,0.85)';
    ellipse(-15, 15, 8, 5, -0.2 - f); ellipse(15, 15, 8, 5, 0.2 + f);
    // 드레스
    ctx.fillStyle = '#ff8fc8';
    ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(8, 8); ctx.lineTo(14, 26); ctx.quadraticCurveTo(0, 30, -14, 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; heart(0, 17, 8);
    // 머리
    ctx.fillStyle = '#ff5fa8'; heart(-13, -16, 13); heart(13, -16, 13);
    ctx.fillStyle = '#ffe9f0'; circle(0, -3, 15);
    ctx.fillStyle = '#ff5fa8';
    ctx.beginPath(); ctx.arc(0, -4, 16, Math.PI * 1.02, Math.PI * 1.98); ctx.quadraticCurveTo(0, -10, -16, -5); ctx.fill();
    // 더듬이 하트
    ctx.strokeStyle = '#ff5fa8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -19); ctx.quadraticCurveTo(4, -26, 2, -30); ctx.stroke();
    ctx.fillStyle = '#ffd34d'; heart(2, -31, 9);
    // 눈
    ctx.fillStyle = '#4a2350'; ellipse(-6, -1, 3.6, 5); ellipse(6, -1, 3.6, 5);
    ctx.fillStyle = '#fff'; circle(-4.8, -3, 1.6); circle(7.2, -3, 1.6); circle(-7, 1.5, 0.8); circle(5, 1.5, 0.8);
    ctx.fillStyle = 'rgba(255,110,160,0.55)'; ellipse(-10.5, 5, 3.2, 2); ellipse(10.5, 5, 3.2, 2);
    ctx.strokeStyle = '#c2306a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 4, 2.6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.restore();
  }

  // 적: 심술 구름 몬스터
  function drawEnemy(e) {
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

  // ---------- 상태 ----------
  let state = 'title', time = 0;
  let level = save.level, selLevel = save.level;
  let player, bullets, enemies, eBullets, items, particles;
  let kills, target, spawnT, fireT, boss, bossSpawned, power, lives, clearT;
  let quiz = null;
  let buttons = [];
  const keys = {};
  let drag = null;
  const bgStars = Array.from({ length: 36 }, () => ({ x: rnd(0, W), y: rnd(0, H), s: rnd(3, 8), v: rnd(20, 70), h: Math.random() < 0.4 }));

  const diff = () => Math.min(level, 60);
  const isBossLevel = (lv) => lv % 5 === 0;

  let failPrevLevel = 1;
  let modalMsg = '';

  function handleHeartDepleted(fromQuiz) {
    checkDailyReset();
    save.todayFails = (save.todayFails || 0) + 1;
    failPrevLevel = level;
    if (fromQuiz) {
      level = Math.max(1, level - 1);
      save.level = level;
      selLevel = level;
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

  function burst(x, y, color, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), s = rnd(40, 180);
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.4, 0.8), color, size: rnd(3, 7), heart: Math.random() < 0.5 });
    }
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
    const kx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
    const ky = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
    p.x = clamp(p.x + kx * 260 * dt, 20, W - 20);
    p.y = clamp(p.y + ky * 260 * dt, 80, H - 30);
    p.inv = Math.max(0, p.inv - dt);
    power = Math.max(0, power - dt);

    // 자동 발사
    fireT -= dt;
    if (fireT <= 0) {
      fireT = 0.16;
      const shots = power > 0 ? [-1, 0, 1] : [0];
      for (const s of shots) bullets.push({ x: p.x + s * 10, y: p.y - 22, vx: s * 70, vy: -500, r: 6 });
    }

    // 적 생성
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

    // 클리어 판정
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
    const spec = quizSpec(level);
    quiz = {
      spec,
      idx: 0,
      prob: makeProblem(spec),
      wrong: new Set(),
      probWrongCount: 0,
      shake: 0,
      good: 0,
      msg: ''
    };
    state = 'quiz';
  }

  function answer(v) {
    if (quiz.good > 0 || state !== 'quiz') return;
    if (v === quiz.prob.ans) {
      sfx.good(); quiz.good = 0.8; quiz.msg = '정답이에요! 💖';
      burst(W / 2, 200, '#ffd34d', 18);
    } else {
      sfx.bad();
      quiz.wrong.add(v);
      quiz.shake = 0.4;
      quiz.probWrongCount = (quiz.probWrongCount || 0) + 1;

      // 1문제에 2번 틀리면 하트 1개씩 감소
      if (quiz.probWrongCount >= 2) {
        lives--;
        burst(W / 2, 200, '#ff4f9a', 15);
        sfx.hurt();
        if (navigator.vibrate) navigator.vibrate(120);
        if (lives <= 0) {
          // 하트 소진 -> 레벨 1단계 다운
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
          save.level = level + 1; save.max = Math.max(save.max, level + 1); persist();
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

  // ---------- 화면 그리기 ----------
  function button(x, y, w, h, label, cb, opt = {}) {
    const dis = !!opt.disabled;
    buttons.push({ x, y, w, h, cb, dis });
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; rrect(x, y + 5, w, h, 18); ctx.fill();
    ctx.fillStyle = dis ? '#d9d2dc' : opt.color || '#ff7fb6'; rrect(x, y, w, h, 18); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; rrect(x + 6, y + 5, w - 12, h * 0.35, 12); ctx.fill();
    text(label, x + w / 2, y + h / 2 + 1, opt.size || 24, '#fff', 'center', dis ? '#a99aad' : opt.stroke || '#c2306a');
  }

  function drawBg(dt) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#ffd3ea'); g.addColorStop(0.55, '#e6dcff'); g.addColorStop(1, '#c6e8ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const s of bgStars) {
      s.y += s.v * dt; if (s.y > H + 10) { s.y = -10; s.x = rnd(0, W); }
      ctx.fillStyle = s.h ? 'rgba(255,140,190,0.35)' : 'rgba(255,255,255,0.8)';
      if (s.h) heart(s.x, s.y, s.s * 1.6); else star(s.x, s.y, s.s, time);
    }
  }

  function drawHud() {
    for (let i = 0; i < lives; i++) { ctx.fillStyle = '#ff4f9a'; heart(22 + i * 24, 26, 20); }
    text(`Lv ${level}`, W / 2, 24, 22);
    // 진행 바
    const bw = 200, bx = (W - bw) / 2, by = 44;
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; rrect(bx, by, bw, 10, 5); ctx.fill();
    let ratio = Math.min(1, kills / target), col = '#ff7fb6';
    if (boss) { ratio = boss.hp / boss.maxhp; col = '#8a5cd6'; }
    ctx.fillStyle = col; rrect(bx, by, Math.max(10, bw * ratio), 10, 5); ctx.fill();
    if (boss) text('보스!', bx + bw + 24, by + 5, 14, '#fff', 'center', '#6a3cb6');
    if (power > 0) { ctx.fillStyle = '#ffd34d'; star(W - 70, 26, 10, time * 3); }
    // 일시정지 버튼
    button(W - 50, 8, 40, 36, 'II', () => { state = 'pause'; drag = null; }, { size: 18, color: '#b48cf0', stroke: '#6a3cb6' });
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
    for (const b of bullets) { heart(b.x, b.y, 13); }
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

  function panel(y, h) {
    ctx.fillStyle = 'rgba(255,255,255,0.88)'; rrect(20, y, W - 40, h, 26); ctx.fill();
    ctx.strokeStyle = '#ffb3d6'; ctx.lineWidth = 4; ctx.stroke();
  }

  function drawTitle() {
    text('수학핑', W / 2, 95, 58, '#fff');
    text('슈팅 대모험', W / 2, 150, 30, '#fff8b0', 'center', '#8a5cd6');
    drawPlayer(W / 2, 235 + Math.sin(time * 2) * 8, time, false);

    const rem = getRemainingDailyFails();
    ctx.fillStyle = rem > 0 ? '#ff4f9a' : '#a99aad';
    heart(W / 2 - 80, 305, 18);
    text(`오늘 남은 도전 기회: ${rem} / 3회`, W / 2 + 10, 307, 17, rem > 0 ? '#fff' : '#e0d5e5', 'center', rem > 0 ? '#6a3cb6' : '#777');

    if (rem > 0) {
      button(60, 335, 240, 65, `▶ 시작 (Lv ${selLevel})`, () => startLevel(selLevel));
    } else {
      button(60, 335, 240, 65, '내일 만나요 🌙', () => {
        modalMsg = '오늘의 도전 기회(3회)를 모두 사용했어요!\n내일 다시 만나요 🌙';
      }, { color: '#b9aebf', stroke: '#8a7d90' });
    }

    if (save.max > 1) {
      button(40, 415, 60, 48, '◀', () => { selLevel = Math.max(1, selLevel - (selLevel > 10 ? 10 : 1)); }, { color: '#b48cf0', stroke: '#6a3cb6' });
      text(`레벨 선택`, W / 2, 439, 20, '#fff', 'center', '#6a3cb6');
      button(260, 415, 60, 48, '▶', () => { selLevel = Math.min(save.max, selLevel + (selLevel >= 10 ? 10 : 1)); }, { color: '#b48cf0', stroke: '#6a3cb6' });
      text(`최고 기록: Lv ${save.max}`, W / 2, 480, 16, '#fff', 'center', '#6a3cb6');
    }

    text('손가락으로 끌어서 움직여요!', W / 2, 545, 17, '#fff', 'center', '#6a3cb6');
    text('1문제에 2번 틀리면 하트가 줄어요 (소진시 Lv다운)', W / 2, 572, 13, '#fff', 'center', '#8a5cd6');
    text('하루 하트 소진은 3회까지만 가능해요', W / 2, 595, 13, '#fff8b0', 'center', '#c2306a');

    if (modalMsg) {
      drawModal(modalMsg, () => { modalMsg = ''; });
    }
  }

  function drawModal(msg, onClose) {
    ctx.fillStyle = 'rgba(40,20,50,0.55)';
    ctx.fillRect(0, 0, W, H);
    panel(200, 240);
    const lines = msg.split('\n');
    lines.forEach((line, i) => {
      text(line, W / 2, 260 + i * 32, i === 0 ? 22 : 18, i === 0 ? '#ff4f9a' : '#6a3cb6', 'center', '#fff');
    });
    button(90, 360, 180, 50, '확인', onClose, { size: 20 });
  }

  function drawQuiz() {
    const q = quiz, pr = q.prob;
    const sx = q.shake > 0 ? Math.sin(q.shake * 60) * 8 : 0;

    // 상단 하트 HUD
    for (let i = 0; i < lives; i++) {
      ctx.fillStyle = '#ff4f9a';
      heart(24 + i * 26, 32, 22);
    }
    text(`Lv ${level}`, W / 2, 32, 22, '#fff', 'center', '#8a5cd6');
    text(`기회: ${getRemainingDailyFails()}/3`, W - 50, 32, 15, '#fff', 'center', '#8a5cd6');

    panel(70, 230);
    text(`Lv ${level} 수학 문제 (${q.idx + 1}/${q.spec.count})`, W / 2, 105, 20, '#fff', 'center', '#8a5cd6');

    // 진행 표시(별)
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

    if (q.msg) {
      text(q.msg, W / 2, 268, 16, q.good > 0 ? '#ff4f9a' : '#c2306a', 'center', '#fff');
    }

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
  }

  function drawQuizLevelDown() {
    drawPlayer(W / 2, 110 + Math.sin(time * 2) * 6, time, false);
    panel(160, 380);
    text('하트 소진! 레벨 다운 😢', W / 2, 205, 26, '#ff4f9a', 'center', '#fff');
    text('문제를 틀려 하트가 모두 소진되었어요.', W / 2, 245, 16, '#6a3cb6', 'center', '#fff');
    text(`레벨 1단계 하향: Lv ${failPrevLevel} ➔ Lv ${level}`, W / 2, 280, 20, '#ff4f9a', 'center', '#fff');

    const rem = getRemainingDailyFails();
    text(`오늘 남은 도전 기회: ${rem} / 3회`, W / 2, 320, 18, rem > 0 ? '#6a3cb6' : '#c2306a', 'center', '#fff');

    if (rem > 0) {
      button(60, 370, 240, 60, `Lv ${level} 다시 도전 ▶`, () => startLevel(level));
      button(60, 445, 240, 50, '처음 화면', () => { selLevel = level; state = 'title'; }, { color: '#b48cf0', stroke: '#6a3cb6', size: 19 });
    } else {
      text('오늘의 도전 기회(3회)를 모두 사용했어요!', W / 2, 365, 15, '#c2306a', 'center', '#fff');
      text('내일 다시 만나요 🌙', W / 2, 395, 22, '#ff4f9a', 'center', '#fff');
      button(60, 445, 240, 55, '처음 화면', () => { selLevel = level; state = 'title'; }, { color: '#b48cf0', stroke: '#6a3cb6', size: 20 });
    }
  }

  function drawOverlay(title, sub) {
    ctx.fillStyle = 'rgba(80,40,100,0.35)'; ctx.fillRect(0, 0, W, H);
    panel(170, 300);
    text(title, W / 2, 230, 36, '#ff4f9a', 'center', '#fff');
    if (sub) text(sub, W / 2, 280, 18, '#8a5cd6', 'center', '#fff');
  }

  // ---------- 메인 루프 ----------
  let last = performance.now();
  let frameCount = 0;
  function frame(now) {
    frameCount++;
    if (frameCount % 60 === 1) {
      console.log(`Frame ${frameCount}, state=${state}, cv=${cv.width}x${cv.height}`);
    }
    if (cv.width === 0 || (innerWidth && (innerWidth !== lastW || innerHeight !== lastH))) {
      resize();
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now; time += dt;

    if (state === 'play') updatePlay(dt);
    if (state === 'clear') { clearT -= dt; if (clearT <= 0) startQuiz(); }
    if (state === 'quiz') updateQuiz(dt);
    if (state === 'play' || state === 'clear' || state === 'quiz') updateParticles(dt);

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    buttons = [];
    drawBg(state === 'pause' || state === 'over' ? 0 : dt);

    if (state === 'title') drawTitle();
    else if (state === 'play' || state === 'clear' || state === 'pause' || state === 'over') {
      drawGame();
      if (state === 'play') drawHud();
      if (state === 'clear') {
        text(`레벨 ${level} 클리어!`, W / 2, H / 2 - 30, 40, '#fff8b0', 'center', '#ff4f9a');
        const sp = quizSpec(level);
        text(`이제 수학 문제 ${sp.count}개를 풀어요!`, W / 2, H / 2 + 20, 20, '#fff', 'center', '#8a5cd6');
      }
      if (state === 'pause') {
        drawOverlay('잠깐 쉬어요', `Lv ${level}`);
        button(70, 320, 220, 60, '계속하기', () => { state = 'play'; });
        button(70, 395, 220, 55, '처음 화면', () => { selLevel = level; state = 'title'; }, { color: '#b48cf0', stroke: '#6a3cb6', size: 20 });
      }
      if (state === 'over') {
        const rem = getRemainingDailyFails();
        drawOverlay('아쉬워요!', '하트를 모두 잃었어요!');
        text(`오늘 남은 기회: ${rem} / 3회`, W / 2, 290, 16, rem > 0 ? '#6a3cb6' : '#c2306a', 'center', '#fff');
        if (rem > 0) {
          button(70, 330, 220, 55, '다시 도전', () => startLevel(level));
          button(70, 395, 220, 50, '처음 화면', () => { selLevel = level; state = 'title'; }, { color: '#b48cf0', stroke: '#6a3cb6', size: 20 });
        } else {
          text('오늘 3회를 모두 사용했어요!', W / 2, 335, 14, '#c2306a', 'center', '#fff');
          text('내일 다시 만나요 🌙', W / 2, 360, 20, '#ff4f9a', 'center', '#fff');
          button(70, 400, 220, 55, '처음 화면', () => { selLevel = level; state = 'title'; }, { color: '#b48cf0', stroke: '#6a3cb6', size: 20 });
        }
      }
    } else if (state === 'quiz') {
      for (const pt of particles) { ctx.fillStyle = pt.color; star(pt.x, pt.y, pt.size, pt.life * 5); }
      drawQuiz();
    } else if (state === 'quizLevelDown') {
      for (const pt of particles) { ctx.fillStyle = pt.color; star(pt.x, pt.y, pt.size, pt.life * 5); }
      drawQuizLevelDown();
    } else if (state === 'quizDone') {
      drawPlayer(W / 2, 130 + Math.sin(time * 3) * 6, time, false);
      panel(190, 280);
      text('모두 맞혔어요!', W / 2, 250, 36, '#ff4f9a', 'center', '#fff');
      text('정말 잘했어요 💖', W / 2, 300, 22, '#8a5cd6', 'center', '#fff');
      button(60, 360, 240, 70, `다음 레벨 ${level + 1} ▶`, () => startLevel(level + 1));
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- 입력 ----------
  function toLogical(e) {
    const r = cv.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  }
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    unlockAudio();
    const p = toLogical(e);
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        if (!b.dis) b.cb();
        return;
      }
    }
    if (state === 'play') { drag = { id: e.pointerId, x: p.x, y: p.y }; cv.setPointerCapture(e.pointerId); }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId || state !== 'play') return;
    const p = toLogical(e);
    player.x = clamp(player.x + (p.x - drag.x) * 1.3, 20, W - 20);
    player.y = clamp(player.y + (p.y - drag.y) * 1.3, 80, H - 30);
    drag.x = p.x; drag.y = p.y;
  });
  const endDrag = (e) => { if (drag && drag.id === e.pointerId) drag = null; };
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);
  addEventListener('keydown', (e) => { keys[e.key] = true; });
  addEventListener('keyup', (e) => { keys[e.key] = false; });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'play') state = 'pause';
    last = performance.now();
  });

  // 테스트용 훅
  window.__mathping = {
    get state() { return state; }, get level() { return level; }, get quiz() { return quiz; },
    get lives() { return lives; }, set lives(v) { lives = v; },
    get todayFails() { checkDailyReset(); return save.todayFails; },
    set todayFails(v) { save.todayFails = v; persist(); },
    get remainingDailyFails() { return getRemainingDailyFails(); },
    resetDaily() { save.todayFails = 0; save.todayDate = getTodayStr(); persist(); },
    startLevel, startQuiz, answer,
    // 안드로이드 앱 래퍼용
    pause() { if (state === 'play') { state = 'pause'; drag = null; } },
    back() {
      if (modalMsg) { modalMsg = ''; return true; }
      if (state === 'play') { state = 'pause'; drag = null; return true; }
      if (state === 'pause') { state = 'play'; return true; }
      if (state === 'over' || state === 'quizLevelDown') { selLevel = level; state = 'title'; return true; }
      return false; // 타이틀/퀴즈 등: 앱 종료 허용(퀴즈를 다 풀기 전엔 다음 레벨이 저장되지 않음)
    },
    finishLevel() { kills = target; if (isBossLevel(level)) { bossSpawned = true; boss = null; } },
  };
})();
