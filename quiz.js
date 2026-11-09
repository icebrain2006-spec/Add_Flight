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
  //  - 1~9레벨  : 레벨 수만큼 문제, 1~9 (한 자리 수)
  //  - 10레벨 이상: 10문제
  //    * 10~19레벨: 1~19 범위 (10레벨: 1~19)
  //    * 20~29레벨: 1~29 범위 (20레벨: 1~29)
  //    * 10단위로 상한선이 10씩 점진적으로 증가 (너무 갑자기 커지지 않게 조정)
  function quizSpec(level) {
    if (level < 10) {
      return { count: level, min: 1, max: 9, digits: 1 };
    }
    const max = Math.floor(level / 10) * 10 + 9;
    const digits = max < 100 ? 2 : 3;
    return { count: 10, min: 1, max, digits };
  }

  function makeChoices(ans, max) {
    const deltas = max <= 9
      ? [1, -1, 2, -2, 3, -3]
      : max < 100
        ? [1, -1, 2, -2, 10, -10, 9, -9, 11, -11]
        : [1, -1, 2, -2, 10, -10, 100, -100, 9, -9, 11, -11];
    const set = new Set([ans]);
    while (set.size < 4) {
      const v = ans + deltas[rand(0, deltas.length - 1)];
      if (v >= 0) set.add(v);
    }
    return shuffle([...set]);
  }

  function makeProblem(specOrDigits) {
    let spec;
    if (typeof specOrDigits === 'number') {
      const d = specOrDigits;
      spec = {
        min: d === 1 ? 1 : Math.pow(10, d - 1),
        max: Math.pow(10, d) - 1,
        digits: d
      };
    } else {
      spec = specOrDigits;
    }
    const add = Math.random() < 0.5;
    let a = rand(spec.min, spec.max);
    let b = rand(spec.min, spec.max);
    if (!add && b > a) [a, b] = [b, a]; // 뺄셈은 음수가 나오지 않게
    const ans = add ? a + b : a - b;
    return { a, b, op: add ? '+' : '-', ans, choices: makeChoices(ans, spec.max) };
  }

  const api = { quizSpec, makeProblem, makeChoices };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MathQuiz = api;
})(typeof window !== 'undefined' ? window : globalThis);
