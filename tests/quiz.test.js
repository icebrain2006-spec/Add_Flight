// node tests/quiz.test.js
const assert = require('assert');
const { quizSpec, makeProblem } = require('../quiz.js');

// 1~9레벨: 문제 수 = 레벨, 1~9
for (let lv = 1; lv <= 9; lv++) {
  assert.deepStrictEqual(quizSpec(lv), { count: lv, min: 1, max: 9, digits: 1 });
}

// 10레벨: 1~19까지의 숫자, 10문제
assert.deepStrictEqual(quizSpec(10), { count: 10, min: 1, max: 19, digits: 2 });
assert.deepStrictEqual(quizSpec(19), { count: 10, min: 1, max: 19, digits: 2 });

// 20레벨: 1~29까지의 숫자, 10문제
assert.deepStrictEqual(quizSpec(20), { count: 10, min: 1, max: 29, digits: 2 });
assert.deepStrictEqual(quizSpec(29), { count: 10, min: 1, max: 29, digits: 2 });

// 30레벨: 1~39, 90레벨: 1~99, 100레벨: 1~109
assert.deepStrictEqual(quizSpec(30), { count: 10, min: 1, max: 39, digits: 2 });
assert.deepStrictEqual(quizSpec(99), { count: 10, min: 1, max: 99, digits: 2 });
assert.deepStrictEqual(quizSpec(100), { count: 10, min: 1, max: 109, digits: 3 });

// 각 레벨별 문제 생성 검증 (총 20,000회 이상 생성 검증)
const testLevels = [1, 5, 9, 10, 15, 20, 25, 30, 50, 99, 100, 150];
for (const lv of testLevels) {
  const spec = quizSpec(lv);
  for (let i = 0; i < 2000; i++) {
    const p = makeProblem(spec);
    // 피연산자 범위 체크
    assert(p.a >= spec.min && p.a <= spec.max, `operand a out of range: ${p.a} not in [${spec.min}, ${spec.max}]`);
    assert(p.b >= spec.min && p.b <= spec.max, `operand b out of range: ${p.b} not in [${spec.min}, ${spec.max}]`);
    // 연산 결과 체크
    assert.strictEqual(p.ans, p.op === '+' ? p.a + p.b : p.a - p.b);
    // 뺄셈 비음수 체크
    assert(p.ans >= 0, 'ans cannot be negative');
    // 4지선다 체크
    assert.strictEqual(p.choices.length, 4, 'choices count 4');
    assert.strictEqual(new Set(p.choices).size, 4, 'choices must be unique');
    assert(p.choices.includes(p.ans), 'choices must include ans');
    assert(p.choices.every((c) => c >= 0), 'choices must be >= 0');
  }
}

// 하위 호환성 (makeProblem(digits))
for (const d of [1, 2, 3]) {
  const p = makeProblem(d);
  assert(p.choices.includes(p.ans));
}

console.log('All quiz tests passed successfully!');
