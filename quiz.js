// 수학 문제 생성 로직 (브라우저/Node 공용)
(function (root) {
  'use strict';
  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // 레벨별 규칙
  //  - 1~9레벨  : 레벨 수만큼 문제, 1의 자리(한 자리 수)
  //  - 10~99레벨: 10문제, 10의 자리(두 자리 수)
  //  - 100레벨~ : 10문제, 100의 자리(세 자리 수)
  function quizSpec(level) {
    if (level < 10) return { count: level, digits: 1 };
    if (level < 100) return { count: 10, digits: 2 };
    return { count: 10, digits: 3 };
  }

  function makeChoices(ans, digits) {
    const deltas = digits === 1
      ? [1, -1, 2, -2, 3, -3]
      : digits === 2
        ? [1, -1, 2, -2, 10, -10, 9, -9, 11, -11]
        : [1, -1, 10, -10, 100, -100, 9, -9, 110, -110];
    const set = new Set([ans]);
    while (set.size < 4) {
      const v = ans + deltas[rand(0, deltas.length - 1)];
      if (v >= 0) set.add(v);
    }
    return shuffle([...set]);
  }

  function makeProblem(digits) {
    const lo = digits === 1 ? 1 : Math.pow(10, digits - 1);
    const hi = Math.pow(10, digits) - 1;
    const add = Math.random() < 0.5;
    let a = rand(lo, hi), b = rand(lo, hi);
    if (!add && b > a) [a, b] = [b, a]; // 뺄셈은 음수가 나오지 않게
    const ans = add ? a + b : a - b;
    return { a, b, op: add ? '+' : '-', ans, choices: makeChoices(ans, digits) };
  }

  const api = { quizSpec, makeProblem, makeChoices };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MathQuiz = api;
})(typeof window !== 'undefined' ? window : globalThis);
