// 한자핑 (어문회 8급·7급 한자 카드 퀴즈 대모험 모듈)
(function (root) {
  'use strict';

  function createHanjaGame(common) {
    const { W, H, ctx, sfx, circle, ellipse, heart, star, rrect, text, panel, button, returnToHub } = common;
    const { makeHanjaProblem, hanjaLevelTarget } = window.HanjaDict;

    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

    const SAVE = 'hanjaping_v1';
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

    // 게임 상태 변수
    let state = 'title'; // 'title', 'play', 'reviewWrong', 'pause', 'levelDown', 'levelClear', 'over'
    let level = 1;
    let selLevel = 1;
    let lives = 2; // 기회 2회
    let time = 0;
    let modalMsg = '';

    // 현재 문제 데이터
    let currentProblem = null;
    let requiredCorrect = 5;
    let currentCorrect = 0;

    // 카드 상호작용 및 애니메이션
    // 3장의 카드 레이아웃: x: 18, 133, 248, y: 220, w: 94, h: 145
    const CARD_W = 96;
    const CARD_H = 150;
    const CARD_Y = 220;
    const CARD_XS = [18, 132, 246];

    let cardStates = [{}, {}, {}]; // { shake, clicked, revealed, isWrong }
    let waitingNext = false;
    let nextTimer = 0;

    // 오답 복습 일시정지 상태 변수
    let reviewTimer = 0;
    const REVIEW_DURATION = 2.0;

    // 파티클
    let particles = [];
    function spawnParticles(x, y, color, count = 12) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 110;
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
      currentProblem = makeHanjaProblem(level);
      cardStates = [
        { shake: 0, clicked: false, revealed: false, isWrong: false },
        { shake: 0, clicked: false, revealed: false, isWrong: false },
        { shake: 0, clicked: false, revealed: false, isWrong: false }
      ];
      waitingNext = false;
    }

    // 레벨 시작
    function startLevel(lvl) {
      checkDailyReset();
      if (getRemainingDailyFails() <= 0) {
        modalMsg = '오늘의 하트가 모두 소진되었어요!\n내일 다시 충전돼요 💖';
        return;
      }
      level = Math.max(1, lvl);
      selLevel = level;
      lives = 2;
      currentCorrect = 0;
      requiredCorrect = hanjaLevelTarget(level);
      particles = [];
      state = 'play';
      setupQuestion();
      sfx('start');
    }

    // 카드 선택 처리
    function selectCard(index) {
      if (waitingNext || state !== 'play' || !currentProblem) return;
      const card = currentProblem.cards[index];
      const cState = cardStates[index];
      if (cState.clicked) return;

      cState.clicked = true;

      if (card.isCorrect) {
        // 정답!
        sfx('correct');
        cState.revealed = true;
        const cx = CARD_XS[index] + CARD_W / 2;
        const cy = CARD_Y + CARD_H / 2;
        spawnParticles(cx, cy, '#ffd700', 16);
        spawnParticles(cx, cy, '#ff4f9a', 16);

        currentCorrect++;
        waitingNext = true;
        nextTimer = 0.7; // 0.7초간 정답 감상 후 다음 문제

        if (currentCorrect >= requiredCorrect) {
          // 레벨 클리어
          setTimeout(() => {
            sfx('win');
            if (level >= save.max) {
              save.max = level + 1;
            }
            save.level = level + 1;
            persist();
            state = 'levelClear';
          }, 600);
        }
      } else {
        // 오답!
        sfx('hit');
        cState.isWrong = true;
        cState.shake = 0.35;
        lives--;

        if (lives <= 0) {
          // 기회 소진 ➔ 정답 카드 공개 후 오답 복습 상태로 전이
          cardStates.forEach((cs, i) => {
            if (currentProblem.cards[i].isCorrect) {
              cs.revealed = true;
            }
          });
          save.todayFails = (save.todayFails || 0) + 1;
          persist();
          reviewTimer = REVIEW_DURATION;
          state = 'reviewWrong';
        }
      }
    }

    // 귀여운 서당 훈장님 하츄핑 마스코트 그리기
    function drawScholarPing(cx, cy, t, isHappy) {
      ctx.save();
      ctx.translate(cx, cy);
      const floatY = Math.sin(t * 3.5) * 5;
      ctx.translate(0, floatY);

      // 반짝이는 날개
      const wingFlap = Math.sin(t * 16) * 0.18;
      ctx.fillStyle = 'rgba(255, 230, 245, 0.85)';
      ellipse(-24, 0, 16, 8, -0.5 + wingFlap);
      ellipse(24, 0, 16, 8, 0.5 - wingFlap);

      // 분홍빛 서당 한복 드레스
      ctx.fillStyle = '#ff8fc8';
      ctx.beginPath();
      ctx.moveTo(-10, 8);
      ctx.lineTo(10, 8);
      ctx.lineTo(15, 32);
      ctx.quadraticCurveTo(0, 36, -15, 32);
      ctx.closePath();
      ctx.fill();

      // 한복 옷고름 / 하트
      ctx.fillStyle = '#ffffff';
      heart(0, 18, 8);

      // 풍성한 양갈래 머리
      ctx.fillStyle = '#ff5fa8';
      heart(-15, -16, 15);
      heart(15, -16, 15);

      // 얼굴
      ctx.fillStyle = '#ffe9f0';
      circle(0, -3, 17);

      // 앞머리
      ctx.fillStyle = '#ff5fa8';
      ctx.beginPath();
      ctx.arc(0, -4, 18, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(0, -10, -17, -6);
      ctx.fill();

      // 귀여운 유생 모자 (복건) 장식
      ctx.fillStyle = '#4a2350';
      rrect(-12, -26, 24, 8, 3);
      ctx.fillStyle = '#ffd34d';
      heart(0, -28, 6);

      // 눈
      ctx.fillStyle = '#4a2350';
      if (isHappy) {
        // 방긋 웃는 눈 (^^)
        ctx.strokeStyle = '#4a2350';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(-6, -1, 4, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(6, -1, 4, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else {
        ellipse(-6, -1, 3.8, 5.5);
        ellipse(6, -1, 3.8, 5.5);
        ctx.fillStyle = '#ffffff';
        circle(-4.8, -3, 1.8);
        circle(7.2, -3, 1.8);
      }

      // 볼터치
      ctx.fillStyle = 'rgba(255, 110, 160, 0.6)';
      ellipse(-11, 5, 3.5, 2);
      ellipse(11, 5, 3.5, 2);

      // 입
      ctx.strokeStyle = '#c2306a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 5, 2.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      ctx.restore();
    }

    // 3장의 한자 카드 그리기
    function drawCards() {
      if (!currentProblem) return;

      for (let i = 0; i < 3; i++) {
        const card = currentProblem.cards[i];
        const cState = cardStates[i];
        const x = CARD_XS[i];
        const y = CARD_Y;

        ctx.save();
        let shakeX = 0;
        if (cState.shake > 0) {
          shakeX = Math.sin(cState.shake * 40) * 6;
        }
        ctx.translate(x + CARD_W / 2 + shakeX, y + CARD_H / 2);

        // 카드 그림자
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        rrect(-CARD_W / 2 + 3, -CARD_H / 2 + 5, CARD_W, CARD_H, 14);

        // 카드 배경 (정답/오답 상태에 따른 색상)
        if (cState.revealed) {
          ctx.fillStyle = '#fff9db'; // 정답: 황금빛 환한 카드
        } else if (cState.isWrong) {
          ctx.fillStyle = '#ffe3e3'; // 오답: 붉은 카드
        } else {
          ctx.fillStyle = '#ffffff'; // 기본: 순백 카드
        }
        rrect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 14);

        // 카드 테두리
        if (cState.revealed) {
          ctx.strokeStyle = '#f59f00';
          ctx.lineWidth = 4;
        } else if (cState.isWrong) {
          ctx.strokeStyle = '#fa5252';
          ctx.lineWidth = 3;
        } else {
          ctx.strokeStyle = '#e9ecef';
          ctx.lineWidth = 2.5;
        }
        ctx.stroke();

        // 카드 내부 상단 전통 문양 장식 라인
        ctx.fillStyle = cState.revealed ? '#fcc419' : '#ffd0e3';
        rrect(-CARD_W / 2 + 8, -CARD_H / 2 + 8, CARD_W - 16, 4, 2);

        // 한자 글씨 (큼직하게)
        const hanjaColor = cState.revealed ? '#d9480f' : (cState.isWrong ? '#c92a2a' : '#212529');
        ctx.font = '800 44px "NanumSquareRound", "Jua", "Noto Serif CJK KR", "Batang", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = hanjaColor;
        ctx.fillText(card.hanja, 0, -10);

        // 정답 공개 시 훈음 표기, 미공개 시 별 장식
        if (cState.revealed) {
          text(`${card.hun} ${card.eum}`, 0, 38, 14, '#e8590c', 'center', null, 700);
          ctx.fillStyle = '#ffd43b';
          star(0, 56, 6, 3);
        } else if (cState.isWrong) {
          text('✕', 0, 38, 22, '#e03131', 'center', null, 800);
        } else {
          // 신비로운 물음표 / 하트 표시
          ctx.fillStyle = '#f783ac';
          heart(0, 42, 6);
        }

        ctx.restore();
      }
    }

    // 메인 렌더 함수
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

      // 카드 셰이크 타이머 업데이트
      cardStates.forEach(cs => {
        if (cs.shake > 0) cs.shake = Math.max(0, cs.shake - dt);
      });

      // 정답 후 다음 문제 대기 타이머
      if (waitingNext && state === 'play') {
        nextTimer -= dt;
        if (nextTimer <= 0) {
          setupQuestion();
        }
      }

      // 오답 복습 일시정지 타이머
      if (state === 'reviewWrong') {
        reviewTimer -= dt;
        if (reviewTimer <= 0) {
          sfx('over');
          if (getRemainingDailyFails() <= 0) {
            state = 'over';
          } else {
            state = 'levelDown';
          }
        }
      }

      // 전통 한지 느낌의 부드러운 배경 렌더링
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#fbf8f3');
      grad.addColorStop(0.5, '#fffaf5');
      grad.addColorStop(1, '#f8f0fc');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // 파스텔 한지 문양 배경 꽃잎
      for (let i = 0; i < 5; i++) {
        const a = time * 1.2 + i * 1.3;
        const x = (i * 75 + Math.sin(a) * 15 + 20) % W;
        const y = (i * 125 + time * 20) % H;
        ctx.fillStyle = 'rgba(255, 180, 205, 0.3)';
        circle(x, y, 4);
      }

      // 플레이 화면 HUD 및 게임 요소
      if (state === 'play' || state === 'reviewWrong' || state === 'pause') {
        // 상단 바
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillRect(0, 0, W, 75);

        // 홈 버튼
        button(10, 8, 50, 32, '🏠', () => returnToHub(), '#fff', '#e56aa0');

        // 레벨 & 급수 표시
        const gradeText = currentProblem ? currentProblem.grade : (level <= 20 ? '8급' : '7급');
        text(`Lv.${level}`, 68, 28, 16, '#9c36b5', 'left', null, 700);
        ctx.fillStyle = '#e599f7';
        rrect(112, 17, 36, 18, 6);
        text(gradeText, 130, 26, 11, '#ffffff', 'center', null, 700);

        // 진행률 게이지 바
        const barW = 85;
        const barH = 10;
        const barX = 158;
        const barY = 19;
        ctx.fillStyle = '#f3d9fa';
        rrect(barX, barY, barW, barH, 5);
        ctx.fillStyle = '#ae3ec9';
        rrect(barX, barY, barW * (currentCorrect / requiredCorrect), barH, 5);
        text(`${currentCorrect}/${requiredCorrect}`, barX + barW + 16, 26, 11, '#888', 'left', null, 600);

        // 하트 (남은 기회 2회)
        for (let i = 0; i < 2; i++) {
          ctx.fillStyle = i < lives ? '#ff3366' : '#ddc0cb';
          heart(W - 45 + i * 22, 24, 8);
        }

        // 메인 퀘스트 문제 프롬프트 패널
        if (currentProblem) {
          panel(88, 110, 320);
          text('알맞은 한자 카드를 골라보세요!', W / 2, 112, 13, '#862e9c', 'center', null, 600);

          // 커다란 목표 뜻과 소리 (예: 「 물 수 」)
          ctx.fillStyle = '#fff0f6';
          rrect(45, 130, W - 90, 52, 12);
          ctx.strokeStyle = '#f783ac';
          ctx.lineWidth = 2;
          ctx.stroke();

          text(`「 ${currentProblem.promptMeaning} 」`, W / 2, 156, 26, '#d6336c', 'center', null, 800);
        }

        // 3개의 한자 카드 렌더링
        drawCards();

        // 파티클 그리기
        for (const p of particles) {
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          circle(p.x, p.y, p.size);
        }
        ctx.globalAlpha = 1.0;

        // 하단 마스코트 하츄핑
        const isHappy = waitingNext;
        drawScholarPing(W / 2, 460, time, isHappy);

        // 하단 가이드 문구
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        rrect(30, H - 42, W - 60, 30, 15);
        text('정답 한자를 터치하세요 ✨', W / 2, H - 27, 12, '#862e9c', 'center', null, 600);
      }

      // 오답 복습 안내 오버레이
      if (state === 'reviewWrong' && currentProblem) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(0, 0, W, H);

        panel(190, 240);
        text('💡 아쉬워요! 다시 기억해요', W / 2, 230, 20, '#e64980', 'center', '#fff', 800);

        ctx.fillStyle = '#fff4e6';
        rrect(45, 255, 270, 75, 12);
        ctx.strokeStyle = '#ffa94d';
        ctx.lineWidth = 2;
        ctx.stroke();

        text(`뜻: ${currentProblem.promptMeaning}`, W / 2, 280, 16, '#d9480f', 'center', null, 700);
        text(`정답 ➔ [ ${currentProblem.target.hanja} ]`, W / 2, 312, 24, '#ff1493', 'center', null, 800);

        const progress = Math.max(0, reviewTimer / REVIEW_DURATION);
        ctx.fillStyle = '#ffc078';
        rrect(60, 345, 240 * progress, 8, 4);

        text('하트를 모두 잃었어요! 😢', W / 2, 380, 15, '#c92a2a', 'center', null, 700);
        text('잠시 후 이전 레벨로 이동해요', W / 2, 404, 13, '#868e96', 'center');
      }

      // 타이틀 화면
      if (state === 'title') {
        ctx.fillStyle = 'rgba(255, 248, 252, 0.95)';
        ctx.fillRect(0, 0, W, H);

        button(16, 16, 60, 36, '🏠 홈', () => returnToHub(), '#fff', '#e56aa0');

        drawScholarPing(W / 2, 130, time, true);
        text('📜 한자핑 카드 퀴즈', W / 2, 205, 30, '#862e9c', 'center', '#fff', 800);
        text('8급부터 7급까지 기초 한자 정복!', W / 2, 238, 14, '#6741d9', 'center');

        panel(270, 165);
        const selGrade = selLevel <= 20 ? '8급 기초' : '7급 심화';
        text(`도전 레벨: Lv.${selLevel} (${selGrade})`, W / 2, 310, 20, '#4a2350', 'center', null, 700);

        button(65, 340, 60, 48, '◀', () => {
          if (selLevel > 1) selLevel--;
        }, '#fff', '#ae3ec9');

        button(235, 340, 60, 48, '▶', () => {
          if (selLevel < save.max) selLevel++;
        }, '#fff', '#ae3ec9');

        text(`최고 오픈: Lv.${save.max}`, W / 2, 372, 13, '#999', 'center');

        button(60, 460, 240, 60, '한자 퀴즈 시작! 🎴', () => startLevel(selLevel), '#ffe066', '#862e9c');

        const rem = getRemainingDailyFails();
        text(`오늘 남은 도전 기회: ${rem}/3회`, W / 2, 545, 14, rem > 0 ? '#ae3ec9' : '#c92a2a', 'center');
      }

      // 레벨 클리어 화면
      if (state === 'levelClear') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fillRect(0, 0, W, H);

        drawScholarPing(W / 2, 130, time, true);
        panel(190, 270);
        text('한자 퀴즈 성공! 🎉', W / 2, 245, 28, '#862e9c', 'center', '#fff', 800);
        text('오늘 배운 한자를 완벽하게 맞혔어요!', W / 2, 285, 14, '#5c7cfa', 'center');

        button(60, 335, 240, 60, `다음 레벨 Lv.${level + 1} ▶`, () => {
          startLevel(level + 1);
        }, '#ffe066', '#862e9c');

        button(90, 410, 180, 44, '🏠 모드 선택', () => {
          returnToHub();
        }, '#fff', '#9c36b5');
      }

      // 레벨 다운 화면
      if (state === 'levelDown') {
        ctx.fillStyle = 'rgba(255, 240, 245, 0.95)';
        ctx.fillRect(0, 0, W, H);

        panel(160, 280);
        text('💔 하트 소진!', W / 2, 220, 30, '#ff3366', 'center', '#fff', 800);
        text('2번 틀려서 1레벨 내려가요', W / 2, 260, 16, '#666', 'center');

        const newLvl = Math.max(1, level - 1);
        const rem = getRemainingDailyFails();
        text(`오늘 남은 기회: ${rem}/3회`, W / 2, 295, 14, '#ae3ec9', 'center');

        button(60, 345, 240, 56, `Lv.${newLvl} 에서 재도전`, () => {
          startLevel(newLvl);
        }, '#ffd166', '#862e9c');

        button(90, 415, 180, 44, '🏠 모드 선택', () => {
          returnToHub();
        }, '#fff', '#9c36b5');
      }

      // 오늘 도전 종료
      if (state === 'over') {
        ctx.fillStyle = 'rgba(255, 235, 240, 0.98)';
        ctx.fillRect(0, 0, W, H);

        panel(150, 280);
        text('오늘의 도전 끝! 😴', W / 2, 210, 28, '#ff3366', 'center', '#fff', 800);
        text('하루 3번의 기회를 모두 썼어요', W / 2, 255, 16, '#666', 'center');
        text('내일 3개의 하트가 다시 채워져요 💖', W / 2, 290, 14, '#ae3ec9', 'center');

        button(60, 350, 240, 56, '🏠 메인 허브로', () => {
          returnToHub();
        }, '#fff', '#862e9c');
      }

      // 모달 팝업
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

    // 터치 입력 처리
    function onPointerDown(p) {
      if (state === 'play' && !waitingNext) {
        for (let i = 0; i < 3; i++) {
          const x = CARD_XS[i];
          const y = CARD_Y;
          if (p.x >= x && p.x <= x + CARD_W && p.y >= y && p.y <= y + CARD_H) {
            selectCard(i);
            return;
          }
        }
      }
    }

    function onPointerMove() {}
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

    return {
      name: 'hanja',
      get state() { return state; },
      set state(v) { state = v; },
      get level() { return level; },
      get lives() { return lives; },
      set lives(v) { lives = v; },
      get currentProblem() { return currentProblem; },
      get todayFails() { checkDailyReset(); return save.todayFails; },
      set todayFails(v) { save.todayFails = v; persist(); },
      get remainingDailyFails() { return getRemainingDailyFails(); },
      resetDaily() { save.todayFails = 0; save.todayDate = common.getTodayStr(); persist(); },
      startLevel,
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
