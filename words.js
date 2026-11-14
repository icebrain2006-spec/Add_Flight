// 초등 필수 및 기초 영어 단어 데이터베이스 및 레이싱 문제 생성 모듈
(function (root) {
  'use strict';

  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // 120개 이상의 테마별 기초 영단어 (초등/유치원 필수)
  const WORD_BANK = [
    // 1~5레벨: 동물 1
    { en: 'cat', ko: '고양이', cat: 'animal', lv: 1 },
    { en: 'dog', ko: '강아지', cat: 'animal', lv: 1 },
    { en: 'bear', ko: '곰', cat: 'animal', lv: 1 },
    { en: 'pig', ko: '돼지', cat: 'animal', lv: 1 },
    { en: 'cow', ko: '소', cat: 'animal', lv: 2 },
    { en: 'duck', ko: '오리', cat: 'animal', lv: 2 },
    { en: 'lion', ko: '사자', cat: 'animal', lv: 2 },
    { en: 'tiger', ko: '호랑이', cat: 'animal', lv: 3 },
    { en: 'rabbit', ko: '토끼', cat: 'animal', lv: 3 },
    { en: 'monkey', ko: '원숭이', cat: 'animal', lv: 3 },
    { en: 'bird', ko: '새', cat: 'animal', lv: 4 },
    { en: 'fish', ko: '물고기', cat: 'animal', lv: 4 },
    { en: 'elephant', ko: '코끼리', cat: 'animal', lv: 5 },
    { en: 'giraffe', ko: '기린', cat: 'animal', lv: 5 },

    // 6~10레벨: 과일 & 채소
    { en: 'apple', ko: '사과', cat: 'fruit', lv: 6 },
    { en: 'banana', ko: '바나나', cat: 'fruit', lv: 6 },
    { en: 'orange', ko: '오렌지', cat: 'fruit', lv: 6 },
    { en: 'grape', ko: '포도', cat: 'fruit', lv: 7 },
    { en: 'peach', ko: '복숭아', cat: 'fruit', lv: 7 },
    { en: 'lemon', ko: '레몬', cat: 'fruit', lv: 7 },
    { en: 'strawberry', ko: '딸기', cat: 'fruit', lv: 8 },
    { en: 'melon', ko: '멜론', cat: 'fruit', lv: 8 },
    { en: 'tomato', ko: '토마토', cat: 'fruit', lv: 9 },
    { en: 'carrot', ko: '당근', cat: 'vegetable', lv: 9 },
    { en: 'potato', ko: '감자', cat: 'vegetable', lv: 10 },
    { en: 'onion', ko: '양파', cat: 'vegetable', lv: 10 },

    // 11~15레벨: 색깔 & 모양
    { en: 'red', ko: '빨간색', cat: 'color', lv: 11 },
    { en: 'blue', ko: '파란색', cat: 'color', lv: 11 },
    { en: 'yellow', ko: '노란색', cat: 'color', lv: 11 },
    { en: 'green', ko: '초록색', cat: 'color', lv: 12 },
    { en: 'pink', ko: '분홍색', cat: 'color', lv: 12 },
    { en: 'white', ko: '하얀색', cat: 'color', lv: 12 },
    { en: 'black', ko: '검은색', cat: 'color', lv: 13 },
    { en: 'purple', ko: '보라색', cat: 'color', lv: 13 },
    { en: 'star', ko: '별', cat: 'shape', lv: 14 },
    { en: 'heart', ko: '하트', cat: 'shape', lv: 14 },
    { en: 'circle', ko: '동그라미', cat: 'shape', lv: 15 },
    { en: 'box', ko: '상자', cat: 'shape', lv: 15 },

    // 16~20레벨: 가족 & 사람
    { en: 'baby', ko: '아기', cat: 'family', lv: 16 },
    { en: 'mom', ko: '엄마', cat: 'family', lv: 16 },
    { en: 'dad', ko: '아빠', cat: 'family', lv: 16 },
    { en: 'boy', ko: '소년', cat: 'person', lv: 17 },
    { en: 'girl', ko: '소녀', cat: 'person', lv: 17 },
    { en: 'friend', ko: '친구', cat: 'person', lv: 18 },
    { en: 'teacher', ko: '선생님', cat: 'person', lv: 18 },
    { en: 'doctor', ko: '의사', cat: 'person', lv: 19 },
    { en: 'family', ko: '가족', cat: 'family', lv: 20 },

    // 21~25레벨: 신체
    { en: 'eye', ko: '눈', cat: 'body', lv: 21 },
    { en: 'ear', ko: '귀', cat: 'body', lv: 21 },
    { en: 'nose', ko: '코', cat: 'body', lv: 21 },
    { en: 'mouth', ko: '입', cat: 'body', lv: 22 },
    { en: 'hand', ko: '손', cat: 'body', lv: 22 },
    { en: 'foot', ko: '발', cat: 'body', lv: 23 },
    { en: 'head', ko: '머리', cat: 'body', lv: 23 },
    { en: 'face', ko: '얼굴', cat: 'body', lv: 24 },
    { en: 'arm', ko: '팔', cat: 'body', lv: 24 },
    { en: 'leg', ko: '다리', cat: 'body', lv: 25 },

    // 26~30레벨: 학교 & 학용품
    { en: 'book', ko: '책', cat: 'school', lv: 26 },
    { en: 'pen', ko: '펜', cat: 'school', lv: 26 },
    { en: 'desk', ko: '책상', cat: 'school', lv: 27 },
    { en: 'chair', ko: '의자', cat: 'school', lv: 27 },
    { en: 'bag', ko: '가방', cat: 'school', lv: 28 },
    { en: 'pencil', ko: '연필', cat: 'school', lv: 28 },
    { en: 'school', ko: '학교', cat: 'school', lv: 29 },
    { en: 'clock', ko: '시계', cat: 'school', lv: 30 },

    // 31~35레벨: 음식 & 음료
    { en: 'water', ko: '물', cat: 'food', lv: 31 },
    { en: 'milk', ko: '우유', cat: 'food', lv: 31 },
    { en: 'bread', ko: '빵', cat: 'food', lv: 32 },
    { en: 'cake', ko: '케이크', cat: 'food', lv: 32 },
    { en: 'juice', ko: '주스', cat: 'food', lv: 33 },
    { en: 'candy', ko: '사탕', cat: 'food', lv: 33 },
    { en: 'cookie', ko: '쿠키', cat: 'food', lv: 34 },
    { en: 'ice cream', ko: '아이스크림', cat: 'food', lv: 34 },
    { en: 'pizza', ko: '피자', cat: 'food', lv: 35 },
    { en: 'cheese', ko: '치즈', cat: 'food', lv: 35 },

    // 36~40레벨: 탈것
    { en: 'car', ko: '자동차', cat: 'vehicle', lv: 36 },
    { en: 'bus', ko: '버스', cat: 'vehicle', lv: 36 },
    { en: 'bike', ko: '자전거', cat: 'vehicle', lv: 37 },
    { en: 'train', ko: '기차', cat: 'vehicle', lv: 37 },
    { en: 'ship', ko: '배', cat: 'vehicle', lv: 38 },
    { en: 'airplane', ko: '비행기', cat: 'vehicle', lv: 38 },
    { en: 'truck', ko: '트럭', cat: 'vehicle', lv: 39 },
    { en: 'taxi', ko: '택시', cat: 'vehicle', lv: 40 },

    // 41~45레벨: 자연 & 날씨
    { en: 'sun', ko: '태양', cat: 'nature', lv: 41 },
    { en: 'moon', ko: '달', cat: 'nature', lv: 41 },
    { en: 'sky', ko: '하늘', cat: 'nature', lv: 42 },
    { en: 'cloud', ko: '구름', cat: 'nature', lv: 42 },
    { en: 'rain', ko: '비', cat: 'nature', lv: 43 },
    { en: 'snow', ko: '눈(날씨)', cat: 'nature', lv: 43 },
    { en: 'wind', ko: '바람', cat: 'nature', lv: 44 },
    { en: 'flower', ko: '꽃', cat: 'nature', lv: 44 },
    { en: 'tree', ko: '나무', cat: 'nature', lv: 45 },
    { en: 'sea', ko: '바다', cat: 'nature', lv: 45 },

    // 46~50레벨: 기본 형용사 & 감정
    { en: 'happy', ko: '행복한', cat: 'feeling', lv: 46 },
    { en: 'sad', ko: '슬픈', cat: 'feeling', lv: 46 },
    { en: 'good', ko: '좋은', cat: 'adjective', lv: 47 },
    { en: 'big', ko: '큰', cat: 'adjective', lv: 47 },
    { en: 'small', ko: '작은', cat: 'adjective', lv: 48 },
    { en: 'fast', ko: '빠른', cat: 'adjective', lv: 48 },
    { en: 'hot', ko: '더운', cat: 'adjective', lv: 49 },
    { en: 'cold', ko: '추운', cat: 'adjective', lv: 49 },
    { en: 'smile', ko: '미소', cat: 'feeling', lv: 50 },
    { en: 'love', ko: '사랑', cat: 'feeling', lv: 50 }
  ];

  // 레벨에 맞는 단어 풀 추출 (현재 레벨 이하의 단어들 중심)
  function getWordPool(level) {
    const pool = WORD_BANK.filter((w) => w.lv <= Math.max(5, level));
    return pool.length >= 6 ? pool : WORD_BANK.slice(0, 10);
  }

  // 레이싱 문제 생성 함수:
  // - target: 하단에 표시될 문제 단어
  // - mode: 'ko_to_en' (한글 보고 영어 먹기) 또는 'en_to_ko' (영어 보고 한글 먹기)
  // - lanes: 3개 레인에 떨어질 선택지 목록 [lane0, lane1, lane2]
  //   * 1개는 정답, 2개는 오답
  function makeRacingProblem(level, forcedMode) {
    const pool = getWordPool(level);
    const targetWord = pool[rand(0, pool.length - 1)];

    // 모드 결정: 짝수 문제는 ko_to_en, 홀수 문제는 en_to_ko 또는 랜덤
    const mode = forcedMode || (Math.random() < 0.5 ? 'ko_to_en' : 'en_to_ko');

    const promptText = mode === 'ko_to_en' ? targetWord.ko : targetWord.en.toUpperCase();
    const correctText = mode === 'ko_to_en' ? targetWord.en.toUpperCase() : targetWord.ko;

    // 오답 후보 2개 선정 (같은 풀 내에서 타겟 제외)
    const otherWords = pool.filter((w) => w.en !== targetWord.en);
    const shuffledOthers = shuffle(otherWords);
    const wrong1 = mode === 'ko_to_en' ? shuffledOthers[0].en.toUpperCase() : shuffledOthers[0].ko;
    const wrong2 = mode === 'ko_to_en' ? shuffledOthers[1].en.toUpperCase() : shuffledOthers[1].ko;

    // 3개 레인에 랜덤 배치 (0, 1, 2)
    const correctLane = rand(0, 2);
    const items = [];
    let wrongIdx = 0;
    const wrongs = [wrong1, wrong2];

    for (let i = 0; i < 3; i++) {
      if (i === correctLane) {
        items.push({ lane: i, text: correctText, isCorrect: true, word: targetWord });
      } else {
        items.push({ lane: i, text: wrongs[wrongIdx++], isCorrect: false });
      }
    }

    return {
      level,
      mode,
      targetWord,
      promptText,     // 하단에 크게 표기될 목표 단어
      correctText,    // 떨어지는 정답 단어
      correctLane,    // 정답이 위치한 레인 번호 (0, 1, 2)
      items           // 3개 레인의 단어 아이템 배열
    };
  }

  // 레벨 클리어에 필요한 단어 수
  function racingLevelTarget(level) {
    // 1레벨: 5단어, 레벨당 1단어씩 증가 (최대 10단어)
    return Math.min(10, 4 + Math.min(level, 6));
  }

  const api = {
    WORD_BANK,
    getWordPool,
    makeRacingProblem,
    racingLevelTarget
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EnglishWords = api;
})(typeof window !== 'undefined' ? window : globalThis);
