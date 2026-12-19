// 이서의 대모험 - 레벨·포인트·농장 통합 저장, 공유 링크, 백업 코드 & 클라우드 동기화 모듈 (sync.js)
(function (root) {
  'use strict';

  const STATE_KEYS = [
    'hatchuping_hub_v2',
    'yiseo_farm_v1',
    'mathping_v1',
    'englishping_v1',
    'hanjaping_v1'
  ];
  const CLOUD_CFG_KEY = 'yiseo_cloud_v1';
  const LOCAL_TS_KEY = 'yiseo_local_updated_at';
  const CODE_PREFIX = 'YISEO1.';
  const DEFAULT_BASE_URL = 'https://icebrain2006-spec.github.io/Add_Flight/';
  // 기본 연결된 이서 가족 전용 Firebase Realtime Database (모든 기기 자동 동기화!)
  const DEFAULT_CLOUD_URL = 'https://yiseo-adventure-default-rtdb.asia-southeast1.firebasedatabase.app';
  const DEFAULT_FAMILY_ID = 'yiseo';

  // UTF-8 안전 Base64 URL-safe 인코딩/디코딩
  function toBase64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64Url(b64) {
    let s = b64.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  // 현재 모든 게임 + 농장 상태 스냅샷 추출
  function exportState() {
    const data = {};
    for (const k of STATE_KEYS) {
      try {
        const raw = localStorage.getItem(k);
        if (raw) data[k] = JSON.parse(raw);
      } catch (e) {}
    }
    return {
      v: 1,
      updatedAt: Date.now(),
      data
    };
  }

  // 스냅샷 요약 정보 (복원 전 사용자 확인용)
  function summarizeState(snapshot) {
    const d = (snapshot && snapshot.data) ? snapshot.data : {};
    const hub = d.hatchuping_hub_v2 || {};
    const farm = d.yiseo_farm_v1 || {};
    const m = d.mathping_v1 || {};
    const r = d.englishping_v1 || {};
    const h = d.hanjaping_v1 || {};
    return {
      points: hub.points || 0,
      eggs: typeof farm.eggs === 'number' ? farm.eggs : 1,
      animals: Array.isArray(farm.animals) ? farm.animals.length : 0,
      mathLv: m.level || 1,
      racingLv: r.level || 1,
      hanjaLv: h.level || 1,
      updatedAt: snapshot.updatedAt || 0
    };
  }

  // 스냅샷을 localStorage에 안전하게 적용
  function applyState(snapshot) {
    if (!snapshot || typeof snapshot !== 'object' || !snapshot.data || typeof snapshot.data !== 'object') {
      throw new Error('올바른 저장 데이터가 아닙니다.');
    }
    let applied = 0;
    for (const k of STATE_KEYS) {
      if (snapshot.data[k] && typeof snapshot.data[k] === 'object') {
        localStorage.setItem(k, JSON.stringify(snapshot.data[k]));
        applied++;
      }
    }
    if (applied === 0) throw new Error('복원할 게임 데이터가 비어 있습니다.');
    return summarizeState(snapshot);
  }

  // 1) 공유 코드 생성 / 복원 (YISEO1.xxxx)
  function exportCode() {
    const snap = exportState();
    return CODE_PREFIX + toBase64Url(JSON.stringify(snap));
  }

  function parseCode(input) {
    if (!input || typeof input !== 'string') throw new Error('코드를 입력해 주세요.');
    let trimmed = input.trim();
    // 공유 URL을 통째로 붙여넣은 경우도 자동 추출!
    const hashIdx = trimmed.indexOf('#restore=');
    if (hashIdx >= 0) {
      trimmed = decodeURIComponent(trimmed.slice(hashIdx + '#restore='.length));
    }
    if (trimmed.startsWith(CODE_PREFIX)) {
      const jsonStr = fromBase64Url(trimmed.slice(CODE_PREFIX.length));
      return JSON.parse(jsonStr);
    }
    if (trimmed.startsWith('{')) {
      return JSON.parse(trimmed);
    }
    throw new Error('올바른 이서의 대모험 공유 코드가 아닙니다.');
  }

  function importCode(input) {
    const snap = parseCode(input);
    return applyState(snap);
  }

  // 2) 원클릭 공유 URL 생성 & 페이지 접속 시 자동 감지
  function exportShareUrl() {
    const code = exportCode();
    let base = DEFAULT_BASE_URL;
    try {
      if (typeof location !== 'undefined' && (location.protocol === 'http:' || location.protocol === 'https:')) {
        base = location.origin + location.pathname;
      }
    } catch (e) {}
    return base + '#restore=' + encodeURIComponent(code);
  }

  function getPendingUrlRestore() {
    try {
      if (typeof location === 'undefined' || !location.hash) return null;
      if (!location.hash.startsWith('#restore=')) return null;
      const code = decodeURIComponent(location.hash.slice('#restore='.length));
      const snap = parseCode(code);
      return { snapshot: snap, summary: summarizeState(snap) };
    } catch (e) {
      return null;
    }
  }

  function clearUrlHash() {
    try {
      if (typeof history !== 'undefined' && history.replaceState) {
        history.replaceState(null, '', location.pathname + location.search);
      } else if (typeof location !== 'undefined') {
        location.hash = '';
      }
    } catch (e) {}
  }

  // 클립보드 복사 유틸
  async function copyText(str) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(str);
        return true;
      }
    } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  // 3) JSON 파일 백업 다운로드 & 파일 불러오기
  function downloadBackupFile() {
    const snap = exportState();
    const d = new Date();
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `이서의대모험_백업_${ymd}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function pickAndImportFile(onSuccess, onError) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json,text/plain';
    input.onchange = () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const summary = importCode(String(reader.result || ''));
          if (onSuccess) onSuccess(summary);
        } catch (err) {
          if (onError) onError(err.message || '파일을 읽을 수 없습니다.');
        }
      };
      reader.readAsText(file, 'utf-8');
    };
    input.click();
  }

  // 4) 실시간 클라우드 동기화 (기본 Firebase URL 자동 연결 + 스마트 타임스탬프 병합)
  function getCloudConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(CLOUD_CFG_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        if (!saved.url && saved.enabled !== false) {
          saved.url = DEFAULT_CLOUD_URL;
          saved.familyId = saved.familyId || DEFAULT_FAMILY_ID;
          saved.enabled = true;
        }
        return saved;
      }
    } catch (e) {}
    return { url: DEFAULT_CLOUD_URL, familyId: DEFAULT_FAMILY_ID, enabled: true, lastSync: 0 };
  }

  function saveCloudConfig(cfg) {
    try { localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify(cfg)); } catch (e) {}
  }

  function getLocalUpdatedAt() {
    try { return Number(localStorage.getItem(LOCAL_TS_KEY) || '0') || 0; } catch (e) { return 0; }
  }

  function markLocalUpdated(ts) {
    try { localStorage.setItem(LOCAL_TS_KEY, String(ts || Date.now())); } catch (e) {}
  }

  function buildCloudEndpoint(cfg) {
    if (!cfg || !cfg.url) return null;
    const base = cfg.url.replace(/\/+$/, '');
    const fam = (cfg.familyId || DEFAULT_FAMILY_ID).replace(/[^a-zA-Z0-9_-]/g, '');
    return `${base}/yiseo_sync/${fam}.json`;
  }

  let pushTimer = null;
  function scheduleCloudPush() {
    markLocalUpdated(Date.now());
    const cfg = getCloudConfig();
    if (!cfg.enabled || !cfg.url) return;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => { pushCloud().catch(() => {}); }, 1200);
  }

  async function pushCloud() {
    const cfg = getCloudConfig();
    const ep = buildCloudEndpoint(cfg);
    if (!ep) return { ok: false, reason: '클라우드 URL이 설정되지 않았습니다.' };
    const snap = exportState();
    const localTs = getLocalUpdatedAt();
    if (localTs > snap.updatedAt) snap.updatedAt = localTs;
    const res = await fetch(ep, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snap)
    });
    if (!res.ok) throw new Error('클라우드 저장 실패 (' + res.status + ')');
    markLocalUpdated(snap.updatedAt);
    cfg.lastSync = Date.now();
    saveCloudConfig(cfg);
    return { ok: true, updatedAt: snap.updatedAt };
  }

  async function pullCloud() {
    const cfg = getCloudConfig();
    const ep = buildCloudEndpoint(cfg);
    if (!ep) return { ok: false, reason: '클라우드 URL이 설정되지 않았습니다.' };
    const res = await fetch(ep, { cache: 'no-store' });
    if (!res.ok) throw new Error('클라우드 불러오기 실패 (' + res.status + ')');
    const snap = await res.json();
    if (!snap || !snap.data) return { ok: false, reason: '클라우드에 저장된 데이터가 아직 없습니다.' };
    const summary = applyState(snap);
    markLocalUpdated(snap.updatedAt || Date.now());
    cfg.lastSync = Date.now();
    saveCloudConfig(cfg);
    return { ok: true, summary, updatedAt: snap.updatedAt || 0 };
  }

  // 앱 시작 시 스마트 양방향 동기화: 클라우드가 더 최신이면 자동 적용, 로컬이 더 최신이면 업로드!
  async function syncOnStartup() {
    const cfg = getCloudConfig();
    if (!cfg.enabled || !cfg.url) return { action: 'disabled' };
    const ep = buildCloudEndpoint(cfg);
    if (!ep) return { action: 'disabled' };

    const res = await fetch(ep, { cache: 'no-store' });
    if (!res.ok) return { action: 'error', status: res.status };
    const remote = await res.json();
    const localTs = getLocalUpdatedAt();

    if (!remote || !remote.data) {
      // 클라우드가 비어 있으면 현재 로컬 데이터를 클라우드에 업로드
      if (localTs > 0) {
        await pushCloud();
        return { action: 'pushed' };
      }
      return { action: 'empty' };
    }

    const remoteTs = Number(remote.updatedAt || 0);
    if (remoteTs > localTs) {
      applyState(remote);
      markLocalUpdated(remoteTs);
      cfg.lastSync = Date.now();
      saveCloudConfig(cfg);
      return { action: 'pulled', updatedAt: remoteTs, summary: summarizeState(remote) };
    } else if (localTs > remoteTs) {
      await pushCloud();
      return { action: 'pushed', updatedAt: localTs };
    }
    return { action: 'up-to-date' };
  }

  const api = {
    STATE_KEYS,
    exportState,
    summarizeState,
    applyState,
    exportCode,
    parseCode,
    importCode,
    exportShareUrl,
    getPendingUrlRestore,
    clearUrlHash,
    copyText,
    downloadBackupFile,
    pickAndImportFile,
    getCloudConfig,
    saveCloudConfig,
    scheduleCloudPush,
    pushCloud,
    pullCloud,
    syncOnStartup
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.YiseoSync = api;
})(typeof window !== 'undefined' ? window : globalThis);
