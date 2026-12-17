// 영어 레이싱 (단어 레이싱 & 영단어 공부 대모험 모듈)
(function (root) {
  'use strict';

  function createRacingGame(common) {
    const { W, H, ctx, sfx, circle, ellipse, heart, star, rrect, text, panel, button, returnToHub } = common;
    const { makeRacingProblem, racingLevelTarget, WORD_BANK } = window.EnglishWords;

    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

    const SAVE = 'englishping_v1';
    const save = { level: 1, max: 1, todayDate: common.getTodayStr(), todayFails: 0 };
    try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch (e) {}
    const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (e) {} };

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
      checkDailyReset();
      return Math.max(0, 3 - (save.todayFails || 0));
    }

    // 3차선 차선 X 좌표 (도로 폭 300, 30 ~ 330)
    const LANES = [80, 180, 280];

    // 게임 상태 변수
    let state = 'title'; // 'title', 'play', 'reviewWrong', 'pause', 'levelDown', 'levelClear', 'over'
    let level = save.level || 1;
    let failPrevLevel = level;
    let nextAssignedMode = null;
    let lives = 2; // 한 레벨 당 2번 기회 (2번 틀리면 하트 1개 차감 & 레벨 다운)
    let score = 0;
    let time = 0;
    let shakeTime = 0;
    let modalMsg = '';

    // 레이싱 주행 변수
    let currentLane = 1; // 0, 1, 2
    let cartX = LANES[1];
    let targetX = LANES[1];
    let cartY = H - 95;
    let roadOffsetY = 0;
    let roadSpeed = 100; // 어린이 눈높이에 맞춘 편안한 속도

    // 현재 문제 및 목표
    let question = null; // { prompt, answer, distractor1, distractor2, type }
    let requiredCorrect = 3; // 레벨 클리어에 필요한 정답 개수
    let currentCorrect = 0;
    let wordsOnRoad = []; // [{ lane, y, text, isCorrect, speed, color }]
    let spawnTimer = 0;
    const SPAWN_INTERVAL = 2.4; // 여유 있는 단어 생성 간격

    // 오답 복습 일시정지 상태 변수
    let reviewTimer = 0;
    const REVIEW_DURATION = 2.0; // 2초간 정답 확인
    let wrongReviewInfo = null; // { prompt, answer, selected }

    // 파티클
    let particles = [];
    function spawnParticles(x, y, color, count = 10) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 120;
        particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color,
          size: 4 + Math.random() * 5,
          life: 0.6 + Math.random() * 0.4,
          maxLife: 1.0
        });
      }
    }

    // 새로운 문제 출제
    function setupQuestion() {
      const prob = makeRacingProblem(level);
      question = {
        prompt: prob.promptText,
        answer: prob.correctText,
        mode: prob.mode,
        items: prob.items
      };
      wordsOnRoad = [];
      spawnTimer = 0.5; // 문제 제시 후 0.5초 뒤 단어 등장
    }

    function spawnWordRow() {
      if (!question || !question.items) return;
      const palette = ['#ff4f9a', '#4a8fe7', '#32b47b'];
      for (let i = 0; i < 3; i++) {
        const item = question.items[i];
        wordsOnRoad.push({
          lane: item.lane,
          x: LANES[item.lane],
          y: -40,
          text: item.text,
          isCorrect: item.isCorrect,
          color: palette[i % palette.length]
        });
      }
    }

    // 레벨 시작
    function startLevel(lvl) {
      checkDailyReset();
      if (getRemainingDailyFails() <= 0) {
        modalMsg = '오늘의 하트가 모두 소진되었어요!\n내일 다시 충전돼요 💖';
        return;
      }
      level = Math.max(1, lvl || save.level || 1);
      save.level = level;
      persist();
      lives = 2; // 기회 2회
      currentCorrect = 0;
      requiredCorrect = racingLevelTarget(level);
      // 속도 완화: 100 ~ 140 (기존 220+ 에서 대폭 완화)
      roadSpeed = 100 + Math.min(level, 30) * 1.5;
      currentLane = 1;
      cartX = LANES[1];
      targetX = LANES[1];
      shakeTime = 0;
      particles = [];
      state = 'play';
      setupQuestion();
      sfx('start');
    }

    // 오답 발생 처리 (일시정지 후 정답 표기)
    function triggerWrongReview(selectedWord) {
      sfx('hit');
      shakeTime = 0.25; // 짧은 흔들림
      lives--;

      wrongReviewInfo = {
        prompt: question.prompt,
        answer: question.answer,
        selected: selectedWord || '(놓침)'
      };

      reviewTimer = REVIEW_DURATION;
      state = 'reviewWrong';

      if (lives <= 0) {
        // 2번 모두 틀려 하트 소진 ➔ 레벨 다운 준비
        save.todayFails = (save.todayFails || 0) + 1;
        persist();
      }
    }

    // 레벨 다운 전이
    function triggerLevelDown() {
      shakeTime = 0; // 흔들림 영구 리셋!
      failPrevLevel = level;
      level = Math.max(1, level - 1);
      save.level = level;
      persist();
      sfx('over');
      if (getRemainingDailyFails() <= 0) {
        state = 'over';
      } else {
        state = 'levelDown';
      }
    }

    // 탐험가 카트 그리기
    function drawCart(x, y, t) {
      ctx.save();
      ctx.translate(x, y);

      // 카트 그림자
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ellipse(0, 18, 30, 10);

      // 카트 본체 (분홍빛 스포츠 레이서)
      ctx.fillStyle = '#ff6da6';
      rrect(-26, -10, 52, 28, 12);
      ctx.fillStyle = '#ff8ec0';
      rrect(-22, -6, 44, 20, 8);

      // 바퀴 4개
      ctx.fillStyle = '#3a2042';
      rrect(-29, -12, 7, 14, 3);
      rrect(22, -12, 7, 14, 3);
      rrect(-29, 6, 7, 14, 3);
      rrect(22, 6, 7, 14, 3);

      // 헤드라이트 (노란 별빛)
      ctx.fillStyle = '#ffe978';
      circle(-16, -9, 4);
      circle(16, -9, 4);

      // 탑승한 탐험가 캐릭터
      ctx.save();
      ctx.translate(0, -18);
      ctx.scale(0.9, 0.9);

      // 머리 날개/장식
      ctx.fillStyle = '#ff5fa8';
      heart(-10, -12, 10);
      heart(10, -12, 10);

      // 얼굴
      ctx.fillStyle = '#ffe9f0';
      circle(0, 0, 13);

      // 앞머리
      ctx.fillStyle = '#ff5fa8';
      ctx.beginPath();
      ctx.arc(0, -2, 13, Math.PI * 1.05, Math.PI * 1.95);
      ctx.quadraticCurveTo(0, -6, -13, -3);
      ctx.fill();

      // 보석 하트
      ctx.fillStyle = '#ffd34d';
      heart(1, -19, 7);

      // 눈
      ctx.fillStyle = '#4a2350';
      ellipse(-5, 1, 3, 4);
      ellipse(5, 1, 3, 4);
      ctx.fillStyle = '#fff';
      circle(-4, 0, 1.3);
      circle(6, 0, 1.3);

      // 볼터치
      ctx.fillStyle = 'rgba(255,110,160,0.55)';
      ellipse(-8, 5, 2.5, 1.5);
      ellipse(8, 5, 2.5, 1.5);

      // 입
      ctx.strokeStyle = '#c2306a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 4, 2, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();

      ctx.restore();

      // 작은 배기구 연기 효과
      if (Math.random() < 0.3) {
        spawnParticles(x + rand(-10, 10), y + 16, 'rgba(255,200,230,0.5)', 1);
      }

      ctx.restore();
    }

    // 도로 렌더링 (동화 속 꽃길 + 귀여운 동물 응원단)
    function drawRoad() {
      // 배경 잔디 (부드러운 민트-연두 그라데이션)
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#b2f2bb');
      g.addColorStop(1, '#8ce99a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // 트랙 잔디 꽃 장식
      if (common.art) {
        for (let i = 0; i < 4; i++) {
          const fy = ((roadOffsetY * 0.7 + i * 170) % (H + 40)) - 20;
          common.art.drawFlower(ctx, 13, fy, 5.5, i % 2 === 0 ? '#ff9ec4' : '#ffe066', '#ffffff');
          common.art.drawFlower(ctx, W - 13, (fy + 85) % H, 5.5, i % 2 === 0 ? '#b197fc' : '#ff8787', '#ffe066');
        }
      }

      // 도로 아스팔트 (부드러운 라벤더 그레이)
      const roadLeft = 30;
      const roadWidth = 300;
      ctx.fillStyle = '#5c4e6b';
      ctx.fillRect(roadLeft, 0, roadWidth, H);

      // 도로 양쪽 안전 경계석 (핑크 & 화이트 체크)
      const curbH = 24;
      const curbOffset = roadOffsetY % (curbH * 2);
      for (let y = -curbH * 2 + curbOffset; y < H + curbH; y += curbH) {
        const isPink = Math.floor(y / curbH) % 2 === 0;
        ctx.fillStyle = isPink ? '#ff6fa8' : '#ffffff';
        ctx.fillRect(roadLeft - 8, y, 8, curbH);
        ctx.fillRect(roadLeft + roadWidth, y, 8, curbH);
      }

      // 차선 구분 점선 (화이트)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 4;
      ctx.setLineDash([20, 20]);
      ctx.lineDashOffset = -roadOffsetY;

      // 1-2차선 사이
      ctx.beginPath();
      ctx.moveTo(130, 0); ctx.lineTo(130, H);
      ctx.stroke();

      // 2-3차선 사이
      ctx.beginPath();
      ctx.moveTo(230, 0); ctx.lineTo(230, H);
      ctx.stroke();

      ctx.setLineDash([]); // 복원
    }

    // 도로 위 단어 카드 렌더링
    function drawWordItem(item) {
      ctx.save();
      ctx.translate(item.x, item.y);

      // 그림자
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      rrect(-42, -16, 84, 34, 10);

      // 카드 배경
      ctx.fillStyle = '#ffffff';
      rrect(-40, -18, 80, 32, 10);

      // 테두리
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 3;
      rrect(-40, -18, 80, 32, 10);
      ctx.stroke();

      // 단어 텍스트
      text(item.text, 0, -2, 15, item.color, 'center', null, 700);

      ctx.restore();
    }

    // 업데이트: 주행 루프
    function updatePlay(dt) {
      roadOffsetY += roadSpeed * dt;

      // 카트 부드러운 차선 이동 보간
      cartX += (targetX - cartX) * Math.min(1, dt * 14);

      // 스폰 타이머
      if (wordsOnRoad.length === 0) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnWordRow();
        }
      }

      // 도로 위 단어 이동 및 충돌 체크
      let missedCorrect = false;
      for (let i = wordsOnRoad.length - 1; i >= 0; i--) {
        const item = wordsOnRoad[i];
        item.y += roadSpeed * dt;

        // 카트와 충돌 체크 (Y축 45px 이내, 같은 차선)
        const hitDistance = Math.abs(item.y - cartY);
        const hitLane = Math.abs(item.x - cartX) < 35;

        if (hitDistance < 28 && hitLane) {
          // 충돌 발생!
          if (item.isCorrect) {
            // 정답 획득! 오직 문제 정답일 때만 포인트 지급!
            sfx('correct');
            spawnParticles(item.x, item.y, '#ff4f9a', 20);
            spawnParticles(item.x, item.y, '#ffd34d', 12);
            if (common.addPoints) common.addPoints(10, item.x, item.y - 24);
            currentCorrect++;
            wordsOnRoad = []; // 남은 단어 클리어

            if (currentCorrect >= requiredCorrect) {
              // 레벨 클리어! 다음 랜덤 게임 배정
              sfx('win');
              if (level >= save.max) {
                save.max = level + 1;
              }
              save.level = level + 1;
              level = save.level;
              persist();
              nextAssignedMode = common.onModeCleared ? common.onModeCleared('racing') : 'hanja';
              state = 'levelClear';
              return;
            } else {
              // 다음 문제 출제
              setupQuestion();
              return;
            }
          } else {
            // 오답 획득 ➔ 일시정지 및 정답 표기 복습!
            triggerWrongReview(item.text);
            return;
          }
        }

        // 화면 밖으로 지나간 단어 체크
        if (item.y > H + 40) {
          if (item.isCorrect) {
            missedCorrect = true;
          }
          wordsOnRoad.splice(i, 1);
        }
      }

      // 만약 정답 단어를 놓치고 지나쳤다면 오답 처리 및 복습 일시정지
      if (missedCorrect) {
        wordsOnRoad = [];
        triggerWrongReview('(놓침)');
      }
    }

    // 업데이트: 오답 복습 일시정지 루프
    function updateReviewWrong(dt) {
      reviewTimer -= dt;
      if (reviewTimer <= 0) {
        if (lives <= 0) {
          // 기회 소진 ➔ 레벨 다운
          triggerLevelDown();
        } else {
          // 남은 기회가 있으므로 문제 재출제 후 계속 플레이
          state = 'play';
          setupQuestion();
        }
      }
    }

    // 전체 메인 렌더 함수
    function render(dt) {
      time += dt;

      // ★ 화면 흔들림(shake) 감쇄는 매 프레임 무조건 수행하여 누적 방지
      if (shakeTime > 0) {
        shakeTime = Math.max(0, shakeTime - dt);
      }

      // 파티클 업데이트
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      // 상태별 업데이트
      if (state === 'play') {
        updatePlay(dt);
      } else if (state === 'reviewWrong') {
        updateReviewWrong(dt);
      } else if (state === 'levelDown' || state === 'over' || state === 'title' || state === 'levelClear') {
        // 게임 오버/대기 상태에서는 흔들림 100% 차단
        shakeTime = 0;
      }

      // 화면 흔들림 적용 (오직 play 또는 reviewWrong 극초반에만, 그 외 상태에선 0)
      ctx.save();
      if (shakeTime > 0 && (state === 'play' || state === 'reviewWrong')) {
        const shakeMag = shakeTime * 8;
        const sx = (Math.random() - 0.5) * shakeMag;
        const sy = (Math.random() - 0.5) * shakeMag;
        ctx.translate(sx, sy);
      }

      // 도로 및 배경 그리기
      drawRoad();

      // 도로 위 단어들 그리기
      for (const item of wordsOnRoad) {
        drawWordItem(item);
      }

      // 카트 그리기 (플레이/복습/일시정지 중)
      if (state === 'play' || state === 'reviewWrong' || state === 'pause') {
        drawCart(cartX, cartY, time);
      }

      // 파티클 그리기
      for (const p of particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        circle(p.x, p.y, p.size);
      }
      ctx.globalAlpha = 1.0;

      ctx.restore(); // shake 변환 복원

      // 상단 HUD (플레이/복습 중)
      if (state === 'play' || state === 'reviewWrong' || state === 'pause') {
        // 상단 바 배경
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillRect(0, 0, W, 85);

        // 홈 버튼
        button(10, 8, 50, 32, '🏠', () => {
          shakeTime = 0;
          returnToHub();
        }, '#fff', '#e56aa0');

        // 레벨 표시
        text(`Lv.${level}`, 68, 28, 16, '#c43378', 'left', null, 700);

        // 진행률 게이지 (맞힌 개수 / 목표 개수)
        const barW = 100;
        const barH = 10;
        const barX = 135;
        const barY = 18;
        ctx.fillStyle = '#ffd1e4';
        rrect(barX, barY, barW, barH, 5);
        ctx.fillStyle = '#ff4f9a';
        rrect(barX, barY, barW * (currentCorrect / requiredCorrect), barH, 5);
        text(`${currentCorrect}/${requiredCorrect}`, barX + barW + 18, 26, 12, '#888', 'left', null, 600);

        // 하트 (남은 기회 2회)
        for (let i = 0; i < 2; i++) {
          ctx.fillStyle = i < lives ? '#ff3366' : '#ddc0cb';
          heart(W - 45 + i * 22, 22, 8);
        }

        // 현재 퀴즈 질문 프롬프트 카드
        if (question) {
          ctx.fillStyle = '#fffaea';
          rrect(20, 44, W - 40, 36, 10);
          ctx.strokeStyle = '#f5c842';
          ctx.lineWidth = 2;
          rrect(20, 44, W - 40, 36, 10);
          ctx.stroke();

          const promptLabel = question.mode === 'en_to_ko' ? '뜻을 찾아요:' : '영단어를 찾아요:';
          text(promptLabel, 32, 66, 13, '#b8860b', 'left', null, 600);
          text(question.prompt, W / 2 + 35, 67, 18, '#d63384', 'center', null, 800);
        }

        // 하단 터치 안내 / 차선 변경 화살표 버튼
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        rrect(20, H - 42, W - 40, 32, 16);
        text('좌/우를 터치하거나 드래그하여 차선 변경!', W / 2, H - 22, 12, '#6a4c7a', 'center', null, 600);
      }

      // 오답 복습 정지 오버레이
      if (state === 'reviewWrong' && wrongReviewInfo) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(0, 0, W, H);

        panel(200, 240);
        text('💡 아쉬워요! 다시 기억해요', W / 2, 240, 20, '#e64980', 'center', '#fff', 800);

        // 문제와 정답 카드
        ctx.fillStyle = '#fff4e6';
        rrect(50, 260, 260, 75, 12);
        ctx.strokeStyle = '#ffa94d';
        ctx.lineWidth = 2;
        rrect(50, 260, 260, 75, 12);
        ctx.stroke();

        text(`문제: ${wrongReviewInfo.prompt}`, W / 2, 285, 16, '#d9480f', 'center', null, 700);
        text(`정답 ➔ [ ${wrongReviewInfo.answer} ]`, W / 2, 318, 20, '#ff1493', 'center', null, 800);

        // 남은 시간 게이지 바
        const progress = Math.max(0, reviewTimer / REVIEW_DURATION);
        ctx.fillStyle = '#ffc078';
        rrect(70, 350, 220 * progress, 8, 4);

        if (lives <= 0) {
          text('하트를 모두 잃었어요! 😢', W / 2, 385, 15, '#c92a2a', 'center', null, 700);
          text('잠시 후 이전 레벨로 이동해요', W / 2, 408, 13, '#868e96', 'center');
        } else {
          text('잠시 후 다시 출발합니다 🏎️💨', W / 2, 388, 14, '#495057', 'center', null, 600);
        }
      }

      // 타이틀 화면 (레벨 선택 불가, 현재 레벨 고정!)
      if (state === 'title') {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#e5dbff'); bg.addColorStop(0.55, '#fff0f6'); bg.addColorStop(1, '#d3f9d8');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        if (common.art) {
          common.art.drawRainbow(ctx, W / 2, 230, 190, 0.25);
          common.art.drawCloud(ctx, ((time * 12) % (W + 80)) - 40, 88, 0.85, 0.8);
        }

        // 상단 홈 버튼 & 보유 포인트
        button(14, 14, 68, 36, '🏠 홈', () => returnToHub(), '#9d7ad2', '#ffffff');
        const pts = common.getPoints ? common.getPoints() : 0;
        ctx.fillStyle = '#fff3bf';
        rrect(W - 110, 16, 96, 32, 12);
        text(`⭐ ${pts} P`, W - 62, 32, 14, '#d9480f', 'center', null, 800);

        // 타이틀 로고 & 응원 동물 친구
        drawCart(W / 2, 138 + Math.sin(time * 3) * 6, time);
        if (common.art && common.getPetProgress) {
          const pet = common.getPetProgress().current;
          common.art.drawPet(ctx, pet.id, 72, 175, 0.9, time, 'happy');
          common.art.drawPet(ctx, 'cat', 288, 175, 0.85, time + 0.8, 'normal');
        }
        text('🏎️ 영어 레이싱', W / 2, 222, 31, '#7048e8', 'center', '#fff', 800);
        text('꽃길을 달리며 영단어를 맞혀요!', W / 2, 254, 14, '#5f3dc4', 'center', null, 700);

        // 현재 레벨 고정 카드 (레벨 선택 불가)
        panel(276, 146);
        text(`현재 도전 단계: Lv.${level}`, W / 2, 314, 21, '#4a2350', 'center', null, 800);
        text('정답 단어를 먹으면 ⭐ +10 포인트!', W / 2, 346, 14, '#d9480f', 'center', null, 700);
        text('2번 틀리면 하트 소진 & 레벨 다운 후 재도전', W / 2, 374, 12, '#c2255c', 'center', null, 600);
        const rem = getRemainingDailyFails();
        text(`오늘 남은 도전 기회: ${rem}/3회`, W / 2, 400, 13, rem > 0 ? '#7048e8' : '#c92a2a', 'center', null, 700);

        // 시작 버튼
        button(48, 446, 264, 68, `▶ Lv.${level} 레이싱 출발! 🏁`, () => startLevel(level), '#845ef7', '#ffffff', '클리어하면 다음 랜덤 게임으로 넘어가요!');
      }

      // 레벨 클리어 화면
      if (state === 'levelClear') {
        ctx.fillStyle = 'rgba(255, 250, 255, 0.95)';
        ctx.fillRect(0, 0, W, H);

        drawCart(W / 2, 125 + Math.sin(time * 3) * 6, time);
        if (common.art && common.getPetProgress) {
          common.art.drawPet(ctx, common.getPetProgress().current.id, 78, 148, 0.9, time, 'happy');
          common.art.drawPet(ctx, 'chick', 282, 148, 0.9, time + 0.6, 'happy');
        }
        panel(185, 315);
        text('미션 클리어! 🎉', W / 2, 236, 30, '#ff3385', 'center', '#fff', 800);
        text('모든 영단어를 멋지게 찾았어요 💖', W / 2, 276, 15, '#7a4e8a', 'center', null, 700);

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

      // 레벨 다운 화면 (2회 오답으로 하트 소진)
      if (state === 'levelDown') {
        shakeTime = 0; // 흔들림 절대 없음
        ctx.fillStyle = 'rgba(255, 240, 245, 0.95)';
        ctx.fillRect(0, 0, W, H);

        panel(160, 290);
        text('💔 하트 소진!', W / 2, 215, 30, '#ff3366', 'center', '#fff', 800);
        text(`2번 틀려서 레벨 다운: Lv.${failPrevLevel} ➔ Lv.${level}`, W / 2, 258, 15, '#666', 'center', null, 700);

        const rem = getRemainingDailyFails();
        text(`오늘 남은 기회: ${rem}/3회`, W / 2, 292, 14, '#ff5fa8', 'center', null, 700);

        button(55, 336, 250, 58, `Lv.${level} 다시 레이싱 ▶`, () => {
          startLevel(level);
        }, '#ff6fa8', '#ffffff');

        button(90, 408, 180, 44, '🏠 메인 마을로', () => {
          state = 'title';
          returnToHub();
        }, '#fff', '#9c36b5');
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

        button(60, 350, 240, 56, '🏠 메인 허브로', () => {
          returnToHub();
        }, '#fff', '#c2185b');
      }

      // 팝업 모달
      if (modalMsg) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(0, 0, W, H);
        panel(200, 200);
        const lines = modalMsg.split('\n');
        lines.forEach((l, idx) => {
          text(l, W / 2, 250 + idx * 24, 16, '#4a2350', 'center');
        });
        button(100, 330, 160, 46, '확인', () => { modalMsg = ''; }, '#ff8fc8', '#fff');
      }
    }

    // 터치/클릭 입력 처리
    function onPointerDown(p) {
      if (state === 'play') {
        // 좌/우 터치로 차선 변경 지원
        if (p.x < W / 3) {
          // 좌측 차선
          currentLane = Math.max(0, currentLane - 1);
        } else if (p.x > (W * 2) / 3) {
          // 우측 차선
          currentLane = Math.min(2, currentLane + 1);
        } else {
          // 중앙 차선 터치 시 중앙으로
          currentLane = 1;
        }
        targetX = LANES[currentLane];
      }
    }

    function onPointerMove(p) {
      if (state === 'play') {
        // 드래그로 직접 차선 지정 지원
        if (p.x < 130) {
          currentLane = 0;
        } else if (p.x > 230) {
          currentLane = 2;
        } else {
          currentLane = 1;
        }
        targetX = LANES[currentLane];
      }
    }

    function onPointerUp() {}

    function back() {
      if (modalMsg) { modalMsg = ''; return true; }
      if (state === 'play') { state = 'pause'; return true; }
      if (state === 'pause') { state = 'play'; return true; }
      if (state === 'title' || state === 'levelDown' || state === 'over' || state === 'levelClear') {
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
      set state(v) { state = v; if (v !== 'play') shakeTime = 0; },
      get level() { return level; },
      get lives() { return lives; },
      set lives(v) { lives = v; },
      get question() { return question; },
      get shakeTime() { return shakeTime; },
      get roadSpeed() { return roadSpeed; },
      get todayFails() { checkDailyReset(); return save.todayFails; },
      set todayFails(v) { save.todayFails = v; persist(); },
      get remainingDailyFails() { return getRemainingDailyFails(); },
      resetDaily() { save.todayFails = 0; save.todayDate = common.getTodayStr(); persist(); },
      onEnter,
      startLevel,
      triggerWrongReview,
      triggerLevelDown,
      render,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      back
    };
  }

  root.createRacingGame = createRacingGame;
})(typeof window !== 'undefined' ? window : globalThis);
