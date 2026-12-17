// 이서의 대모험 - 랜덤 순환 미션 & 포인트 & 동물 친구 통합 허브 (v2.1.0)
(() => {
  'use strict';

  const W = 360, H = 640;
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');
  const Art = window.CuteArt;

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
  }
  addEventListener('resize', resize);
  addEventListener('orientationchange', () => setTimeout(resize, 100));
  window.addEventListener('load', resize);
  resize();

  // ---------- 날짜 & 통합 저장소 (랜덤 순환 + 포인트) ----------
  function getTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  const MODES = ['math', 'racing', 'hanja'];
  const MODE_META = {
    math:   { icon: '🚀', name: '숫자 모험', title: '숫자 모험 (수학 슈팅)', desc: '비행기 슈팅 + 덧셈·뺄셈 퀴즈', color: '#ff6fa8', stroke: '#c2255c' },
    racing: { icon: '🏎️', name: '영어 레이싱', title: '영어 레이싱 (단어 경주)', desc: '꽃길 레이싱 + 영단어 맞추기', color: '#845ef7', stroke: '#5f3dc4' },
    hanja:  { icon: '📜', name: '한자 모험', title: '한자 모험 (숲속 보물찾기)', desc: '과일 잡기 게임 + 8급·7급 한자', color: '#20c997', stroke: '#099268' }
  };

  const HUB_SAVE_KEY = 'hatchuping_hub_v2';
  const hubSave = {
    assignedMode: null,
    lastMode: null,
    points: 0,
    todayDate: getTodayStr(),
    todayPoints: 0,
    totalSolved: 0,
    clearedMissions: 0
  };
  try {
    Object.assign(hubSave, JSON.parse(localStorage.getItem(HUB_SAVE_KEY) || '{}'));
  } catch (e) {}

  function persistHub() {
    try { localStorage.setItem(HUB_SAVE_KEY, JSON.stringify(hubSave)); } catch (e) {}
  }

  function checkHubDaily() {
    const today = getTodayStr();
    if (hubSave.todayDate !== today) {
      hubSave.todayDate = today;
      hubSave.todayPoints = 0;
      persistHub();
    }
  }
  checkHubDaily();

  function pickRandomMode(excludeMode) {
    const candidates = MODES.filter(m => m !== excludeMode);
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  // 최초 실행 시 랜덤으로 첫 미션 배정 (클리어 전까지 변경 불가!)
  if (!hubSave.assignedMode || !MODES.includes(hubSave.assignedMode)) {
    hubSave.assignedMode = pickRandomMode(null);
    persistHub();
  }

  // 플로팅 포인트 텍스트 & 새 친구 해금 배너
  const floatingTexts = [];
  let petUnlockBanner = null; // { pet, timer }

  function addPoints(amount, x = W / 2, y = 160) {
    if (!amount || amount <= 0) return;
    checkHubDaily();
    const prevUnlockedCount = Art ? Art.getPetProgress(hubSave.points).unlocked.length : 1;
    hubSave.points += amount;
    hubSave.todayPoints += amount;
    hubSave.totalSolved += 1;
    persistHub();

    floatingTexts.push({
      text: `+${amount} P ⭐`,
      x, y,
      vy: -55,
      life: 1.3,
      maxLife: 1.3
    });

    if (Art) {
      const nextProg = Art.getPetProgress(hubSave.points);
      if (nextProg.unlocked.length > prevUnlockedCount) {
        petUnlockBanner = { pet: nextProg.current, timer: 3.5 };
        sfx('win');
      }
    }
  }

  // 현재 배정된 게임의 레벨을 클리어했을 때만 다음 랜덤 게임으로 교체!
  function onModeCleared(clearedMode) {
    hubSave.lastMode = clearedMode;
    hubSave.clearedMissions = (hubSave.clearedMissions || 0) + 1;
    hubSave.assignedMode = pickRandomMode(clearedMode);
    persistHub();
    return hubSave.assignedMode;
  }

  // ---------- 공통 드로잉 유틸리티 ----------
  const circle = (x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  const ellipse = (x, y, rx, ry, rot = 0) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  };

  const heart = (x, y, s) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.2);
    ctx.bezierCurveTo(-s * 0.75, -s * 0.85, -s * 1.35, s * 0.15, 0, s * 0.95);
    ctx.bezierCurveTo(s * 1.35, s * 0.15, s * 0.75, -s * 0.85, 0, -s * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  const star = (x, y, r1, r2, p = 5) => {
    ctx.beginPath();
    for (let i = 0; i < p * 2; i++) {
      const r = i % 2 === 0 ? r1 : r2;
      const a = (i * Math.PI) / p - Math.PI / 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };

  const rrect = (x, y, w, h, r = 10) => {
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    ctx.fill();
  };

  const text = (str, x, y, sz = 16, col = '#333', align = 'center', strokeCol = null, weight = 700) => {
    ctx.save();
    ctx.font = `${weight} ${sz}px "NanumSquareRound", "Jua", "Malgun Gothic", "Noto Sans KR", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    if (strokeCol) {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = Math.max(3, sz / 5.5);
      ctx.lineJoin = 'round';
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = col;
    ctx.fillText(str, x, y);
    ctx.restore();
  };

  // 입체감 있는 파스텔 젤리 버튼
  const buttons = [];
  function button(x, y, w, h, label, onClick, bgOrOpt = '#ff6fa8', fg = '#fff', subText = '') {
    let bg = bgOrOpt;
    let strokeCol = 'rgba(255,255,255,0.8)';
    let textStroke = null;
    let fontSize = 19;
    let isDisabled = false;

    if (typeof bgOrOpt === 'object' && bgOrOpt !== null) {
      isDisabled = !!bgOrOpt.disabled;
      bg = isDisabled ? '#d9d2dc' : (bgOrOpt.color || '#ff7fb6');
      strokeCol = isDisabled ? '#b5a8bd' : (bgOrOpt.stroke || 'rgba(255,255,255,0.85)');
      textStroke = isDisabled ? '#998ca1' : (bgOrOpt.stroke || null);
      fontSize = bgOrOpt.size || 20;
    }

    buttons.push({ x, y, w, h, onClick, disabled: isDisabled });

    ctx.save();
    // 부드러운 드롭 섀도우
    ctx.fillStyle = 'rgba(74, 35, 80, 0.16)';
    rrect(x, y + 5, w, h, 18);

    // 메인 젤리 바디
    ctx.fillStyle = bg;
    rrect(x, y, w, h, 18);

    // 상단 광택 하이라이트 (젤리 느낌)
    if (!isDisabled) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      rrect(x + 8, y + 4, w - 16, Math.max(8, h * 0.34), 10);
    }

    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 18);
    else ctx.rect(x, y, w, h);
    ctx.stroke();

    if (subText) {
      text(label, x + w / 2, y + h / 2 - 10, fontSize, fg, 'center', textStroke, 800);
      text(subText, x + w / 2, y + h / 2 + 13, 12, fg, 'center', null, 600);
    } else {
      text(label, x + w / 2, y + h / 2 + 1, fontSize, fg, 'center', textStroke, 800);
    }
    ctx.restore();
  }

  function panel(y, h, w = 316) {
    const x = (W - w) / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(90, 45, 110, 0.12)';
    rrect(x + 2, y + 6, w, h, 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    rrect(x, y, w, h, 22);
    ctx.strokeStyle = '#ffc9e0';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // ---------- 공통 사운드 시스템 ----------
  let actx = null;
  function ensureAudio() {
    try {
      if (!actx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) actx = new AC();
      }
      if (actx && actx.state === 'suspended') actx.resume();
    } catch (e) {}
  }

  function sfx(name) {
    if (!actx) return;
    try {
      const t = actx.currentTime;
      const osc = actx.createOscillator();
      const g = actx.createGain();
      osc.connect(g);
      g.connect(actx.destination);

      if (name === 'click') {
        osc.frequency.setValueAtTime(620, t);
        osc.frequency.exponentialRampToValueAtTime(880, t + 0.05);
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        osc.start(t); osc.stop(t + 0.06);
      } else if (name === 'start') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(360, t);
        osc.frequency.exponentialRampToValueAtTime(720, t + 0.15);
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
        osc.start(t); osc.stop(t + 0.2);
      } else if (name === 'shoot') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(820, t);
        osc.frequency.exponentialRampToValueAtTime(320, t + 0.07);
        g.gain.setValueAtTime(0.1, t);
        g.gain.exponentialRampToValueAtTime(0.005, t + 0.07);
        osc.start(t); osc.stop(t + 0.07);
      } else if (name === 'hit') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, t);
        osc.frequency.exponentialRampToValueAtTime(65, t + 0.15);
        g.gain.setValueAtTime(0.2, t);
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
        osc.start(t); osc.stop(t + 0.15);
      } else if (name === 'correct') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, t);
        osc.frequency.setValueAtTime(659.25, t + 0.07);
        osc.frequency.setValueAtTime(783.99, t + 0.14);
        osc.frequency.setValueAtTime(1046.50, t + 0.21);
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.36);
        osc.start(t); osc.stop(t + 0.36);
      } else if (name === 'win') {
        [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
          const o = actx.createOscillator();
          const gn = actx.createGain();
          o.type = 'triangle';
          o.frequency.value = f;
          o.connect(gn);
          gn.connect(actx.destination);
          gn.gain.setValueAtTime(0.16, t + i * 0.08);
          gn.gain.exponentialRampToValueAtTime(0.01, t + i * 0.08 + 0.24);
          o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.24);
        });
      } else if (name === 'over') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(260, t);
        osc.frequency.exponentialRampToValueAtTime(80, t + 0.45);
        g.gain.setValueAtTime(0.22, t);
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.45);
        osc.start(t); osc.stop(t + 0.45);
      }
    } catch (e) {}
  }

  sfx.shoot = () => sfx('shoot');
  sfx.pop   = () => sfx('hit');
  sfx.hurt  = () => sfx('hit');
  sfx.item  = () => sfx('correct');
  sfx.clear = () => sfx('win');
  sfx.good  = () => sfx('correct');
  sfx.bad   = () => sfx('hit');
  sfx.click = () => sfx('click');

  // ---------- 게임 인스턴스 및 라우팅 ----------
  let currentMode = 'hub'; // 'hub', 'math', 'racing', 'hanja'
  let activeGame = null;

  function returnToHub() {
    currentMode = 'hub';
    activeGame = null;
  }

  const common = {
    W, H, cv, ctx, sfx, circle, ellipse, heart, star, rrect, text, panel, button,
    art: Art,
    getTodayStr,
    returnToHub,
    // 포인트 & 랜덤 순환 API
    addPoints,
    getPoints: () => hubSave.points,
    getTodayPoints: () => { checkHubDaily(); return hubSave.todayPoints; },
    getAssignedMode: () => hubSave.assignedMode,
    getModeMeta: (m) => MODE_META[m],
    getPetProgress: () => Art ? Art.getPetProgress(hubSave.points) : { current: { id: 'bunny', name: '아기 토끼', title: '새싹 탐험가' }, next: null, unlocked: [] },
    onModeCleared,
    goToAssignedMission: () => {
      setMode(hubSave.assignedMode);
    }
  };

  const mathGame = window.createMathGame ? window.createMathGame(common) : null;
  const racingGame = window.createRacingGame ? window.createRacingGame(common) : null;
  const hanjaGame = window.createHanjaGame ? window.createHanjaGame(common) : null;

  function getGameByMode(mode) {
    if (mode === 'math') return mathGame;
    if (mode === 'racing') return racingGame;
    if (mode === 'hanja') return hanjaGame;
    return null;
  }

  // 배정된 게임만 진입 허용 (임의 변경 차단!)
  function setMode(mode, force = false) {
    ensureAudio();
    sfx('click');
    if (mode === 'hub') {
      returnToHub();
      return true;
    }
    if (!force && mode !== hubSave.assignedMode) {
      // 배정되지 않은 게임은 진입 불가!
      return false;
    }
    const targetGame = getGameByMode(mode);
    if (targetGame) {
      currentMode = mode;
      activeGame = targetGame;
      if (targetGame.onEnter) targetGame.onEnter();
      return true;
    }
    return false;
  }

  // ---------- 허브 화면 탐험가 이서 캐릭터 드로잉 ----------
  function drawHubMascot(cx, cy, t) {
    ctx.save();
    ctx.translate(cx, cy);
    const floatY = Math.sin(t * 3.2) * 5;
    ctx.translate(0, floatY);

    // 후광 반짝임
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    circle(0, 0, 44 + Math.sin(t * 4) * 3);

    // 반짝이는 날개
    const wingFlap = Math.sin(t * 16) * 0.22;
    ctx.fillStyle = 'rgba(210, 240, 255, 0.9)';
    ellipse(-28, 2, 20, 10, -0.5 + wingFlap);
    ellipse(28, 2, 20, 10, 0.5 - wingFlap);
    ctx.fillStyle = 'rgba(255, 205, 235, 0.8)';
    ellipse(-23, 13, 12, 7, -0.2 - wingFlap);
    ellipse(23, 13, 12, 7, 0.2 + wingFlap);

    // 핑크 드레스
    ctx.fillStyle = '#ff8fc8';
    ctx.beginPath();
    ctx.moveTo(-12, 10); ctx.lineTo(12, 10); ctx.lineTo(18, 35);
    ctx.quadraticCurveTo(0, 41, -18, 35);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    heart(0, 21, 9.5);

    // 풍성한 핑크 양갈래 머리
    ctx.fillStyle = '#ff5fa8';
    heart(-18, -19, 17);
    heart(18, -19, 17);

    // 뽀송한 얼굴
    ctx.fillStyle = '#ffeef4';
    circle(0, -4, 19.5);

    // 앞머리
    ctx.fillStyle = '#ff5fa8';
    ctx.beginPath();
    ctx.arc(0, -5, 20.5, Math.PI * 1.02, Math.PI * 1.98);
    ctx.quadraticCurveTo(0, -12, -19.5, -7);
    ctx.fill();

    // 황금 하트 안테나
    ctx.strokeStyle = '#ff5fa8'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(5, -33, 2, -39); ctx.stroke();
    ctx.fillStyle = '#ffd43b';
    heart(2, -41, 10);

    // 반짝이는 눈
    ctx.fillStyle = '#4a2350';
    ellipse(-7.5, -2, 4.5, 6.2);
    ellipse(7.5, -2, 4.5, 6.2);
    ctx.fillStyle = '#ffffff';
    circle(-6.2, -4.5, 2.2);
    circle(8.8, -4.5, 2.2);
    circle(-9.0, 1.0, 1.1);
    circle(6.0, 1.0, 1.1);

    // 볼터치
    ctx.fillStyle = 'rgba(255, 110, 160, 0.58)';
    ellipse(-13.5, 5.5, 4.2, 2.4);
    ellipse(13.5, 5.5, 4.2, 2.4);

    // 방긋 웃는 입
    ctx.strokeStyle = '#c2306a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 5, 3.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

    ctx.restore();
  }

  // ---------- 허브 화면 렌더링 (동화 마을 + 포인트 도감 + 랜덤 미션 1개 잠금) ----------
  let hubTime = 0;
  function renderHub(dt) {
    hubTime += dt;
    checkHubDaily();

    // 파스텔 하늘 그라데이션
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#dff4ff');
    grad.addColorStop(0.45, '#fff0f7');
    grad.addColorStop(1, '#e6fcf5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 무지개 & 떠다니는 구름
    if (Art) {
      Art.drawRainbow(ctx, W / 2, 250, 195, 0.28);
      Art.drawCloud(ctx, ((hubTime * 12) % (W + 80)) - 40, 95, 0.95, 0.85);
      Art.drawCloud(ctx, ((hubTime * 8 + 210) % (W + 80)) - 40, 140, 0.75, 0.8);
    }

    // 하단 연두빛 언덕 + 꽃밭
    ctx.fillStyle = '#b2f2bb';
    ctx.beginPath();
    ctx.ellipse(W / 2, H + 40, 260, 140, 0, 0, Math.PI * 2);
    ctx.fill();
    if (Art) {
      Art.drawFlower(ctx, 42, H - 36, 7, '#ff9ec4', '#ffe066');
      Art.drawFlower(ctx, 318, H - 42, 7, '#b197fc', '#ffe066');
      Art.drawFlower(ctx, 180, H - 18, 6, '#ffd43b', '#ff8787');
    }

    // 1. 상단 포인트 & 칭호 대시보드 카드
    const petProg = common.getPetProgress();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    rrect(16, 14, W - 32, 76, 18);
    ctx.strokeStyle = '#ffc9e0';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 왼쪽: 타이틀 & 현재 칭호
    text('이서의 대모험 ✨', 30, 34, 17, '#d63384', 'left', null, 800);
    text(`🏅 ${petProg.current.title} (${petProg.current.name})`, 30, 54, 12, '#7048e8', 'left', null, 700);

    // 오른쪽: 포인트 배지
    ctx.fillStyle = '#fff3bf';
    rrect(W - 122, 22, 94, 34, 12);
    ctx.strokeStyle = '#fcc419';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(`⭐ ${hubSave.points} P`, W - 75, 39, 15, '#d9480f', 'center', null, 800);

    // 다음 동물 친구 해금 게이지 바
    const barX = 30, barY = 70, barW = W - 60, barH = 10;
    ctx.fillStyle = '#f1f3f5';
    rrect(barX, barY, barW, barH, 5);
    if (petProg.next) {
      const prevReq = petProg.current.reqPoints;
      const ratio = Math.min(1, (hubSave.points - prevReq) / Math.max(1, petProg.next.reqPoints - prevReq));
      ctx.fillStyle = '#ff6fa8';
      rrect(barX, barY, Math.max(8, barW * ratio), barH, 5);
      text(`다음 친구 [${petProg.next.name}] 까지 ${petProg.next.reqPoints - hubSave.points}P`, W / 2, 75, 9.5, '#5f3dc4', 'center', null, 700);
    } else {
      ctx.fillStyle = '#ffd43b';
      rrect(barX, barY, barW, barH, 5);
      text('🎉 모든 동물 친구를 다 모았어요!', W / 2, 75, 9.5, '#d9480f', 'center', null, 800);
    }

    // 2. 중앙 마스코트 + 해금된 귀여운 동물 친구들 무대!
    drawHubMascot(W / 2, 162, hubTime);
    if (Art) {
      const unlocked = petProg.unlocked;
      const spots = [
        { x: 64,  y: 192 },
        { x: 296, y: 192 },
        { x: 112, y: 205 },
        { x: 248, y: 205 },
        { x: 180, y: 222 }
      ];
      unlocked.forEach((p, idx) => {
        const sp = spots[idx % spots.length];
        Art.drawPet(ctx, p.id, sp.x, sp.y, 0.9, hubTime + idx * 0.7, 'happy');
      });
      // 반짝이 별빛
      Art.sparkle(ctx, 118, 125, 7, '#ffe066', 0.6 + Math.sin(hubTime * 4) * 0.4);
      Art.sparkle(ctx, 245, 130, 6, '#ff9ec4', 0.6 + Math.cos(hubTime * 3.5) * 0.4);
    }

    // 3. 오늘의 랜덤 미션 메인 카드 (클리어 전까지 다른 게임 선택 불가!)
    const mode = hubSave.assignedMode;
    const meta = MODE_META[mode];
    const assignedGame = getGameByMode(mode);
    const curLvl = assignedGame ? assignedGame.level : 1;
    const lvlBadge = mode === 'hanja' ? `Lv.${curLvl} (${curLvl <= 20 ? '8급' : '7급'})` : `Lv.${curLvl}`;

    panel(248, 204, 326);
    // 상단 미션 리본 배지
    ctx.fillStyle = '#fff0f6';
    rrect(75, 236, 210, 26, 13);
    ctx.strokeStyle = '#ff85c0';
    ctx.lineWidth = 2;
    ctx.stroke();
    text('🎲 지금 도전할 랜덤 미션!', W / 2, 249, 13, '#d63384', 'center', null, 800);

    // 배정된 게임 정보
    text(`${meta.icon} ${meta.title}`, W / 2, 286, 22, meta.stroke, 'center', null, 800);
    text(meta.desc, W / 2, 312, 13, '#6c757d', 'center', null, 600);

    // 현재 도전 레벨 표시 (선택 불가, 고정!)
    ctx.fillStyle = '#f8f0fc';
    rrect(95, 328, 170, 28, 10);
    text(`현재 단계: ${lvlBadge}`, W / 2, 342, 14, '#7048e8', 'center', null, 800);

    // 미션 출발 젤리 버튼
    button(46, 368, 268, 66, `▶ ${meta.name} 출발하기!`, () => {
      setMode(mode);
    }, meta.color, '#ffffff', '레벨을 클리어하면 다음 랜덤 게임이 열려요!');

    // 4. 3개 과목 진행 현황 (잠금 표시로 임의 전환 불가 명확히 안내)
    const cardW = 100, gap = 10, startX = (W - (cardW * 3 + gap * 2)) / 2;
    MODES.forEach((m, i) => {
      const x = startX + i * (cardW + gap);
      const y = 468;
      const isAssigned = m === mode;
      const g = getGameByMode(m);
      const lv = g ? g.level : 1;
      const rem = g ? g.remainingDailyFails : 3;

      ctx.save();
      ctx.fillStyle = isAssigned ? '#ffffff' : 'rgba(255, 255, 255, 0.72)';
      rrect(x, y, cardW, 92, 16);
      ctx.strokeStyle = isAssigned ? MODE_META[m].color : '#dee2e6';
      ctx.lineWidth = isAssigned ? 3 : 1.5;
      ctx.stroke();

      text(MODE_META[m].icon, x + cardW / 2, y + 20, 20, '#333', 'center');
      text(MODE_META[m].name, x + cardW / 2, y + 41, 13, isAssigned ? MODE_META[m].stroke : '#868e96', 'center', null, 800);
      text(`Lv.${lv} · ❤${rem}`, x + cardW / 2, y + 59, 11, isAssigned ? '#e64980' : '#adb5bd', 'center', null, 700);

      if (isAssigned) {
        ctx.fillStyle = MODE_META[m].color;
        rrect(x + 14, y + 70, cardW - 28, 16, 8);
        text('진행 중!', x + cardW / 2, y + 78, 10, '#fff', 'center', null, 800);
      } else {
        text('🔒 대기 중', x + cardW / 2, y + 78, 10.5, '#adb5bd', 'center', null, 700);
      }
      ctx.restore();
    });

    // 하단 오늘 포인트 & 안내
    text(`오늘 모은 포인트: ⭐ ${hubSave.todayPoints} P  |  클리어한 미션: ${hubSave.clearedMissions}회`, W / 2, 582, 12, '#5c3d7a', 'center', '#fff', 700);
    text('v2.1.0 · 문제를 맞혀야 포인트가 쌓여요!', W / 2, 610, 11, '#495057', 'center');
  }

  // 플로팅 포인트 & 새 동물 친구 배너 오버레이
  function renderOverlays(dt) {
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) {
        floatingTexts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life / 0.4);
      text(ft.text, ft.x, ft.y, 22, '#ffd43b', 'center', '#d9480f', 800);
      ctx.restore();
    }

    if (petUnlockBanner) {
      petUnlockBanner.timer -= dt;
      if (petUnlockBanner.timer <= 0) {
        petUnlockBanner = null;
      } else {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 249, 219, 0.97)';
        rrect(25, 62, W - 50, 66, 18);
        ctx.strokeStyle = '#fcc419';
        ctx.lineWidth = 3;
        ctx.stroke();
        if (Art) Art.drawPet(ctx, petUnlockBanner.pet.id, 62, 95, 0.85, hubTime, 'happy');
        text('🎉 새 동물 친구가 찾아왔어요!', 195, 84, 14, '#d9480f', 'center', null, 800);
        text(`${petUnlockBanner.pet.name} (${petUnlockBanner.pet.title}) 해금!`, 195, 106, 13, '#7048e8', 'center', null, 700);
        ctx.restore();
      }
    }
  }

  // ---------- 메인 루프 ----------
  let lastT = 0;
  function frame(now) {
    if (cv.width === 0 || cv.height === 0 || lastW !== innerWidth || lastH !== innerHeight) {
      resize();
    }
    const dt = Math.min(0.1, (now - lastT) / 1000 || 0.016);
    lastT = now;

    buttons.length = 0;

    ctx.save();
    ctx.scale(scale, scale);

    try {
      if (currentMode !== 'hub' && activeGame) {
        activeGame.render(dt);
      } else {
        renderHub(dt);
      }
      renderOverlays(dt);
    } catch (err) {
      console.error('Frame render error:', err);
    }

    ctx.restore();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- 입력 이벤트 처리 ----------
  function getCanvasPos(e) {
    const rect = cv.getBoundingClientRect();
    const clientX = e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches && e.touches[0] ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - rect.left) / (rect.width / W),
      y: (clientY - rect.top) / (rect.height / H)
    };
  }

  function handlePointerDown(e) {
    ensureAudio();
    const p = getCanvasPos(e);

    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        if (b.disabled) return;
        sfx('click');
        if (typeof b.onClick === 'function') b.onClick();
        return;
      }
    }

    if (activeGame && activeGame.onPointerDown) {
      activeGame.onPointerDown(p);
    }
  }

  function handlePointerMove(e) {
    if (!activeGame || !activeGame.onPointerMove) return;
    const p = getCanvasPos(e);
    activeGame.onPointerMove(p);
  }

  function handlePointerUp() {
    if (!activeGame || !activeGame.onPointerUp) return;
    activeGame.onPointerUp();
  }

  cv.addEventListener('pointerdown', handlePointerDown);
  cv.addEventListener('pointermove', handlePointerMove);
  cv.addEventListener('pointerup', handlePointerUp);
  cv.addEventListener('pointercancel', handlePointerUp);

  // 뒤로가기 버튼 처리 (안드로이드 하드웨어 백 버튼 지원)
  function handleBack() {
    if (activeGame && activeGame.back) {
      const handled = activeGame.back();
      if (handled) return true;
    }
    if (currentMode !== 'hub') {
      returnToHub();
      return true;
    }
    return false;
  }
  window.handleAndroidBack = handleBack;
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Backspace') {
      if (handleBack()) e.preventDefault();
    }
  });

  // ---------- 글로벌 노출 (테스트 훅) ----------
  window.__hub = {
    get currentMode() { return currentMode; },
    get assignedMode() { return hubSave.assignedMode; },
    get points() { return hubSave.points; },
    get todayPoints() { checkHubDaily(); return hubSave.todayPoints; },
    get clearedMissions() { return hubSave.clearedMissions; },
    setMode,
    returnToHub,
    onModeCleared,
    addPoints,
    resetAll() {
      hubSave.points = 0;
      hubSave.todayPoints = 0;
      hubSave.totalSolved = 0;
      hubSave.clearedMissions = 0;
      hubSave.assignedMode = 'math';
      persistHub();
    }
  };
  window.__mathping = mathGame;
  window.__englishRacing = racingGame;
  window.__hanjaping = hanjaGame;
})();
