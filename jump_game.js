// 이서 점프! (크롬 공룡 점프 스타일 이서 러너 미니게임)
(function (root) {
  'use strict';

  function createJumpGame(common) {
    const { W, H, ctx, sfx, circle, ellipse, star, rrect, text, panel, button, returnToHub } = common;

    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const rnd = (a, b) => a + Math.random() * (b - a);

    const SAVE_KEY = 'yiseo_jump_v1';
    const save = { bestScore: 0 };
    try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) {}
    const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

    // 지형 및 물리 상수
    const GROUND_Y = 472;
    const PLAYER_X = 76;
    const GRAVITY = 1580;
    const JUMP_VY = -575;
    const DOUBLE_JUMP_VY = -510;
    const FAST_FALL_G = 3200;

    // 상태: 'title', 'play', 'pause', 'over'
    let state = 'title';
    let time = 0;
    let runTime = 0;
    let score = 0;
    let bonusScore = 0;
    let distance = 0;
    let lastMilestone = 0;
    let milestoneFlash = 0;
    let isNewRecord = false;
    let speed = 225;

    // 이서 물리 상태
    let playerY = GROUND_Y;
    let playerVy = 0;
    let jumpsLeft = 2;
    let isDucking = false;
    let jumpSpinT = 0;
    let shakeTime = 0;

    // 장애물, 별사탕, 배경 요소
    let obstacles = []; // [{ kind, x, y, w, h, variant, bobPhase }]
    let stars = [];     // [{ x, y, r, taken, bob }]
    let spawnTimer = 1.0;
    let groundScroll = 0;
    let clouds = [
      { x: 60, y: 110, sc: 0.9, spd: 22 },
      { x: 210, y: 84, sc: 1.15, spd: 16 },
      { x: 330, y: 138, sc: 0.75, spd: 28 }
    ];
    let groundDots = [];
    for (let i = 0; i < 18; i++) {
      groundDots.push({ x: i * 24 + rnd(0, 12), y: GROUND_Y + rnd(10, 44), w: rnd(3, 10), kind: i % 5 });
    }
    let nightStars = [];
    for (let i = 0; i < 24; i++) {
      nightStars.push({ x: rnd(12, W - 12), y: rnd(45, GROUND_Y - 120), r: rnd(1.2, 2.6), phase: rnd(0, 6.28) });
    }

    // 파티클
    let particles = [];
    function spawnParticles(x, y, color, count = 10) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 35 + Math.random() * 115;
        particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 25,
          color,
          size: 3 + Math.random() * 4,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8
        });
      }
    }

    function startRun() {
      state = 'play';
      runTime = 0;
      score = 0;
      bonusScore = 0;
      distance = 0;
      lastMilestone = 0;
      milestoneFlash = 0;
      isNewRecord = false;
      speed = 225;
      playerY = GROUND_Y;
      playerVy = 0;
      jumpsLeft = 2;
      isDucking = false;
      jumpSpinT = 0;
      shakeTime = 0;
      obstacles = [];
      stars = [];
      particles = [];
      spawnTimer = 0.85;
      sfx('start');
    }

    function doJump() {
      if (state === 'title' || state === 'over') {
        startRun();
        return;
      }
      if (state !== 'play') return;

      if (playerY >= GROUND_Y - 1) {
        playerVy = JUMP_VY;
        jumpsLeft = 1;
        isDucking = false;
        sfx('shoot');
        spawnParticles(PLAYER_X, GROUND_Y + 4, '#ffffff', 7);
      } else if (jumpsLeft > 0) {
        // 2단 점프!
        playerVy = DOUBLE_JUMP_VY;
        jumpsLeft = 0;
        isDucking = false;
        jumpSpinT = 0.45;
        sfx('correct');
        spawnParticles(PLAYER_X, playerY + 12, '#ffd43b', 12);
      }
    }

    function setDuck(down) {
      if (state !== 'play') return;
      isDucking = !!down;
    }

    function spawnObstacle() {
      // 점수가 오를수록 하늘 장애물(먹구름/벌) 등장!
      const canFly = score >= 120;
      const roll = Math.random();

      if (canFly && roll < 0.32) {
        // 공중 장애물 (낮은 높이: 점프로 넘기 / 높은 높이: 아래로 지나가기)
        const high = Math.random() < 0.52;
        obstacles.push({
          kind: 'cloud',
          x: W + 34,
          y: high ? GROUND_Y - 68 : GROUND_Y - 26,
          w: 36,
          h: 26,
          bobPhase: rnd(0, 6.28)
        });
      } else {
        // 지상 선인장 / 꽃덤불 / 버섯 장애물
        const types = ['cactus', 'cactus2', 'mushroom'];
        const kind = types[rand(0, types.length - 1)];
        const w = kind === 'cactus2' ? 42 : (kind === 'cactus' ? 24 : 30);
        const h = kind === 'cactus2' ? 44 : (kind === 'cactus' ? 48 : 34);
        obstacles.push({
          kind,
          x: W + 34,
          y: GROUND_Y,
          w,
          h,
          bobPhase: 0
        });
      }

      // 가끔 보너스 별사탕 배치
      if (Math.random() < 0.45) {
        stars.push({
          x: W + 115,
          y: GROUND_Y - rnd(54, 118),
          r: 12,
          taken: false,
          bob: rnd(0, 6.28)
        });
      }
    }

    function updatePlay(dt) {
      runTime += dt;
      speed = Math.min(440, 225 + runTime * 4.2);
      distance += speed * dt * 0.055;
      score = Math.floor(distance) + bonusScore;

      // 100점 단위 마일스톤 축하!
      const curMile = Math.floor(score / 100);
      if (curMile > lastMilestone && score >= 100) {
        lastMilestone = curMile;
        milestoneFlash = 0.85;
        sfx('win');
      }
      if (milestoneFlash > 0) milestoneFlash = Math.max(0, milestoneFlash - dt);

      // 이서 점프 물리
      const g = (isDucking && playerY < GROUND_Y) ? FAST_FALL_G : GRAVITY;
      playerVy += g * dt;
      playerY += playerVy * dt;

      if (playerY >= GROUND_Y) {
        playerY = GROUND_Y;
        playerVy = 0;
        jumpsLeft = 2;
      }

      if (jumpSpinT > 0) jumpSpinT = Math.max(0, jumpSpinT - dt);

      // 배경 & 바닥 스크롤
      groundScroll = (groundScroll + speed * dt) % 48;
      for (const gd of groundDots) {
        gd.x -= speed * dt;
        if (gd.x < -20) {
          gd.x = W + rnd(4, 24);
          gd.y = GROUND_Y + rnd(10, 44);
        }
      }
      for (const c of clouds) {
        c.x -= (c.spd + speed * 0.06) * dt;
        if (c.x < -55) c.x = W + 55;
      }

      // 스폰
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnObstacle();
        const minGap = Math.max(0.68, 1.38 - (speed - 225) / 340);
        spawnTimer = rnd(minGap, minGap + 0.55);
      }

      // 플레이어 히트박스 (관대하고 공정한 크롬 공룡 스타일 판정)
      const duckOffset = (isDucking && playerY >= GROUND_Y - 1) ? 14 : 0;
      const pLeft = PLAYER_X - 13;
      const pRight = PLAYER_X + 13;
      const pTop = playerY - 46 + duckOffset;
      const pBottom = playerY - 4;

      // 별사탕 수집
      for (let i = stars.length - 1; i >= 0; i--) {
        const st = stars[i];
        st.x -= speed * dt;
        st.bob += dt * 5;
        const sy = st.y + Math.sin(st.bob) * 5;
        if (!st.taken && Math.abs(st.x - PLAYER_X) < 28 && sy > pTop - 12 && sy < pBottom + 12) {
          st.taken = true;
          bonusScore += 25;
          sfx('correct');
          spawnParticles(st.x, sy, '#ffd43b', 14);
          stars.splice(i, 1);
          continue;
        }
        if (st.x < -30) stars.splice(i, 1);
      }

      // 장애물 이동 및 충돌 체크
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const ob = obstacles[i];
        const obSpd = ob.kind === 'cloud' ? speed * 1.12 : speed;
        ob.x -= obSpd * dt;
        ob.bobPhase += dt * 5;

        const obY = ob.kind === 'cloud' ? ob.y + Math.sin(ob.bobPhase) * 4 : ob.y;
        const oLeft = ob.x - ob.w * 0.42;
        const oRight = ob.x + ob.w * 0.42;
        const oTop = obY - ob.h * 0.88;
        const oBottom = obY - 2;

        if (pRight > oLeft && pLeft < oRight && pBottom > oTop && pTop < oBottom) {
          // 충돌! 게임 오버
          sfx('hit');
          shakeTime = 0.28;
          spawnParticles(PLAYER_X, playerY - 22, '#ff6fa8', 18);
          spawnParticles(PLAYER_X, playerY - 22, '#ffd43b', 10);
          if (score > (save.bestScore || 0)) {
            save.bestScore = score;
            isNewRecord = true;
            persist();
          }
          state = 'over';
          return;
        }

        if (ob.x < -50) obstacles.splice(i, 1);
      }
    }

    // ---------- 드로잉 ----------
    function drawSceneBackground() {
      // 크롬 공룡처럼 점수(500점 주기)에 따라 낮 <-> 밤 부드러운 전환!
      const cycle = (Math.floor(score / 400) % 2 === 1);
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      if (cycle) {
        sky.addColorStop(0, '#1f1b3a');
        sky.addColorStop(0.6, '#3b2d66');
        sky.addColorStop(1, '#5f3dc4');
      } else {
        sky.addColorStop(0, '#74c0fc');
        sky.addColorStop(0.65, '#c5f6fa');
        sky.addColorStop(1, '#fff3bf');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, GROUND_Y);

      if (cycle) {
        // 밤하늘 별 & 초승달
        for (const ns of nightStars) {
          ctx.fillStyle = `rgba(255, 249, 219, ${0.45 + 0.5 * Math.sin(time * 3 + ns.phase)})`;
          circle(ns.x, ns.y, ns.r);
        }
        ctx.fillStyle = '#fff3bf';
        circle(W - 64, 108, 20);
        ctx.fillStyle = '#2b244e';
        circle(W - 56, 102, 17);
      } else {
        // 낮 태양
        ctx.fillStyle = 'rgba(255, 236, 153, 0.45)';
        circle(W - 66, 108, 30);
        ctx.fillStyle = '#ffe066';
        circle(W - 66, 108, 18);
      }

      // 구름
      ctx.fillStyle = cycle ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.88)';
      for (const c of clouds) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(c.sc, c.sc);
        ellipse(0, 0, 26, 11);
        ellipse(-14, 3, 15, 8);
        ellipse(14, 3, 16, 8);
        ctx.restore();
      }

      // 먼 언덕
      ctx.fillStyle = cycle ? '#364fc7' : '#b2f2bb';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= W; x += 24) {
        const hy = GROUND_Y - 18 - Math.sin((x + groundScroll * 0.4) * 0.025) * 12;
        ctx.lineTo(x, hy);
      }
      ctx.lineTo(W, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      // 땅 (크롬 공룡 느낌의 수평선 + 잔디 + 자갈)
      const groundGrad = ctx.createLinearGradient(0, GROUND_Y, 0, H);
      groundGrad.addColorStop(0, cycle ? '#2b8a3e' : '#8ce99a');
      groundGrad.addColorStop(0.14, cycle ? '#212529' : '#e6fcf5');
      groundGrad.addColorStop(1, cycle ? '#161426' : '#c3fae8');
      ctx.fillStyle = groundGrad;
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

      ctx.strokeStyle = cycle ? '#69db7c' : '#40c057';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(W, GROUND_Y);
      ctx.stroke();

      // 달리는 바닥 자갈/풀 점들
      for (const gd of groundDots) {
        ctx.fillStyle = gd.kind === 0 ? '#ff85c0' : (cycle ? 'rgba(255,255,255,0.2)' : 'rgba(64,192,87,0.35)');
        if (gd.kind === 0) circle(gd.x, gd.y, 2.8);
        else ctx.fillRect(gd.x, gd.y, gd.w, 2.5);
      }
    }

    function drawObstacle(ob) {
      const y = ob.kind === 'cloud' ? ob.y + Math.sin(ob.bobPhase) * 4 : ob.y;
      ctx.save();
      ctx.translate(ob.x, y);

      if (ob.kind === 'cloud') {
        // 날아오는 심술 먹구름
        ctx.fillStyle = '#5f3dc4';
        circle(-10, -12, 11);
        circle(10, -12, 11);
        circle(0, -18, 13);
        ctx.fillStyle = '#7950f2';
        ellipse(0, -10, 18, 10);
        // 찡그린 눈
        ctx.fillStyle = '#fff';
        circle(-6, -12, 3.2);
        circle(6, -12, 3.2);
        ctx.fillStyle = '#2b2440';
        circle(-6, -12, 1.6);
        circle(6, -12, 1.6);
      } else if (ob.kind === 'mushroom') {
        // 톡톡 튀는 뾰족 버섯 장애물
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        ellipse(0, 1, 14, 4);
        ctx.fillStyle = '#fff3bf';
        rrect(-7, -16, 14, 16, 5);
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
        ctx.arc(0, -16, 15, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        circle(-6, -22, 3);
        circle(5, -24, 2.5);
        circle(1, -18, 2);
      } else {
        // 크롬 공룡 오마주: 귀여운 선인장(1개 또는 2개)!
        const count = ob.kind === 'cactus2' ? 2 : 1;
        for (let c = 0; c < count; c++) {
          const ox = count === 2 ? (c === 0 ? -10 : 10) : 0;
          const ch = c === 1 ? 36 : 46;
          ctx.fillStyle = 'rgba(0,0,0,0.14)';
          ellipse(ox, 1, 10, 3.5);
          ctx.fillStyle = '#2b8a3e';
          rrect(ox - 5.5, -ch, 11, ch, 5);
          // 팔
          rrect(ox - 12, -ch * 0.65, 8, 5, 2.5);
          rrect(ox - 12, -ch * 0.65 - 10, 5, 13, 2.5);
          rrect(ox + 4, -ch * 0.5, 8, 5, 2.5);
          rrect(ox + 7, -ch * 0.5 - 9, 5, 12, 2.5);
          // 꼭대기 꽃 포인트
          ctx.fillStyle = '#ff85c0';
          circle(ox, -ch - 2, 3.5);
        }
      }
      ctx.restore();
    }

    function drawPlayer() {
      const isGrounded = playerY >= GROUND_Y - 1;
      const duckScaleY = (isDucking && isGrounded) ? 0.72 : 1.0;
      const duckScaleX = (isDucking && isGrounded) ? 1.18 : 1.0;
      const drawY = playerY - (isDucking && isGrounded ? 18 : 28);

      // 지면 그림자
      const heightRatio = clamp((GROUND_Y - playerY) / 140, 0, 1);
      ctx.fillStyle = `rgba(30, 20, 60, ${0.22 * (1 - heightRatio * 0.6)})`;
      ellipse(PLAYER_X, GROUND_Y + 2, 20 * (1 - heightRatio * 0.35), 5.5);

      ctx.save();
      ctx.translate(PLAYER_X, drawY);
      ctx.scale(duckScaleX, duckScaleY);
      if (common.art && common.art.drawYiseo) {
        const useAction = jumpSpinT > 0 ? 'dance' : null;
        const actionP = jumpSpinT > 0 ? (1 - jumpSpinT / 0.45) : 0;
        common.art.drawYiseo(ctx, 0, 0, 0.88, state === 'play' ? runTime : time, false, {
          walking: state === 'play' && isGrounded && !isDucking,
          action: useAction,
          actionP
        });
      } else {
        ctx.fillStyle = '#ff6fa8';
        circle(0, 0, 18);
      }
      ctx.restore();
    }

    function render(dt) {
      time += dt;
      if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      if (state === 'play') updatePlay(dt);

      ctx.save();
      if (shakeTime > 0) {
        const mag = shakeTime * 12;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      drawSceneBackground();

      // 별사탕
      for (const st of stars) {
        const sy = st.y + Math.sin(st.bob) * 5;
        ctx.fillStyle = '#ffd43b';
        star(st.x, sy, st.r, st.r * 0.48, 5);
        ctx.fillStyle = '#fff9db';
        circle(st.x - 2, sy - 2, 2.5);
      }

      // 장애물
      for (const ob of obstacles) {
        drawObstacle(ob);
      }

      // 이서 캐릭터
      drawPlayer();

      // 파티클
      for (const p of particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        circle(p.x, p.y, p.size);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // 상단 HUD (크롬 공룡 HI / SCORE 스타일)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fillRect(0, 0, W, 56);
      button(10, 10, 52, 34, '🏠', () => { state = 'title'; returnToHub(); }, '#fff', '#ff6fa8');

      const hiStr = String(Math.max(save.bestScore || 0, score)).padStart(5, '0');
      const scStr = String(score).padStart(5, '0');
      text(`HI ${hiStr}`, W - 108, 28, 15, '#868e96', 'right', null, 800);
      const scoreColor = milestoneFlash > 0 ? '#ff4f9a' : '#4a2350';
      text(scStr, W - 18, 28, 19, scoreColor, 'right', null, 800);

      // 하단 조작 안내
      if (state === 'play') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        rrect(24, H - 44, W - 48, 30, 15);
        text('화면 터치 / 스페이스바: 점프 (한 번 더 누르면 2단 점프!)', W / 2, H - 29, 11, '#5f3dc4', 'center', null, 700);
      }

      // 타이틀 오버레이
      if (state === 'title') {
        panel(160, 260);
        text('🏃‍♀️ 이서 점프!', W / 2, 206, 30, '#ff4f9a', 'center', '#fff', 800);
        text('선인장과 먹구름을 피해 달려요!', W / 2, 244, 14, '#5f3dc4', 'center', null, 700);
        text(`🏆 최고 기록: ${save.bestScore || 0} 점`, W / 2, 282, 16, '#d9480f', 'center', null, 800);
        text('터치/스페이스바: 점프 & 2단 점프 ✨', W / 2, 314, 12.5, '#495057', 'center', null, 600);
        button(54, 344, 252, 62, '▶ 달리기 출발! 💨', () => startRun(), '#ff6fa8', '#ffffff');
      }

      // 일시정지
      if (state === 'pause') {
        ctx.fillStyle = 'rgba(20, 15, 45, 0.5)';
        ctx.fillRect(0, 0, W, H);
        panel(200, 210);
        text('⏸️ 일시정지', W / 2, 245, 24, '#ff4f9a', 'center', '#fff', 800);
        button(65, 285, 230, 52, '▶ 계속 달리기', () => { state = 'play'; }, '#ff6fa8', '#ffffff');
        button(85, 350, 190, 44, '🏠 메인 마을로', () => { state = 'title'; returnToHub(); }, '#fff', '#d63384');
      }

      // 게임 오버
      if (state === 'over') {
        ctx.fillStyle = 'rgba(20, 15, 45, 0.48)';
        ctx.fillRect(0, 0, W, H);
        panel(170, 275);
        text('GAME OVER 💫', W / 2, 216, 26, '#e64980', 'center', '#fff', 800);
        if (isNewRecord) {
          text('🎉 NEW RECORD! 최고 기록 달성! 🎉', W / 2, 248, 13.5, '#d9480f', 'center', null, 800);
        }
        text(`이번 점수: ${score} 점`, W / 2, 280, 18, '#4a2350', 'center', null, 800);
        text(`최고 기록: ${save.bestScore || 0} 점`, W / 2, 308, 14, '#7048e8', 'center', null, 700);
        button(54, 336, 252, 56, '🔄 다시 달리기 ▶', () => startRun(), '#ff6fa8', '#ffffff');
        button(90, 404, 180, 42, '🏠 메인 마을로', () => { state = 'title'; returnToHub(); }, '#fff', '#d63384');
      }
    }

    function onPointerDown(p) {
      if (state === 'play') {
        if (p && p.y > GROUND_Y + 25) setDuck(true);
        else doJump();
      }
    }

    function onPointerMove() {}

    function onPointerUp() {
      setDuck(false);
    }

    function onKeyDown(e) {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        doJump();
        return true;
      }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        setDuck(true);
        return true;
      }
      return false;
    }

    function onKeyUp(e) {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        setDuck(false);
        return true;
      }
      return false;
    }

    function back() {
      if (state === 'play') { state = 'pause'; return true; }
      if (state === 'pause') { state = 'play'; return true; }
      if (state === 'title' || state === 'over') {
        state = 'title';
        returnToHub();
        return true;
      }
      return false;
    }

    function onEnter() {
      state = 'title';
      shakeTime = 0;
    }

    return {
      name: 'jump',
      get state() { return state; },
      set state(v) { state = v; },
      get score() { return score; },
      get bestScore() { return save.bestScore || 0; },
      get playerY() { return playerY; },
      startRun,
      doJump,
      setDuck,
      onEnter,
      render,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onKeyDown,
      onKeyUp,
      back
    };
  }

  root.createJumpGame = createJumpGame;
})(typeof window !== 'undefined' ? window : globalThis);
