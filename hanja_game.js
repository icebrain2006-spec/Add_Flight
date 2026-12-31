// 한자 모험 (1단계: 숲속 과일·별사탕 받기 액션 게임 + 2단계: 8급·7급 마법 한자 3카드 퀴즈)
(function (root) {
  'use strict';

  function createHanjaGame(common) {
    const { W, H, ctx, sfx, circle, ellipse, heart, star, rrect, text, panel, button, returnToHub } = common;
    const { makeHanjaProblem, hanjaLevelTarget } = window.HanjaDict;

    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const rnd = (a, b) => a + Math.random() * (b - a);

    const SAVE = 'hanjaping_v1';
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

    // 게임 상태: 'title', 'catch', 'catchClear', 'play'(한자 퀴즈), 'reviewWrong', 'pause', 'levelDown', 'levelClear', 'over'
    let state = 'title';
    let level = save.level || 1;
    let failPrevLevel = level;
    let nextAssignedMode = null;
    let lives = 3; // 1단계 액션: 하트 3개, 2단계 한자 퀴즈: 기회 2개
    let time = 0;
    let modalMsg = '';

    // 1단계 액션 게임 (숲속 과일·별사탕 잡기) 변수
    let basketX = W / 2;
    let basketTargetX = W / 2;
    const basketY = H - 86;
    let basketInv = 0;
    let catchItems = [];
    let catchSpawnT = 0;
    let catchCount = 0;
    let catchTarget = 8;
    let catchClearT = 0;
    let catchShake = 0;
    let dragActive = false;

    // 2단계 한자 카드 퀴즈 변수
    let currentProblem = null;
    let requiredCorrect = 5;
    let currentCorrect = 0;
    const CARD_W = 98;
    const CARD_H = 152;
    const CARD_Y = 224;
    const CARD_XS = [16, 131, 246];
    let cardStates = [{}, {}, {}];
    let waitingNext = false;
    let nextTimer = 0;
    let quizFinishTimer = 0;

    // 오답 복습 일시정지
    let reviewTimer = 0;
    const REVIEW_DURATION = 2.0;

    // 파티클
    let particles = [];
    function spawnParticles(x, y, color, count = 12) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 115;
        particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color,
          size: 4 + Math.random() * 5,
          life: 0.55 + Math.random() * 0.4,
          maxLife: 0.95
        });
      }
    }

    // 새로운 한자 문제 출제
    function setupQuestion() {
      currentProblem = makeHanjaProblem(level);
      cardStates = [
        { shake: 0, clicked: false, revealed: false, isWrong: false },
        { shake: 0, clicked: false, revealed: false, isWrong: false },
        { shake: 0, clicked: false, revealed: false, isWrong: false }
      ];
      waitingNext = false;
    }

    // 1단계 액션 게임 시작 (레벨 선택 불가, 현재 레벨로 시작)
    function startLevel(lvl) {
      checkDailyReset();
      if (getRemainingDailyFails() <= 0) {
        modalMsg = '오늘의 하트가 모두 소진되었어요!\n내일 다시 충전돼요 💖';
        return;
      }
      level = Math.max(1, lvl || save.level || 1);
      save.level = level;
      persist();

      // 1단계: 숲속 과일 잡기 액션 게임 초기화
      lives = 3;
      basketX = W / 2;
      basketTargetX = W / 2;
      basketInv = 0;
      catchItems = [];
      catchSpawnT = 0.4;
      catchCount = 0;
      catchTarget = 8 + Math.min(level, 8); // 9~16개 잡기 (약 10~15초의 신나는 액션!)
      catchClearT = 0;
      catchShake = 0;
      particles = [];
      quizFinishTimer = 0;
      state = 'catch';
      sfx('start');
    }

    // 2단계 한자 카드 퀴즈 진입
    function startQuizPhase() {
      level = save.level || 1;
      lives = 2; // 퀴즈 기회 2회 (2번 틀리면 하트 소진 & 레벨 다운)
      currentCorrect = 0;
      requiredCorrect = hanjaLevelTarget(level);
      quizFinishTimer = 0;
      state = 'play';
      setupQuestion();
      sfx('start');
    }

    // 1단계 액션 게임 업데이트 (여기서는 포인트 지급 안 함!)
    function updateCatch(dt) {
      basketX += (basketTargetX - basketX) * Math.min(1, dt * 16);
      if (basketInv > 0) basketInv = Math.max(0, basketInv - dt);
      if (catchShake > 0) catchShake = Math.max(0, catchShake - dt);

      catchSpawnT -= dt;
      if (catchSpawnT <= 0) {
        const isStorm = Math.random() < Math.min(0.28, 0.16 + level * 0.005);
        const goodTypes = ['berry', 'peach', 'candy'];
        const type = isStorm ? 'storm' : goodTypes[Math.floor(Math.random() * goodTypes.length)];
        catchItems.push({
          type,
          isBad: isStorm,
          x: rnd(34, W - 34),
          y: -24,
          vy: (rnd(135, 195) + Math.min(level, 25) * 2.2) * 0.64, // 낙하 속도 20% 추가 완화 (기존 대비 36% 감속)
          r: isStorm ? 18 : 16,
          t: rnd(0, 5)
        });
        catchSpawnT = Math.max(0.38, 0.72 - Math.min(level, 25) * 0.01);
      }

      for (let i = catchItems.length - 1; i >= 0; i--) {
        const it = catchItems[i];
        it.t += dt;
        it.y += it.vy * dt;

        // 바구니 충돌 체크
        const dx = Math.abs(it.x - basketX);
        const dy = Math.abs(it.y - (basketY - 8));
        if (dx < 36 && dy < 28) {
          if (it.isBad) {
            if (basketInv <= 0) {
              sfx('hit');
              lives--;
              basketInv = 1.4;
              catchShake = 0.25;
              spawnParticles(it.x, it.y, '#7950f2', 14);
              if (lives <= 0) {
                if (!(common.isTestMode && common.isTestMode())) {
                  save.todayFails = (save.todayFails || 0) + 1;
                  persist();
                }
                catchShake = 0;
                sfx('over');
                state = getRemainingDailyFails() <= 0 ? 'over' : 'catchOver';
                return;
              }
            }
          } else {
            // 과일/별사탕 캐치 성공! (게임 자체에서는 포인트 0!)
            sfx('correct');
            catchCount++;
            spawnParticles(it.x, it.y, it.type === 'candy' ? '#ffd43b' : '#ff85c0', 12);
            if (catchCount >= catchTarget) {
              sfx('win');
              catchItems = [];
              catchClearT = 1.6;
              state = 'catchClear';
              return;
            }
          }
          catchItems.splice(i, 1);
          continue;
        }

        if (it.y > H + 30) {
          catchItems.splice(i, 1);
        }
      }
    }

    // 2단계 한자 카드 선택 처리
    function selectCard(index) {
      if (waitingNext || state !== 'play' || !currentProblem) return;
      const card = currentProblem.cards[index];
      const cState = cardStates[index];
      if (!card || !cState || cState.clicked) return;

      cState.clicked = true;

      if (card.isCorrect) {
        // 정답! 오직 한자 문제 정답일 때만 포인트 지급!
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
        // 오답!
        sfx('hit');
        cState.isWrong = true;
        cState.shake = 0.35;
        lives--;

        if (lives <= 0) {
          // 2번 틀려서 하트 소진 ➔ 정답 공개 복습 후 레벨 다운!
          cardStates.forEach((cs, i) => {
            if (currentProblem.cards[i].isCorrect) cs.revealed = true;
          });
          if (!(common.isTestMode && common.isTestMode())) {
            save.todayFails = (save.todayFails || 0) + 1;
          }
          failPrevLevel = level;
          save.max = Math.max(save.max || 1, failPrevLevel);
          level = Math.max(1, level - 1);
          save.level = level;
          save.halfReward = true;
          persist();
          reviewTimer = REVIEW_DURATION;
          state = 'reviewWrong';
        }
      }
    }

    // 첨부 캐릭터 기반 화창한 동화 초원 배경 그리기
    function drawForestBg() {
      if (common.art && common.art.drawMeadowBackdrop) {
        common.art.drawMeadowBackdrop(ctx, W, H, time, { horizonY: 485, showPath: false });
      } else {
        ctx.fillStyle = '#dff4ff'; ctx.fillRect(0, 0, W, H);
      }
    }

    // 바구니를 든 이서 캐릭터 그리기 (나노 바나나 고퀄리티 스프라이트!)
    function drawBasketCharacter(x, y) {
      if (basketInv > 0 && Math.floor(time * 16) % 2 === 0) return;
      if (common.art && common.art.drawYiseoBasket && common.art.drawYiseoBasket(ctx, x, y - 6, 1.0, time)) {
        return;
      }
      ctx.save();
      ctx.translate(x, y);
      if (common.art && common.art.drawYiseo) {
        common.art.drawYiseo(ctx, 0, -24, 0.86, time, false);
      }
      ctx.fillStyle = '#f59f00';
      ctx.beginPath();
      ctx.moveTo(-30, -4); ctx.lineTo(30, -4); ctx.lineTo(22, 20); ctx.lineTo(-22, 20);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#d9480f'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ff6fa8'; rrect(-33, -9, 66, 9, 4.5);
      ctx.fillStyle = '#fff0f6'; heart(0, 7, 6);
      ctx.restore();
    }

    // 3장의 마법 한자 카드 그리기
    function drawCards() {
      if (!currentProblem) return;

      for (let i = 0; i < 3; i++) {
        const card = currentProblem.cards[i];
        const cState = cardStates[i];
        const x = CARD_XS[i];
        const floatY = Math.sin(time * 3 + i * 1.1) * 4;
        const y = CARD_Y + floatY;

        ctx.save();
        let shakeX = 0;
        if (cState.shake > 0) shakeX = Math.sin(cState.shake * 42) * 6;
        ctx.translate(x + CARD_W / 2 + shakeX, y + CARD_H / 2);

        // 그림자
        ctx.fillStyle = 'rgba(74, 35, 80, 0.14)';
        rrect(-CARD_W / 2 + 2, -CARD_H / 2 + 6, CARD_W, CARD_H, 16);

        // 카드 배경
        if (cState.revealed) ctx.fillStyle = '#fff9db';
        else if (cState.isWrong) ctx.fillStyle = '#ffe3e3';
        else ctx.fillStyle = '#ffffff';
        rrect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 16);

        // 테두리
        ctx.strokeStyle = cState.revealed ? '#f59f00' : (cState.isWrong ? '#fa5252' : '#96f2d7');
        ctx.lineWidth = cState.revealed ? 4 : 3;
        ctx.stroke();

        // 상단 리본 바
        ctx.fillStyle = cState.revealed ? '#fcc419' : '#63e6be';
        rrect(-CARD_W / 2 + 10, -CARD_H / 2 + 9, CARD_W - 20, 5, 2.5);

        // 큼직한 한자 글씨
        const hanjaColor = cState.revealed ? '#d9480f' : (cState.isWrong ? '#c92a2a' : '#2b2d42');
        ctx.font = '800 46px "NanumSquareRound", "Jua", "Batang", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = hanjaColor;
        ctx.fillText(card.hanja, 0, -10);

        if (cState.revealed) {
          text(`${card.hun} ${card.eum}`, 0, 40, 14, '#e8590c', 'center', null, 800);
          ctx.fillStyle = '#ffd43b';
          star(0, 58, 7, 3.5);
        } else if (cState.isWrong) {
          text('✕', 0, 40, 22, '#e03131', 'center', null, 800);
        } else {
          ctx.fillStyle = '#ff85c0';
          heart(0, 44, 6.5);
        }

        ctx.restore();
      }
    }

    // 메인 렌더 루프
    function render(dt) {
      time += dt;

      // 파티클 업데이트
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      cardStates.forEach(cs => {
        if (cs.shake > 0) cs.shake = Math.max(0, cs.shake - dt);
      });

      // 상태별 업데이트
      if (state === 'catch') {
        updateCatch(dt);
      } else if (state === 'catchClear') {
        catchClearT -= dt;
        if (catchClearT <= 0) {
          if (common.launchAssignedStudy) common.launchAssignedStudy();
          else startQuizPhase();
        }
      } else if (state === 'play') {
        if (quizFinishTimer > 0) {
          quizFinishTimer -= dt;
          if (quizFinishTimer <= 0) {
            sfx('win');
            if (level >= (save.max || 1)) save.max = level + 1;
            save.level = level + 1;
            if (save.level >= save.max) save.halfReward = false;
            level = save.level;
            persist();
            nextAssignedMode = common.onModeCleared ? common.onModeCleared('hanja') : 'math';
            state = 'levelClear';
          }
        } else if (waitingNext) {
          nextTimer -= dt;
          if (nextTimer <= 0) setupQuestion();
        }
      } else if (state === 'reviewWrong') {
        reviewTimer -= dt;
        if (reviewTimer <= 0) {
          sfx('over');
          state = getRemainingDailyFails() <= 0 ? 'over' : 'levelDown';
        }
      }

      // 배경 그리기
      ctx.save();
      if (state === 'catch' && catchShake > 0) {
        ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
      }
      drawForestBg();

      // 1단계: 과일 잡기 액션 게임 화면
      if (state === 'catch' || state === 'catchClear' || state === 'catchOver') {
        for (const it of catchItems) {
          if (common.art) common.art.drawCatchItem(ctx, it.type, it.x, it.y, it.r, it.t);
        }
        drawBasketCharacter(basketX, basketY);

        for (const p of particles) {
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          circle(p.x, p.y, p.size);
        }
        ctx.globalAlpha = 1;

        // 상단 HUD
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillRect(0, 0, W, 62);
        button(10, 10, 46, 36, '🏠', returnToHub, '#fff', '#20c997');
        text(`Lv.${level} 과일 받기!`, 66, 22, 14, '#099268', 'left', null, 800);

        // 목표 게이지
        ctx.fillStyle = '#e6fcf5';
        rrect(66, 36, 155, 12, 6);
        ctx.fillStyle = '#20c997';
        rrect(66, 36, Math.max(8, 155 * (catchCount / catchTarget)), 12, 6);
        text(`${catchCount}/${catchTarget}`, 230, 42, 12, '#087f5b', 'left', null, 700);

        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = i < lives ? '#ff3366' : '#dee2e6';
          heart(W - 66 + i * 22, 26, 7.5);
        }

        // 하단 안내
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        rrect(36, H - 36, W - 72, 26, 13);
        text('바구니를 좌우로 움직여 과일을 받아요! (먹구름 피해요!)', W / 2, H - 23, 11, '#087f5b', 'center', null, 700);

        if (state === 'catchClear') {
          ctx.fillStyle = 'rgba(255,255,255,0.82)';
          rrect(24, H / 2 - 65, W - 48, 125, 22);
          text('🍓 과일 모으기 성공! 🎉', W / 2, H / 2 - 20, 24, '#099268', 'center', '#fff', 800);
          const sMeta = (common.getStudyMeta && common.getAssignedStudy) ? common.getStudyMeta(common.getAssignedStudy()) : { name: '한자 퀴즈' };
          text(`이제 ${sMeta.name}를 풀어요!`, W / 2, H / 2 + 20, 15, '#7048e8', 'center', null, 700);
        }

        if (state === 'catchOver') {
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(0, 0, W, H);
          panel(180, 260);
          text('⚡ 먹구름에 부딪혔어요!', W / 2, 232, 22, '#e64980', 'center', null, 800);
          text(`남은 도전 기회: ${getRemainingDailyFails()}/3회`, W / 2, 272, 14, '#7048e8', 'center', null, 700);
          button(55, 315, 250, 56, `Lv.${level} 다시 시작하기 ▶`, () => startLevel(level), '#20c997', '#ffffff');
          button(90, 382, 180, 42, '🏠 메인 마을로', () => { state = 'title'; returnToHub(); }, '#fff', '#099268');
        }
      }
      ctx.restore();

      // 2단계: 한자 카드 퀴즈 화면
      if (state === 'play' || state === 'reviewWrong') {
        // 상단 바
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fillRect(0, 0, W, 72);

        button(10, 10, 46, 36, '🏠', returnToHub, '#fff', '#099268');
        const gradeText = currentProblem ? currentProblem.grade : (level <= 20 ? '8급' : '7급');
        text(`Lv.${level}`, 66, 28, 16, '#099268', 'left', null, 800);
        ctx.fillStyle = '#20c997';
        rrect(110, 18, 36, 20, 8);
        text(gradeText, 128, 28, 11, '#ffffff', 'center', null, 800);

        const barW = 86, barX = 154, barY = 22;
        ctx.fillStyle = '#e6fcf5';
        rrect(barX, barY, barW, 11, 5.5);
        ctx.fillStyle = '#20c997';
        rrect(barX, barY, Math.max(6, barW * (currentCorrect / requiredCorrect)), 11, 5.5);
        text(`${currentCorrect}/${requiredCorrect}`, barX + barW + 14, 28, 11, '#495057', 'left', null, 700);

        for (let i = 0; i < 2; i++) {
          ctx.fillStyle = i < lives ? '#ff3366' : '#dee2e6';
          heart(W - 44 + i * 22, 26, 8);
        }

        // 마법 두루마리 문제 카드
        if (currentProblem) {
          panel(84, 118, 326);
          text('알맞은 한자 카드를 터치해요! (+10 P ⭐)', W / 2, 108, 13, '#099268', 'center', null, 700);

          ctx.fillStyle = '#fff0f6';
          rrect(44, 128, W - 88, 56, 14);
          ctx.strokeStyle = '#ff85c0';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          text(`「 ${currentProblem.promptMeaning} 」`, W / 2, 156, 27, '#d6336c', 'center', null, 800);
        }

        // 3장의 마법 한자 카드
        drawCards();

        // 파티클
        for (const p of particles) {
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          circle(p.x, p.y, p.size);
        }
        ctx.globalAlpha = 1;

        // 하단 응원 동물 친구들
        if (common.art && common.getPetProgress) {
          const pet = common.getPetProgress().current;
          common.art.drawPet(ctx, pet.id, W / 2, 470, 1.15, time, waitingNext ? 'happy' : 'normal');
          common.art.drawPet(ctx, 'bunny', 76, 488, 0.8, time + 0.5, waitingNext ? 'happy' : 'normal');
          common.art.drawPet(ctx, 'chick', 284, 488, 0.8, time + 1.2, waitingNext ? 'happy' : 'normal');
        }

        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        rrect(30, H - 40, W - 60, 28, 14);
        text('정답 카드를 고르면 ⭐ +10 포인트가 쌓여요!', W / 2, H - 26, 12, '#087f5b', 'center', null, 700);
      }

      // 오답 복습 오버레이
      if (state === 'reviewWrong' && currentProblem) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
        ctx.fillRect(0, 0, W, H);

        panel(188, 248);
        text('💡 아쉬워요! 다시 기억해요', W / 2, 228, 20, '#e64980', 'center', '#fff', 800);

        ctx.fillStyle = '#fff4e6';
        rrect(45, 252, 270, 78, 14);
        ctx.strokeStyle = '#ffa94d';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        text(`뜻과 소리: ${currentProblem.promptMeaning}`, W / 2, 278, 16, '#d9480f', 'center', null, 700);
        text(`정답 한자 ➔ [ ${currentProblem.target.hanja} ]`, W / 2, 312, 24, '#d6336c', 'center', null, 800);

        const progress = Math.max(0, reviewTimer / REVIEW_DURATION);
        ctx.fillStyle = '#ffc078';
        rrect(60, 344, 240 * progress, 8, 4);

        text('하트를 모두 잃어 레벨이 1단계 내려가요 😢', W / 2, 382, 13.5, '#c92a2a', 'center', null, 700);
        text('잠시 후 게임부터 다시 도전해요!', W / 2, 408, 12.5, '#868e96', 'center');
      }

      // 타이틀 화면 (레벨 선택 불가, 현재 레벨 고정!)
      if (state === 'title') {
        button(14, 14, 68, 36, '🏠 홈', returnToHub, '#9d7ad2', '#ffffff');
        const pts = common.getPoints ? common.getPoints() : 0;
        ctx.fillStyle = '#fff3bf';
        rrect(W - 110, 16, 96, 32, 12);
        text(`⭐ ${pts} P`, W - 62, 32, 14, '#d9480f', 'center', null, 800);

        if (common.art && common.getPetProgress) {
          const pet = common.getPetProgress().current;
          common.art.drawPet(ctx, pet.id, W / 2, 142, 1.35, time, 'happy');
          common.art.drawPet(ctx, 'bunny', 76, 168, 0.85, time + 0.5, 'normal');
          common.art.drawPet(ctx, 'bear', 284, 168, 0.85, time + 1.0, 'normal');
        }

        text('📜 한자 숲속 모험', W / 2, 218, 29, '#099268', 'center', '#fff', 800);
        text('과일을 잡고 마법 한자 카드를 맞혀요!', W / 2, 250, 14, '#087f5b', 'center', null, 700);

        const gradeLabel = level <= 20 ? '8급 기초' : '7급 심화';
        panel(274, 148);
        text(`현재 도전 단계: Lv.${level} (${gradeLabel})`, W / 2, 312, 19, '#087f5b', 'center', null, 800);
        text('1단계: 숲속 과일 받기 게임 🍓', W / 2, 344, 13.5, '#495057', 'center', null, 700);
        text('2단계: 한자 카드 정답 시 ⭐ +10 포인트!', W / 2, 370, 13.5, '#d9480f', 'center', null, 700);
        const rem = getRemainingDailyFails();
        text(`오늘 남은 도전 기회: ${rem}/3회`, W / 2, 398, 13, rem > 0 ? '#099268' : '#c92a2a', 'center', null, 700);

        button(48, 446, 264, 68, `▶ Lv.${level} 모험 출발! 🍓`, () => startLevel(level), '#20c997', '#ffffff', '클리어하면 다음 랜덤 게임으로 넘어가요!');
      }

      // 레벨 클리어 화면
      if (state === 'levelClear') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fillRect(0, 0, W, H);

        if (common.art && common.getPetProgress) {
          common.art.drawPet(ctx, common.getPetProgress().current.id, W / 2, 125, 1.25, time, 'happy');
          common.art.drawPet(ctx, 'fox', 76, 148, 0.85, time + 0.4, 'happy');
          common.art.drawPet(ctx, 'chick', 284, 148, 0.85, time + 0.9, 'happy');
        }
        panel(185, 315);
        text('미션 클리어! 🎉', W / 2, 236, 30, '#099268', 'center', '#fff', 800);
        text('한자 보물 상자를 모두 열었어요 💖', W / 2, 276, 15, '#5c7cfa', 'center', null, 700);

        const nextMeta = common.getModeMeta && nextAssignedMode ? common.getModeMeta(nextAssignedMode) : { icon: '🎲', name: '다음 게임' };
        text(`다음 랜덤 미션: ${nextMeta.icon} ${nextMeta.name}`, W / 2, 312, 15, '#d9480f', 'center', null, 800);

        button(46, 344, 268, 66, `🎲 ${nextMeta.name} 도전하기 ▶`, () => {
          state = 'title';
          if (common.goToAssignedMission) common.goToAssignedMission();
          else returnToHub();
        }, '#20c997', '#ffffff');

        button(80, 426, 200, 48, '🏠 메인 마을로', () => {
          state = 'title';
          returnToHub();
        }, '#fff', '#099268');
      }

      // 레벨 다운 화면 (틀려서 1단계 내려간 후 게임부터 재도전!)
      if (state === 'levelDown') {
        ctx.fillStyle = 'rgba(255, 240, 245, 0.95)';
        ctx.fillRect(0, 0, W, H);

        panel(160, 290);
        text('💔 하트 소진!', W / 2, 215, 30, '#ff3366', 'center', '#fff', 800);
        text(`레벨 다운: Lv.${failPrevLevel} ➔ Lv.${level}`, W / 2, 254, 17, '#d6336c', 'center', null, 800);
        text('⚠️ 레벨 다운 구간: 획득 코인 절반 (+5 P)', W / 2, 276, 12, '#d9480f', 'center', null, 700);

        const rem = getRemainingDailyFails();
        text(`오늘 남은 기회: ${rem}/3회`, W / 2, 300, 14, '#099268', 'center', null, 700);

        button(52, 336, 256, 58, `Lv.${level} 다시 게임하기 ▶`, () => {
          startLevel(level);
        }, '#20c997', '#ffffff');

        button(90, 408, 180, 44, '🏠 메인 마을로', () => {
          state = 'title';
          returnToHub();
        }, '#fff', '#099268');
      }

      // 일일 3회 제한 종료
      if (state === 'over') {
        ctx.fillStyle = 'rgba(255, 235, 240, 0.98)';
        ctx.fillRect(0, 0, W, H);

        panel(150, 280);
        text('오늘의 도전 끝! 😴', W / 2, 210, 28, '#ff3366', 'center', '#fff', 800);
        text('하루 3번의 기회를 모두 썼어요', W / 2, 255, 16, '#666', 'center');
        text('내일 3개의 하트가 다시 채워져요 💖', W / 2, 290, 14, '#099268', 'center');

        button(60, 350, 240, 56, '🏠 메인 마을로', () => {
          state = 'title';
          returnToHub();
        }, '#fff', '#099268');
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

    // 터치/드래그 입력 처리
    function onPointerDown(p) {
      if (state === 'catch') {
        dragActive = true;
        basketTargetX = clamp(p.x, 34, W - 34);
      } else if (state === 'play' && !waitingNext) {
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

    function onPointerMove(p) {
      if (state === 'catch' && dragActive) {
        basketTargetX = clamp(p.x, 34, W - 34);
      }
    }

    function onPointerUp() {
      dragActive = false;
    }

    function back() {
      if (modalMsg) { modalMsg = ''; return true; }
      if (state === 'catch' || state === 'play') { returnToHub(); state = 'title'; return true; }
      if (state === 'title' || state === 'levelDown' || state === 'over' || state === 'levelClear' || state === 'catchOver') {
        state = 'title';
        returnToHub();
        return true;
      }
      return false;
    }

    function onEnter() {
      level = save.level || 1;
      state = 'title';
      modalMsg = '';
    }

    return {
      name: 'hanja',
      get state() { return state; },
      set state(v) { state = v; },
      get level() { return level; },
      get lives() { return lives; },
      set lives(v) { lives = v; },
      get currentProblem() { return currentProblem; },
      get catchCount() { return catchCount; },
      get catchTarget() { return catchTarget; },
      get todayFails() { checkDailyReset(); return save.todayFails; },
      set todayFails(v) { save.todayFails = v; persist(); },
      get remainingDailyFails() { return getRemainingDailyFails(); },
      resetDaily() { save.todayFails = 0; save.todayDate = common.getTodayStr(); persist(); },
      onEnter,
      startLevel,
      startQuizPhase,
      finishCatch() { catchCount = catchTarget; catchItems = []; catchClearT = 0.05; state = 'catchClear'; },
      selectCard,
      render,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      back
    };
  }

  root.createHanjaGame = createHanjaGame;
})(typeof window !== 'undefined' ? window : globalThis);
