// node tests/quiz.test.js
const assert = require('assert');
const { quizSpec, makeProblem } = require('../quiz.js');

assert.deepStrictEqual(quizSpec(1), { count: 1, digits: 1 });
assert.deepStrictEqual(quizSpec(2), { count: 2, digits: 1 });
assert.deepStrictEqual(quizSpec(9), { count: 9, digits: 1 });
assert.deepStrictEqual(quizSpec(10), { count: 10, digits: 2 });
assert.deepStrictEqual(quizSpec(99), { count: 10, digits: 2 });
assert.deepStrictEqual(quizSpec(100), { count: 10, digits: 3 });
assert.deepStrictEqual(quizSpec(250), { count: 10, digits: 3 });

for (const d of [1, 2, 3]) {
  const lo = d === 1 ? 1 : 10 ** (d - 1), hi = 10 ** d - 1;
  for (let i = 0; i < 20000; i++) {
    const p = makeProblem(d);
    assert(p.a >= lo && p.a <= hi && p.b >= lo && p.b <= hi, 'operand range');
    assert.strictEqual(p.ans, p.op === '+' ? p.a + p.b : p.a - p.b);
    assert(p.ans >= 0, 'no negative');
    assert.strictEqual(p.choices.length, 4);
    assert.strictEqual(new Set(p.choices).size, 4);
    assert(p.choices.includes(p.ans));
    assert(p.choices.every((c) => c >= 0));
  }
}
console.log('quiz tests OK');
