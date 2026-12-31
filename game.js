// 이서의 대모험 - 마법 농장 육성 · 랜덤 미션 · 간식 당첨 통합 허브 (v3.0.0)
(() => {
  'use strict';

  const W = 360, H = 640;
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');
  const Art = window.CuteArt;
  const Sync = window.YiseoSync;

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

  const MODES = ['math', 'racing', 'hanja', 'jump'];
  const STUDY_MODES = ['math', 'racing', 'hanja'];
  const MODE_META = {
    math:   { icon: '🚀', name: '별 마법 슈팅',   title: '별 마법 슈팅',   desc: '별 마법 슈팅 게임',       color: '#ff6fa8', stroke: '#c2255c' },
    racing: { icon: '🏎️', name: '3D 자동차 피하기', title: '3D 자동차 피하기', desc: '3D 도로 자동차 피하기',   color: '#845ef7', stroke: '#5f3dc4' },
    hanja:  { icon: '🍓', name: '숲속 과일 받기', title: '숲속 과일 받기', desc: '과일·별사탕 받기 게임',   color: '#20c997', stroke: '#099268' },
    jump:   { icon: '🏃‍♀️', name: '이서 점프',     title: '이서 점프',     desc: '선인장·구름 점프 달리기', color: '#ff6fa8', stroke: '#c2255c' }
  };
  const STUDY_META = {
    math:   { icon: '🔢', name: '수학 퀴즈' },
    racing: { icon: '🔤', name: '영단어 퀴즈' },
    hanja:  { icon: '📜', name: '한자 퀴즈' }
  };

  const HUB_SAVE_KEY = 'hatchuping_hub_v2';
  const hubSave = {
    assignedMode: null,
    assignedStudy: null,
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
    if (Sync) Sync.scheduleCloudPush();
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

  function pickRandomMode(excludeMode, list = MODES) {
    const candidates = list.filter(m => m !== excludeMode);
    const pool = candidates.length > 0 ? candidates : list;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  if (!hubSave.assignedMode || !MODES.includes(hubSave.assignedMode)) {
    hubSave.assignedMode = pickRandomMode(null, MODES);
    persistHub();
  }
  if (!hubSave.assignedStudy || !STUDY_MODES.includes(hubSave.assignedStudy)) {
    hubSave.assignedStudy = pickRandomMode(null, STUDY_MODES);
    persistHub();
  }

  // 플로팅 포인트, 새 알 배너, 1000P 간식 당첨 모달, 저장/공유 팝업
  const floatingTexts = [];
  let eggBanner = null;      // { timer }
  let snackModal = null;     // { count, t }
  let syncModalOpen = false;
  let syncModalTab = 'sync'; // 'sync' | 'test'
  let cloudPinOpen = false;
  let cloudPinInput = '';
  let cloudPinError = false;
  const CLOUD_PIN = '0981';
  let syncNotice = '';
  let syncNoticeT = 0;
  let pendingUrlRestore = Sync ? Sync.getPendingUrlRestore() : null;

  function resetAllDailyGames() {
    [mathGame, racingGame, hanjaGame, jumpGame].forEach((g) => {
      if (g && g.resetDaily) g.resetDaily();
    });
    sfx('correct');
    showSyncNotice('💖 모든 게임 일일 도전 기회(3회) 초기화 완료!');
  }

  function showSyncNotice(msg) {
    syncNotice = msg;
    syncNoticeT = 2.6;
  }

  // 앱 시작 시 Firebase 클라우드와 자동 스마트 동기화!
  if (Sync && !pendingUrlRestore) {
    Sync.syncOnStartup().then((r) => {
      if (r && r.action === 'pulled') {
        const lastReload = sessionStorage.getItem('yiseo_synced_ts');
        if (String(r.updatedAt) !== lastReload) {
          sessionStorage.setItem('yiseo_synced_ts', String(r.updatedAt));
          location.reload();
        } else {
          showSyncNotice('☁️ 클라우드 최신 데이터 동기화 완료!');
        }
      }
    }).catch(() => {});
  }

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

  // 현재 배정된 게임+학습 클리어 시: 게임(4종)과 학습(3종)을 각각 랜덤 교체 + 3회 클리어마다 새 알 1개 지급!
  let farmGame = null;
  let testMode = false;
  function onModeCleared(clearedStudy) {
    if (testMode) return hubSave.assignedMode;
    hubSave.lastMode = hubSave.assignedMode;
    hubSave.clearedMissions = (hubSave.clearedMissions || 0) + 1;
    hubSave.assignedMode = pickRandomMode(hubSave.assignedMode, MODES);
    hubSave.assignedStudy = pickRandomMode(clearedStudy || hubSave.assignedStudy, STUDY_MODES);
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
    ctx.font = `${weight} ${sz}px "Jua", "NanumSquareRound", "Malgun Gothic", "Noto Sans KR", sans-serif`;
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    if (strokeCol) {
      ctx.strokeStyle = strokeCol; ctx.lineWidth = Math.max(3, sz / 5.2); ctx.lineJoin = 'round';
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = col; ctx.fillText(str, x, y);
    ctx.restore();
  };

  // 색상 밝기 조절 (3D 캔디 버튼 그라데이션용)
  function shadeColor(hex, percent) {
    if (typeof hex !== 'string' || !hex.startsWith('#') || hex.length !== 7) return hex;
    const num = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.max(0, (num >> 16) + percent));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + percent));
    const b = Math.min(255, Math.max(0, (num & 0x0000ff) + percent));
    return `rgb(${r},${g},${b})`;
  }

  // 탱글탱글한 3D 캔디 그라데이션 버튼
  const buttons = [];
  function button(x, y, w, h, label, onClick, bgOrOpt = '#ff6fa8', fg = '#fff', subText = '') {
    let bg = bgOrOpt, strokeCol = 'rgba(255,255,255,0.92)', textStroke = null, fontSize = 19, isDisabled = false;
    if (typeof bgOrOpt === 'object' && bgOrOpt !== null) {
      isDisabled = !!bgOrOpt.disabled;
      bg = isDisabled ? '#d9d2dc' : (bgOrOpt.color || '#ff7fb6');
      strokeCol = isDisabled ? '#b5a8bd' : (bgOrOpt.stroke || 'rgba(255,255,255,0.92)');
      textStroke = isDisabled ? '#998ca1' : (bgOrOpt.stroke || null);
      fontSize = bgOrOpt.size || 20;
    }
    buttons.push({ x, y, w, h, onClick, disabled: isDisabled });

    const radius = Math.min(24, h * 0.42);
    ctx.save();
    // 1. 부드러운 바닥 그림자
    ctx.fillStyle = 'rgba(35, 25, 60, 0.20)';
    rrect(x + 1, y + 7, w, h, radius);

    // 2. 3D 입체 하단 엣지 (어두운 톤)
    ctx.fillStyle = isDisabled ? '#adb5bd' : shadeColor(bg, -38);
    rrect(x, y + 4, w, h, radius);

    // 3. 상하 2톤 그라데이션 본체
    if (!isDisabled && typeof bg === 'string' && bg.startsWith('#') && bg.length === 7) {
      const grad = ctx.createLinearGradient(0, y, 0, y + h);
      grad.addColorStop(0, shadeColor(bg, 26));
      grad.addColorStop(0.55, bg);
      grad.addColorStop(1, shadeColor(bg, -14));
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = bg;
    }
    rrect(x, y, w, h, radius);

    // 4. 유리 광택 하이라이트 (캔디 느낌)
    if (!isDisabled) {
      const gloss = ctx.createLinearGradient(0, y + 3, 0, y + h * 0.46);
      gloss.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
      gloss.addColorStop(1, 'rgba(255, 255, 255, 0.04)');
      ctx.fillStyle = gloss;
      rrect(x + 10, y + 3, w - 20, Math.max(8, h * 0.42), radius * 0.65);
    }

    // 5. 화이트 외곽선
    ctx.strokeStyle = strokeCol; ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, radius); else ctx.rect(x, y, w, h);
    ctx.stroke();

    // 6. 선명한 텍스트 (살짝 그림자)
    const labelStroke = textStroke || (isDisabled ? null : 'rgba(40, 20, 60, 0.28)');
    if (subText) {
      text(label, x + w / 2, y + h / 2 - 9, fontSize, fg, 'center', labelStroke, 700);
      text(subText, x + w / 2, y + h / 2 + 12, 11.5, fg, 'center', null, 600);
    } else {
      text(label, x + w / 2, y + h / 2 + 1, fontSize, fg, 'center', labelStroke, 700);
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

  // ---------- 사운드 시스템 & 12월 크리스마스 오르골 배경음 ----------
  let actx = null;
  const isChristmasSeason = () => new Date().getMonth() === 11; // 12월 말까지 자동 활성!
  let bgmEnabled = true;
  try { bgmEnabled = localStorage.getItem('yiseo_bgm_muted') !== '1'; } catch (e) {}

  // 징글벨 + We Wish You a Merry Christmas 오르골 멜로디 (주파수 Hz, 박자, 부드러운 베이스 Hz)
  const XMAS_NOTES = [
    // Jingle Bells (C Major)
    [659.25, 1, 261.63], [659.25, 1, 0], [659.25, 2, 329.63],
    [659.25, 1, 261.63], [659.25, 1, 0], [659.25, 2, 329.63],
    [659.25, 1, 261.63], [783.99, 1, 0], [523.25, 1.5, 329.63], [587.33, 0.5, 0], [659.25, 4, 261.63],
    [698.46, 1, 349.23], [698.46, 1, 0], [698.46, 1.5, 349.23], [698.46, 0.5, 0],
    [698.46, 1, 261.63], [659.25, 1, 0], [659.25, 1, 329.63], [659.25, 1, 0],
    [659.25, 1, 293.66], [587.33, 1, 0], [587.33, 1, 293.66], [659.25, 1, 0], [587.33, 2, 392.00], [783.99, 2, 0],
    [659.25, 1, 261.63], [659.25, 1, 0], [659.25, 2, 329.63],
    [659.25, 1, 261.63], [659.25, 1, 0], [659.25, 2, 329.63],
    [659.25, 1, 261.63], [783.99, 1, 0], [523.25, 1.5, 329.63], [587.33, 0.5, 0], [659.25, 4, 261.63],
    [698.46, 1, 349.23], [698.46, 1, 0], [698.46, 1.5, 349.23], [698.46, 0.5, 0],
    [698.46, 1, 261.63], [659.25, 1, 0], [659.25, 1, 329.63], [659.25, 1, 0],
    [783.99, 1, 392.00], [783.99, 1, 0], [698.46, 1, 392.00], [587.33, 1, 0], [523.25, 4, 261.63],
    [0, 2, 0],
    // We Wish You a Merry Christmas (C Major)
    [392.00, 1, 0],
    [523.25, 1, 261.63], [523.25, 0.5, 0], [587.33, 0.5, 0], [523.25, 0.5, 0], [493.88, 0.5, 0],
    [440.00, 1, 349.23], [440.00, 1, 0], [440.00, 1, 0],
    [587.33, 1, 293.66], [587.33, 0.5, 0], [659.25, 0.5, 0], [587.33, 0.5, 0], [523.25, 0.5, 0],
    [493.88, 1, 392.00], [392.00, 1, 0], [392.00, 1, 0],
    [659.25, 1, 261.63], [659.25, 0.5, 0], [698.46, 0.5, 0], [659.25, 0.5, 0], [587.33, 0.5, 0],
    [523.25, 1, 349.23], [440.00, 1, 0], [392.00, 0.5, 0], [392.00, 0.5, 0],
    [440.00, 1, 293.66], [587.33, 1, 392.00], [493.88, 1, 0], [523.25, 3, 261.63],
    [0, 2, 0]
  ];
  let bgmTimer = null;
  let bgmIdx = 0;

  function playMusicBoxNote(freq, durSec, vol = 0.065) {
    if (!actx || !freq || actx.state !== 'running') return;
    try {
      const now = actx.currentTime;
      const o1 = actx.createOscillator(), g1 = actx.createGain();
      o1.type = 'sine';
      o1.frequency.setValueAtTime(freq, now);
      o1.connect(g1); g1.connect(actx.destination);
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.linearRampToValueAtTime(vol, now + 0.015);
      g1.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.18, durSec * 1.15));
      o1.start(now); o1.stop(now + Math.max(0.2, durSec * 1.2));

      // 부드러운 오르골 2배음 반짝임
      const o2 = actx.createOscillator(), g2 = actx.createGain();
      o2.type = 'triangle';
      o2.frequency.setValueAtTime(freq * 2, now);
      o2.connect(g2); g2.connect(actx.destination);
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.linearRampToValueAtTime(vol * 0.22, now + 0.01);
      g2.gain.exponentialRampToValueAtTime(0.0005, now + Math.min(0.28, durSec * 0.7));
      o2.start(now); o2.stop(now + Math.min(0.32, durSec * 0.75));
    } catch (e) {}
  }

  function stepChristmasBgm() {
    if (!bgmEnabled || !isChristmasSeason() || document.hidden || !actx || actx.state !== 'running') {
      bgmTimer = null;
      return;
    }
    const [freq, beats, bass] = XMAS_NOTES[bgmIdx % XMAS_NOTES.length];
    bgmIdx = (bgmIdx + 1) % XMAS_NOTES.length;
    const beatMs = 310;
    const durSec = (beats * beatMs) / 1000;
    if (freq > 0) playMusicBoxNote(freq, durSec, 0.058);
    if (bass > 0) playMusicBoxNote(bass, durSec * 1.4, 0.026);
    bgmTimer = setTimeout(stepChristmasBgm, Math.max(120, Math.round(beats * beatMs)));
  }

  function startChristmasBgm() {
    if (!bgmEnabled || !isChristmasSeason() || document.hidden || !actx) return;
    if (bgmTimer) return;
    if (actx.state === 'running') {
      stepChristmasBgm();
    } else if (actx.resume) {
      actx.resume().then(() => { if (!bgmTimer && bgmEnabled && !document.hidden) stepChristmasBgm(); }).catch(() => {});
    }
  }

  function stopChristmasBgm() {
    if (bgmTimer) { clearTimeout(bgmTimer); bgmTimer = null; }
  }

  function toggleBgm() {
    bgmEnabled = !bgmEnabled;
    try { localStorage.setItem('yiseo_bgm_muted', bgmEnabled ? '0' : '1'); } catch (e) {}
    if (bgmEnabled) { ensureAudio(); startChristmasBgm(); }
    else stopChristmasBgm();
    return bgmEnabled;
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopChristmasBgm();
      else if (bgmEnabled && isChristmasSeason() && actx) startChristmasBgm();
    });
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', stopChristmasBgm);
  }

  function ensureAudio() {
    try {
      if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
      if (actx && actx.state === 'suspended') {
        actx.resume().then(() => startChristmasBgm()).catch(() => {});
      } else {
        startChristmasBgm();
      }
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
    testMode = false;
    currentMode = 'hub';
    activeGame = null;
  }

  const common = {
    W, H, cv, ctx, sfx, circle, ellipse, heart, star, rrect, text, panel, button,
    art: Art,
    getTodayStr,
    isChristmasSeason,
    isBgmEnabled: () => bgmEnabled,
    isTestMode: () => testMode,
    toggleBgm,
    returnToHub,
    addPoints,
    spendPoints,
    getPoints: () => hubSave.points,
    getTodayPoints: () => { checkHubDaily(); return hubSave.todayPoints; },
    getTotalSpentPoints: () => hubSave.totalSpentPoints || 0,
    getClearedMissions: () => hubSave.clearedMissions || 0,
    getAssignedMode: () => hubSave.assignedMode,
    getAssignedStudy: () => hubSave.assignedStudy,
    getModeMeta: (m) => MODE_META[m],
    getStudyMeta: (s) => STUDY_META[s],
    launchAssignedStudy: () => {
      const sMode = hubSave.assignedStudy || 'math';
      const target = getGameByMode(sMode);
      if (target) {
        currentMode = sMode;
        activeGame = target;
        if (target.startQuizPhase) target.startQuizPhase();
        else if (target.startQuiz) target.startQuiz();
        return true;
      }
      return false;
    },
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
  const jumpGame = window.createJumpGame ? window.createJumpGame(common) : null;
  farmGame = window.createFarm ? window.createFarm(common) : null;

  function getGameByMode(mode) {
    if (mode === 'math') return mathGame;
    if (mode === 'racing') return racingGame;
    if (mode === 'hanja') return hanjaGame;
    if (mode === 'jump') return jumpGame;
    if (mode === 'farm') return farmGame;
    return null;
  }

  // 배정된 게임 + 마법 농장만 진입 허용 (다른 게임 임의 변경 차단!)
  function setMode(mode, force = false) {
    ensureAudio();
    sfx('click');
    if (mode === 'hub') { returnToHub(); return true; }
    if (mode !== 'farm' && !force && mode !== hubSave.assignedMode) return false;
    if (!force) testMode = false;

    const targetGame = getGameByMode(mode);
    if (targetGame) {
      currentMode = mode;
      activeGame = targetGame;
      if (targetGame.onEnter) targetGame.onEnter();
      return true;
    }
    return false;
  }

  // ---------- 메인 허브 렌더링 (고퀄리티 동화 게임 로고 & 폴리싱 레이아웃) ----------
  let hubTime = 0;
  function renderHub(dt) {
    hubTime += dt;
    checkHubDaily();

    // 1. 첨부 캐릭터 컨셉의 화창한 동화 초원 + 나비 배경
    if (Art) Art.drawMeadowBackdrop(ctx, W, H, hubTime, { horizonY: 465, showPath: true });

    // 2. 고퀄리티 입체 게임 로고: 위쪽 가운데 정렬 단독 배치
    ctx.save();
    ctx.font = '700 38px "Jua", "NanumSquareRound", "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    // 드롭 섀도우 레이어
    ctx.strokeStyle = 'rgba(180, 40, 105, 0.38)';
    ctx.lineWidth = 10;
    ctx.strokeText('이서의 대모험', W / 2, 57);
    // 두꺼운 화이트 외곽선
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 9;
    ctx.strokeText('이서의 대모험', W / 2, 53);
    // 핑크-코랄 그라데이션 글씨
    const titleGrad = ctx.createLinearGradient(0, 32, 0, 72);
    titleGrad.addColorStop(0, '#ff85c0');
    titleGrad.addColorStop(0.5, '#ff4f9a');
    titleGrad.addColorStop(1, '#e64980');
    ctx.fillStyle = titleGrad;
    ctx.fillText('이서의 대모험', W / 2, 53);
    ctx.restore();

    if (Art) {
      Art.sparkle(ctx, 48, 42, 9, '#ffe066', 0.85 + Math.sin(hubTime * 4) * 0.15);
      Art.sparkle(ctx, W - 48, 42, 9, '#ffe066', 0.85 + Math.cos(hubTime * 4) * 0.15);
      Art.sparkle(ctx, 72, 66, 5, '#ffffff', 0.7 + Math.cos(hubTime * 5) * 0.3);
      Art.sparkle(ctx, W - 72, 66, 5, '#ffffff', 0.7 + Math.sin(hubTime * 5) * 0.3);
    }

    // 3. 중앙 이서 원형 초상화 + 양옆 알/동물 친구 (나비와 절대 안 겹치게!)
    const farmAnimals = farmGame ? farmGame.animals.length : 0;
    const farmEggs = farmGame ? farmGame.eggs : 1;
    if (Art) {
      Art.drawYiseoPortrait(ctx, W / 2, 166, 62, hubTime);
      const list = farmGame ? farmGame.animals : [];
      if (list.length > 0) {
        Art.drawPet(ctx, list[0].speciesId, 54, 192, 0.92, hubTime, 'happy', list[0].accessory);
        if (list.length > 1) {
          Art.drawPet(ctx, list[1].speciesId, W - 54, 192, 0.92, hubTime + 0.7, 'happy', list[1].accessory);
        } else if (farmEggs > 0) {
          Art.drawEgg(ctx, W - 54, 190 + Math.sin(hubTime * 3) * 3, 0.72, hubTime, 0);
        }
      } else if (farmEggs > 0) {
        Art.drawEgg(ctx, 56, 190 + Math.sin(hubTime * 3) * 3, 0.75, hubTime, 0);
        Art.drawPet(ctx, 'bunny', W - 56, 192, 0.88, hubTime + 0.5, 'happy');
      }
    }

    // 4. 이서 사진 바로 아래: 3색 파스텔 미니 뱃지 (포인트 · 알 · 친구) + 골드 쿠키 게이지
    ctx.save();
    // 외곽 부드러운 그림자 + 화이트 유리 카드
    ctx.fillStyle = 'rgba(55, 75, 120, 0.13)';
    rrect(22, 250, W - 44, 78, 24);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    rrect(22, 246, W - 44, 78, 24);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();

    // 3개의 둥근 파스텔 알약 뱃지
    const pills = [
      { label: `⭐ ${hubSave.points} P`, bg: '#fff3bf', stroke: '#ffd43b', col: '#d9480f' },
      { label: `🥚 ${farmEggs}개`,        bg: '#fff0f6', stroke: '#ffadd2', col: '#d63384' },
      { label: `🐾 ${farmAnimals}마리`,   bg: '#e6fcf5', stroke: '#96f2d7', col: '#099268' }
    ];
    const pw = 94, pgap = 8, px0 = (W - (pw * 3 + pgap * 2)) / 2;
    pills.forEach((pl, i) => {
      const px = px0 + i * (pw + pgap), py = 256;
      ctx.fillStyle = pl.bg; rrect(px, py, pw, 34, 14);
      ctx.strokeStyle = pl.stroke; ctx.lineWidth = 1.8; ctx.stroke();
      text(pl.label, px + pw / 2, py + 17.5, 15, pl.col, 'center', null, 700);
    });

    // 골드 그라데이션 쿠키 게이지 바
    const spent = hubSave.totalSpentPoints || 0;
    const snackProg = spent % 1000;
    const barX = 36, barY = 300, barW = W - 72, barH = 14;
    ctx.fillStyle = '#f1f3f5'; rrect(barX, barY, barW, barH, 7);
    const fillW = Math.max(12, barW * (snackProg / 1000));
    const gBar = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    gBar.addColorStop(0, '#ffd43b'); gBar.addColorStop(1, '#ff922b');
    ctx.fillStyle = gBar; rrect(barX, barY, fillW, barH, 7);
    text(`🍪 ${snackProg} / 1000 P`, W / 2, barY + 7.5, 10, '#5c3d7a', 'center', null, 700);
    ctx.restore();

    // 5. 3D 캔디 게임 출발 버튼 (랜덤 게임 + 랜덤 학습 조합 표시!)
    const mode = hubSave.assignedMode;
    const meta = MODE_META[mode];
    const studyMeta = STUDY_META[hubSave.assignedStudy] || STUDY_META.math;
    const assignedGame = getGameByMode(mode);
    const curLvl = assignedGame ? assignedGame.level : 1;

    button(32, 350, W - 64, 70, `${meta.icon} ${meta.name} + ${studyMeta.name}`, () => {
      setMode(mode);
    }, meta.color, '#ffffff', `게임(Lv.${curLvl}) 클리어 후 ${studyMeta.icon} ${studyMeta.name}!`);

    // 6. 3D 캔디 마법 농장 버튼
    button(32, 440, W - 64, 66, '🏡  이서의 마법 농장', () => {
      setMode('farm');
    }, '#40c057', '#ffffff');

    // 7. 버전만 아주 심플하게 & 상단 미니 버튼 (좌측: 12월 크리스마스 BGM 토글 / 우측: ☁️ 저장·공유)
    if (isChristmasSeason()) {
      button(12, 12, 38, 36, bgmEnabled ? '🎄' : '🔇', () => {
        toggleBgm();
      }, bgmEnabled ? '#e03131' : '#adb5bd', '#ffffff');
    }
    button(W - 50, 12, 38, 36, '☁️', () => {
      cloudPinOpen = true;
      cloudPinInput = '';
      cloudPinError = false;
      syncModalTab = 'sync';
    }, '#74c0fc', '#ffffff');

    text('v4.9.11', W / 2, H - 16, 10.5, 'rgba(255,255,255,0.85)', 'center', 'rgba(60,90,40,0.45)', 700);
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

    // 🔒 구름 버튼 보호자 비밀번호(0981) 입력 모달
    if (cloudPinOpen) {
      ctx.save();
      ctx.fillStyle = 'rgba(20, 15, 40, 0.68)';
      ctx.fillRect(0, 0, W, H);
      panel(112, 412, 290);

      text('🔒 보호자 비밀번호', W / 2, 146, 20, '#5f3dc4', 'center', null, 800);
      text('숫자 4자리를 입력하세요', W / 2, 174, 12.5, '#868e96', 'center', null, 600);

      // 4자리 PIN 표시 박스
      for (let i = 0; i < 4; i++) {
        const bx = 76 + i * 54;
        const by = 196;
        ctx.fillStyle = cloudPinError ? '#fff5f5' : '#f8f9fa';
        rrect(bx, by, 44, 48, 12);
        ctx.strokeStyle = cloudPinError ? '#fa5252' : (i < cloudPinInput.length ? '#7048e8' : '#dee2e6');
        ctx.lineWidth = 2.5;
        ctx.stroke();
        if (i < cloudPinInput.length) {
          text('●', bx + 22, by + 24, 20, '#5f3dc4', 'center', null, 800);
        }
      }

      if (cloudPinError) {
        text('비밀번호가 올바르지 않아요!', W / 2, 260, 12, '#e03131', 'center', null, 700);
      }

      const pressDigit = (d) => {
        if (cloudPinInput.length >= 4) return;
        cloudPinError = false;
        cloudPinInput += d;
        if (cloudPinInput.length === 4) {
          if (cloudPinInput === CLOUD_PIN) {
            cloudPinOpen = false;
            cloudPinInput = '';
            cloudPinError = false;
            syncModalOpen = true;
            sfx('correct');
          } else {
            cloudPinError = true;
            cloudPinInput = '';
            sfx('hit');
          }
        }
      };

      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '닫기'];
      keys.forEach((k, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const kx = 64 + col * 80;
        const ky = 278 + row * 56;
        const bg = k === '닫기' ? '#adb5bd' : (k === '⌫' ? '#ffa94d' : '#74c0fc');
        button(kx, ky, 72, 48, k, () => {
          if (k === '닫기') {
            cloudPinOpen = false;
            cloudPinInput = '';
            cloudPinError = false;
          } else if (k === '⌫') {
            cloudPinError = false;
            cloudPinInput = cloudPinInput.slice(0, -1);
          } else {
            pressDigit(k);
          }
        }, bg, '#ffffff');
      });
      ctx.restore();
    }

    // ☁️ 데이터 저장 & 공유 / 게임 테스트 팝업
    if (syncModalOpen && Sync) {
      ctx.save();
      ctx.fillStyle = 'rgba(20, 15, 40, 0.62)';
      ctx.fillRect(0, 0, W, H);
      panel(68, 498, 326);

      // 상단 탭 전환: [☁️ 저장 · 공유] / [🎮 게임 테스트]
      button(32, 82, 144, 38, '☁️ 저장 · 공유', () => { syncModalTab = 'sync'; }, syncModalTab === 'sync' ? '#5f3dc4' : '#dee2e6', syncModalTab === 'sync' ? '#ffffff' : '#495057');
      button(184, 82, 144, 38, '🎮 게임 테스트', () => { syncModalTab = 'test'; }, syncModalTab === 'test' ? '#ff6fa8' : '#dee2e6', syncModalTab === 'test' ? '#ffffff' : '#495057');

      const sum = Sync.summarizeState(Sync.exportState());
      text(`⭐${sum.points}P · 🥚${sum.eggs}개 · 🐾${sum.animals}마리 · Lv.${sum.mathLv}/${sum.racingLv}/${sum.hanjaLv}`, W / 2, 136, 11.5, '#d63384', 'center', null, 700);

      if (syncModalTab === 'test') {
        text('1단계 액션 게임 (임의 실행)', W / 2, 166, 13, '#5f3dc4', 'center', null, 800);
        const launchTestAction = (m) => { syncModalOpen = false; testMode = true; setMode(m, true); };
        const launchTestStudy = (s) => {
          syncModalOpen = false;
          testMode = true;
          const target = getGameByMode(s);
          if (target) {
            currentMode = s;
            activeGame = target;
            if (target.startQuizPhase) target.startQuizPhase();
            else if (target.startQuiz) target.startQuiz();
          }
        };
        button(32, 182, 144, 46, '🚀 별 마법 슈팅', () => launchTestAction('math'), '#ff6fa8', '#ffffff');
        button(184, 182, 144, 46, '🏎️ 3D 자동차', () => launchTestAction('racing'), '#845ef7', '#ffffff');
        button(32, 236, 144, 46, '🍓 과일 받기', () => launchTestAction('hanja'), '#20c997', '#ffffff');
        button(184, 236, 144, 46, '🏃‍♀️ 이서 점프', () => launchTestAction('jump'), '#ff85c0', '#ffffff');

        text('2단계 학습 퀴즈 (임의 실행)', W / 2, 306, 13, '#d9480f', 'center', null, 800);
        button(32, 322, 94, 46, '🔢 수학', () => launchTestStudy('math'), '#4dabf7', '#ffffff');
        button(133, 322, 94, 46, '🔤 영단어', () => launchTestStudy('racing'), '#9775fa', '#ffffff');
        button(234, 322, 94, 46, '📜 한자', () => launchTestStudy('hanja'), '#38d9a9', '#ffffff');

        button(32, 386, 296, 46, '🏡 이서의 마법 농장 바로가기', () => { syncModalOpen = false; setMode('farm', true); }, '#40c057', '#ffffff');
        button(32, 440, 296, 46, '💖 일일 게임 기회 초기화 (3/3회)', resetAllDailyGames, '#ff6fa8', '#ffffff');
      } else {

      // 1) 원클릭 공유 링크 복사 (카톡으로 다른 폰에 보내기 최고!)
      button(34, 158, 292, 54, '🔗 공유 링크 복사 (카톡 전송)', () => {
        const url = Sync.exportShareUrl();
        Sync.copyText(url).then((ok) => {
          showSyncNotice(ok ? '✅ 공유 링크 복사 완료! 카톡으로 보내세요' : '복사 실패 — 코드 복사를 이용하세요');
        });
      }, '#ff6fa8', '#ffffff', '다른 폰에서 링크만 누르면 바로 복원!');

      // 2) 백업 코드 복사 / 붙여넣기
      button(34, 224, 142, 52, '📋 코드 복사', () => {
        const code = Sync.exportCode();
        Sync.copyText(code).then((ok) => {
          showSyncNotice(ok ? '✅ 백업 코드가 복사되었어요!' : '복사에 실패했어요');
        });
      }, '#845ef7', '#ffffff');

      button(184, 224, 142, 52, '📥 코드 입력', () => {
        const inp = window.prompt('공유 코드(YISEO1...) 또는 공유 링크를 붙여넣으세요:');
        if (!inp) return;
        try {
          Sync.importCode(inp);
          alert('데이터를 성공적으로 불러왔어요! 화면을 새로고침합니다.');
          location.reload();
        } catch (err) {
          showSyncNotice('❌ ' + (err.message || '코드 형식이 올바르지 않아요'));
        }
      }, '#4dabf7', '#ffffff');

      // 3) 파일 저장 / 불러오기
      button(34, 288, 142, 50, '💾 파일 백업', () => {
        Sync.downloadBackupFile();
        showSyncNotice('✅ 백업 파일(.json)을 저장했어요!');
      }, '#40c057', '#ffffff');

      button(184, 288, 142, 50, '📂 파일 복원', () => {
        Sync.pickAndImportFile(() => {
          alert('백업 파일을 불러왔어요! 화면을 새로고침합니다.');
          location.reload();
        }, (msg) => showSyncNotice('❌ ' + msg));
      }, '#20c997', '#ffffff');

      // 4) 실시간 클라우드 동기화 (선택: Firebase RTDB URL 연결)
      const cCfg = Sync.getCloudConfig();
      const cloudLabel = cCfg.enabled && cCfg.url ? '☁️ 클라우드 연결됨 (수동 동기화)' : '☁️ 실시간 클라우드 연결 (선택)';
      button(34, 350, 292, 52, cloudLabel, () => {
        if (cCfg.enabled && cCfg.url) {
          Sync.pushCloud().then(() => showSyncNotice('☁️ 클라우드에 저장했어요!')).catch((e) => showSyncNotice('❌ ' + e.message));
        } else {
          const url = window.prompt('Firebase Realtime DB URL을 입력하세요\n(예: https://my-app-default-rtdb.firebaseio.com)', cCfg.url || '');
          if (!url) return;
          const fam = window.prompt('가족 공유 방 이름 (영문/숫자, 예: yiseo)', cCfg.familyId || 'yiseo') || 'yiseo';
          Sync.saveCloudConfig({ url: url.trim(), familyId: fam.trim(), enabled: true, lastSync: 0 });
          Sync.pushCloud().then(() => showSyncNotice('✅ 클라우드 자동 동기화 연결 완료!')).catch((e) => showSyncNotice('❌ ' + e.message));
        }
      }, '#ffa94d', '#ffffff', cCfg.enabled ? `방 이름: ${cCfg.familyId}` : '여러 기기 자동 동기화 (Firebase 무료 DB)');

      if (cCfg.enabled && cCfg.url) {
        button(34, 412, 142, 42, '⬇️ 클라우드 받기', () => {
          Sync.pullCloud().then((r) => {
            if (r.ok) { alert('클라우드 데이터를 불러왔어요!'); location.reload(); }
            else showSyncNotice(r.reason);
          }).catch((e) => showSyncNotice('❌ ' + e.message));
        }, '#74c0fc', '#ffffff');
        button(184, 412, 142, 42, '연결 해제', () => {
          Sync.saveCloudConfig({ url: '', familyId: 'yiseo', enabled: false, lastSync: 0 });
          showSyncNotice('클라우드 연결을 해제했어요');
        }, '#adb5bd', '#ffffff');
      }
      button(34, 460, 292, 36, '💖 일일 게임 기회 초기화 (3/3회)', resetAllDailyGames, '#ff6fa8', '#ffffff');
      } // end syncModalTab === 'sync'

      button(90, 502, 180, 44, '닫기', () => { syncModalOpen = false; }, '#adb5bd', '#ffffff');
      ctx.restore();
    }

    // 🎁 공유 링크(#restore=...)로 열었을 때 원클릭 복원 확인 팝업!
    if (pendingUrlRestore && Sync) {
      const s = pendingUrlRestore.summary;
      ctx.save();
      ctx.fillStyle = 'rgba(20, 15, 40, 0.72)';
      ctx.fillRect(0, 0, W, H);
      panel(150, 320, 320);

      text('🎁 공유된 이서 데이터 발견!', W / 2, 192, 20, '#d63384', 'center', null, 800);
      ctx.fillStyle = '#fff9db';
      rrect(36, 218, W - 72, 108, 16);
      ctx.strokeStyle = '#fcc419'; ctx.lineWidth = 2; ctx.stroke();
      text(`⭐ 포인트: ${s.points} P`, W / 2, 242, 16, '#d9480f', 'center', null, 800);
      text(`🥚 알: ${s.eggs}개  |  🐾 동물 친구: ${s.animals}마리`, W / 2, 272, 14, '#099268', 'center', null, 700);
      text(`레벨: 숫자 Lv.${s.mathLv} · 영어 Lv.${s.racingLv} · 한자 Lv.${s.hanjaLv}`, W / 2, 302, 12.5, '#5f3dc4', 'center', null, 700);

      button(44, 344, 272, 54, '✅ 이 데이터 불러오기!', () => {
        Sync.applyState(pendingUrlRestore.snapshot);
        Sync.clearUrlHash();
        pendingUrlRestore = null;
        location.reload();
      }, '#40c057', '#ffffff');

      button(95, 410, 170, 42, '취소 (유지하기)', () => {
        Sync.clearUrlHash();
        pendingUrlRestore = null;
      }, '#adb5bd', '#ffffff');
      ctx.restore();
    }

    // 토스트 알림 배너
    if (syncNoticeT > 0 && syncNotice) {
      syncNoticeT -= dt;
      ctx.save();
      ctx.fillStyle = 'rgba(40, 30, 65, 0.9)';
      rrect(22, H - 84, W - 44, 42, 14);
      text(syncNotice, W / 2, H - 63, 12.5, '#ffffff', 'center', null, 700);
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
    if (snackModal || cloudPinOpen || syncModalOpen || pendingUrlRestore) return;
    if (activeGame && activeGame.onPointerDown) activeGame.onPointerDown(p);
  }

  function handlePointerMove(e) {
    if (snackModal || cloudPinOpen || syncModalOpen || pendingUrlRestore || !activeGame || !activeGame.onPointerMove) return;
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
    if (pendingUrlRestore) { Sync.clearUrlHash(); pendingUrlRestore = null; return true; }
    if (cloudPinOpen) { cloudPinOpen = false; cloudPinInput = ''; cloudPinError = false; return true; }
    if (syncModalOpen) { syncModalOpen = false; return true; }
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
      return;
    }
    if (activeGame && activeGame.onKeyDown && activeGame.onKeyDown(e)) {
      e.preventDefault();
    }
  });
  addEventListener('keyup', (e) => {
    if (activeGame && activeGame.onKeyUp) activeGame.onKeyUp(e);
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
  window.__jump = jumpGame;
  window.__farm = farmGame;
})();
