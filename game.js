// 영어핑 레이싱 (English Racing) - 세로형 영단어 먹기 레이싱 게임
(() => {
  'use strict';

  const W = 360, H = 640;
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');
  const { makeRacingProblem, racingLevelTarget } = window.EnglishWords;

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

  // ---------- 저장 & 일일 제한 ----------
  const SAVE = 'english_racing_v1';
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
    turn: () => beep(440, 0.04, 'sine', 0.03),
    good: () => { beep(523, 0.09, 'triangle', 0.08); beep(659, 0.09, 'triangle', 0.08, 0.09); beep(784, 0.16, 'triangle', 0.09, 0.18); },
    hurt: () => { beep(160, 0.25, 'sawtooth', 0.09); beep(110, 0.35, 'sawtooth', 0.09, 0.05); },
    bad: () => beep(240, 0.2, 'square', 0.06),
    levelClear: () => [523, 659, 784, 1047, 1318].forEach((f, i) => beep(f, 0.14, 'triangle', 0.08, i * 0.11)),
    boost: () => { beep(350, 0.15, 'sine', 0.05); beep(700, 0.25, 'sine', 0.06, 0.08); }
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
    if (stroke) {
      ctx.lineWidth = Math.max(3, size / 6);
      ctx.strokeStyle = stroke;
      ctx.lineJoin = 'round';
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  // ---------- 3개 레인 정보 ----------
  const ROAD_LEFT = 35;
  const ROAD_RIGHT = 325;
  const ROAD_WIDTH = ROAD_RIGHT - ROAD_LEFT; // 290
  const LANE_X = [85, 180, 275]; // 0: 왼쪽, 1: 가운데, 2: 오른쪽

  // 귀여운 핑 캐릭터 레이싱 카트 그리기
  function drawKart(x, y, t, inv, steer) {
    if (inv && Math.floor(t * 16) % 2 === 0) return;
    ctx.save();
    ctx.translate(x, y);

    // 카트 배기 연기 (하트 파티클 느낌)
    const exhaustWob = Math.sin(t * 20) * 3;
    ctx.fillStyle = 'rgba(255,160,210,0.6)';
    heart(-14, 25 + exhaustWob, 7);
    heart(14, 25 - exhaustWob, 7);

    // 바퀴 4개 (검정/진회색)
    ctx.fillStyle = '#2d2235';
    rrect(-24, -16, 9, 16, 4); ctx.fill(); // 앞왼쪽
    rrect(15, -16, 9, 16, 4); ctx.fill();  // 앞오른쪽
    rrect(-25, 10, 10, 18, 4); ctx.fill(); // 뒤왼쪽
    rrect(15, 10, 10, 18, 4); ctx.fill();  // 뒤오른쪽

    // 휠캡 (노랑)
    ctx.fillStyle = '#ffd34d';
    circle(-20, -8, 2.5); circle(20, -8, 2.5);
    circle(-20, 19, 2.5); circle(20, 19, 2.5);

    // 카트 본체 (핑크빛 오픈 스포츠카)
    const tilt = steer * 0.15;
    ctx.rotate(tilt);

    // 카트 메인 바디
    ctx.fillStyle = '#ff6dae';
    rrect(-20, -22, 40, 46, 14); ctx.fill();
    ctx.fillStyle = '#ff8fc8';
    rrect(-16, -18, 32, 38, 10); ctx.fill();

    // 헤드라이트 (앞쪽)
    ctx.fillStyle = '#fff9a6';
    circle(-12, -20, 4); circle(12, -20, 4);

    // 앞유리창
    ctx.fillStyle = 'rgba(180,230,255,0.85)';
    rrect(-14, -12, 28, 12, 5); ctx.fill();

    // 운전석 핸들
    ctx.strokeStyle = '#6a3cb6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.stroke();

    // 탑승한 핑 캐릭터 (하츄핑 스타일 요정)
    // 날개
    ctx.fillStyle = 'rgba(210,240,255,0.85)';
    ellipse(-15, 8, 8, 4, -0.4);
    ellipse(15, 8, 8, 4, 0.4);

    // 얼굴
    ctx.fillStyle = '#ffe9f0';
    circle(0, 3, 11);

    // 핑크 헤어 양쪽 하트
    ctx.fillStyle = '#ff5fa8';
    heart(-9, -6, 9);
    heart(9, -6, 9);

    // 앞머리
    ctx.beginPath();
    ctx.arc(0, 2, 11, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();

    // 머리 위 더듬이 노란 하트
    ctx.strokeStyle = '#ff5fa8';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(1, -14); ctx.stroke();
    ctx.fillStyle = '#ffd34d';
    heart(1, -15, 6);

    // 눈망울
    ctx.fillStyle = '#4a2350';
    ellipse(-4, 3, 2.5, 3.5);
    ellipse(4, 3, 2.5, 3.5);
    ctx.fillStyle = '#fff';
    circle(-3.2, 2, 1.2); circle(4.8, 2, 1.2);
    // 볼터치
    ctx.fillStyle = 'rgba(255,110,160,0.6)';
    ellipse(-7, 6, 2.2, 1.4); ellipse(7, 6, 2.2, 1.4);

    ctx.restore();
  }

  // 떨어지는 단어 블록 그리기
  function drawWordItem(item, y, highlight) {
    const x = LANE_X[item.lane];
    const w = 84, h = 42;
    ctx.save();
    ctx.translate(x, y);

    // 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    rrect(-w / 2, -h / 2 + 4, w, h, 14); ctx.fill();

    // 젤리 캡슐 바디
    const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    if (highlight) {
      grad.addColorStop(0, '#fff4b8');
      grad.addColorStop(1, '#ffc83b');
    } else {
      const colors = [
        ['#ff94c7', '#ff65a5'],
        ['#7fd0ff', '#4aa8ff'],
        ['#a5f396', '#6ad854']
      ];
      const c = colors[item.lane % 3];
      grad.addColorStop(0, c[0]);
      grad.addColorStop(1, c[1]);
    }
    ctx.fillStyle = grad;
    rrect(-w / 2, -h / 2, w, h, 14); ctx.fill();

    // 테두리
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 상단 광택
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    rrect(-w / 2 + 4, -h / 2 + 3, w - 8, h * 0.35, 8); ctx.fill();

    // 단어 텍스트
    const tLen = item.text.length;
    const fSize = tLen > 6 ? 15 : tLen > 4 ? 17 : 20;
    text(item.text, 0, 1, fSize, '#ffffff', 'center', '#442255');

    ctx.restore();
  }

  // ---------- 게임 상태 ----------
  let state = 'title';
  let time = 0;
  let level = save.level;
  let selLevel = save.level;
  let failPrevLevel = 1;
  let modalMsg = '';

  let lives = 3;
  let score = 0;
  let combo = 0;
  let roadOffset = 0;
  let roadSpeed = 260; // 픽셀/초

  // 플레이어 카트
  let kart = {
    lane: 1,      // 0, 1, 2
    x: LANE_X[1],
    targetX: LANE_X[1],
    y: H - 120,
    inv: 0,
    steer: 0,     // 회전각 (-1 ~ +1)
    boost: 0
  };

  // 문제 및 떨어지는 아이템들
  let currentProblem = null;
  let activeWave = null; // { y: -50, items: [...], hit: false }
  let clearedCount = 0;
  let targetCount = 5;
  let spawnDelay = 0;
  let feedbackMsg = '';
  let feedbackTimer = 0;
  let particles = [];
  let buttons = [];
  let shakeTime = 0;

  // 배경 데코레이션 (가로수, 꽃)
  const roadDecos = Array.from({ length: 12 }, (_, i) => ({
    y: (i / 12) * H,
    side: i % 2 === 0 ? 'left' : 'right',
    type: i % 3 === 0 ? 'tree' : 'flower'
  }));

  function burst(x, y, color, n = 14) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), s = rnd(60, 200);
      particles.push({
        x, y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30,
        life: rnd(0.4, 0.8),
        color,
        size: rnd(3, 7),
        heart: Math.random() < 0.5
      });
    }
  }

  function handleHeartDepleted() {
    checkDailyReset();
    save.todayFails = (save.todayFails || 0) + 1;
    failPrevLevel = level;
    level = Math.max(1, level - 1);
    save.level = level;
    selLevel = level;
    persist();
    state = 'levelDown';
    sfx.hurt();
  }

  function startLevel(lv) {
    checkDailyReset();
    if (getRemainingDailyFails() <= 0) {
      modalMsg = '오늘의 도전 기회(3회)를 모두 사용했어요!\n내일 다시 만나요 🌙';
      return;
    }
    level = lv;
    save.level = lv;
    save.max = Math.max(save.max, lv);
    persist();

    lives = 3;
    score = 0;
    combo = 0;
    clearedCount = 0;
    targetCount = racingLevelTarget(level);
    roadSpeed = 220 + Math.min(level, 40) * 3; // 레벨별 속도 점진적 상승

    kart = {
      lane: 1,
      x: LANE_X[1],
      targetX: LANE_X[1],
      y: H - 120,
      inv: 1.2,
      steer: 0,
      boost: 0
    };

    activeWave = null;
    spawnDelay = 0.8;
    feedbackMsg = '';
    feedbackTimer = 0;
    particles = [];
    modalMsg = '';
    state = 'play';

    spawnNewWordProblem();
  }

  function spawnNewWordProblem() {
    currentProblem = makeRacingProblem(level);
    activeWave = {
      y: -40,
      items: currentProblem.items,
      hit: false
    };
  }

  // 플레이어 차선 이동
  function moveLane(dir) {
    if (state !== 'play') return;
    const nextLane = clamp(kart.lane + dir, 0, 2);
    if (nextLane !== kart.lane) {
      kart.lane = nextLane;
      kart.targetX = LANE_X[kart.lane];
      kart.steer = dir * 1.2;
      sfx.turn();
    }
  }

  function setLaneDirect(laneIdx) {
    if (state !== 'play') return;
    const nextLane = clamp(laneIdx, 0, 2);
    if (nextLane !== kart.lane) {
      const diff = nextLane - kart.lane;
      kart.lane = nextLane;
      kart.targetX = LANE_X[kart.lane];
      kart.steer = diff > 0 ? 1 : -1;
      sfx.turn();
    }
  }

  // ---------- 게임 업데이트 루프 ----------
  function updatePlay(dt) {
    // 도로 스크롤
    const curSpeed = roadSpeed * (kart.boost > 0 ? 1.5 : 1);
    roadOffset = (roadOffset + curSpeed * dt) % 80;

    for (const d of roadDecos) {
      d.y += curSpeed * dt;
      if (d.y > H + 40) d.y -= H + 80;
    }

    // 카트 보간 이동 (부드러운 좌우 핸들링)
    kart.x += (kart.targetX - kart.x) * 16 * dt;
    kart.steer += (0 - kart.steer) * 10 * dt;
    kart.inv = Math.max(0, kart.inv - dt);
    kart.boost = Math.max(0, kart.boost - dt);
    shakeTime = Math.max(0, shakeTime - dt);
    feedbackTimer = Math.max(0, feedbackTimer - dt);

    // 떨어지는 단어 파동 처리
    if (activeWave) {
      activeWave.y += curSpeed * dt;

      // 충돌 판정 (카트와 높이가 맞닿는 순간)
      const hitY = kart.y;
      if (!activeWave.hit && Math.abs(activeWave.y - hitY) < 32) {
        // 플레이어의 현재 레인에 해당하는 단어 아이템 확인
        const itemAtLane = activeWave.items[kart.lane];
        if (itemAtLane) {
          activeWave.hit = true;
          if (itemAtLane.isCorrect) {
            // 정답 단어를 먹음!
            combo++;
            clearedCount++;
            score += 100 + combo * 20;
            kart.boost = 0.8;
            feedbackMsg = `Great! +${itemAtLane.text} 💖`;
            feedbackTimer = 1.2;
            burst(kart.x, kart.y - 15, '#ffd34d', 20);
            sfx.good();

            // 목표 달성 체크
            if (clearedCount >= targetCount) {
              state = 'levelClear';
              sfx.levelClear();
              save.level = level + 1;
              save.max = Math.max(save.max, level + 1);
              persist();
              return;
            }
          } else {
            // 오답 단어를 먹음!
            combo = 0;
            lives--;
            kart.inv = 1.8;
            shakeTime = 0.4;
            feedbackMsg = `Oops! 오답이에요 💔`;
            feedbackTimer = 1.2;
            burst(kart.x, kart.y, '#ff4f9a', 15);
            sfx.hurt();
            if (navigator.vibrate) navigator.vibrate(120);

            if (lives <= 0) {
              handleHeartDepleted();
              return;
            }
          }
        }
      }

      // 화면 아래로 지나갔을 때
      if (activeWave.y > H - 85) {
        if (!activeWave.hit) {
          // 정답을 못 먹고 그냥 지나침
          feedbackMsg = `놓쳤어요! 다시 도전 🤔`;
          feedbackTimer = 1.0;
          sfx.bad();
        }
        activeWave = null;
        spawnDelay = 0.6;
      }
    } else {
      spawnDelay -= dt;
      if (spawnDelay <= 0) {
        spawnNewWordProblem();
      }
    }
  }

  function updateParticles(dt) {
    for (const pt of particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 80 * dt;
      pt.life -= dt;
    }
    particles = particles.filter((p) => p.life > 0);
  }

  // ---------- 렌더링 ----------
  function button(x, y, w, h, label, cb, opt = {}) {
    const dis = !!opt.disabled;
    buttons.push({ x, y, w, h, cb, dis });
    ctx.fillStyle = 'rgba(0,0,0,0.14)'; rrect(x, y + 5, w, h, 18); ctx.fill();
    ctx.fillStyle = dis ? '#d9d2dc' : opt.color || '#ff7fb6'; rrect(x, y, w, h, 18); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; rrect(x + 6, y + 5, w - 12, h * 0.35, 12); ctx.fill();
    text(label, x + w / 2, y + h / 2 + 1, opt.size || 22, '#fff', 'center', dis ? '#a99aad' : opt.stroke || '#c2306a');
  }

  function panel(y, h) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; rrect(20, y, W - 40, h, 26); ctx.fill();
    ctx.strokeStyle = '#ffb3d6'; ctx.lineWidth = 4; ctx.stroke();
  }

  // 도로 배경 그리기 (질주감 있는 3레인 트랙)
  function drawTrack() {
    // 바깥 잔디밭
    ctx.fillStyle = '#9fe37d';
    ctx.fillRect(0, 0, W, H);

    // 잔디 데코 (꽃, 나무)
    for (const d of roadDecos) {
      const dx = d.side === 'left' ? 16 : W - 16;
      if (d.type === 'tree') {
        ctx.fillStyle = '#6ab84d';
        circle(dx, d.y, 10);
        ctx.fillStyle = '#8ce067';
        circle(dx, d.y - 2, 7);
      } else {
        ctx.fillStyle = '#ff7fb6';
        heart(dx, d.y, 10);
      }
    }

    // 도로 본체 (다크 퍼플 아스팔트)
    ctx.fillStyle = '#4c3957';
    ctx.fillRect(ROAD_LEFT, 0, ROAD_WIDTH, H);

    // 가드레일 (도로 양옆 빨강/하양 연석)
    const curbH = 20;
    const numCurbs = Math.ceil(H / curbH) + 2;
    for (let i = 0; i < numCurbs; i++) {
      const cy = (i * curbH + roadOffset) % H;
      ctx.fillStyle = i % 2 === 0 ? '#ff5277' : '#ffffff';
      ctx.fillRect(ROAD_LEFT - 6, cy, 6, curbH);
      ctx.fillRect(ROAD_RIGHT, cy, 6, curbH);
    }

    // 차선 점선 (레인 0|1 사이: 132.5, 레인 1|2 사이: 227.5)
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 4;
    ctx.setLineDash([25, 20]);
    ctx.lineDashOffset = -roadOffset;

    ctx.beginPath();
    ctx.moveTo(132.5, 0); ctx.lineTo(132.5, H);
    ctx.moveTo(227.5, 0); ctx.lineTo(227.5, H);
    ctx.stroke();
    ctx.setLineDash([]); // 대시 리셋
  }

  // 상단 레이싱 HUD
  function drawHud() {
    // 하트 목숨
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < lives ? '#ff4f9a' : '#d0c3d4';
      heart(24 + i * 26, 26, 22);
    }

    text(`Lv ${level}`, W / 2, 24, 22, '#fff', 'center', '#6a3cb6');

    // 남은 일일 기회
    const rem = getRemainingDailyFails();
    text(`도전:${rem}/3`, W - 68, 24, 15, rem > 0 ? '#fff' : '#ffb6cb', 'center', '#6a3cb6');

    // 일시정지 버튼
    button(W - 40, 8, 34, 32, 'II', () => { state = 'pause'; }, { size: 16, color: '#b48cf0', stroke: '#6a3cb6' });

    // 레벨 진행 프로그레스 바 (맞춘 단어 수)
    const bw = 240, bx = (W - bw) / 2, by = 44;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    rrect(bx, by, bw, 10, 5); ctx.fill();

    const ratio = Math.min(1, clearedCount / targetCount);
    ctx.fillStyle = '#ff7fb6';
    rrect(bx, by, Math.max(10, bw * ratio), 10, 5); ctx.fill();

    text(`단어 ${clearedCount}/${targetCount}`, W / 2, by + 5, 12, '#ffffff', 'center', '#6a3cb6');
  }

  // 하단 미션 대시보드 (핵심 요구사항: 영어단어나 한글 단어 하단 표기)
  function drawMissionDashboard() {
    const p = currentProblem;
    if (!p) return;

    const dashY = H - 76;
    const dashH = 70;

    // 대시보드 배경 패널
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    rrect(15, dashY, W - 30, dashH, 18);
    ctx.fill();
    ctx.strokeStyle = '#ff7fb6';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // 상단 라벨
    const isKoToEn = p.mode === 'ko_to_en';
    const subGuide = isKoToEn ? '🎯 위에서 영어 단어를 찾아 먹으세요!' : '🎯 위에서 한글 뜻을 찾아 먹으세요!';
    text(subGuide, W / 2, dashY + 16, 13, '#6a3cb6', 'center', null);

    // 하단 중앙의 큼직한 목표 단어 표시!
    const targetStr = `[ ${p.promptText} ]`;
    text(targetStr, W / 2, dashY + 44, 28, '#ff358b', 'center', '#fff');

    // 피드백 메시지 (정답/오답 팝업)
    if (feedbackTimer > 0) {
      const isGreat = feedbackMsg.includes('Great');
      text(feedbackMsg, W / 2, H - 96, 20, isGreat ? '#ffd34d' : '#ff4f9a', 'center', '#442255');
    }
  }

  // 타이틀 화면
  function drawTitle() {
    drawTrack();
    ctx.fillStyle = 'rgba(40,15,50,0.3)';
    ctx.fillRect(0, 0, W, H);

    text('영어핑', W / 2, 85, 56, '#fff');
    text('단어 레이싱 대모험 🏁', W / 2, 142, 28, '#fff8b0', 'center', '#8a5cd6');

    drawKart(W / 2, 230 + Math.sin(time * 3) * 6, time, false, 0);

    const rem = getRemainingDailyFails();
    ctx.fillStyle = rem > 0 ? '#ff4f9a' : '#a99aad';
    heart(W / 2 - 80, 305, 18);
    text(`오늘 남은 도전 기회: ${rem} / 3회`, W / 2 + 10, 307, 17, rem > 0 ? '#fff' : '#e0d5e5', 'center', rem > 0 ? '#6a3cb6' : '#777');

    if (rem > 0) {
      button(60, 335, 240, 65, `▶ 레이싱 시작 (Lv ${selLevel})`, () => startLevel(selLevel));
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

    text('화면을 터치해서 차선을 바꿔요!', W / 2, 540, 16, '#fff', 'center', '#6a3cb6');
    text('하단 단어의 정답을 찾아 먹으면 점수 UP!', W / 2, 566, 14, '#fff', 'center', '#8a5cd6');
    text('틀리면 하트 감소, 소진 시 레벨 다운 (1일 3회)', W / 2, 590, 13, '#fff8b0', 'center', '#c2306a');

    if (modalMsg) {
      drawModal(modalMsg, () => { modalMsg = ''; });
    }
  }

  function drawModal(msg, onClose) {
    ctx.fillStyle = 'rgba(40,20,50,0.6)';
    ctx.fillRect(0, 0, W, H);
    panel(200, 240);
    const lines = msg.split('\n');
    lines.forEach((line, i) => {
      text(line, W / 2, 260 + i * 32, i === 0 ? 22 : 18, i === 0 ? '#ff4f9a' : '#6a3cb6', 'center', '#fff');
    });
    button(90, 360, 180, 50, '확인', onClose, { size: 20 });
  }

  // 레벨 클리어 화면
  function drawLevelClear() {
    drawTrack();
    ctx.fillStyle = 'rgba(30,10,40,0.45)';
    ctx.fillRect(0, 0, W, H);

    drawKart(W / 2, 120 + Math.sin(time * 3) * 6, time, false, 0);
    panel(175, 330);

    text('🏁 레벨 클리어! 🏁', W / 2, 220, 32, '#ff4f9a', 'center', '#fff');
    text(`Lv ${level} 단어들을 모두 완주했어요!`, W / 2, 265, 18, '#6a3cb6', 'center', '#fff');
    text(`점수: ${score}점  (최고 콤보: ${combo})`, W / 2, 305, 17, '#ff8fc8', 'center', '#fff');

    button(60, 360, 240, 65, `다음 레벨 ${level + 1} ▶`, () => startLevel(level + 1));
    button(60, 440, 240, 48, '처음 화면', () => { selLevel = level; state = 'title'; }, { color: '#b48cf0', stroke: '#6a3cb6', size: 18 });
  }

  // 레벨 다운 화면 (하트 소진)
  function drawLevelDown() {
    drawTrack();
    ctx.fillStyle = 'rgba(40,10,30,0.55)';
    ctx.fillRect(0, 0, W, H);

    drawKart(W / 2, 105 + Math.sin(time * 2) * 5, time, false, 0);
    panel(160, 380);

    text('하트 소진! 레벨 다운 😢', W / 2, 205, 26, '#ff4f9a', 'center', '#fff');
    text('단어를 잘못 먹어 하트가 모두 떨어졌어요.', W / 2, 245, 15, '#6a3cb6', 'center', '#fff');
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

  // 일시정지 화면
  function drawPause() {
    ctx.fillStyle = 'rgba(30,10,40,0.5)';
    ctx.fillRect(0, 0, W, H);
    panel(190, 270);
    text('잠깐 쉬어요 ⏸️', W / 2, 240, 32, '#ff4f9a', 'center', '#fff');
    text(`Lv ${level} 달리는 중`, W / 2, 285, 18, '#6a3cb6', 'center', '#fff');
    button(70, 330, 220, 55, '계속 달리기 ▶', () => { state = 'play'; });
    button(70, 395, 220, 48, '처음 화면', () => { selLevel = level; state = 'title'; }, { color: '#b48cf0', stroke: '#6a3cb6', size: 18 });
  }

  // ---------- 메인 루프 ----------
  let last = performance.now();
  let frameCount = 0;

  function frame(now) {
    frameCount++;
    if (cv.width === 0 || (innerWidth && (innerWidth !== lastW || innerHeight !== lastH))) {
      resize();
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;

    if (state === 'play') {
      updatePlay(dt);
    }
    updateParticles(dt);

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    buttons = [];

    // 흔들림 효과
    if (shakeTime > 0) {
      const sx = (Math.random() - 0.5) * 8;
      const sy = (Math.random() - 0.5) * 8;
      ctx.translate(sx, sy);
    }

    if (state === 'title') {
      drawTitle();
    } else if (state === 'play' || state === 'pause') {
      drawTrack();

      // 떨어지는 단어들 그리기
      if (activeWave) {
        for (const it of activeWave.items) {
          drawWordItem(it, activeWave.y, it.isCorrect && activeWave.hit);
        }
      }

      // 파티클
      for (const pt of particles) {
        ctx.fillStyle = pt.color;
        if (pt.heart) heart(pt.x, pt.y, pt.size * 1.6);
        else star(pt.x, pt.y, pt.size, pt.life * 5);
      }

      // 플레이어 카트
      drawKart(kart.x, kart.y, time, kart.inv > 0, kart.steer);

      // HUD & 하단 미션 대시보드
      drawHud();
      drawMissionDashboard();

      if (state === 'pause') drawPause();
    } else if (state === 'levelClear') {
      drawLevelClear();
    } else if (state === 'levelDown') {
      drawLevelDown();
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- 입력 처리 ----------
  function toLogical(e) {
    const r = cv.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * W,
      y: ((e.clientY - r.top) / r.height) * H
    };
  }

  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    unlockAudio();
    const p = toLogical(e);

    // 버튼 클릭 처리
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        if (!b.dis) b.cb();
        return;
      }
    }

    // 플레이 중 터치 조작: 터치한 위치의 레인으로 이동!
    if (state === 'play') {
      if (p.x < 135) setLaneDirect(0);
      else if (p.x > 225) setLaneDirect(2);
      else setLaneDirect(1);
    }
  });

  // 터치 스와이프 지원
  let dragStartX = 0;
  cv.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches[0]) {
      dragStartX = e.touches[0].clientX;
    }
  }, { passive: true });

  cv.addEventListener('touchmove', (e) => {
    if (state !== 'play' || !e.touches || !e.touches[0]) return;
    const diffX = e.touches[0].clientX - dragStartX;
    if (Math.abs(diffX) > 28) {
      if (diffX > 0) moveLane(1);
      else moveLane(-1);
      dragStartX = e.touches[0].clientX;
    }
  }, { passive: true });

  addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLane(-1);
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveLane(1);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'play') state = 'pause';
    last = performance.now();
  });

  // 테스트 및 외부 래퍼용 API
  window.__englishRacing = {
    get state() { return state; },
    get level() { return level; },
    get lives() { return lives; },
    set lives(v) { lives = v; },
    get kart() { return kart; },
    get currentProblem() { return currentProblem; },
    get activeWave() { return activeWave; },
    get todayFails() { checkDailyReset(); return save.todayFails; },
    set todayFails(v) { save.todayFails = v; persist(); },
    get remainingDailyFails() { return getRemainingDailyFails(); },
    resetDaily() { save.todayFails = 0; save.todayDate = getTodayStr(); persist(); },
    startLevel,
    setLaneDirect,
    moveLane,
    // 충돌 시뮬레이션용
    triggerHit(laneIdx) {
      if (activeWave) {
        kart.lane = laneIdx;
        kart.x = LANE_X[laneIdx];
        activeWave.y = kart.y;
      }
    },
    // 안드로이드 하드웨어 백버튼 지원
    back() {
      if (modalMsg) { modalMsg = ''; return true; }
      if (state === 'play') { state = 'pause'; return true; }
      if (state === 'pause') { state = 'play'; return true; }
      if (state === 'levelClear' || state === 'levelDown') { selLevel = level; state = 'title'; return true; }
      return false;
    }
  };
})();
