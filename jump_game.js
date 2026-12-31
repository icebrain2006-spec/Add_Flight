// 이서 점프! (크롬 공룡 점프 스타일 이서 러너 미션 게임)
(function (root) {
  'use strict';

  function createJumpGame(common) {
    const { W, H, ctx, sfx, circle, ellipse, heart, star, rrect, text, panel, button, returnToHub } = common;

    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const rnd = (a, b) => a + Math.random() * (b - a);

    const SAVE_KEY = 'yiseo_jump_v1';
    const save = { level: 1, max: 1, halfReward: false, todayDate: common.getTodayStr(), todayFails: 0, bestScore: 0 };
    try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) {}
    const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };
    const isHalfReward = () => (level < (save.max || 1)) || !!save.halfReward;
    const getClearPoints = () => (isHalfReward() ? 25 : 50);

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

    function levelTargetScore(lvl) {
      return 100 + Math.min(Math.max(0, lvl - 1), 20) * 25;
    }

    // 지형 및 물리 상수
    const GROUND_Y = 446;
    const PLAYER_X = 76;
    const GRAVITY = 1580;
    const JUMP_VY = -575;
    const DOUBLE_JUMP_VY = -510;
    const FAST_FALL_G = 3200;

    // 하단 큰 동그란 점프 버튼 위치
    const JUMP_BTN_X = W / 2;
    const JUMP_BTN_Y = 554;
    const JUMP_BTN_R = 52;
    let jumpBtnPress = 0;

    // 상태: 'title', 'play', 'jumpClear', 'pause', 'levelClear', 'levelDown', 'over'
    let state = 'title';
    let jumpClearTimer = 0;
    let level = save.level || 1;
    let failPrevLevel = level;
    let nextAssignedMode = null;
    let lives = 3;
    let invTimer = 0;
    let modalMsg = '';

    let time = 0;
    let runTime = 0;
    let score = 0;
    let targetScore = levelTargetScore(level);
    let bonusScore = 0;
    let distance = 0;
    let lastMilestone = 0;
    let milestoneFlash = 0;
    let speed = 193;

    // 이서 물리 상태
    let playerY = GROUND_Y;
    let playerVy = 0;
    let jumpsLeft = 2;
    let isDucking = false;
    let jumpSpinT = 0;
    let shakeTime = 0;

    // 장애물, 별사탕, 배경 요소
    let obstacles = [];
    let stars = [];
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

    function startLevel(lvl) {
      checkDailyReset();
      if (getRemainingDailyFails() <= 0) {
        modalMsg = '오늘의 하트가 모두 소진되었어요!\n내일 다시 충전돼요 💖';
        return;
      }
      level = Math.max(1, lvl || save.level || 1);
      save.level = level;
      persist();

      state = 'play';
      lives = 3;
      invTimer = 0;
      runTime = 0;
      score = 0;
      targetScore = levelTargetScore(level);
      bonusScore = 0;
      distance = 0;
      lastMilestone = 0;
      milestoneFlash = 0;
      speed = 193 + Math.min(level, 20) * 3.6;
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

    function completeLevel() {
      sfx('win');
      obstacles = [];
      stars = [];
      shakeTime = 0;
      if (score > (save.bestScore || 0)) save.bestScore = score;
      if (common.addPoints) common.addPoints(getClearPoints(), W / 2, H / 2 - 40);
      if (level >= (save.max || 1)) {
        save.max = level + 1;
      }
      save.level = level + 1;
      if (save.level >= save.max) save.halfReward = false;
      level = save.level;
      persist();
      nextAssignedMode = common.onModeCleared ? common.onModeCleared('jump') : 'math';
      state = 'levelClear';
    }

    function triggerLevelDown() {
      shakeTime = 0;
      failPrevLevel = level;
      save.max = Math.max(save.max || 1, failPrevLevel);
      level = Math.max(1, level - 1);
      save.level = level;
      save.halfReward = true;
      persist();
      sfx('over');
      state = getRemainingDailyFails() <= 0 ? 'over' : 'levelDown';
    }

    function doJump() {
      jumpBtnPress = 0.14;
      if (state === 'title') {
        startLevel(level);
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
      const canFly = score >= 60 || level >= 3;
      const roll = Math.random();

      if (canFly && roll < 0.3) {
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

      if (Math.random() < 0.5) {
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
      speed = Math.min(396, 193 + Math.min(level, 20) * 3.6 + runTime * 3.15);
      distance += speed * dt * 0.055;
      score = Math.floor(distance) + bonusScore;

      if (invTimer > 0) invTimer = Math.max(0, invTimer - dt);
      if (jumpBtnPress > 0) jumpBtnPress = Math.max(0, jumpBtnPress - dt);

      const curMile = Math.floor(score / 100);
      if (curMile > lastMilestone && score >= 100) {
        lastMilestone = curMile;
        milestoneFlash = 0.85;
      }
      if (milestoneFlash > 0) milestoneFlash = Math.max(0, milestoneFlash - dt);

      // 목표 점수 달성 시 -> 1단계 클리어 배너 후 배정된 학습 퀴즈로!
      if (score >= targetScore) {
        sfx('win');
        obstacles = [];
        stars = [];
        shakeTime = 0;
        if (score > (save.bestScore || 0)) save.bestScore = score;
        if (level >= (save.max || 1)) save.max = level + 1;
        save.level = level + 1;
        level = save.level;
        persist();
        jumpClearTimer = 1.5;
        state = 'jumpClear';
        return;
      }

      const g = (isDucking && playerY < GROUND_Y) ? FAST_FALL_G : GRAVITY;
      playerVy += g * dt;
      playerY += playerVy * dt;

      if (playerY >= GROUND_Y) {
        playerY = GROUND_Y;
        playerVy = 0;
        jumpsLeft = 2;
      }

      if (jumpSpinT > 0) jumpSpinT = Math.max(0, jumpSpinT - dt);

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

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnObstacle();
        const minGap = Math.max(0.76, 1.55 - (speed - 193) / 310);
        spawnTimer = rnd(minGap, minGap + 0.56);
      }

      const duckOffset = (isDucking && playerY >= GROUND_Y - 1) ? 14 : 0;
      const pLeft = PLAYER_X - 13;
      const pRight = PLAYER_X + 13;
      const pTop = playerY - 46 + duckOffset;
      const pBottom = playerY - 4;

      for (let i = stars.length - 1; i >= 0; i--) {
        const st = stars[i];
        st.x -= speed * dt;
        st.bob += dt * 5;
        const sy = st.y + Math.sin(st.bob) * 5;
        if (!st.taken && Math.abs(st.x - PLAYER_X) < 28 && sy > pTop - 12 && sy < pBottom + 12) {
          st.taken = true;
          bonusScore += 15;
          sfx('correct');
          spawnParticles(st.x, sy, '#ffd43b', 14);
          stars.splice(i, 1);
          continue;
        }
        if (st.x < -30) stars.splice(i, 1);
      }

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
          if (invTimer <= 0) {
            sfx('hit');
            lives--;
            invTimer = 1.25;
            shakeTime = 0.25;
            spawnParticles(PLAYER_X, playerY - 22, '#ff6fa8', 16);
            obstacles.splice(i, 1);
            if (lives <= 0) {
              if (!(common.isTestMode && common.isTestMode())) {
                save.todayFails = (save.todayFails || 0) + 1;
                persist();
              }
              triggerLevelDown();
              return;
            }
            continue;
          }
        }

        if (ob.x < -50) obstacles.splice(i, 1);
      }
    }

    function drawSceneBackground() {
      const cycle = (Math.floor(score / 250) % 2 === 1);
      const getSp = common.art && common.art.getSprite;
      const bgSp = getSp ? getSp('jump_bg_meadow') : null;

      if (bgSp) {
        ctx.drawImage(bgSp, 0, 0, W, GROUND_Y + 24);
        if (cycle) {
          ctx.fillStyle = 'rgba(28, 22, 62, 0.55)';
          ctx.fillRect(0, 0, W, GROUND_Y + 24);
        }
      } else {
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
      }

      if (cycle) {
        for (const ns of nightStars) {
          ctx.fillStyle = `rgba(255, 249, 219, ${0.45 + 0.5 * Math.sin(time * 3 + ns.phase)})`;
          circle(ns.x, ns.y, ns.r);
        }
        ctx.fillStyle = '#fff3bf';
        circle(W - 64, 108, 20);
        ctx.fillStyle = '#2b244e';
        circle(W - 56, 102, 17);
      }

      const cloudSp = getSp ? getSp('jump_cloud_sky') : null;
      for (const c of clouds) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(c.sc, c.sc);
        if (cycle) ctx.globalAlpha = 0.55;
        if (cloudSp) {
          ctx.drawImage(cloudSp, -34, -22, 68, 44);
        } else {
          ctx.fillStyle = cycle ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.88)';
          ellipse(0, 0, 26, 11);
          ellipse(-14, 3, 15, 8);
          ellipse(14, 3, 16, 8);
        }
        ctx.restore();
      }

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

      for (const gd of groundDots) {
        ctx.fillStyle = gd.kind === 0 ? '#ff85c0' : (cycle ? 'rgba(255,255,255,0.2)' : 'rgba(64,192,87,0.35)');
        if (gd.kind === 0) circle(gd.x, gd.y, 2.8);
        else ctx.fillRect(gd.x, gd.y, gd.w, 2.5);
      }
    }

    function drawObstacle(ob) {
      const y = ob.kind === 'cloud' ? ob.y + Math.sin(ob.bobPhase) * 4 : ob.y;
      const getSp = common.art && common.art.getSprite;
      ctx.save();
      ctx.translate(ob.x, y);

      if (ob.kind === 'cloud') {
        const badCloudSp = getSp ? getSp('jump_cloud_bad') : null;
        if (badCloudSp) {
          ctx.drawImage(badCloudSp, -26, -34, 52, 42);
        } else {
          ctx.fillStyle = '#5f3dc4';
          circle(-10, -12, 11);
          circle(10, -12, 11);
          circle(0, -18, 13);
          ctx.fillStyle = '#7950f2';
          ellipse(0, -10, 18, 10);
        }
      } else if (ob.kind === 'mushroom') {
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ellipse(0, 1, 15, 4);
        const mushSp = getSp ? getSp('jump_mushroom') : null;
        if (mushSp) {
          ctx.drawImage(mushSp, -21, -40, 42, 42);
        } else {
          ctx.fillStyle = '#fff3bf';
          rrect(-7, -16, 14, 16, 5);
          ctx.fillStyle = '#ff6b6b';
          ctx.beginPath();
          ctx.arc(0, -16, 15, Math.PI, 0);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        const count = ob.kind === 'cactus2' ? 2 : 1;
        const cactusSp = getSp ? getSp('jump_cactus') : null;
        for (let c = 0; c < count; c++) {
          const ox = count === 2 ? (c === 0 ? -12 : 12) : 0;
          const ch = c === 1 ? 42 : 52;
          const cw = c === 1 ? 34 : 42;
          ctx.fillStyle = 'rgba(0,0,0,0.16)';
          ellipse(ox, 1, 11, 4);
          if (cactusSp) {
            ctx.drawImage(cactusSp, ox - cw / 2, -ch + 2, cw, ch);
          } else {
            ctx.fillStyle = '#2b8a3e';
            rrect(ox - 5.5, -ch, 11, ch, 5);
            ctx.fillStyle = '#ff85c0';
            circle(ox, -ch - 2, 3.5);
          }
        }
      }
      ctx.restore();
    }

    function drawPlayer(blink) {
      if (blink) return;
      const isGrounded = playerY >= GROUND_Y - 1;
      const duckScaleY = (isDucking && isGrounded) ? 0.72 : 1.0;
      const duckScaleX = (isDucking && isGrounded) ? 1.18 : 1.0;
      const drawY = playerY - (isDucking && isGrounded ? 18 : 28);

      const heightRatio = clamp((GROUND_Y - playerY) / 140, 0, 1);
      ctx.fillStyle = `rgba(30, 20, 60, ${0.22 * (1 - heightRatio * 0.6)})`;
      ellipse(PLAYER_X, GROUND_Y + 2, 20 * (1 - heightRatio * 0.35), 5.5);

      ctx.save();
      ctx.translate(PLAYER_X, drawY);
      ctx.scale(duckScaleX, duckScaleY);
      const jumpSp = (!isGrounded && common.art && common.art.getSprite) ? common.art.getSprite('yiseo_jump') : null;
      if (jumpSp) {
        const jumpTilt = clamp(playerVy * 0.00022, -0.14, 0.1);
        ctx.rotate(jumpTilt);
        const drawH = 74;
        const drawW = drawH * (jumpSp.width / Math.max(1, jumpSp.height));
        ctx.drawImage(jumpSp, -drawW / 2, -drawH * 0.56, drawW, drawH);
      } else if (common.art && common.art.drawYiseo) {
        if (!isGrounded) {
          const jumpTilt = clamp(playerVy * 0.00028, -0.18, 0.14);
          ctx.rotate(jumpTilt);
        }
        common.art.drawYiseo(ctx, 0, 0, 0.88, state === 'play' ? runTime : time, false, {
          walking: state === 'play' && isGrounded && !isDucking,
          action: jumpSpinT > 0 ? 'magic' : null,
          actionP: jumpSpinT > 0 ? (1 - jumpSpinT / 0.45) : 0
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
      else if (state === 'jumpClear') {
        jumpClearTimer -= dt;
        if (jumpClearTimer <= 0) {
          if (common.launchAssignedStudy) common.launchAssignedStudy();
          else completeLevel();
        }
      }
      else shakeTime = 0;

      if (state === 'play' || state === 'jumpClear' || state === 'pause') {
        ctx.save();
        if (shakeTime > 0 && state === 'play') {
          const mag = shakeTime * 12;
          ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
        }

        drawSceneBackground();

        const starSp = common.art && common.art.getSprite ? common.art.getSprite('jump_star') : null;
        for (const st of stars) {
          const sy = st.y + Math.sin(st.bob) * 5;
          if (starSp) {
            ctx.drawImage(starSp, st.x - 16, sy - 16, 32, 32);
          } else {
            ctx.fillStyle = '#ffd43b';
            star(st.x, sy, st.r, st.r * 0.48, 5);
            ctx.fillStyle = '#fff9db';
            circle(st.x - 2, sy - 2, 2.5);
          }
        }

        for (const ob of obstacles) drawObstacle(ob);

        const blink = invTimer > 0 && Math.floor(time * 16) % 2 === 0;
        drawPlayer(blink);

        for (const p of particles) {
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          circle(p.x, p.y, p.size);
        }
        ctx.globalAlpha = 1;
        ctx.restore();

        // 상단 HUD
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fillRect(0, 0, W, 56);
        button(10, 10, 50, 34, '🏠', () => { state = 'title'; returnToHub(); }, '#fff', '#ff6fa8');
        text(`Lv.${level}`, 68, 28, 15, '#c2255c', 'left', null, 800);

        const barX = 114, barY = 20, barW = 104, barH = 12;
        ctx.fillStyle = '#ffe3ec';
        rrect(barX, barY, barW, barH, 6);
        ctx.fillStyle = '#ff6fa8';
        rrect(barX, barY, Math.max(8, barW * clamp(score / targetScore, 0, 1)), barH, 6);
        text(`${Math.min(score, targetScore)}/${targetScore}`, barX + barW + 24, 26, 12, '#d63384', 'center', null, 700);

        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = i < lives ? '#ff3366' : '#dee2e6';
          heart(W - 56 + i * 20, 26, 7.5);
        }

        if (state === 'play') {
          // 하단 나노 바나나 고품질 3D 동그란 점프 버튼!
          const pressOffset = jumpBtnPress > 0 ? 4 : 0;
          const jumpBtnSp = common.art && common.art.getSprite ? common.art.getSprite('jump_btn') : null;
          ctx.save();
          if (jumpBtnSp) {
            ctx.fillStyle = 'rgba(180, 40, 105, 0.28)';
            circle(JUMP_BTN_X, JUMP_BTN_Y + 6, JUMP_BTN_R - 2);
            const sz = JUMP_BTN_R * 2.15;
            ctx.drawImage(jumpBtnSp, JUMP_BTN_X - sz / 2, JUMP_BTN_Y - sz / 2 + pressOffset, sz, sz);
          } else {
            ctx.fillStyle = 'rgba(180, 40, 105, 0.35)';
            circle(JUMP_BTN_X, JUMP_BTN_Y + 6, JUMP_BTN_R);
            const btnGrad = ctx.createLinearGradient(0, JUMP_BTN_Y - JUMP_BTN_R, 0, JUMP_BTN_Y + JUMP_BTN_R);
            btnGrad.addColorStop(0, '#ff85c0');
            btnGrad.addColorStop(1, '#e64980');
            ctx.fillStyle = btnGrad;
            circle(JUMP_BTN_X, JUMP_BTN_Y + pressOffset, JUMP_BTN_R);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(JUMP_BTN_X, JUMP_BTN_Y + pressOffset, JUMP_BTN_R - 2, 0, Math.PI * 2);
            ctx.stroke();
            text('점프!', JUMP_BTN_X, JUMP_BTN_Y + pressOffset, 20, '#ffffff', 'center', '#c2255c', 800);
          }
          ctx.restore();
        }
      }

      // 타이틀 화면
      jumpBtnPress = 0.14;
      if (state === 'title') {
        if (common.art && common.art.drawMeadowBackdrop) {
          common.art.drawMeadowBackdrop(ctx, W, H, time, { horizonY: 470, showPath: true });
        } else {
          ctx.fillStyle = '#dff4ff'; ctx.fillRect(0, 0, W, H);
        }

        button(14, 14, 68, 36, '🏠 홈', () => returnToHub(), '#9d7ad2', '#ffffff');
        const pts = common.getPoints ? common.getPoints() : 0;
        ctx.fillStyle = '#fff3bf';
        rrect(W - 110, 16, 96, 32, 12);
        text(`⭐ ${pts} P`, W - 62, 32, 14, '#d9480f', 'center', null, 800);

        if (common.art && common.art.drawYiseo) {
          common.art.drawYiseo(ctx, W / 2, 142 - Math.abs(Math.sin(time * 3.5)) * 14, 1.05, time, false, { walking: true });
        }
        text('🏃‍♀️ 이서 점프!', W / 2, 222, 31, '#e64980', 'center', '#fff', 800);
        text('선인장과 먹구름을 피해 달려요!', W / 2, 254, 14, '#5f3dc4', 'center', null, 700);

        panel(274, 152);
        text(`현재 도전 단계: Lv.${level}`, W / 2, 312, 20, '#4a2350', 'center', null, 800);
        text(`목표 점수 ${levelTargetScore(level)}점 달성 시 ⭐ +${getClearPoints()}P!`, W / 2, 344, 13.5, '#d9480f', 'center', null, 700);
        text('터치/스페이스바로 점프 & 2단 점프 ✨', W / 2, 370, 13, '#495057', 'center', null, 600);
        const rem = getRemainingDailyFails();
        text(`오늘 남은 도전 기회: ${rem}/3회`, W / 2, 398, 13, rem > 0 ? '#e64980' : '#c92a2a', 'center', null, 700);

        button(48, 446, 264, 68, `▶ Lv.${level} 달리기 출발! 💨`, () => startLevel(level), '#ff6fa8', '#ffffff', '클리어하면 다음 랜덤 게임으로 넘어가요!');
      }

      if (state === 'jumpClear') {
        ctx.fillStyle = 'rgba(20, 15, 45, 0.45)';
        ctx.fillRect(0, 0, W, H);
        panel(210, 190);
        text('🏃‍♀️ 이서 점프 성공!', W / 2, 260, 24, '#ff4f9a', 'center', '#fff', 800);
        const sMeta = (common.getStudyMeta && common.getAssignedStudy) ? common.getStudyMeta(common.getAssignedStudy()) : { name: '학습 퀴즈' };
        text(`이제 ${sMeta.name}를 풀며 포인트를 모아요!`, W / 2, 305, 13.5, '#495057', 'center', null, 700);
        text('잠시 후 퀴즈 시작! ✨', W / 2, 342, 16, '#7048e8', 'center', null, 800);
      }

      if (state === 'pause') {
        ctx.fillStyle = 'rgba(20, 15, 45, 0.5)';
        ctx.fillRect(0, 0, W, H);
        panel(200, 210);
        text('⏸️ 일시정지', W / 2, 245, 24, '#ff4f9a', 'center', '#fff', 800);
        button(65, 285, 230, 52, '▶ 계속 달리기', () => { state = 'play'; }, '#ff6fa8', '#ffffff');
        button(85, 350, 190, 44, '🏠 메인 마을로', () => { state = 'title'; returnToHub(); }, '#fff', '#d63384');
      }

      if (state === 'levelClear') {
        ctx.fillStyle = 'rgba(255, 250, 255, 0.95)';
        ctx.fillRect(0, 0, W, H);

        if (common.art && common.art.drawYiseo) {
          common.art.drawYiseo(ctx, W / 2, 128 + Math.sin(time * 3) * 6, 1.0, time, false, { action: 'magic', actionP: (time * 0.8) % 1 });
        }
        panel(185, 315);
        text('미션 클리어! 🎉', W / 2, 236, 30, '#ff3385', 'center', '#fff', 800);
        text('멋지게 장애물을 모두 넘었어요 💖', W / 2, 276, 15, '#7a4e8a', 'center', null, 700);

        const nextMeta = common.getModeMeta && nextAssignedMode ? common.getModeMeta(nextAssignedMode) : { icon: '🎲', name: '다음 게임' };
        text(`다음 랜덤 미션: ${nextMeta.icon} ${nextMeta.name}`, W / 2, 312, 15, '#d9480f', 'center', null, 800);

        button(46, 344, 268, 66, `🎲 ${nextMeta.name} 도전하기 ▶`, () => {
          state = 'title';
          if (common.goToAssignedMission) common.goToAssignedMission();
          else returnToHub();
        }, '#ff6fa8', '#ffffff');

        button(80, 426, 200, 48, '🏠 메인 마을로', () => {
          state = 'title';
          returnToHub();
        }, '#fff', '#d63384');
      }

      if (state === 'levelDown') {
        shakeTime = 0;
        ctx.fillStyle = 'rgba(255, 240, 245, 0.95)';
        ctx.fillRect(0, 0, W, H);

        panel(160, 290);
        text('💔 하트 소진!', W / 2, 215, 30, '#ff3366', 'center', '#fff', 800);
        text(`레벨 다운: Lv.${failPrevLevel} ➔ Lv.${level}`, W / 2, 254, 16, '#666', 'center', null, 700);
        text('⚠️ 레벨 다운 구간: 획득 코인 절반', W / 2, 276, 12, '#d9480f', 'center', null, 700);

        const rem = getRemainingDailyFails();
        text(`오늘 남은 기회: ${rem}/3회`, W / 2, 300, 14, '#ff5fa8', 'center', null, 700);

        button(55, 336, 250, 58, `Lv.${level} 다시 달리기 ▶`, () => startLevel(level), '#ff6fa8', '#ffffff');
        button(90, 408, 180, 44, '🏠 메인 마을로', () => { state = 'title'; returnToHub(); }, '#fff', '#d63384');
      }

      if (state === 'over') {
        shakeTime = 0;
        ctx.fillStyle = 'rgba(255, 235, 240, 0.98)';
        ctx.fillRect(0, 0, W, H);

        panel(150, 280);
        text('오늘의 도전 끝! 😴', W / 2, 210, 28, '#ff3366', 'center', '#fff', 800);
        text('하루 3번의 기회를 모두 썼어요', W / 2, 255, 16, '#666', 'center');
        text('내일 3개의 하트가 다시 채워져요 💖', W / 2, 290, 14, '#ff5fa8', 'center');

        button(60, 350, 240, 56, '🏠 메인 허브로', () => { state = 'title'; returnToHub(); }, '#fff', '#c2185b');
      }

      if (modalMsg) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(0, 0, W, H);
        panel(200, 200);
        const lines = modalMsg.split('\n');
        lines.forEach((l, idx) => text(l, W / 2, 250 + idx * 24, 16, '#4a2350', 'center'));
        button(100, 330, 160, 46, '확인', () => { modalMsg = ''; }, '#ff8fc8', '#fff');
      }
    }

    function onPointerDown(p) {
      if (state === 'play') {
        doJump();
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
      if (modalMsg) { modalMsg = ''; return true; }
      if (state === 'play') { state = 'pause'; return true; }
      if (state === 'jumpClear') {
        ctx.fillStyle = 'rgba(20, 15, 45, 0.45)';
        ctx.fillRect(0, 0, W, H);
        panel(210, 190);
        text('🏃‍♀️ 이서 점프 성공!', W / 2, 260, 24, '#ff4f9a', 'center', '#fff', 800);
        const sMeta = (common.getStudyMeta && common.getAssignedStudy) ? common.getStudyMeta(common.getAssignedStudy()) : { name: '학습 퀴즈' };
        text(`이제 ${sMeta.name}를 풀며 포인트를 모아요!`, W / 2, 305, 13.5, '#495057', 'center', null, 700);
        text('잠시 후 퀴즈 시작! ✨', W / 2, 342, 16, '#7048e8', 'center', null, 800);
      }

      if (state === 'pause') { state = 'play'; return true; }
      if (state === 'title' || state === 'levelDown' || state === 'over' || state === 'levelClear') {
        state = 'title';
        returnToHub();
        return true;
      }
      return false;
    }

    function onEnter() {
      level = save.level || 1;
      state = 'title';
      shakeTime = 0;
      modalMsg = '';
    }

    return {
      name: 'jump',
      get state() { return state; },
      set state(v) { state = v; },
      get level() { return level; },
      get lives() { return lives; },
      set lives(v) { lives = v; },
      get score() { return score; },
      get targetScore() { return targetScore; },
      get bestScore() { return save.bestScore || 0; },
      get playerY() { return playerY; },
      get todayFails() { checkDailyReset(); return save.todayFails; },
      set todayFails(v) { save.todayFails = v; persist(); },
      get remainingDailyFails() { return getRemainingDailyFails(); },
      resetDaily() { save.todayFails = 0; save.todayDate = common.getTodayStr(); persist(); },
      startLevel,
      startRun: () => startLevel(level),
      completeLevel,
      triggerLevelDown,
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
