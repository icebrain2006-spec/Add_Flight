const assert = require('assert');

// Node 환경용 localStorage mock
const store = {};
global.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; }
};

const Sync = require('../sync.js');

console.log('Testing sync.js...');

// 1. 샘플 데이터 저장 (한글 이름 포함)
localStorage.setItem('hatchuping_hub_v2', JSON.stringify({ points: 350, totalSpentPoints: 120, assignedMode: 'hanja', clearedMissions: 4 }));
localStorage.setItem('yiseo_farm_v1', JSON.stringify({
  eggs: 2,
  animals: [{ uid: 'p1', speciesId: 'bunny', name: '아기 토끼', lv: 3, feedCount: 4, accessory: 'crown', ownedAcc: ['crown'] }]
}));
localStorage.setItem('mathping_v1', JSON.stringify({ level: 7, max: 7 }));
localStorage.setItem('englishping_v1', JSON.stringify({ level: 4, max: 4 }));
localStorage.setItem('hanjaping_v1', JSON.stringify({ level: 12, max: 12 }));

// 2. 공유 코드 & 공유 URL 생성
const code = Sync.exportCode();
assert(code.startsWith('YISEO1.'), '코드는 YISEO1. 접두사로 시작해야 합니다.');
const shareUrl = Sync.exportShareUrl();
assert(shareUrl.includes('#restore=YISEO1.'), '공유 URL에 #restore= 해시가 포함되어야 합니다.');

// 3. 다른 기기 시뮬레이션 (localStorage 초기화 후 URL로 복원!)
for (const k of Sync.STATE_KEYS) localStorage.removeItem(k);
const summary = Sync.importCode(shareUrl);

assert.strictEqual(summary.points, 350);
assert.strictEqual(summary.eggs, 2);
assert.strictEqual(summary.animals, 1);
assert.strictEqual(summary.mathLv, 7);
assert.strictEqual(summary.racingLv, 4);
assert.strictEqual(summary.hanjaLv, 12);

const restoredFarm = JSON.parse(localStorage.getItem('yiseo_farm_v1'));
assert.strictEqual(restoredFarm.animals[0].name, '아기 토끼', '한글 동물 이름이 UTF-8로 완벽 보존되어야 합니다.');
assert.strictEqual(restoredFarm.animals[0].accessory, 'crown', '장착된 악세사리가 보존되어야 합니다.');

console.log('All sync.js tests passed successfully!');
