// 어문회 8급 및 7급 기초 한자 데이터베이스 및 문제 생성 모듈
(function (root) {
  'use strict';

  // 8급 기초 한자 (총 50자 - 초등 및 유아 필수)
  const HANJA_GRADE_8 = [
    { hanja: '一', hun: '한', eum: '일', level: 1 },
    { hanja: '二', hun: '두', eum: '이', level: 1 },
    { hanja: '三', hun: '석', eum: '삼', level: 1 },
    { hanja: '四', hun: '넉', eum: '사', level: 2 },
    { hanja: '五', hun: '다섯', eum: '오', level: 2 },
    { hanja: '六', hun: '여섯', eum: '육', level: 2 },
    { hanja: '七', hun: '일곱', eum: '칠', level: 3 },
    { hanja: '八', hun: '여덟', eum: '팔', level: 3 },
    { hanja: '九', hun: '아홉', eum: '구', level: 3 },
    { hanja: '十', hun: '열', eum: '십', level: 4 },

    { hanja: '日', hun: '날', eum: '일', level: 4 },
    { hanja: '月', hun: '달', eum: '월', level: 4 },
    { hanja: '火', hun: '불', eum: '화', level: 5 },
    { hanja: '水', hun: '물', eum: '수', level: 5 },
    { hanja: '木', hun: '나무', eum: '목', level: 5 },
    { hanja: '金', hun: '쇠', eum: '금', level: 6 },
    { hanja: '土', hun: '흙', eum: '토', level: 6 },

    { hanja: '山', hun: '뫼', eum: '산', level: 7 },
    { hanja: '江', hun: '강', eum: '강', level: 7 },
    { hanja: '天', hun: '하늘', eum: '천', level: 8 },
    { hanja: '地', hun: '따', eum: '지', level: 8 },

    { hanja: '父', hun: '아비', eum: '부', level: 9 },
    { hanja: '母', hun: '어미', eum: '모', level: 9 },
    { hanja: '兄', hun: '맏', eum: '형', level: 10 },
    { hanja: '弟', hun: '아우', eum: '제', level: 10 },

    { hanja: '男', hun: '사내', eum: '남', level: 11 },
    { hanja: '女', hun: '계집', eum: '녀', level: 11 },
    { hanja: '子', hun: '아들', eum: '자', level: 12 },
    { hanja: '人', hun: '사람', eum: '인', level: 12 },

    { hanja: '東', hun: '동녘', eum: '동', level: 13 },
    { hanja: '西', hun: '서녘', eum: '서', level: 13 },
    { hanja: '南', hun: '남녘', eum: '남', level: 14 },
    { hanja: '北', hun: '북녘', eum: '북', level: 14 },
    { hanja: '中', hun: '가운데', eum: '중', level: 14 },

    { hanja: '大', hun: '큰', eum: '대', level: 15 },
    { hanja: '小', hun: '작을', eum: '소', level: 15 },
    { hanja: '白', hun: '흰', eum: '백', level: 16 },
    { hanja: '靑', hun: '푸를', eum: '청', level: 16 },

    { hanja: '國', hun: '나라', eum: '국', level: 17 },
    { hanja: '民', hun: '백성', eum: '민', level: 17 },
    { hanja: '軍', hun: '군사', eum: '군', level: 18 },
    { hanja: '門', hun: '문', eum: '문', level: 18 },

    { hanja: '校', hun: '학교', eum: '교', level: 19 },
    { hanja: '生', hun: '날', eum: '생', level: 19 },
    { hanja: '先', hun: '먼저', eum: '선', level: 19 },
    { hanja: '萬', hun: '일만', eum: '만', level: 20 },
    { hanja: '年', hun: '해', eum: '년', level: 20 },
    { hanja: '市', hun: '저자', eum: '시', level: 20 },
    { hanja: '車', hun: '수레', eum: '차', level: 20 },
    { hanja: '邑', hun: '고을', eum: '읍', level: 20 }
  ];

  // 7급 대표 한자 (21레벨 이상에서 출제)
  const HANJA_GRADE_7 = [
    { hanja: '家', hun: '집', eum: '가', level: 21 },
    { hanja: '歌', hun: '노래', eum: '가', level: 21 },
    { hanja: '間', hun: '사이', eum: '간', level: 22 },
    { hanja: '工', hun: '장인', eum: '공', level: 22 },
    { hanja: '空', hun: '빌', eum: '공', level: 23 },
    { hanja: '口', hun: '입', eum: '구', level: 23 },
    { hanja: '旗', hun: '기', eum: '기', level: 24 },
    { hanja: '氣', hun: '기운', eum: '기', level: 24 },
    { hanja: '記', hun: '기록할', eum: '기', level: 25 },
    { hanja: '農', hun: '농사', eum: '농', level: 25 },

    { hanja: '答', hun: '대답할', eum: '답', level: 26 },
    { hanja: '道', hun: '길', eum: '도', level: 26 },
    { hanja: '讀', hun: '읽을', eum: '독', level: 27 },
    { hanja: '同', hun: '한가지', eum: '동', level: 27 },
    { hanja: '動', hun: '움직일', eum: '동', level: 28 },
    { hanja: '登', hun: '오를', eum: '등', level: 28 },
    { hanja: '來', hun: '올', eum: '래', level: 29 },
    { hanja: '老', hun: '늙을', eum: '로', level: 29 },
    { hanja: '里', hun: '마을', eum: '리', level: 30 },
    { hanja: '林', hun: '수풀', eum: '림', level: 30 },

    { hanja: '立', hun: '설', eum: '립', level: 31 },
    { hanja: '每', hun: '매양', eum: '매', level: 31 },
    { hanja: '面', hun: '낯', eum: '면', level: 32 },
    { hanja: '名', hun: '이름', eum: '명', level: 32 },
    { hanja: '命', hun: '목숨', eum: '명', level: 33 },
    { hanja: '文', hun: '글월', eum: '문', level: 33 },
    { hanja: '問', hun: '물을', eum: '문', level: 34 },
    { hanja: '物', hun: '만물', eum: '물', level: 34 },
    { hanja: '方', hun: '모', eum: '방', level: 35 },
    { hanja: '百', hun: '일백', eum: '백', level: 35 },

    { hanja: '夫', hun: '지아비', eum: '부', level: 36 },
    { hanja: '事', hun: '일', eum: '사', level: 36 },
    { hanja: '算', hun: '셈할', eum: '산', level: 37 },
    { hanja: '色', hun: '빛', eum: '색', level: 37 },
    { hanja: '夕', hun: '저녁', eum: '석', level: 38 },
    { hanja: '世', hun: '인간', eum: '세', level: 38 },
    { hanja: '手', hun: '손', eum: '수', level: 39 },
    { hanja: '心', hun: '마음', eum: '심', level: 39 },
    { hanja: '室', hun: '집', eum: '실', level: 40 },
    { hanja: '語', hun: '말씀', eum: '어', level: 40 },

    { hanja: '王', hun: '임금', eum: '왕', level: 41 },
    { hanja: '右', hun: '오른', eum: '우', level: 41 },
    { hanja: '左', hun: '왼', eum: '좌', level: 42 },
    { hanja: '友', hun: '벗', eum: '우', level: 42 },
    { hanja: '有', hun: '있을', eum: '유', level: 43 },
    { hanja: '育', hun: '기를', eum: '육', level: 43 },
    { hanja: '邑', hun: '고을', eum: '읍', level: 44 },
    { hanja: '入', hun: '들', eum: '입', level: 44 },
    { hanja: '字', hun: '글자', eum: '자', level: 45 },
    { hanja: '自', hun: '스스로', eum: '자', level: 45 },

    { hanja: '長', hun: '길', eum: '장', level: 46 },
    { hanja: '前', hun: '앞', eum: '전', level: 46 },
    { hanja: '電', hun: '번개', eum: '전', level: 47 },
    { hanja: '節', hun: '마디', eum: '절', level: 47 },
    { hanja: '正', hun: '바를', eum: '정', level: 48 },
    { hanja: '重', hun: '무거울', eum: '중', level: 48 },
    { hanja: '千', hun: '일천', eum: '천', level: 49 },
    { hanja: '草', hun: '풀', eum: '초', level: 49 },
    { hanja: '村', hun: '마을', eum: '촌', level: 50 },
    { hanja: '花', hun: '꽃', eum: '화', level: 50 }
  ];

  function rand(a, b) {
    return a + Math.floor(Math.random() * (b - a + 1));
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // 레벨에 맞는 한자 풀 반환
  // 1~20레벨: 8급 한자 (해당 레벨까지 해금된 한자 위주 + 복습)
  // 21레벨 이상: 7급 한자 (해당 레벨까지 해금된 7급 + 8급 전체 풀)
  function getHanjaPool(level) {
    if (level <= 20) {
      // 8급 중 현재 레벨 이하 한자 우선, 최소 6자 이상 보장
      const primary = HANJA_GRADE_8.filter(h => h.level <= Math.max(2, level));
      if (primary.length >= 6) return primary;
      return HANJA_GRADE_8.slice(0, 10);
    } else {
      // 7급 한자 풀 + 8급 전체
      const primary7 = HANJA_GRADE_7.filter(h => h.level <= level);
      return HANJA_GRADE_8.concat(primary7.length >= 3 ? primary7 : HANJA_GRADE_7.slice(0, 10));
    }
  }

  // 한자 문제 생성: 3개의 한자 카드와 목표 뜻
  function makeHanjaProblem(level) {
    const pool = getHanjaPool(level);
    const targetIdx = rand(0, pool.length - 1);
    const target = pool[targetIdx];

    // 오답 2개 선택 (정답 한자와 겹치지 않게)
    const otherPool = pool.filter(h => h.hanja !== target.hanja);
    const shuffledOthers = shuffle(otherPool);
    const distractor1 = shuffledOthers[0];
    const distractor2 = shuffledOthers[1] || shuffledOthers[0];

    // 3개 카드 셔플 배치
    const cards = [
      { hanja: target.hanja, hun: target.hun, eum: target.eum, isCorrect: true },
      { hanja: distractor1.hanja, hun: distractor1.hun, eum: distractor1.eum, isCorrect: false },
      { hanja: distractor2.hanja, hun: distractor2.hun, eum: distractor2.eum, isCorrect: false }
    ];
    const shuffledCards = shuffle(cards);

    const gradeText = level <= 20 ? '8급' : '7급';
    // 질문 표기 형식: 뜻(훈)과 소리(음), 예: "물 수", "하늘 천"
    const promptMeaning = `${target.hun} ${target.eum}`;

    return {
      level,
      grade: gradeText,
      target,
      promptMeaning, // 상단에 크게 보여줄 뜻과 소리
      cards: shuffledCards // 3개의 한자 카드 목록
    };
  }

  // 레벨당 필요한 정답 문제 수
  function hanjaLevelTarget(level) {
    if (level <= 5) return 5;
    if (level <= 10) return 6;
    if (level <= 15) return 7;
    if (level <= 20) return 8;
    return 10;
  }

  const api = {
    HANJA_GRADE_8,
    HANJA_GRADE_7,
    getHanjaPool,
    makeHanjaProblem,
    hanjaLevelTarget
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HanjaDict = api;
})(typeof window !== 'undefined' ? window : globalThis);
