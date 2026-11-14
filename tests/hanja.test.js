const assert = require('assert');
const {
  HANJA_GRADE_8,
  HANJA_GRADE_7,
  getHanjaPool,
  makeHanjaProblem,
  hanjaLevelTarget
} = require('../hanja.js');

console.log('Testing hanja.js...');

// 1. 데이터 개수 확인
assert.strictEqual(HANJA_GRADE_8.length, 50, '8급 한자는 정확히 50자여야 합니다.');
assert(HANJA_GRADE_7.length >= 50, '7급 대표 한자는 50자 이상이어야 합니다.');

// 2. 8급 레벨 범위 확인 (1~20)
for (const h of HANJA_GRADE_8) {
  assert(h.level >= 1 && h.level <= 20, `8급 한자 레벨 범위 오류: ${h.hanja} lv=${h.level}`);
  assert(h.hanja && h.hun && h.eum, `필드 누락: ${JSON.stringify(h)}`);
}

// 3. 7급 레벨 범위 확인 (21~50)
for (const h of HANJA_GRADE_7) {
  assert(h.level >= 21 && h.level <= 50, `7급 한자 레벨 범위 오류: ${h.hanja} lv=${h.level}`);
}

// 4. 문제 생성 테스트 (1~20레벨: 8급 기준)
for (let lvl = 1; lvl <= 20; lvl++) {
  const prob = makeHanjaProblem(lvl);
  assert.strictEqual(prob.grade, '8급');
  assert.strictEqual(prob.cards.length, 3, '카드는 정확히 3장이어야 합니다.');
  const corrects = prob.cards.filter(c => c.isCorrect);
  assert.strictEqual(corrects.length, 1, '정답 카드는 정확히 1장이어야 합니다.');
  assert.strictEqual(corrects[0].hanja, prob.target.hanja);
  assert(prob.promptMeaning.includes(prob.target.hun), '문제 뜻에 훈이 포함되어야 합니다.');
  assert(prob.promptMeaning.includes(prob.target.eum), '문제 뜻에 음이 포함되어야 합니다.');
}

// 5. 21레벨 이상 테스트 (7급 기준)
for (let lvl = 21; lvl <= 30; lvl++) {
  const prob = makeHanjaProblem(lvl);
  assert.strictEqual(prob.grade, '7급');
  assert.strictEqual(prob.cards.length, 3);
  const corrects = prob.cards.filter(c => c.isCorrect);
  assert.strictEqual(corrects.length, 1);
}

// 6. 목표 문제 수 테스트
assert.strictEqual(hanjaLevelTarget(1), 5);
assert.strictEqual(hanjaLevelTarget(10), 6);
assert.strictEqual(hanjaLevelTarget(20), 8);
assert.strictEqual(hanjaLevelTarget(25), 10);

console.log('All hanja.js tests passed successfully!');
