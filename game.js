// 하츄핑 학습 대모험 - 숫자핑 & 영어핑 통합 허브 (v1.3.0)
(() => {
  'use strict';

  const W = 360, H = 640;
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');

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
    const topY = -s * 0.4;
    ctx.moveTo(0, topY + s * 0.4);
    ctx.bezierCurveTo(-s * 0.8, -s * 0.7, -s * 1.3, s * 0.2, 0, s);
    ctx.bezierCurveTo(s * 1.3, s * 0.2, s * 0.8, -s * 0.7, 0, topY + s * 0.4);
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
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };

  const text = (str, x, y, sz = 16, col = '#333', align = 'center', strokeCol = null, weight = 700) => {
    ctx.save();
    ctx.font = `${weight} ${sz}px "NanumSquareRound", "Jua", "Noto Sans KR", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    if (strokeCol) {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = Math.max(3, sz / 5);
      ctx.lineJoin = 'round';
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = col;
    ctx.fillText(str, x, y);
    ctx.restore();
  };

  // UI 버튼 및 패널
  const buttons = [];
  function button(x, y, w, h, label, onClick, bgOrOpt = '#ff6fa8', fg = '#fff', subText = '') {
    let bg = bgOrOpt;
    let strokeCol = 'rgba(255,255,255,0.7)';
    let fontSize = 20;
    let isDisabled = false;

    if (typeof bgOrOpt === 'object' && bgOrOpt !== null) {
      isDisabled = !!bgOrOpt.disabled;
      bg = isDisabled ? '#d9d2dc' : (bgOrOpt.color || '#ff7fb6');
      strokeCol = isDisabled ? '#a99aad' : (bgOrOpt.stroke || 'rgba(255,255,255,0.7)');
      fontSize = bgOrOpt.size || 20;
    }

    buttons.push({ x, y, w, h, onClick, disabled: isDisabled });

    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    rrect(x, y + 4, w, h, 14);
    ctx.fillStyle = bg;
    rrect(x, y, w, h, 14);
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2;
    ctx.stroke();

    if (subText) {
      text(label, x + w / 2, y + h / 2 - 8, fontSize, fg, 'center', null, 800);
      text(subText, x + w / 2, y + h / 2 + 14, 12, fg, 'center', null, 500);
    } else {
      text(label, x + w / 2, y + h / 2, fontSize, fg, 'center', strokeCol, 800);
    }
    ctx.restore();
  }

  function panel(y, h, w = 310) {
    const x = (W - w) / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    rrect(x + 2, y + 5, w, h, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    rrect(x, y, w, h, 18);
    ctx.strokeStyle = '#ffd0e3';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // ---------- 공통 사운드 시스템 ----------
  let actx = null;
  function ensureAudio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) actx = new AC();
    }
    if (actx && actx.state === 'suspended') actx.resume();
  }

  function sfx(name) {
    if (!actx) return;
    const t = actx.currentTime;
    const osc = actx.createOscillator();
    const g = actx.createGain();
    osc.connect(g);
    g.connect(actx.destination);

    if (name === 'click') {
      osc.frequency.setValueAtTime(600, t);
      osc.frequency.exponentialRampToValueAtTime(850, t + 0.05);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.start(t);
      osc.stop(t + 0.06);
    } else if (name === 'start') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(640, t + 0.15);
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
      osc.start(t);
      osc.stop(t + 0.2);
    } else if (name === 'shoot') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, t);
      osc.frequency.exponentialRampToValueAtTime(300, t + 0.07);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.005, t + 0.07);
      osc.start(t);
      osc.stop(t + 0.07);
    } else if (name === 'hit') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(60, t + 0.16);
      g.gain.setValueAtTime(0.25, t);
      g.gain.exponentialRampToValueAtTime(0.01, t + 0.16);
      osc.start(t);
      osc.stop(t + 0.16);
    } else if (name === 'correct') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, t);
      osc.frequency.setValueAtTime(659.25, t + 0.08);
      osc.frequency.setValueAtTime(783.99, t + 0.16);
      osc.frequency.setValueAtTime(1046.50, t + 0.24);
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
      osc.start(t);
      osc.stop(t + 0.4);
    } else if (name === 'win') {
      [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
        const o = actx.createOscillator();
        const gn = actx.createGain();
        o.type = 'triangle';
        o.frequency.value = f;
        o.connect(gn);
        gn.connect(actx.destination);
        gn.gain.setValueAtTime(0.18, t + i * 0.09);
        gn.gain.exponentialRampToValueAtTime(0.01, t + i * 0.09 + 0.25);
        o.start(t + i * 0.09);
        o.stop(t + i * 0.09 + 0.25);
      });
    } else if (name === 'over') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(260, t);
      osc.frequency.exponentialRampToValueAtTime(80, t + 0.5);
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.01, t + 0.5);
      osc.start(t);
      osc.stop(t + 0.5);
    }
  }

  // sfx 객체 형태 호출 호환성 지원 (math_game.js 등 기존 모듈 완벽 호환)
  sfx.shoot = () => sfx('shoot');
  sfx.pop   = () => sfx('hit');
  sfx.hurt  = () => sfx('hit');
  sfx.item  = () => sfx('correct');
  sfx.clear = () => sfx('win');
  sfx.good  = () => sfx('correct');
  sfx.bad   = () => sfx('hit');
  sfx.click = () => sfx('click');

  // ---------- 날짜 유틸 ----------
  function getTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // ---------- 게임 인스턴스 및 라우팅 ----------
  let currentMode = 'hub'; // 'hub', 'math', 'racing', 'hanja'
  let activeGame = null;

  function returnToHub() {
    currentMode = 'hub';
    activeGame = null;
  }

  const common = {
    W, H, cv, ctx, sfx, circle, ellipse, heart, star, rrect, text, panel, button,
    getTodayStr,
    returnToHub
  };

  const mathGame = window.createMathGame ? window.createMathGame(common) : null;
  const racingGame = window.createRacingGame ? window.createRacingGame(common) : null;
  const hanjaGame = window.createHanjaGame ? window.createHanjaGame(common) : null;

  function setMode(mode) {
    ensureAudio();
    sfx('click');
    if (mode === 'math' && mathGame) {
      currentMode = 'math';
      activeGame = mathGame;
    } else if (mode === 'racing' && racingGame) {
      currentMode = 'racing';
      activeGame = racingGame;
    } else if (mode === 'hanja' && hanjaGame) {
      currentMode = 'hanja';
      activeGame = hanjaGame;
    } else {
      currentMode = 'hub';
      activeGame = null;
    }
  }

  // ---------- 허브 화면 하츄핑 캐릭터 드로잉 ----------
  function drawHubMascot(cx, cy, t) {
    ctx.save();
    ctx.translate(cx, cy);
    const floatY = Math.sin(t * 3) * 6;
    ctx.translate(0, floatY);

    // 반짝이는 날개
    const wingFlap = Math.sin(t * 18) * 0.2;
    ctx.fillStyle = 'rgba(255, 230, 245, 0.85)';
    ellipse(-28, 0, 20, 10, -0.5 + wingFlap);
    ellipse(28, 0, 20, 10, 0.5 - wingFlap);
    ctx.fillStyle = 'rgba(255, 190, 230, 0.7)';
    ellipse(-24, 12, 12, 7, -0.2 - wingFlap);
    ellipse(24, 12, 12, 7, 0.2 + wingFlap);

    // 하츄핑 몸체 (핑크 드레스)
    ctx.fillStyle = '#ff8fc8';
    ctx.beginPath();
    ctx.moveTo(-12, 10);
    ctx.lineTo(12, 10);
    ctx.lineTo(18, 36);
    ctx.quadraticCurveTo(0, 42, -18, 36);
    ctx.closePath();
    ctx.fill();

    // 가슴 리본/하트
    ctx.fillStyle = '#ffffff';
    heart(0, 22, 10);

    // 양쪽 풍성한 핑크 양갈래 머리
    ctx.fillStyle = '#ff5fa8';
    heart(-18, -20, 18);
    heart(18, -20, 18);

    // 둥근 뽀송한 얼굴
    ctx.fillStyle = '#ffe9f0';
    circle(0, -4, 20);

    // 앞머리
    ctx.fillStyle = '#ff5fa8';
    ctx.beginPath();
    ctx.arc(0, -5, 21, Math.PI * 1.02, Math.PI * 1.98);
    ctx.quadraticCurveTo(0, -12, -20, -7);
    ctx.fill();

    // 이마 위 보석 하트 안테나
    ctx.strokeStyle = '#ff5fa8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.quadraticCurveTo(5, -34, 2, -40);
    ctx.stroke();

    ctx.fillStyle = '#ffd34d';
    heart(2, -42, 11);

    // 크고 반짝이는 눈
    ctx.fillStyle = '#4a2350';
    ellipse(-8, -2, 4.6, 6.5);
    ellipse(8, -2, 4.6, 6.5);

    // 눈 속 하이라이트 별빛
    ctx.fillStyle = '#ffffff';
    circle(-6.5, -4.5, 2.2);
    circle(9.5, -4.5, 2.2);
    circle(-9.5, 1.2, 1.1);
    circle(6.5, 1.2, 1.1);

    // 핑크빛 볼터치
    ctx.fillStyle = 'rgba(255, 110, 160, 0.6)';
    ellipse(-14, 6, 4.2, 2.5);
    ellipse(14, 6, 4.2, 2.5);

    // 방긋 웃는 입
    ctx.strokeStyle = '#c2306a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 5, 3.4, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    ctx.restore();
  }

  // ---------- 허브 화면 렌더링 ----------
  let hubTime = 0;
  function renderHub(dt) {
    hubTime += dt;

    // 부드러운 핑크-파스텔 그라데이션 배경
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#ffeef5');
    grad.addColorStop(0.5, '#fff5fa');
    grad.addColorStop(1, '#f0e6ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 배경 반짝이 별 & 하트
    for (let i = 0; i < 6; i++) {
      const a = hubTime * 1.5 + i * 1.05;
      const x = (i * 65 + Math.sin(a) * 20 + 20) % W;
      const y = (i * 105 + hubTime * 25) % H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 180, 210, 0.45)' : 'rgba(255, 220, 130, 0.5)';
      circle(x, y, 4 + (i % 3) * 2);
    }

    // 메인 상단 타이틀
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    rrect(20, 16, W - 40, 46, 16);
    ctx.strokeStyle = '#ffb3d6';
    ctx.lineWidth = 2;
    ctx.stroke();
    text('하츄핑 공부 대모험 ✨', W / 2, 39, 21, '#d63384', 'center', '#fff', 800);

    // 중앙 캐릭터 일러스트 (상단 여백에 맞게 콤팩트 배치)
    drawHubMascot(W / 2, 125, hubTime);

    // 모드 선택 안내 문구
    text('오늘 배울 과목을 골라보세요!', W / 2, 195, 15, '#6f42c1', 'center', null, 700);

    // 모드 1: 숫자핑 카드 버튼
    const mathLvl = mathGame ? mathGame.level : 1;
    button(25, 215, 310, 88, '🔢 숫자핑 (수학 슈팅)', () => {
      setMode('math');
    }, '#ff6fa8', '#ffffff', `덧셈·뺄셈 & 비행기 슈팅 (Lv.${mathLvl})`);

    // 모드 2: 영어핑 카드 버튼
    const racingLvl = racingGame ? racingGame.level : 1;
    button(25, 315, 310, 88, '🏎️ 영어핑 (단어 레이싱)', () => {
      setMode('racing');
    }, '#7950f2', '#ffffff', `스피드 단어 레이싱 & 영단어 (Lv.${racingLvl})`);

    // 모드 3: 한자핑 카드 버튼
    const hanjaLvl = hanjaGame ? hanjaGame.level : 1;
    const hanjaGrade = hanjaLvl <= 20 ? '8급' : '7급';
    button(25, 415, 310, 88, '📜 한자핑 (한자 퀴즈)', () => {
      setMode('hanja');
    }, '#20c997', '#ffffff', `기초 한자 카드 맞추기 (Lv.${hanjaLvl} · ${hanjaGrade})`);

    // 하단 일일 상태 요약
    const mathRem = mathGame ? mathGame.remainingDailyFails : 3;
    const raceRem = racingGame ? racingGame.remainingDailyFails : 3;
    const hanjaRem = hanjaGame ? hanjaGame.remainingDailyFails : 3;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    rrect(25, 518, 310, 52, 14);
    text('오늘 남은 하트 기회', W / 2, 533, 11, '#888', 'center');
    text(`숫자핑: ${mathRem}회 | 영어핑: ${raceRem}회 | 한자핑: ${hanjaRem}회`, W / 2, 552, 13, '#ff3366', 'center', null, 700);

    // 버전 안내
    text('v1.4.0 · 매일매일 신나는 학습 게임', W / 2, 608, 11, '#a68fb3', 'center');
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
      if (currentMode === 'math' && activeGame) {
        activeGame.render(dt);
      } else if (currentMode === 'racing' && activeGame) {
        activeGame.render(dt);
      } else if (currentMode === 'hanja' && activeGame) {
        activeGame.render(dt);
      } else {
        renderHub(dt);
      }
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

    // 버튼 클릭 우선 처리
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

  function handlePointerUp(e) {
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
    setMode,
    returnToHub
  };
  window.__mathping = mathGame;
  window.__englishRacing = racingGame;
  window.__hanjaping = hanjaGame;
})();
