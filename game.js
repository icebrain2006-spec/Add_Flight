// 이서의 대모험 - 마법 농장 육성 · 랜덤 미션 · 간식 당첨 통합 허브 (v3.0.0)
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

  // ---------- 날짜 & 통합 저장소 ----------
  function getTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  const MODES = ['math', 'racing', 'hanja'];
  const MODE_META = {
    math:   { icon: '🚀', name: '숫자 모험',   title: '숫자 모험 (수학 슈팅)',     desc: '별 마법 슈팅 + 덧셈·뺄셈 퀴즈', color: '#ff6fa8', stroke: '#c2255c' },
    racing: { icon: '🏎️', name: '영어 레이싱', title: '영어 레이싱 (단어 경주)',   desc: '꽃길 레이싱 + 영단어 맞추기',   color: '#845ef7', stroke: '#5f3dc4' },
    hanja:  { icon: '📜', name: '한자 모험',   title: '한자 모험 (숲속 보물찾기)', desc: '과일 잡기 게임 + 8급·7급 한자', color: '#20c997', stroke: '#099268' }
  };

  const HUB_SAVE_KEY = 'hatchuping_hub_v2';
  const hubSave = {
    assignedMode: null,
    lastMode: null,
    points: 0,
    totalSpentPoints: 0, // 누적 사용 포인트 (1000점마다 간식 당첨!)
    snackWins: 0,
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

  if (!hubSave.assignedMode || !MODES.includes(hubSave.assignedMode)) {
    hubSave.assignedMode = pickRandomMode(null);
    persistHub();
  }

  // 플로팅 포인트, 새 알 배너, 1000P 간식 당첨 모달
  const floatingTexts = [];
  let eggBanner = null;      // { timer }
  let snackModal = null;     // { count, t }

  // 오직 문제 정답 시에만 호출!
  function addPoints(amount, x = W / 2, y = 160) {
    if (!amount || amount <= 0) return;
    checkHubDaily();
    hubSave.points += amount;
    hubSave.todayPoints += amount;
    hubSave.totalSolved += 1;
    persistHub();

    floatingTexts.push({
      text: `+${amount} P ⭐`,
      x, y, vy: -55, life: 1.3, maxLife: 1.3
    });
  }

  // 포인트 사용 (알 깨기 / 먹이 주기 / 악세사리) -> 1000점 사용마다 간식 당첨!
  function spendPoints(amount) {
    if (!amount || amount <= 0) return false;
    if (hubSave.points < amount) return false;
    const prevSpent = hubSave.totalSpentPoints || 0;
    hubSave.points -= amount;
    hubSave.totalSpentPoints = prevSpent + amount;

    const prevTier = Math.floor(prevSpent / 1000);
    const nextTier = Math.floor(hubSave.totalSpentPoints / 1000);
    if (nextTier > prevTier) {
      hubSave.snackWins = (hubSave.snackWins || 0) + (nextTier - prevTier);
      snackModal = { count: hubSave.snackWins, t: 0 };
      sfx('win');
    }
    persistHub();
    return true;
  }

  // 현재 배정된 게임 클리어 시: 랜덤 게임 교체 + 3회 클리어마다 새 알 1개 지급!
  let farmGame = null;
  function onModeCleared(clearedMode) {
    hubSave.lastMode = clearedMode;
    hubSave.clearedMissions = (hubSave.clearedMissions || 0) + 1;
    hubSave.assignedMode = pickRandomMode(clearedMode);
    persistHub();

    if (hubSave.clearedMissions % 3 === 0 && farmGame) {
      farmGame.addEgg(1);
      eggBanner = { timer: 4.0 };
      sfx('win');
    }
    return hubSave.assignedMode;
  }

  // ---------- 공통 드로잉 유틸리티 ----------
  const circle = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
  const ellipse = (x, y, rx, ry, rot = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill(); };
  const heart = (x, y, s) => {
    ctx.save(); ctx.translate(x, y); ctx.beginPath();
    ctx.moveTo(0, -s * 0.2);
    ctx.bezierCurveTo(-s * 0.75, -s * 0.85, -s * 1.35, s * 0.15, 0, s * 0.95);
    ctx.bezierCurveTo(s * 1.35, s * 0.15, s * 0.75, -s * 0.85, 0, -s * 0.2);
    ctx.closePath(); ctx.fill(); ctx.restore();
  };
  const star = (x, y, r1, r2, p = 5) => {
    ctx.beginPath();
    for (let i = 0; i < p * 2; i++) {
      const r = i % 2 === 0 ? r1 : r2;
      const a = (i * Math.PI) / p - Math.PI / 2;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  };
  const rrect = (x, y, w, h, r = 10) => {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else {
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
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    if (strokeCol) {
      ctx.strokeStyle = strokeCol; ctx.lineWidth = Math.max(3, sz / 5.5); ctx.lineJoin = 'round';
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = col; ctx.fillText(str, x, y);
    ctx.restore();
  };

  // 입체 젤리 버튼
  const buttons = [];
  function button(x, y, w, h, label, onClick, bgOrOpt = '#ff6fa8', fg = '#fff', subText = '') {
    let bg = bgOrOpt, strokeCol = 'rgba(255,255,255,0.85)', textStroke = null, fontSize = 18, isDisabled = false;
    if (typeof bgOrOpt === 'object' && bgOrOpt !== null) {
      isDisabled = !!bgOrOpt.disabled;
      bg = isDisabled ? '#d9d2dc' : (bgOrOpt.color || '#ff7fb6');
      strokeCol = isDisabled ? '#b5a8bd' : (bgOrOpt.stroke || 'rgba(255,255,255,0.85)');
      textStroke = isDisabled ? '#998ca1' : (bgOrOpt.stroke || null);
      fontSize = bgOrOpt.size || 20;
    }
    buttons.push({ x, y, w, h, onClick, disabled: isDisabled });

    ctx.save();
    ctx.fillStyle = 'rgba(74, 35, 80, 0.16)'; rrect(x, y + 4.5, w, h, 18);
    ctx.fillStyle = bg; rrect(x, y, w, h, 18);
    if (!isDisabled) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      rrect(x + 8, y + 4, w - 16, Math.max(7, h * 0.34), 10);
    }
    ctx.strokeStyle = strokeCol; ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 18); else ctx.rect(x, y, w, h);
    ctx.stroke();

    if (subText) {
      text(label, x + w / 2, y + h / 2 - 9, fontSize, fg, 'center', textStroke, 800);
      text(subText, x + w / 2, y + h / 2 + 12, 11.5, fg, 'center', null, 600);
    } else {
      text(label, x + w / 2, y + h / 2 + 1, fontSize, fg, 'center', textStroke, 800);
    }
    ctx.restore();
  }

  function panel(y, h, w = 318) {
    const x = (W - w) / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(70, 50, 90, 0.12)'; rrect(x + 2, y + 6, w, h, 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)'; rrect(x, y, w, h, 22);
    ctx.strokeStyle = '#ffbdd6'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }

  // ---------- 사운드 시스템 ----------
  let actx = null;
  function ensureAudio() {
    try {
      if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
      if (actx && actx.state === 'suspended') actx.resume();
    } catch (e) {}
  }

  function sfx(name) {
    if (!actx) return;
    try {
      const t = actx.currentTime;
      const osc = actx.createOscillator(), g = actx.createGain();
      osc.connect(g); g.connect(actx.destination);
      if (name === 'click') {
        osc.frequency.setValueAtTime(620, t); osc.frequency.exponentialRampToValueAtTime(880, t + 0.05);
        g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        osc.start(t); osc.stop(t + 0.06);
      } else if (name === 'start') {
        osc.type = 'triangle'; osc.frequency.setValueAtTime(360, t); osc.frequency.exponentialRampToValueAtTime(720, t + 0.15);
        g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
        osc.start(t); osc.stop(t + 0.2);
      } else if (name === 'shoot') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(820, t); osc.frequency.exponentialRampToValueAtTime(320, t + 0.07);
        g.gain.setValueAtTime(0.1, t); g.gain.exponentialRampToValueAtTime(0.005, t + 0.07);
        osc.start(t); osc.stop(t + 0.07);
      } else if (name === 'hit') {
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(160, t); osc.frequency.exponentialRampToValueAtTime(65, t + 0.15);
        g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
        osc.start(t); osc.stop(t + 0.15);
      } else if (name === 'correct') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, t); osc.frequency.setValueAtTime(659.25, t + 0.07);
        osc.frequency.setValueAtTime(783.99, t + 0.14); osc.frequency.setValueAtTime(1046.50, t + 0.21);
        g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.36);
        osc.start(t); osc.stop(t + 0.36);
      } else if (name === 'win') {
        [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
          const o = actx.createOscillator(), gn = actx.createGain();
          o.type = 'triangle'; o.frequency.value = f; o.connect(gn); gn.connect(actx.destination);
          gn.gain.setValueAtTime(0.16, t + i * 0.08); gn.gain.exponentialRampToValueAtTime(0.01, t + i * 0.08 + 0.24);
          o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.24);
        });
      } else if (name === 'over') {
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(260, t); osc.frequency.exponentialRampToValueAtTime(80, t + 0.45);
        g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.45);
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
  let currentMode = 'hub'; // 'hub', 'math', 'racing', 'hanja', 'farm'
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
    addPoints,
    spendPoints,
    getPoints: () => hubSave.points,
    getTodayPoints: () => { checkHubDaily(); return hubSave.todayPoints; },
    getTotalSpentPoints: () => hubSave.totalSpentPoints || 0,
    getClearedMissions: () => hubSave.clearedMissions || 0,
    getAssignedMode: () => hubSave.assignedMode,
    getModeMeta: (m) => MODE_META[m],
    getPetProgress: () => {
      const animals = farmGame ? farmGame.animals : [];
      if (animals.length > 0) {
        const first = animals[0];
        return { current: { id: first.speciesId, name: first.name, accessory: first.accessory }, unlocked: animals };
      }
      return { current: { id: 'bunny', name: '아기 토끼', accessory: null }, unlocked: [] };
    },
    onModeCleared,
    goToAssignedMission: () => setMode(hubSave.assignedMode),
    goToFarm: () => setMode('farm')
  };

  const mathGame = window.createMathGame ? window.createMathGame(common) : null;
  const racingGame = window.createRacingGame ? window.createRacingGame(common) : null;
  const hanjaGame = window.createHanjaGame ? window.createHanjaGame(common) : null;
  farmGame = window.createFarm ? window.createFarm(common) : null;

  function getGameByMode(mode) {
    if (mode === 'math') return mathGame;
    if (mode === 'racing') return racingGame;
    if (mode === 'hanja') return hanjaGame;
    if (mode === 'farm') return farmGame;
    return null;
  }

  // 배정된 게임 + 마법 농장만 진입 허용 (다른 게임 임의 변경 차단!)
  function setMode(mode, force = false) {
    ensureAudio();
    sfx('click');
    if (mode === 'hub') { returnToHub(); return true; }
    if (mode !== 'farm' && !force && mode !== hubSave.assignedMode) return false;

    const targetGame = getGameByMode(mode);
    if (targetGame) {
      currentMode = mode;
      activeGame = targetGame;
      if (targetGame.onEnter) targetGame.onEnter();
      return true;
    }
    return false;
  }

  // ---------- 메인 허브 렌더링 (첨부 캐릭터 초원 테마 + 마법 농장 + 랜덤 미션) ----------
  let hubTime = 0;
  function renderHub(dt) {
    hubTime += dt;
    checkHubDaily();

    // 1. 첨부 캐릭터 컨셉의 화창한 동화 초원 + 나비 배경
    if (Art) Art.drawMeadowBackdrop(ctx, W, H, hubTime, { horizonY: 485, showPath: true });

    // 2. 상단 포인트 & 간식 당첨 진행 카드
    ctx.fillStyle = 'rgba(255, 255, 255, 0.93)';
    rrect(14, 12, W - 28, 74, 18);
    ctx.strokeStyle = '#ff9ec4'; ctx.lineWidth = 2.5; ctx.stroke();

    text('이서의 대모험 ✨', 28, 32, 18, '#d63384', 'left', null, 800);
    const farmAnimals = farmGame ? farmGame.animals.length : 0;
    const farmEggs = farmGame ? farmGame.eggs : 1;
    text(`🥚 알 ${farmEggs}개  ·  🐾 동물 친구 ${farmAnimals}마리`, 28, 52, 11.5, '#099268', 'left', null, 700);

    // 보유 포인트 배지
    ctx.fillStyle = '#fff3bf';
    rrect(W - 118, 20, 92, 34, 12);
    ctx.strokeStyle = '#fcc419'; ctx.lineWidth = 2; ctx.stroke();
    text(`⭐ ${hubSave.points} P`, W - 72, 37, 15, '#d9480f', 'center', null, 800);

    // 간식 당첨까지 남은 포인트 사용 게이지
    const spent = hubSave.totalSpentPoints || 0;
    const snackProg = spent % 1000;
    const barX = 28, barY = 67, barW = W - 56, barH = 11;
    ctx.fillStyle = '#f1f3f5'; rrect(barX, barY, barW, barH, 5.5);
    ctx.fillStyle = '#ffa94d'; rrect(barX, barY, Math.max(8, barW * (snackProg / 1000)), barH, 5.5);
    text(`🍪 간식 당첨까지 ${snackProg} / 1000 P 사용`, W / 2, 72.5, 9.5, '#5c3d7a', 'center', null, 800);

    // 3. 중앙 첨부 캐릭터(이서) 원형 초상화 + 부화한 동물 친구들 응원!
    if (Art) {
      Art.drawYiseoPortrait(ctx, W / 2, 152, 48, hubTime);
      const list = farmGame ? farmGame.animals : [];
      if (list.length > 0) {
        Art.drawPet(ctx, list[0].speciesId, 66, 174, 0.9, hubTime, 'happy', list[0].accessory);
        if (list.length > 1) {
          Art.drawPet(ctx, list[1].speciesId, W - 66, 174, 0.9, hubTime + 0.7, 'happy', list[1].accessory);
        } else if (farmEggs > 0) {
          Art.drawEgg(ctx, W - 66, 172 + Math.sin(hubTime * 3) * 3, 0.72, hubTime, 0);
        }
      } else if (farmEggs > 0) {
        Art.drawEgg(ctx, 68, 174 + Math.sin(hubTime * 3) * 3, 0.75, hubTime, 0);
        Art.drawPet(ctx, 'bunny', W - 68, 176, 0.85, hubTime + 0.5, 'happy');
      }
    }

    // 4. 오늘의 랜덤 미션 메인 카드
    const mode = hubSave.assignedMode;
    const meta = MODE_META[mode];
    const assignedGame = getGameByMode(mode);
    const curLvl = assignedGame ? assignedGame.level : 1;
    const lvlBadge = mode === 'hanja' ? `Lv.${curLvl} (${curLvl <= 20 ? '8급' : '7급'})` : `Lv.${curLvl}`;

    panel(224, 186, 328);
    ctx.fillStyle = '#fff0f6';
    rrect(76, 212, 208, 25, 12.5);
    ctx.strokeStyle = '#ff85c0'; ctx.lineWidth = 2; ctx.stroke();
    text('🎲 지금 도전할 랜덤 미션!', W / 2, 224.5, 12.5, '#d63384', 'center', null, 800);

    text(`${meta.icon} ${meta.title}`, W / 2, 258, 21, meta.stroke, 'center', null, 800);
    text(`${meta.desc} · ${lvlBadge}`, W / 2, 284, 12.5, '#5c3d7a', 'center', null, 700);

    button(40, 304, 280, 62, `▶ ${meta.name} 출발하기!`, () => {
      setMode(mode);
    }, meta.color, '#ffffff', '클리어하면 다음 랜덤 게임 & 3회마다 새 알 🥚');

    // 3개 과목 진행 상태 미니 표시 (배정 외 잠금)
    const miniW = 96, gap = 8, sx = (W - (miniW * 3 + gap * 2)) / 2;
    MODES.forEach((m, i) => {
      const mx = sx + i * (miniW + gap), my = 376;
      const isOn = m === mode;
      ctx.fillStyle = isOn ? '#fff0f6' : '#f8f9fa';
      rrect(mx, my, miniW, 24, 8);
      text(isOn ? `${MODE_META[m].icon} 진행 중` : `🔒 ${MODE_META[m].name}`, mx + miniW / 2, my + 12, 10.5, isOn ? '#d63384' : '#adb5bd', 'center', null, 800);
    });

    // 5. 이서의 마법 농장 입장 버튼 (알 깨기 / 동물 키우기 / 악세사리)
    const farmSub = farmEggs > 0
      ? `신비한 알 ${farmEggs}개 대기 중! 포인트로 깨워보세요 🥚`
      : `귀여운 동물 친구 ${farmAnimals}마리와 놀아요 🍎🎀`;
    button(24, 426, 312, 74, '🏡 이서의 마법 농장 가기', () => {
      setMode('farm');
    }, '#40c057', '#ffffff', farmSub);

    // 6. 하단 요약
    const toNextEgg = 3 - ((hubSave.clearedMissions || 0) % 3);
    text(`새 알까지 게임 ${toNextEgg}번 클리어!  |  오늘 ⭐ ${hubSave.todayPoints} P`, W / 2, 526, 12.5, '#ffffff', 'center', '#2b8a3e', 800);
    text('v3.0.0 · 문제를 맞혀 포인트를 모아 동물을 키워요!', W / 2, 552, 11, '#ffffff', 'center', '#3b5bdb', 700);
  }

  // 플로팅 포인트, 새 알 배너, 1000P 간식 당첨 팝업 오버레이
  function renderOverlays(dt) {
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y += ft.vy * dt; ft.life -= dt;
      if (ft.life <= 0) { floatingTexts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life / 0.4);
      text(ft.text, ft.x, ft.y, 22, '#ffd43b', 'center', '#d9480f', 800);
      ctx.restore();
    }

    if (eggBanner) {
      eggBanner.timer -= dt;
      if (eggBanner.timer <= 0) {
        eggBanner = null;
      } else {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 249, 219, 0.97)';
        rrect(22, 62, W - 44, 64, 18);
        ctx.strokeStyle = '#fcc419'; ctx.lineWidth = 3; ctx.stroke();
        if (Art) Art.drawEgg(ctx, 56, 94, 0.65, hubTime, 0);
        text('🎉 게임 3회 클리어 보너스!', 196, 82, 14, '#d9480f', 'center', null, 800);
        text('새로운 알 1개를 받았어요! 농장에서 깨워요 🥚', 196, 104, 12, '#099268', 'center', null, 700);
        ctx.restore();
      }
    }

    // 1000점 사용마다 간식 당첨 화려한 팝업!
    if (snackModal) {
      snackModal.t += dt;
      ctx.save();
      ctx.fillStyle = 'rgba(20, 10, 35, 0.72)';
      ctx.fillRect(0, 0, W, H);

      // 회전 광선
      ctx.save();
      ctx.translate(W / 2, H / 2 - 20);
      ctx.rotate(snackModal.t * 0.9);
      ctx.globalAlpha = 0.28;
      for (let i = 0; i < 12; i++) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.fillStyle = i % 2 === 0 ? '#ffd43b' : '#ff85c0';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-20, -240); ctx.lineTo(20, -240); ctx.closePath(); ctx.fill();
      }
      ctx.restore();

      panel(146, 330, 324);
      if (Art) Art.drawYiseoPortrait(ctx, W / 2, 178, 36, snackModal.t);

      text('🍪🎉 간식 당첨! 🎉🍪', W / 2, 240, 26, '#e64980', 'center', '#fff3bf', 800);

      // 정확한 사용자 요청 문구!
      ctx.fillStyle = '#fff9db';
      rrect(36, 268, W - 72, 102, 16);
      ctx.strokeStyle = '#fcc419'; ctx.lineWidth = 2.5; ctx.stroke();
      text('축하합니다. 간식 당첨.', W / 2, 300, 18, '#d9480f', 'center', null, 800);
      text('엄마에게 간식 하나 받으세요.', W / 2, 336, 17, '#5f3dc4', 'center', null, 800);

      button(54, 392, 252, 58, '엄마에게 보여드렸어요! 💖', () => {
        snackModal = null;
      }, '#ff6fa8', '#ffffff');
      ctx.restore();
    }
  }

  // ---------- 메인 루프 ----------
  let lastT = 0;
  function frame(now) {
    if (cv.width === 0 || cv.height === 0 || lastW !== innerWidth || lastH !== innerHeight) resize();
    const dt = Math.min(0.1, (now - lastT) / 1000 || 0.016);
    lastT = now;

    buttons.length = 0;
    ctx.save();
    ctx.scale(scale, scale);

    try {
      if (currentMode !== 'hub' && activeGame) activeGame.render(dt);
      else renderHub(dt);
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
    return { x: (clientX - rect.left) / (rect.width / W), y: (clientY - rect.top) / (rect.height / H) };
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
    if (snackModal) return;
    if (activeGame && activeGame.onPointerDown) activeGame.onPointerDown(p);
  }

  function handlePointerMove(e) {
    if (snackModal || !activeGame || !activeGame.onPointerMove) return;
    activeGame.onPointerMove(getCanvasPos(e));
  }

  function handlePointerUp() {
    if (activeGame && activeGame.onPointerUp) activeGame.onPointerUp();
  }

  cv.addEventListener('pointerdown', handlePointerDown);
  cv.addEventListener('pointermove', handlePointerMove);
  cv.addEventListener('pointerup', handlePointerUp);
  cv.addEventListener('pointercancel', handlePointerUp);

  function handleBack() {
    if (snackModal) { snackModal = null; return true; }
    if (activeGame && activeGame.back) {
      if (activeGame.back()) return true;
    }
    if (currentMode !== 'hub') { returnToHub(); return true; }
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
    get totalSpentPoints() { return hubSave.totalSpentPoints || 0; },
    get snackWins() { return hubSave.snackWins || 0; },
    get hasSnackModal() { return !!snackModal; },
    get clearedMissions() { return hubSave.clearedMissions; },
    setMode,
    returnToHub,
    onModeCleared,
    addPoints,
    spendPoints,
    dismissSnackModal() { snackModal = null; },
    resetAll() {
      hubSave.points = 0;
      hubSave.totalSpentPoints = 0;
      hubSave.snackWins = 0;
      hubSave.todayPoints = 0;
      hubSave.totalSolved = 0;
      hubSave.clearedMissions = 0;
      hubSave.assignedMode = 'math';
      snackModal = null;
      eggBanner = null;
      persistHub();
      if (farmGame) farmGame.resetFarm();
    }
  };
  window.__mathping = mathGame;
  window.__englishRacing = racingGame;
  window.__hanjaping = hanjaGame;
  window.__farm = farmGame;
})();
