// 하츄핑 공부 대모험 - 고퀄리티 파스텔 그래픽 & 귀여운 동물 친구들 모듈 (art.js)
(function (root) {
  'use strict';

  // 포인트별 해금 동물 친구 목록
  const PETS = [
    { id: 'bunny', name: '아기 토끼', title: '새싹 탐험가', reqPoints: 0,   color: '#ff9ec4', accent: '#fff0f6' },
    { id: 'chick', name: '노랑 병아리', title: '반짝 학습가', reqPoints: 50,  color: '#ffd43b', accent: '#fff9db' },
    { id: 'cat',   name: '치즈 고양이', title: '똑똑 박사',   reqPoints: 150, color: '#ffa94d', accent: '#fff4e6' },
    { id: 'bear',  name: '꿀벌 아기곰', title: '지혜 요정',   reqPoints: 300, color: '#c89d7c', accent: '#f8efe6' },
    { id: 'fox',   name: '별빛 여우',   title: '전설 마스터', reqPoints: 500, color: '#ff8787', accent: '#fff5f5' }
  ];

  function getPetProgress(points) {
    const unlocked = PETS.filter(p => points >= p.reqPoints);
    const current = unlocked[unlocked.length - 1] || PETS[0];
    const next = PETS.find(p => points < p.reqPoints) || null;
    return { current, next, unlocked };
  }

  function circle(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function ellipse(ctx, x, y, rx, ry, rot = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  }

  function heart(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.2);
    ctx.bezierCurveTo(-s * 0.75, -s * 0.85, -s * 1.35, s * 0.15, 0, s * 0.95);
    ctx.bezierCurveTo(s * 1.35, s * 0.15, s * 0.75, -s * 0.85, 0, -s * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 반짝이는 4각 별빛 (Sparkle)
  function sparkle(ctx, x, y, r, color = '#fff9db', alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.quadraticCurveTo(0, 0, 0, r);
    ctx.quadraticCurveTo(0, 0, -r, 0);
    ctx.quadraticCurveTo(0, 0, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 몽글몽글 파스텔 구름
  function drawCloud(ctx, x, y, s = 1, alpha = 0.85) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#ffffff';
    circle(ctx, 0, 0, 18);
    circle(ctx, -16, 4, 13);
    circle(ctx, 16, 4, 14);
    circle(ctx, -8, -8, 12);
    circle(ctx, 9, -7, 13);
    ctx.fillStyle = 'rgba(255, 220, 240, 0.35)';
    ellipse(ctx, 0, 11, 24, 5);
    ctx.restore();
  }

  // 파스텔 무지개 아치
  function drawRainbow(ctx, cx, cy, radius, alpha = 0.32) {
    const colors = ['#ff9ec4', '#ffc078', '#ffe066', '#8ce99a', '#74c0fc', '#b197fc'];
    ctx.save();
    ctx.globalAlpha = alpha;
    colors.forEach((col, i) => {
      ctx.beginPath();
      ctx.arc(cx, cy, radius - i * 7, Math.PI, Math.PI * 2);
      ctx.strokeStyle = col;
      ctx.lineWidth = 7;
      ctx.stroke();
    });
    ctx.restore();
  }

  // 귀여운 꽃 한 송이
  function drawFlower(ctx, x, y, r = 6, petalCol = '#ff9ec4', centerCol = '#ffe066') {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = petalCol;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      circle(ctx, Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75, r * 0.55);
    }
    ctx.fillStyle = centerCol;
    circle(ctx, 0, 0, r * 0.45);
    ctx.restore();
  }

  // 공통 귀여운 눈/볼터치/입
  function drawCuteFace(ctx, yOff = 0, mood = 'normal', eyeGap = 7) {
    // 눈
    if (mood === 'happy') {
      ctx.strokeStyle = '#3d2247';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-eyeGap, yOff, 3.6, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeGap, yOff, 3.6, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    } else if (mood === 'sad') {
      ctx.fillStyle = '#3d2247';
      ellipse(ctx, -eyeGap, yOff + 1, 3, 3.8);
      ellipse(ctx, eyeGap, yOff + 1, 3, 3.8);
      ctx.fillStyle = '#74c0fc';
      circle(ctx, -eyeGap - 3, yOff + 5, 2.2);
      circle(ctx, eyeGap + 3, yOff + 5, 2.2);
    } else {
      ctx.fillStyle = '#3d2247';
      ellipse(ctx, -eyeGap, yOff, 3.4, 4.4);
      ellipse(ctx, eyeGap, yOff, 3.4, 4.4);
      ctx.fillStyle = '#ffffff';
      circle(ctx, -eyeGap + 1.1, yOff - 1.5, 1.5);
      circle(ctx, eyeGap + 1.1, yOff - 1.5, 1.5);
      circle(ctx, -eyeGap - 1.0, yOff + 1.6, 0.75);
      circle(ctx, eyeGap - 1.0, yOff + 1.6, 0.75);
    }
    // 볼터치
    ctx.fillStyle = 'rgba(255, 120, 165, 0.55)';
    ellipse(ctx, -eyeGap - 4.5, yOff + 4.5, 3.6, 2.1);
    ellipse(ctx, eyeGap + 4.5, yOff + 4.5, 3.6, 2.1);

    // 입
    ctx.strokeStyle = '#9c3668';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'sad') {
      ctx.arc(0, yOff + 7.5, 2.6, Math.PI * 1.15, Math.PI * 1.85);
    } else if (mood === 'happy') {
      ctx.fillStyle = '#ff6b9d';
      ctx.arc(0, yOff + 4.2, 3.2, 0, Math.PI);
      ctx.fill();
    } else {
      ctx.arc(-1.8, yOff + 4.2, 2.0, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.arc(1.8, yOff + 4.2, 2.0, 0.1 * Math.PI, 0.9 * Math.PI);
    }
    ctx.stroke();
  }

  // 1. 아기 토끼 (bunny)
  function drawBunny(ctx, x, y, sc = 1, t = 0, mood = 'normal') {
    ctx.save();
    const hop = Math.abs(Math.sin(t * 4.2)) * (mood === 'happy' ? 8 : 3.5);
    ctx.translate(x, y - hop);
    ctx.scale(sc, sc);

    // 그림자
    ctx.fillStyle = 'rgba(100, 60, 110, 0.14)';
    ellipse(ctx, 0, 22 + hop * 0.5, 16, 5);

    // 쫑긋 귀
    const earWig = Math.sin(t * 5) * 0.08;
    ctx.save(); ctx.translate(-7, -15); ctx.rotate(-0.18 + earWig);
    ctx.fillStyle = '#ffffff'; ellipse(ctx, 0, -10, 5.5, 13);
    ctx.fillStyle = '#ffb3d1'; ellipse(ctx, 0, -10, 3, 9);
    ctx.restore();

    ctx.save(); ctx.translate(7, -15); ctx.rotate(0.18 - earWig);
    ctx.fillStyle = '#ffffff'; ellipse(ctx, 0, -10, 5.5, 13);
    ctx.fillStyle = '#ffb3d1'; ellipse(ctx, 0, -10, 3, 9);
    ctx.restore();

    // 몸통
    ctx.fillStyle = '#fff5f9';
    ellipse(ctx, 0, 11, 13, 11);
    // 핑크 리본
    ctx.fillStyle = '#ff6fa8';
    heart(ctx, 0, 8, 5.5);

    // 얼굴
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ffd0e3';
    ctx.lineWidth = 1.5;
    circle(ctx, 0, -3, 15);
    ctx.stroke();

    // 발
    ctx.fillStyle = '#ffe3ef';
    ellipse(ctx, -7, 20, 4.5, 3);
    ellipse(ctx, 7, 20, 4.5, 3);

    drawCuteFace(ctx, -3, mood, 6);
    ctx.restore();
  }

  // 2. 노랑 병아리 (chick)
  function drawChick(ctx, x, y, sc = 1, t = 0, mood = 'normal') {
    ctx.save();
    const hop = Math.abs(Math.sin(t * 5)) * (mood === 'happy' ? 9 : 3);
    ctx.translate(x, y - hop);
    ctx.scale(sc, sc);

    ctx.fillStyle = 'rgba(100, 60, 110, 0.14)';
    ellipse(ctx, 0, 20 + hop * 0.5, 15, 4.5);

    // 머리 깃털
    ctx.fillStyle = '#ffd43b';
    ellipse(ctx, -2, -19, 3, 6, -0.3);
    ellipse(ctx, 3, -18, 2.5, 5, 0.35);

    // 파닥 날개
    const flap = Math.sin(t * 14) * 0.3;
    ctx.fillStyle = '#fcc419';
    ellipse(ctx, -15, 2, 6, 4, -0.4 + flap);
    ellipse(ctx, 15, 2, 6, 4, 0.4 - flap);

    // 둥근 몸
    ctx.fillStyle = '#ffe066';
    ctx.strokeStyle = '#fab005';
    ctx.lineWidth = 1.5;
    ellipse(ctx, 0, 1, 16, 16.5);
    ctx.stroke();

    // 배 하이라이트
    ctx.fillStyle = '#fff9db';
    ellipse(ctx, 0, 7, 10, 8);

    // 발
    ctx.fillStyle = '#ff922b';
    ellipse(ctx, -6, 18, 4, 2.5);
    ellipse(ctx, 6, 18, 4, 2.5);

    // 눈/볼터치
    drawCuteFace(ctx, -3, mood, 6.2);

    // 오렌지 부리
    ctx.fillStyle = '#ff922b';
    ctx.beginPath();
    ctx.moveTo(-3.5, 0); ctx.lineTo(3.5, 0); ctx.lineTo(0, 4.5); ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // 3. 치즈 고양이 (cat)
  function drawCat(ctx, x, y, sc = 1, t = 0, mood = 'normal') {
    ctx.save();
    const hop = Math.abs(Math.sin(t * 3.8)) * (mood === 'happy' ? 7 : 2.5);
    ctx.translate(x, y - hop);
    ctx.scale(sc, sc);

    ctx.fillStyle = 'rgba(100, 60, 110, 0.14)';
    ellipse(ctx, 0, 21 + hop * 0.5, 16, 5);

    // 살랑 꼬리
    ctx.strokeStyle = '#ffa94d';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(11, 13);
    ctx.quadraticCurveTo(22, 6 + Math.sin(t * 6) * 5, 19, -3);
    ctx.stroke();

    // 뾰족 귀
    ctx.fillStyle = '#ffb86c';
    ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(-12, -23); ctx.lineTo(-2, -14); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(14, -8); ctx.lineTo(12, -23); ctx.lineTo(2, -14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffc9dc';
    ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(-10.5, -19); ctx.lineTo(-4.5, -13); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(12, -10); ctx.lineTo(10.5, -19); ctx.lineTo(4.5, -13); ctx.closePath(); ctx.fill();

    // 몸통
    ctx.fillStyle = '#ffd8a8';
    ellipse(ctx, 0, 11, 13, 10);
    ctx.fillStyle = '#fff4e6';
    ellipse(ctx, 0, 12, 7.5, 6.5);

    // 얼굴
    ctx.fillStyle = '#ffc078';
    ctx.strokeStyle = '#f76707';
    ctx.lineWidth = 1.2;
    ellipse(ctx, 0, -3, 16, 14);
    ctx.stroke();

    // 이마 줄무늬
    ctx.fillStyle = '#e8590c';
    ctx.fillRect(-1.5, -15, 3, 5);
    ctx.fillRect(-6, -14, 2.5, 4);
    ctx.fillRect(3.5, -14, 2.5, 4);

    // 수염
    ctx.strokeStyle = '#d9480f';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-13, -1); ctx.lineTo(-20, -2.5);
    ctx.moveTo(-13, 2); ctx.lineTo(-20, 3);
    ctx.moveTo(13, -1); ctx.lineTo(20, -2.5);
    ctx.moveTo(13, 2); ctx.lineTo(20, 3);
    ctx.stroke();

    drawCuteFace(ctx, -3, mood, 6.5);
    ctx.restore();
  }

  // 4. 꿀벌 아기곰 (bear)
  function drawBear(ctx, x, y, sc = 1, t = 0, mood = 'normal') {
    ctx.save();
    const hop = Math.abs(Math.sin(t * 3.5)) * (mood === 'happy' ? 7 : 2.5);
    ctx.translate(x, y - hop);
    ctx.scale(sc, sc);

    ctx.fillStyle = 'rgba(100, 60, 110, 0.14)';
    ellipse(ctx, 0, 22 + hop * 0.5, 17, 5);

    // 둥근 귀
    ctx.fillStyle = '#c89d7c';
    circle(ctx, -12, -14, 6.5);
    circle(ctx, 12, -14, 6.5);
    ctx.fillStyle = '#f3d9c6';
    circle(ctx, -12, -14, 3.6);
    circle(ctx, 12, -14, 3.6);

    // 몸통
    ctx.fillStyle = '#c89d7c';
    ellipse(ctx, 0, 11, 14, 11);
    ctx.fillStyle = '#ffe066'; // 꿀벌 줄무늬 조끼
    ellipse(ctx, 0, 12, 9, 7);

    // 얼굴
    ctx.fillStyle = '#d4a988';
    ctx.strokeStyle = '#9c6e4e';
    ctx.lineWidth = 1.3;
    circle(ctx, 0, -3, 15.5);
    ctx.stroke();

    // 주둥이
    ctx.fillStyle = '#fff4e6';
    ellipse(ctx, 0, 1.5, 6.5, 5);
    ctx.fillStyle = '#5c3a21';
    ellipse(ctx, 0, -0.5, 2.6, 1.9);

    drawCuteFace(ctx, -4, mood, 6.5);
    ctx.restore();
  }

  // 5. 별빛 사막여우 (fox)
  function drawFox(ctx, x, y, sc = 1, t = 0, mood = 'normal') {
    ctx.save();
    const hop = Math.abs(Math.sin(t * 4.5)) * (mood === 'happy' ? 8 : 3);
    ctx.translate(x, y - hop);
    ctx.scale(sc, sc);

    ctx.fillStyle = 'rgba(100, 60, 110, 0.14)';
    ellipse(ctx, 0, 21 + hop * 0.5, 16, 5);

    // 풍성한 꼬리
    ctx.fillStyle = '#ff922b';
    ellipse(ctx, 14, 11, 9, 5, -0.4 + Math.sin(t * 5) * 0.15);
    ctx.fillStyle = '#fff9db';
    circle(ctx, 20, 8, 4.2);

    // 큰 사막여우 귀
    ctx.fillStyle = '#ff8787';
    ellipse(ctx, -13, -15, 7, 13, -0.55);
    ellipse(ctx, 13, -15, 7, 13, 0.55);
    ctx.fillStyle = '#ffe3e3';
    ellipse(ctx, -13, -15, 4, 9, -0.55);
    ellipse(ctx, 13, -15, 4, 9, 0.55);

    // 몸통
    ctx.fillStyle = '#ffa8a8';
    ellipse(ctx, 0, 11, 12.5, 10);
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, 0, 12, 7.5, 7);

    // 얼굴
    ctx.fillStyle = '#ff8787';
    ellipse(ctx, 0, -3, 15.5, 13);
    ctx.fillStyle = '#fff5f5';
    ellipse(ctx, -6, 2, 7, 6);
    ellipse(ctx, 6, 2, 7, 6);

    // 별빛 왕관 장식
    sparkle(ctx, 0, -17, 6, '#ffe066', 1);

    drawCuteFace(ctx, -3, mood, 6.2);
    ctx.restore();
  }

  function drawPet(ctx, petId, x, y, sc = 1, t = 0, mood = 'normal') {
    if (petId === 'chick') return drawChick(ctx, x, y, sc, t, mood);
    if (petId === 'cat')   return drawCat(ctx, x, y, sc, t, mood);
    if (petId === 'bear')  return drawBear(ctx, x, y, sc, t, mood);
    if (petId === 'fox')   return drawFox(ctx, x, y, sc, t, mood);
    return drawBunny(ctx, x, y, sc, t, mood);
  }

  // 귀여운 과일/별사탕 아이템 (한자핑 액션 게임용)
  function drawCatchItem(ctx, type, x, y, r, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 4) * 0.15);

    if (type === 'berry') {
      // 딸기
      ctx.fillStyle = '#ff4d79';
      ctx.beginPath();
      ctx.moveTo(0, r);
      ctx.bezierCurveTo(-r * 1.1, r * 0.2, -r * 0.9, -r * 0.8, 0, -r * 0.65);
      ctx.bezierCurveTo(r * 0.9, -r * 0.8, r * 1.1, r * 0.2, 0, r);
      ctx.fill();
      // 꼭지
      ctx.fillStyle = '#51cf66';
      ellipse(ctx, -4, -r * 0.65, 5, 2.5, -0.3);
      ellipse(ctx, 4, -r * 0.65, 5, 2.5, 0.3);
      // 씨앗
      ctx.fillStyle = '#fff3bf';
      circle(ctx, -3, -1, 1.3); circle(ctx, 3, -1, 1.3); circle(ctx, 0, 4, 1.3);
    } else if (type === 'peach') {
      // 복숭아
      ctx.fillStyle = '#ff9ec4';
      circle(ctx, -3, 1, r * 0.72);
      circle(ctx, 3, 1, r * 0.72);
      ctx.fillStyle = '#ffc9dc';
      circle(ctx, -3, -2, r * 0.35);
      ctx.fillStyle = '#69db7c';
      ellipse(ctx, 5, -r * 0.7, 5, 3, -0.5);
    } else if (type === 'candy') {
      // 별사탕
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 === 0 ? r : r * 0.5;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff9db';
      circle(ctx, -2, -2, r * 0.28);
    } else {
      // 피해야 할 심술 먹구름!
      ctx.fillStyle = '#5c4d7d';
      circle(ctx, 0, 0, r * 0.72);
      circle(ctx, -r * 0.55, 2, r * 0.52);
      circle(ctx, r * 0.55, 2, r * 0.52);
      // 화난 눈
      ctx.fillStyle = '#ffffff';
      circle(ctx, -4, -1, 3); circle(ctx, 4, -1, 3);
      ctx.fillStyle = '#ff4d4f';
      circle(ctx, -4, 0, 1.5); circle(ctx, 4, 0, 1.5);
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.5); ctx.lineTo(-3, r * 0.95); ctx.lineTo(2, r * 0.95); ctx.lineTo(-1, r * 1.3);
      ctx.stroke();
    }
    ctx.restore();
  }

  const api = {
    PETS,
    getPetProgress,
    sparkle,
    drawCloud,
    drawRainbow,
    drawFlower,
    drawBunny,
    drawChick,
    drawCat,
    drawBear,
    drawFox,
    drawPet,
    drawCatchItem
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CuteArt = api;
})(typeof window !== 'undefined' ? window : globalThis);
