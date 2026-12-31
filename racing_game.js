// 자동차 레이싱 (1단계: 3D 자동차 피하기 게임 + 2단계: 영단어 3카드 퀴즈 분리 모듈)
(function (root) {
  'use strict';

  function createRacingGame(common) {
    const { W, H, ctx, sfx, circle, ellipse, heart, star, rrect, text, panel, button, returnToHub } = common;
    const { makeRacingProblem, racingLevelTarget } = window.EnglishWords;

    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const rnd = (a, b) => a + Math.random() * (b - a);

    const SAVE = 'englishping_v1';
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

    // 3D 원근 투영 상수
    const HORIZON_Y = 165;
    const ROAD_LEN_Y = H - HORIZON_Y;
    const CAM_K = 0.78;
    const PLAYER_Z = 0.30;

    function projectZ(z) {
      const t = 1 / (1 + Math.max(0, z) * CAM_K);
      const y = HORIZON_Y + ROAD_LEN_Y * t;
      const roadHalfW = 18 + 150 * t;
      return { t, y, roadHalfW };
    }

    function laneToWorldX(laneOffset, roadHalfW) {
      return W / 2 + laneOffset * (roadHalfW * 0.62);
    }

    // 게임 상태: 'title', 'race', 'raceClear', 'raceOver', 'play'(영단어 퀴즈), 'reviewWrong', 'pause', 'levelDown', 'levelClear', 'over'
    let state = 'title';
    let level = save.level || 1;
    let failPrevLevel = level;
    let nextAssignedMode = null;
    let lives = 3; // 1단계 3D 피하기: 하트 3개, 2단계 영단어 퀴즈: 기회 2개
    let time = 0;
    let shakeTime = 0;
    let modalMsg = '';

    // 1단계 3D 자동차 피하기 상태 변수
    let currentLane = 1; // 0(좌), 1(중), 2(우)
    let cartLanePos = 0; // -1 ~ +1 부드러운 보간
    let targetLanePos = 0;
    let cartInv = 0;
    let roadZOffset = 0;
    let roadSpeed = 1.89; // z-units / sec (기존 영단어 레이싱보다 살짝 빠른 수준)
    let raceProgress = 0;
    let raceDuration = 18;
    let raceClearTimer = 0;
    let obstacles = []; // [{ lane, laneOffset, z, speed, type, color, darkColor, roofColor }]
    let spawnTimer = 0;
    let dodgedCount = 0;
    let dragStartX = null;
    let dragStartPos = null;
    let dragMoved = false;

    // 2단계 영단어 3카드 퀴즈 상태 변수
    let question = null;
    let requiredCorrect = 5;
    let currentCorrect = 0;
    const CARD_W = 98;
    const CARD_H = 148;
    const CARD_Y = 232;
    const CARD_XS = [16, 131, 246];
    let cardStates = [{}, {}, {}];
    let waitingNext = false;
    let nextTimer = 0;
    let quizFinishTimer = 0;

    // 오답 복습 일시정지
    let reviewTimer = 0;
    const REVIEW_DURATION = 2.0;
    let wrongReviewInfo = null;

    // 파티클 & 고품질 배기 연기
    let particles = [];
    let smokePuffs = [];
    function spawnSmokePuff(x, y, scaleBase = 1) {
      smokePuffs.push({
        x, y,
        vx: rnd(-18, 18),
        vy: rnd(38, 72),
        size: 18 * scaleBase,
        rot: rnd(0, Math.PI * 2),
        vrot: rnd(-2.2, 2.2),
        life: 0.48,
        maxLife: 0.48
      });
    }
    function spawnParticles(x, y, color, count = 12) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 130;
        particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          color,
          size: 3.5 + Math.random() * 4.5,
          life: 0.5 + Math.random() * 0.45,
          maxLife: 0.95
        });
      }
    }

    // 2단계 영단어 문제 생성
    function setupQuestion() {
      const prob = makeRacingProblem(level);
      question = {
        prompt: prob.promptText,
        answer: prob.correctText,
        mode: prob.mode,
        items: prob.items
      };
      cardStates = [
        { shake: 0, clicked: false, revealed: false, isWrong: false },
        { shake: 0, clicked: false, revealed: false, isWrong: false },
        { shake: 0, clicked: false, revealed: false, isWrong: false }
      ];
      waitingNext = false;
    }

    // 1단계 3D 자동차 피하기 시작
    function startLevel(lvl) {
      checkDailyReset();
      if (getRemainingDailyFails() <= 0) {
        modalMsg = '오늘의 하트가 모두 소진되었어요!\n내일 다시 충전돼요 💖';
        return;
      }
      level = Math.max(1, lvl || save.level || 1);
      save.level = level;
      persist();

      lives = 3;
      currentLane = 1;
      cartLanePos = 0;
      targetLanePos = 0;
      cartInv = 0;
      roadZOffset = 0;
      roadSpeed = 1.85 + Math.min(level, 25) * 0.04;
      raceProgress = 0;
      raceDuration = 16 + Math.min(level, 10) * 0.5;
      raceClearTimer = 0;
      obstacles = [];
      spawnTimer = 0.6;
      dodgedCount = 0;
      shakeTime = 0;
      particles = [];
      smokePuffs = [];
      quizFinishTimer = 0;
      state = 'race';
      sfx('start');
    }

    // 2단계 영단어 퀴즈 진입
    function startQuizPhase() {
      level = save.level || 1;
      lives = 2; // 퀴즈 기회 2회
      currentCorrect = 0;
      requiredCorrect = racingLevelTarget(level);
      quizFinishTimer = 0;
      shakeTime = 0;
      state = 'play';
      setupQuestion();
      sfx('start');
    }

    // 1단계 장애물 스폰 (항상 최소 1개 차선은 안전하게 비워둠!)
    function spawnObstacleWave() {
      const twoCarsChance = Math.min(0.62, 0.25 + level * 0.02);
      const count = Math.random() < twoCarsChance ? 2 : 1;
      const lanes = [0, 1, 2];
      // 셔플
      for (let i = lanes.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
      }

      const carPalettes = [
        { type: 'bunny',    color: '#ff85c0', dark: '#d63384', roof: '#fff0f6' },
        { type: 'lion',     color: '#ffd43b', dark: '#f08c00', roof: '#fff3bf' },
        { type: 'elephant', color: '#74c0fc', dark: '#1c7ed6', roof: '#d0ebff' },
        { type: 'cone',     color: '#ff922b', dark: '#d9480f', roof: '#ffffff' }
      ];

      for (let i = 0; i < count; i++) {
        const ln = lanes[i];
        const pal = carPalettes[rand(0, carPalettes.length - 1)];
        const isCone = pal.type === 'cone';
        obstacles.push({
          lane: ln,
          laneOffset: ln - 1,
          z: 9.5 + (i * 0.35),
          speed: isCone ? 0 : rnd(0.15, 0.45 + Math.min(level, 20) * 0.02),
          type: pal.type,
          color: pal.color,
          darkColor: pal.dark,
          roofColor: pal.roof,
          passed: false
        });
      }
    }

    // 2단계 카드 선택 처리
    function selectCard(index) {
      if (waitingNext || state !== 'play' || !question) return;
      const item = question.items[index];
      const cState = cardStates[index];
      if (!item || !cState || cState.clicked) return;

      cState.clicked = true;

      if (item.isCorrect) {
        sfx('correct');
        cState.revealed = true;
        const cx = CARD_XS[index] + CARD_W / 2;
        const cy = CARD_Y + CARD_H / 2;
        spawnParticles(cx, cy, '#ffd700', 18);
        spawnParticles(cx, cy, '#ff4f9a', 14);
        if (common.addPoints) common.addPoints(getRewardPoints(), cx, cy - 30);

        currentCorrect++;
        waitingNext = true;

        if (currentCorrect >= requiredCorrect) {
          quizFinishTimer = 0.65;
        } else {
          nextTimer = 0.75;
        }
      } else {
        sfx('hit');
        cState.isWrong = true;
        cState.shake = 0.35;
        lives--;

        if (lives <= 0) {
          triggerWrongReview(item.text);
        }
      }
    }

    // 오답 복습 처리 (2회 모두 오답 시 정답 공개 후 레벨 다운)
    function triggerWrongReview(selectedWord) {
      sfx('hit');
      shakeTime = 0.25;
      wrongReviewInfo = {
        prompt: question ? question.prompt : '',
        answer: question ? question.answer : '',
        selected: selectedWord || '(오답)'
      };
      if (question && question.items) {
        cardStates.forEach((cs, i) => {
          if (question.items[i] && question.items[i].isCorrect) cs.revealed = true;
        });
      }
      if (!(common.isTestMode && common.isTestMode())) {
        save.todayFails = (save.todayFails || 0) + 1;
        persist();
      }
      reviewTimer = REVIEW_DURATION;
      state = 'reviewWrong';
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

    // ---------- 3D 렌더링 헬퍼 ----------

    // 3D 원근 도로 및 나노 바나나 하늘·언덕·가로수 렌더링
    function draw3DRoad() {
      const getSp = common.art && common.art.getSprite;
      const skyBgSp = getSp ? getSp('jump_bg_meadow') : null;
      const cloudSp = getSp ? getSp('jump_cloud_sky') : null;

      // 1. 나노 바나나 3D 동화 하늘 & 먼 언덕 배경
      if (skyBgSp) {
        // jump_bg_meadow 상단 하늘+언덕 영역을 지평선까지 꽉 채워 렌더링
        const srcH = Math.floor(skyBgSp.height * 0.78);
        ctx.drawImage(skyBgSp, 0, 0, skyBgSp.width, srcH, 0, 0, W, HORIZON_Y + 8);
      } else {
        const sky = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
        sky.addColorStop(0, '#4dabf7');
        sky.addColorStop(0.55, '#a5d8ff');
        sky.addColorStop(1, '#ffe8cc');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, HORIZON_Y + 4);
      }

      // 나노 바나나 3D 구름 (느리게 흐름)
      const cloudShift = (time * 12) % (W + 120);
      for (let i = 0; i < 3; i++) {
        const cx = ((i * 155 + cloudShift) % (W + 100)) - 50;
        const cy = 72 + (i % 2) * 26;
        if (cloudSp) {
          ctx.save();
          ctx.globalAlpha = 0.9;
          ctx.drawImage(cloudSp, cx - 34, cy - 22, 68, 44);
          ctx.restore();
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ellipse(cx, cy, 30, 12);
        }
      }

      // 2. 원근 잔디 & 세그먼트 스트라이프 (지평선 틈새 비침 방지 기본 레이어 포함)
      ctx.fillStyle = '#69db7c';
      ctx.fillRect(0, HORIZON_Y, W, H - HORIZON_Y);
      ctx.fillStyle = '#4b4458';
      ctx.beginPath();
      ctx.moveTo(W / 2 - 18, HORIZON_Y);
      ctx.lineTo(W / 2 + 18, HORIZON_Y);
      ctx.lineTo(W / 2 + 168, H);
      ctx.lineTo(W / 2 - 168, H);
      ctx.closePath();
      ctx.fill();

      const STEPS = 44;
      const zMax = 42.0;
      const segStep = zMax / STEPS;
      const zPhase = roadZOffset % (segStep * 2);

      for (let i = STEPS - 1; i >= 0; i--) {
        const zFar = Math.min(zMax + 1, (i + 1) * segStep + segStep - zPhase);
        const zNear = Math.max(0, i * segStep + segStep - zPhase);
        if (zFar <= zNear) continue;

        const pFar = projectZ(zFar);
        const pNear = projectZ(zNear);
        const stripeAlt = i % 2 === 0;

        // 잔디 바닥
        ctx.fillStyle = stripeAlt ? '#8ce99a' : '#69db7c';
        ctx.fillRect(0, pFar.y, W, pNear.y - pFar.y + 1);

        // 도로 아스팔트 사다리꼴
        ctx.fillStyle = stripeAlt ? '#4b4458' : '#574f66';
        ctx.beginPath();
        ctx.moveTo(W / 2 - pFar.roadHalfW, pFar.y);
        ctx.lineTo(W / 2 + pFar.roadHalfW, pFar.y);
        ctx.lineTo(W / 2 + pNear.roadHalfW, pNear.y + 1);
        ctx.lineTo(W / 2 - pNear.roadHalfW, pNear.y + 1);
        ctx.closePath();
        ctx.fill();

        // 3D 경계석 (핑크 & 화이트 체크)
        const curbFar = Math.max(2, pFar.roadHalfW * 0.085);
        const curbNear = Math.max(2, pNear.roadHalfW * 0.085);
        ctx.fillStyle = stripeAlt ? '#ff6fa8' : '#ffffff';

        // 왼쪽 경계석
        ctx.beginPath();
        ctx.moveTo(W / 2 - pFar.roadHalfW - curbFar, pFar.y);
        ctx.lineTo(W / 2 - pFar.roadHalfW, pFar.y);
        ctx.lineTo(W / 2 - pNear.roadHalfW, pNear.y + 1);
        ctx.lineTo(W / 2 - pNear.roadHalfW - curbNear, pNear.y + 1);
        ctx.closePath();
        ctx.fill();

        // 오른쪽 경계석
        ctx.beginPath();
        ctx.moveTo(W / 2 + pFar.roadHalfW, pFar.y);
        ctx.lineTo(W / 2 + pFar.roadHalfW + curbFar, pFar.y);
        ctx.lineTo(W / 2 + pNear.roadHalfW + curbNear, pNear.y + 1);
        ctx.lineTo(W / 2 + pNear.roadHalfW, pNear.y + 1);
        ctx.closePath();
        ctx.fill();

        // 차선 점선 (3차선 구분선 2개)
        if (stripeAlt) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          const laneDivFactor = 0.31;
          for (const side of [-1, 1]) {
            const xF = W / 2 + side * pFar.roadHalfW * laneDivFactor;
            const xN = W / 2 + side * pNear.roadHalfW * laneDivFactor;
            const wF = Math.max(1, pFar.t * 3.5);
            const wN = Math.max(1.5, pNear.t * 3.5);
            ctx.beginPath();
            ctx.moveTo(xF - wF, pFar.y);
            ctx.lineTo(xF + wF, pFar.y);
            ctx.lineTo(xN + wN, pNear.y + 1);
            ctx.lineTo(xN - wN, pNear.y + 1);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // 3. 도로 양옆 3D 나무 & 꽃 (원근 정렬)
      const PROP_COUNT = 22;
      const propSpacing = 1.4;
      const propPhase = roadZOffset % propSpacing;
      for (let i = PROP_COUNT; i >= 0; i--) {
        const z = i * propSpacing + (propSpacing - propPhase);
        if (z < 0.05 || z > 34) continue;
        const p = projectZ(z);
        const treeScale = p.t * 1.1;
        const lx = W / 2 - p.roadHalfW * 1.28;
        const rx = W / 2 + p.roadHalfW * 1.28;
        draw3DTree(lx, p.y, treeScale, i % 2 === 0);
        draw3DTree(rx, p.y, treeScale, i % 2 === 1);
      }

      // 4. 결승선 게이트 (진행도 78% 이후 지평선에서 다가옴!)
      if (raceProgress > 0.78) {
        const finishZ = Math.max(0.15, (1.0 - raceProgress) / 0.22 * 8.5);
        const pf = projectZ(finishZ);
        const archW = pf.roadHalfW * 2.1;
        const archH = 56 * pf.t;
        const postW = Math.max(3, 8 * pf.t);

        ctx.save();
        ctx.fillStyle = '#ff6fa8';
        ctx.fillRect(W / 2 - archW / 2, pf.y - archH, postW, archH);
        ctx.fillRect(W / 2 + archW / 2 - postW, pf.y - archH, postW, archH);

        // 체크무늬 배너
        const bannerH = Math.max(6, 16 * pf.t);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(W / 2 - archW / 2, pf.y - archH, archW, bannerH);
        const cells = 10;
        const cellW = archW / cells;
        ctx.fillStyle = '#2b2440';
        for (let c = 0; c < cells; c++) {
          if (c % 2 === 0) {
            ctx.fillRect(W / 2 - archW / 2 + c * cellW, pf.y - archH, cellW, bannerH / 2);
          } else {
            ctx.fillRect(W / 2 - archW / 2 + c * cellW, pf.y - archH + bannerH / 2, cellW, bannerH / 2);
          }
        }
        ctx.restore();
      }
    }

    function draw3DTree(x, y, sc, withFlowers) {
      if (sc < 0.08) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      // 그림자
      ctx.fillStyle = 'rgba(20, 60, 30, 0.22)';
      ellipse(0, 2, 16, 5);
      // 줄기
      ctx.fillStyle = '#8d5524';
      ctx.fillRect(-4, -18, 8, 20);
      // 3D 수관 (입체 2단)
      ctx.fillStyle = '#2b8a3e';
      circle(0, -28, 17);
      ctx.fillStyle = '#40c057';
      circle(-4, -33, 13);
      ctx.fillStyle = '#69db7c';
      circle(-7, -37, 7);
      if (withFlowers) {
        ctx.fillStyle = '#ff85c0';
        circle(7, -25, 3.2);
        circle(-8, -22, 2.8);
      }
      ctx.restore();
    }

    // 3D 장애물 자동차 & 꼬깔콘 그리기
    function draw3DObstacle(obs) {
      const p = projectZ(obs.z);
      const x = laneToWorldX(obs.laneOffset, p.roadHalfW);
      const y = p.y;
      const sc = p.t * 1.18;
      if (sc < 0.08) return;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);

      if (obs.type === 'cone') {
        // 3D 안전 꼬깔콘 2개
        for (const ox of [-13, 13]) {
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ellipse(ox, 2, 11, 4);
          ctx.fillStyle = '#d9480f';
          rrect(ox - 9, -3, 18, 5, 2);
          ctx.fillStyle = '#ff922b';
          ctx.beginPath();
          ctx.moveTo(ox - 7, -3);
          ctx.lineTo(ox - 2, -26);
          ctx.lineTo(ox + 2, -26);
          ctx.lineTo(ox + 7, -3);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(ox - 5, -10);
          ctx.lineTo(ox - 3.5, -16);
          ctx.lineTo(ox + 3.5, -16);
          ctx.lineTo(ox + 5, -10);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        return;
      }

      if (obs.type === 'bunny' || obs.type === 'lion' || obs.type === 'elephant') {
        const carSp = common.art && common.art.getSprite ? common.art.getSprite('car_' + obs.type) : null;
        if (carSp) {
          const drawW = 74;
          const drawH = drawW * (carSp.height / Math.max(1, carSp.width));
          ctx.fillStyle = 'rgba(15, 10, 30, 0.32)';
          ellipse(0, 3, drawW * 0.44, 10);
          ctx.drawImage(carSp, -drawW / 2, -drawH + 6, drawW, drawH);
          ctx.restore();
          return;
        }
      }

      const isTruck = obs.type === 'truck';
      const isSuv = obs.type === 'suv';
      const bodyW = isTruck ? 56 : 52;
      const bodyH = isTruck ? 24 : (isSuv ? 22 : 18);
      const cabH = isTruck ? 22 : (isSuv ? 18 : 14);

      // 바닥 3D 그림자
      ctx.fillStyle = 'rgba(15, 10, 30, 0.35)';
      ellipse(0, 3, bodyW * 0.56, 9);

      // 타이어 4개 (좌우)
      ctx.fillStyle = '#1e1b29';
      rrect(-bodyW / 2 - 3, -10, 9, 13, 3);
      rrect(bodyW / 2 - 6, -10, 9, 13, 3);

      // 차체 하단 범퍼 (어두운 음영)
      ctx.fillStyle = obs.darkColor;
      rrect(-bodyW / 2, -bodyH, bodyW, bodyH - 2, 7);

      // 차체 전면 메인 (밝은 톤)
      ctx.fillStyle = obs.color;
      rrect(-bodyW / 2 + 2, -bodyH - 2, bodyW - 4, bodyH - 3, 6);

      // 상단 캐빈/루프 (원근 사다리꼴)
      const cabTopW = isTruck ? bodyW - 10 : bodyW - 16;
      const cabBotW = bodyW - 6;
      ctx.fillStyle = obs.roofColor;
      ctx.beginPath();
      ctx.moveTo(-cabTopW / 2, -bodyH - cabH);
      ctx.lineTo(cabTopW / 2, -bodyH - cabH);
      ctx.lineTo(cabBotW / 2, -bodyH);
      ctx.lineTo(-cabBotW / 2, -bodyH);
      ctx.closePath();
      ctx.fill();

      // 전면 유리창 (하늘 반사 그라데이션)
      const glassGrad = ctx.createLinearGradient(0, -bodyH - cabH + 3, 0, -bodyH - 2);
      glassGrad.addColorStop(0, '#a5d8ff');
      glassGrad.addColorStop(1, '#339af0');
      ctx.fillStyle = glassGrad;
      ctx.beginPath();
      ctx.moveTo(-cabTopW / 2 + 4, -bodyH - cabH + 3);
      ctx.lineTo(cabTopW / 2 - 4, -bodyH - cabH + 3);
      ctx.lineTo(cabBotW / 2 - 4, -bodyH - 2);
      ctx.lineTo(-cabBotW / 2 + 4, -bodyH - 2);
      ctx.closePath();
      ctx.fill();

      // 유리창 하이라이트 사선
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.moveTo(-cabTopW / 2 + 7, -bodyH - cabH + 4);
      ctx.lineTo(-cabTopW / 2 + 13, -bodyH - cabH + 4);
      ctx.lineTo(-cabBotW / 2 + 10, -bodyH - 3);
      ctx.lineTo(-cabBotW / 2 + 6, -bodyH - 3);
      ctx.closePath();
      ctx.fill();

      // 빛나는 헤드라이트 2개
      ctx.fillStyle = '#fff9db';
      rrect(-bodyW / 2 + 5, -bodyH + 4, 10, 6, 3);
      rrect(bodyW / 2 - 15, -bodyH + 4, 10, 6, 3);

      // 라디에이터 그릴
      ctx.fillStyle = '#2b2440';
      rrect(-10, -bodyH + 6, 20, 6, 2);

      // 번호판
      ctx.fillStyle = '#ffffff';
      rrect(-7, -7, 14, 5, 1.5);

      ctx.restore();
    }

    // 이서의 3D 레이싱카 그리기 (정면 직진 뒷모습 - 대각선 기울기 없는 완전 대칭형!)
    function drawPlayerCar(x, y, t, lean, blink) {
      if (blink) return;
      const vibY = state === 'race' ? Math.sin(t * 28) * 1.1 : 0;
      ctx.save();
      ctx.translate(x, y + vibY);
      ctx.rotate(lean);

      // 3D 바닥 그림자
      ctx.fillStyle = 'rgba(20, 10, 40, 0.34)';
      ellipse(0, 24, 38, 12);

      // 배기구 연기 스폰 (양쪽 트윈 머플러 위치)
      if (state === 'race' && Math.random() < 0.45) {
        spawnSmokePuff(x - 16, y + 26, 0.9 + Math.abs(lean) * 1.3);
        spawnSmokePuff(x + 16, y + 26, 0.9 + Math.abs(lean) * 1.3);
      }

      // 뒷바퀴 2개 (좌/우 대칭)
      ctx.fillStyle = '#1e1b29';
      rrect(-35, 2, 11, 20, 4);
      rrect(24, 2, 11, 20, 4);

      // 차체 하단 디퓨저 & 트윈 배기구
      ctx.fillStyle = '#c2255c';
      rrect(-30, 6, 60, 16, 7);
      ctx.fillStyle = '#adb5bd';
      circle(-16, 17, 4.5);
      circle(16, 17, 4.5);
      ctx.fillStyle = '#2b2440';
      circle(-16, 17, 2.6);
      circle(16, 17, 2.6);

      // 메인 핑크 3D 범퍼/트렁크
      const bodyGrad = ctx.createLinearGradient(0, -14, 0, 18);
      bodyGrad.addColorStop(0, '#ff9ec4');
      bodyGrad.addColorStop(1, '#ff5c97');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-25, -14);
      ctx.lineTo(25, -14);
      ctx.lineTo(32, 10);
      ctx.lineTo(-32, 10);
      ctx.closePath();
      ctx.fill();

      // 빛나는 빨간 테일램프 (좌/우 대칭)
      ctx.fillStyle = '#ff3355';
      rrect(-27, -2, 11, 7, 3);
      rrect(16, -2, 11, 7, 3);
      ctx.fillStyle = '#fff3bf';
      rrect(-25, 0, 5, 3, 1.5);
      rrect(20, 0, 5, 3, 1.5);

      // 중앙 번호판 (하트 별 장식)
      ctx.fillStyle = '#ffffff';
      rrect(-10, 0, 20, 9, 3);
      ctx.fillStyle = '#ffd43b';
      star(0, 4.5, 4, 2, 5);

      // 운전석에 탄 이서 (앞을 보고 달리는 정면/뒷모습 상체)
      if (common.art && common.art.drawYiseo) {
        common.art.drawYiseo(ctx, 0, -24, 0.72, t, false);
      }

      // 리어 스포일러 날개 (이서 뒤로 살짝 감싸는 파스텔 핑크 윙)
      ctx.fillStyle = '#ff85c0';
      rrect(-28, -17, 56, 6, 3);
      ctx.fillStyle = '#ffffff';
      rrect(-22, -16, 44, 2, 1);

      ctx.restore();
    }

    // ---------- 업데이트 루프 ----------

    function updateRace(dt) {
      roadZOffset += roadSpeed * dt;
      raceProgress = Math.min(1, raceProgress + dt / raceDuration);

      // 부드러운 차선 이동
      cartLanePos += (targetLanePos - cartLanePos) * Math.min(1, dt * 13);
      if (cartInv > 0) cartInv = Math.max(0, cartInv - dt);

      // 88% 이후에는 새 장애물 스폰 중지 (결승선 통과 연출)
      if (raceProgress < 0.88) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnObstacleWave();
          spawnTimer = Math.max(1.35, 2.35 - Math.min(level, 20) * 0.04);
        }
      }

      const pPlayer = projectZ(PLAYER_Z);
      const playerScreenX = laneToWorldX(cartLanePos, pPlayer.roadHalfW);

      for (let i = obstacles.length - 1; i >= 0; i--) {
        const obs = obstacles[i];
        obs.z -= (roadSpeed + obs.speed) * dt;

        // 충돌 체크
        if (Math.abs(obs.z - PLAYER_Z) < 0.14 && Math.abs(obs.laneOffset - cartLanePos) < 0.56) {
          if (cartInv <= 0) {
            sfx('hit');
            lives--;
            cartInv = 1.4;
            shakeTime = 0.28;
            spawnParticles(playerScreenX, pPlayer.y - 14, '#ff4f9a', 18);
            spawnParticles(playerScreenX, pPlayer.y - 14, '#ffd43b', 10);
            obstacles.splice(i, 1);

            if (lives <= 0) {
              if (!(common.isTestMode && common.isTestMode())) {
                save.todayFails = (save.todayFails || 0) + 1;
                persist();
              }
              shakeTime = 0;
              sfx('over');
              state = getRemainingDailyFails() <= 0 ? 'over' : 'raceOver';
              return;
            }
            continue;
          }
        }

        if (!obs.passed && obs.z < PLAYER_Z - 0.1) {
          obs.passed = true;
          dodgedCount++;
        }

        if (obs.z < -0.15) {
          obstacles.splice(i, 1);
        }
      }

      // 결승선 도착! -> 1단계 클리어!
      if (raceProgress >= 1) {
        sfx('win');
        obstacles = [];
        raceClearTimer = 1.6;
        spawnParticles(W / 2, H / 2 - 40, '#ffd43b', 25);
        spawnParticles(W / 2, H / 2 - 40, '#ff6fa8', 20);
        state = 'raceClear';
      }
    }

    function updateQuiz(dt) {
      for (const cs of cardStates) {
        if (cs.shake > 0) cs.shake = Math.max(0, cs.shake - dt);
      }

      if (waitingNext) {
        if (quizFinishTimer > 0) {
          quizFinishTimer -= dt;
          if (quizFinishTimer <= 0) {
            sfx('win');
            if (level >= (save.max || 1)) {
              save.max = level + 1;
            }
            save.level = level + 1;
            if (save.level >= save.max) save.halfReward = false;
            level = save.level;
            persist();
            nextAssignedMode = common.onModeCleared ? common.onModeCleared('racing') : 'hanja';
            state = 'levelClear';
          }
        } else {
          nextTimer -= dt;
          if (nextTimer <= 0) {
            setupQuestion();
          }
        }
      }
    }

    function updateReviewWrong(dt) {
      reviewTimer -= dt;
      if (reviewTimer <= 0) {
        triggerLevelDown();
      }
    }

    // ---------- 메인 렌더 ----------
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

      for (let i = smokePuffs.length - 1; i >= 0; i--) {
        const s = smokePuffs[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.vrot * dt;
        s.size += dt * 26;
        s.life -= dt;
        if (s.life <= 0) smokePuffs.splice(i, 1);
      }

      if (state === 'race') {
        updateRace(dt);
      } else if (state === 'raceClear') {
        raceClearTimer -= dt;
        if (raceClearTimer <= 0) {
          if (common.launchAssignedStudy) common.launchAssignedStudy();
          else startQuizPhase();
        }
      } else if (state === 'play') {
        updateQuiz(dt);
      } else if (state === 'reviewWrong') {
        updateReviewWrong(dt);
      } else {
        shakeTime = 0;
      }

      // 1단계 3D 자동차 피하기 렌더링
      if (state === 'race' || state === 'raceClear' || state === 'raceOver' || state === 'pause') {
        ctx.save();
        if (shakeTime > 0 && state === 'race') {
          const mag = shakeTime * 10;
          ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
        }

        draw3DRoad();

        // 깊이 정렬(먼 장애물 먼저)
        const sortedObs = obstacles.slice().sort((a, b) => b.z - a.z);
        for (const obs of sortedObs) {
          draw3DObstacle(obs);
        }

        // 고품질 배기 연기 렌더링 (나노 바나나)
        const smokeSp = common.art && common.art.getSprite ? common.art.getSprite('race_smoke') : null;
        for (const s of smokePuffs) {
          const alpha = Math.max(0, s.life / s.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha * 0.88;
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot);
          if (smokeSp) {
            ctx.drawImage(smokeSp, -s.size / 2, -s.size / 2, s.size, s.size);
          } else {
            ctx.fillStyle = 'rgba(255, 220, 240, 0.75)';
            circle(0, 0, s.size * 0.35);
          }
          ctx.restore();
        }

        // 플레이어 레이싱카
        const pPlayer = projectZ(PLAYER_Z);
        const playerX = laneToWorldX(cartLanePos, pPlayer.roadHalfW);
        const lean = clamp((targetLanePos - cartLanePos) * 0.22, -0.24, 0.24);
        const blink = cartInv > 0 && Math.floor(time * 16) % 2 === 0;
        drawPlayerCar(playerX, pPlayer.y - 26, time, state === 'race' ? lean : 0, blink);

        // 파티클
        for (const p of particles) {
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          circle(p.x, p.y, p.size);
        }
        ctx.globalAlpha = 1;
        ctx.restore();

        // 상단 HUD (1단계 레이싱)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fillRect(0, 0, W, 56);
        button(10, 10, 52, 34, '🏠', () => { shakeTime = 0; returnToHub(); state = 'title'; }, '#fff', '#845ef7');
        text(`Lv.${level} 레이싱`, 70, 27, 14, '#5f3dc4', 'left', null, 800);

        // 결승선 진행 바
        const barX = 160, barY = 20, barW = 92, barH = 12;
        ctx.fillStyle = '#e9ecef';
        rrect(barX, barY, barW, barH, 6);
        ctx.fillStyle = '#845ef7';
        rrect(barX, barY, Math.max(8, barW * raceProgress), barH, 6);
        text('🏁', barX + barW + 14, 26, 14, '#333', 'center');

        // 하트 3개
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = i < lives ? '#ff3366' : '#dee2e6';
          heart(W - 56 + i * 20, 26, 7.5);
        }

        // 하단 좌/우 화살표 이동 버튼 (폭 1/2 축소, 글씨 없이 아이콘만)
        if (state === 'race') {
          button(18, H - 78, 74, 56, '◀', () => moveLane(-1), '#845ef7', '#ffffff');
          button(W - 92, H - 78, 74, 56, '▶', () => moveLane(1), '#845ef7', '#ffffff');
        }
      }

      // 1단계 클리어 배너 -> 배정된 학습 퀴즈 전환
      if (state === 'raceClear') {
        ctx.fillStyle = 'rgba(20, 15, 45, 0.45)';
        ctx.fillRect(0, 0, W, H);
        panel(210, 190);
        text('🏁 3D 레이싱 성공!', W / 2, 260, 24, '#7048e8', 'center', '#fff', 800);
        const sMeta = (common.getStudyMeta && common.getAssignedStudy) ? common.getStudyMeta(common.getAssignedStudy()) : { name: '영단어 퀴즈' };
        text(`이제 ${sMeta.name}를 풀며 포인트를 모아요!`, W / 2, 305, 13.5, '#495057', 'center', null, 700);
        text('잠시 후 퀴즈 시작! ✨', W / 2, 342, 16, '#e64980', 'center', null, 800);
      }

      // 1단계 자동차 충돌 게임오버 (레벨 유지 재도전)
      if (state === 'raceOver') {
        ctx.fillStyle = 'rgba(255, 240, 245, 0.94)';
        ctx.fillRect(0, 0, W, H);
        panel(170, 280);
        text('💥 앗! 부딪혔어요', W / 2, 224, 26, '#e64980', 'center', '#fff', 800);
        text('자동차를 피해 결승선까지 달려요!', W / 2, 264, 14, '#5f3dc4', 'center', null, 700);
        const rem = getRemainingDailyFails();
        text(`오늘 남은 기회: ${rem}/3회`, W / 2, 296, 14, '#d9480f', 'center', null, 700);
        button(54, 332, 252, 56, `Lv.${level} 다시 레이싱 ▶`, () => startLevel(level), '#845ef7', '#ffffff');
        button(90, 402, 180, 44, '🏠 메인 마을로', () => { state = 'title'; returnToHub(); }, '#fff', '#7048e8');
      }

      // 2단계 영단어 3카드 퀴즈 렌더링
      if (state === 'play' || state === 'reviewWrong') {
        if (common.art && common.art.drawMeadowBackdrop) {
          common.art.drawMeadowBackdrop(ctx, W, H, time, { horizonY: 485, showPath: false });
        } else {
          ctx.fillStyle = '#f3f0ff'; ctx.fillRect(0, 0, W, H);
        }

        // 상단 HUD
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fillRect(0, 0, W, 62);
        button(10, 12, 50, 34, '🏠', () => { shakeTime = 0; returnToHub(); state = 'title'; }, '#fff', '#845ef7');
        text(`Lv.${level} · 영단어`, 68, 29, 14, '#5f3dc4', 'left', null, 800);

        const barX = 165, barY = 23, barW = 86, barH = 11;
        ctx.fillStyle = '#e5dbff';
        rrect(barX, barY, barW, barH, 5.5);
        ctx.fillStyle = '#845ef7';
        rrect(barX, barY, barW * (currentCorrect / requiredCorrect), barH, 5.5);
        text(`${currentCorrect}/${requiredCorrect}`, barX + barW + 18, 28, 12, '#7048e8', 'center', null, 700);

        for (let i = 0; i < 2; i++) {
          ctx.fillStyle = i < lives ? '#ff3366' : '#dee2e6';
          heart(W - 44 + i * 22, 28, 8);
        }

        // 문제 프롬프트 카드
        if (question) {
          ctx.fillStyle = '#ffffff';
          rrect(20, 78, W - 40, 122, 18);
          ctx.strokeStyle = '#b197fc';
          ctx.lineWidth = 3;
          rrect(20, 78, W - 40, 122, 18);
          ctx.stroke();

          const subLabel = question.mode === 'ko_to_en' ? '뜻을 보고 알맞은 영단어를 고르세요!' : '영단어를 보고 알맞은 뜻을 고르세요!';
          text(subLabel, W / 2, 108, 13, '#7048e8', 'center', null, 700);
          text(question.prompt, W / 2, 156, 30, '#d63384', 'center', null, 800);
        }

        // 3개의 선택 카드
        if (question && question.items) {
          for (let i = 0; i < 3; i++) {
            const item = question.items[i];
            const cs = cardStates[i] || {};
            const sx = cs.shake > 0 ? Math.sin(time * 60) * 5 : 0;
            const x = CARD_XS[i] + sx;
            const y = CARD_Y;

            ctx.save();
            // 그림자
            ctx.fillStyle = 'rgba(60, 40, 100, 0.16)';
            rrect(x + 2, y + 6, CARD_W, CARD_H, 16);

            let bg = '#ffffff';
            let border = '#b197fc';
            let txtColor = '#4a2350';
            if (cs.revealed) {
              bg = '#ebfbee';
              border = '#40c057';
              txtColor = '#2b8a3e';
            } else if (cs.isWrong) {
              bg = '#fff5f5';
              border = '#fa5252';
              txtColor = '#c92a2a';
            }

            ctx.fillStyle = bg;
            rrect(x, y, CARD_W, CARD_H, 16);
            ctx.strokeStyle = border;
            ctx.lineWidth = 3;
            rrect(x, y, CARD_W, CARD_H, 16);
            ctx.stroke();

            // 상단 번호 뱃지
            ctx.fillStyle = cs.revealed ? '#40c057' : (cs.isWrong ? '#fa5252' : '#845ef7');
            circle(x + CARD_W / 2, y + 24, 12);
            text(String(i + 1), x + CARD_W / 2, y + 24, 12, '#ffffff', 'center', null, 800);

            // 단어 텍스트 (길이에 따라 폰트 크기 자동 조절)
            const len = item.text.length;
            const fontSize = len >= 9 ? 13.5 : (len >= 6 ? 16 : 19);
            text(item.text, x + CARD_W / 2, y + CARD_H / 2 + 10, fontSize, txtColor, 'center', null, 800);
            ctx.restore();
          }
        }

        // 파티클
        for (const p of particles) {
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          circle(p.x, p.y, p.size);
        }
        ctx.globalAlpha = 1;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        rrect(26, H - 40, W - 52, 28, 14);
        text(`정답 카드를 고르면 ⭐ +${getRewardPoints()} 포인트가 쌓여요!`, W / 2, H - 26, 12, '#5f3dc4', 'center', null, 700);
      }

      // 오답 복습 오버레이
      if (state === 'reviewWrong' && wrongReviewInfo) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
        ctx.fillRect(0, 0, W, H);
        panel(188, 248);
        text('💡 아쉬워요! 다시 기억해요', W / 2, 228, 20, '#e64980', 'center', '#fff', 800);

        ctx.fillStyle = '#fff4e6';
        rrect(45, 252, 270, 78, 14);
        ctx.strokeStyle = '#ffa94d';
        ctx.lineWidth = 2.5;
        rrect(45, 252, 270, 78, 14);
        ctx.stroke();

        text(`문제: ${wrongReviewInfo.prompt}`, W / 2, 278, 16, '#d9480f', 'center', null, 700);
        text(`정답 ➔ [ ${wrongReviewInfo.answer} ]`, W / 2, 312, 20, '#ff1493', 'center', null, 800);

        const progress = Math.max(0, reviewTimer / REVIEW_DURATION);
        ctx.fillStyle = '#ffc078';
        rrect(60, 344, 240 * progress, 8, 4);

        text('하트를 모두 잃어 레벨이 1단계 내려가요 😢', W / 2, 382, 13.5, '#c92a2a', 'center', null, 700);
        text('잠시 후 레이싱부터 다시 도전해요!', W / 2, 408, 12.5, '#868e96', 'center');
      }

      // 일시정지 오버레이
      if (state === 'pause') {
        ctx.fillStyle = 'rgba(20, 15, 45, 0.55)';
        ctx.fillRect(0, 0, W, H);
        panel(200, 210);
        text('⏸️ 일시정지', W / 2, 245, 24, '#7048e8', 'center', '#fff', 800);
        button(65, 285, 230, 52, '▶ 계속 달리기', () => { state = 'race'; }, '#845ef7', '#ffffff');
        button(85, 350, 190, 44, '🏠 메인 마을로', () => { state = 'title'; returnToHub(); }, '#fff', '#7048e8');
      }

      // 타이틀 화면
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

        drawPlayerCar(W / 2, 138 + Math.sin(time * 3) * 6, time, 0, false);
        if (common.art && common.getPetProgress) {
          const pet = common.getPetProgress().current;
          common.art.drawPet(ctx, pet.id, 72, 175, 0.9, time, 'happy');
          common.art.drawPet(ctx, 'cat', 288, 175, 0.85, time + 0.8, 'normal');
        }
        text('🏎️ 3D 자동차 레이싱', W / 2, 222, 29, '#7048e8', 'center', '#fff', 800);
        text('자동차 피하기 + 영단어 퀴즈 대모험!', W / 2, 254, 13.5, '#5f3dc4', 'center', null, 700);

        panel(274, 152);
        text(`현재 도전 단계: Lv.${level}`, W / 2, 312, 20, '#4a2350', 'center', null, 800);
        text('1단계: 3D 도로 자동차 피하기 🏎️', W / 2, 344, 13.5, '#495057', 'center', null, 700);
        text('2단계: 영단어 퀴즈 정답 시 ⭐ +10 포인트!', W / 2, 370, 13.5, '#d9480f', 'center', null, 700);
        const rem = getRemainingDailyFails();
        text(`오늘 남은 도전 기회: ${rem}/3회`, W / 2, 398, 13, rem > 0 ? '#7048e8' : '#c92a2a', 'center', null, 700);

        button(48, 446, 264, 68, `▶ Lv.${level} 레이싱 출발! 🏁`, () => startLevel(level), '#845ef7', '#ffffff', '클리어하면 다음 랜덤 게임으로 넘어가요!');
      }

      // 레벨 클리어 화면
      if (state === 'levelClear') {
        ctx.fillStyle = 'rgba(255, 250, 255, 0.95)';
        ctx.fillRect(0, 0, W, H);

        drawPlayerCar(W / 2, 125 + Math.sin(time * 3) * 6, time, 0, false);
        if (common.art && common.getPetProgress) {
          common.art.drawPet(ctx, common.getPetProgress().current.id, 78, 148, 0.9, time, 'happy');
          common.art.drawPet(ctx, 'chick', 282, 148, 0.9, time + 0.6, 'happy');
        }
        panel(185, 315);
        text('미션 클리어! 🎉', W / 2, 236, 30, '#ff3385', 'center', '#fff', 800);
        text('레이싱과 영단어를 모두 정복했어요 💖', W / 2, 276, 15, '#7a4e8a', 'center', null, 700);

        const nextMeta = common.getModeMeta && nextAssignedMode ? common.getModeMeta(nextAssignedMode) : { icon: '🎲', name: '다음 게임' };
        text(`다음 랜덤 미션: ${nextMeta.icon} ${nextMeta.name}`, W / 2, 312, 15, '#d9480f', 'center', null, 800);

        button(46, 344, 268, 66, `🎲 ${nextMeta.name} 도전하기 ▶`, () => {
          state = 'title';
          if (common.goToAssignedMission) common.goToAssignedMission();
          else returnToHub();
        }, '#845ef7', '#ffffff');

        button(80, 426, 200, 48, '🏠 메인 마을로', () => {
          state = 'title';
          returnToHub();
        }, '#fff', '#9c36b5');
      }

      // 레벨 다운 화면
      if (state === 'levelDown') {
        shakeTime = 0;
        ctx.fillStyle = 'rgba(255, 240, 245, 0.95)';
        ctx.fillRect(0, 0, W, H);

        panel(160, 290);
        text('💔 하트 소진!', W / 2, 215, 30, '#ff3366', 'center', '#fff', 800);
        text(`2번 틀려서 레벨 다운: Lv.${failPrevLevel} ➔ Lv.${level}`, W / 2, 254, 15, '#666', 'center', null, 700);
        text('⚠️ 레벨 다운 구간: 획득 코인 절반 (+5 P)', W / 2, 276, 12, '#d9480f', 'center', null, 700);

        const rem = getRemainingDailyFails();
        text(`오늘 남은 기회: ${rem}/3회`, W / 2, 300, 14, '#ff5fa8', 'center', null, 700);

        button(55, 336, 250, 58, `Lv.${level} 다시 레이싱 ▶`, () => startLevel(level), '#ff6fa8', '#ffffff');
        button(90, 408, 180, 44, '🏠 메인 마을로', () => { state = 'title'; returnToHub(); }, '#fff', '#9c36b5');
      }

      // 일일 3회 제한 게임 오버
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

      // 팝업 모달
      if (modalMsg) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(0, 0, W, H);
        panel(200, 200);
        const lines = modalMsg.split('\n');
        lines.forEach((l, idx) => text(l, W / 2, 250 + idx * 24, 16, '#4a2350', 'center'));
        button(100, 330, 160, 46, '확인', () => { modalMsg = ''; }, '#ff8fc8', '#fff');
      }
    }

    // ---------- 입력 처리 ----------
    function moveLane(dir) {
      const prev = currentLane;
      currentLane = clamp(currentLane + dir, 0, 2);
      targetLanePos = currentLane - 1;
      if (state === 'race' && prev !== currentLane) {
        const pPlayer = projectZ(PLAYER_Z);
        const px = laneToWorldX(cartLanePos, pPlayer.roadHalfW);
        spawnSmokePuff(px - 10, pPlayer.y + 8, 1.25);
        spawnSmokePuff(px + 10, pPlayer.y + 8, 1.25);
      }
    }

    function onPointerDown(p) {
      if (state === 'play' && !waitingNext) {
        for (let i = 0; i < 3; i++) {
          const x = CARD_XS[i];
          const y = CARD_Y;
          if (p.x >= x && p.x <= x + CARD_W && p.y >= y - 10 && p.y <= y + CARD_H + 10) {
            selectCard(i);
            return;
          }
        }
      }
    }

    function onPointerMove() {}

    function onPointerUp() {}

    function onKeyDown(e) {
      if (state === 'race') {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          moveLane(-1);
          return true;
        }
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          moveLane(1);
          return true;
        }
      }
      return false;
    }

    function back() {
      if (modalMsg) { modalMsg = ''; return true; }
      if (state === 'race') { state = 'pause'; return true; }
      if (state === 'pause') { state = 'race'; return true; }
      if (state === 'play') { state = 'title'; returnToHub(); return true; }
      if (state === 'title' || state === 'levelDown' || state === 'over' || state === 'levelClear' || state === 'raceOver') {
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
      name: 'racing',
      get state() { return state; },
      set state(v) { state = v; if (v !== 'race') shakeTime = 0; },
      get level() { return level; },
      get lives() { return lives; },
      set lives(v) { lives = v; },
      get question() { return question; },
      get shakeTime() { return shakeTime; },
      get roadSpeed() { return roadSpeed; },
      get raceProgress() { return raceProgress; },
      get dodgedCount() { return dodgedCount; },
      get todayFails() { checkDailyReset(); return save.todayFails; },
      set todayFails(v) { save.todayFails = v; persist(); },
      get remainingDailyFails() { return getRemainingDailyFails(); },
      resetDaily() { save.todayFails = 0; save.todayDate = common.getTodayStr(); persist(); },
      onEnter,
      startLevel,
      startQuizPhase,
      finishRace() { raceProgress = 1; obstacles = []; raceClearTimer = 0.05; state = 'raceClear'; },
      selectCard,
      moveLane,
      triggerWrongReview,
      triggerLevelDown,
      render,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onKeyDown,
      back
    };
  }

  root.createRacingGame = createRacingGame;
})(typeof window !== 'undefined' ? window : globalThis);
