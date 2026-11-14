// node tests/words.test.js
const assert = require('assert');
const { WORD_BANK, getWordPool, makeRacingProblem, racingLevelTarget } = require('../words.js');

assert(WORD_BANK.length >= 80, 'Word bank should have at least 80 words');

// 1~50 레벨 풀 및 문제 생성 테스트
for (let lv = 1; lv <= 50; lv++) {
  const pool = getWordPool(lv);
  assert(pool.length >= 6, `Word pool for lv ${lv} must be >= 6`);

  const targetCount = racingLevelTarget(lv);
  assert(targetCount >= 5 && targetCount <= 10, 'Target count range');

  for (let i = 0; i < 200; i++) {
    const prob = makeRacingProblem(lv);
    assert(prob.targetWord && prob.targetWord.en && prob.targetWord.ko);
    assert.strictEqual(prob.items.length, 3, 'Must have 3 lane items');
    assert(prob.correctLane >= 0 && prob.correctLane <= 2);

    const correctItem = prob.items[prob.correctLane];
    assert.strictEqual(correctItem.isCorrect, true);
    assert.strictEqual(correctItem.text, prob.correctText);

    // 오답 아이템 2개 검증
    const wrongItems = prob.items.filter((item) => !item.isCorrect);
    assert.strictEqual(wrongItems.length, 2);
    // 중복 텍스트 없어야 함
    const allTexts = prob.items.map((it) => it.text);
    assert.strictEqual(new Set(allTexts).size, 3, 'All 3 items must have distinct text');
  }
}

console.log('All words.js tests passed successfully!');
