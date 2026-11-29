export const $ = s => document.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => 'id_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36);
export const nz = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
export const ic = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;

export const pad = n => String(n).padStart(2, '0');
export const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const wd = d => (d.getDay() + 6) % 7;
export const today = () => key(new Date());
export const fmt = (k, o) => fromKey(k).toLocaleDateString('es', o);

export const DN = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const MON3 = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
export const DNL = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const DEFAULT_PARTNER = () => ({
  link: null,
  sharedRid: null,
  bSets: {},
  badges: [],
  wod: { title: 'Reto 100 Reps en Equipo', target: 100, a: 0, b: 0, updatedAt: Date.now() },
  updatedAt: Date.now()
});

export const isAlive = item => !!item && !item.deletedAt;

function ensureCollectionMeta(arr, now) {
  if (!Array.isArray(arr)) return [];
  arr.forEach(item => {
    if (!item || typeof item !== 'object') return;
    if (!item.id) item.id = uid();
    if (!item.updatedAt) item.updatedAt = now;
  });
  return arr;
}

function ensureDateMapMeta(map, now, isNestedObject = false) {
  if (!map || typeof map !== 'object') return {};
  Object.values(map).forEach(dayVal => {
    if (isNestedObject && dayVal && typeof dayVal === 'object' && !Array.isArray(dayVal)) {
      Object.entries(dayVal).forEach(([k, entry]) => {
        if (!entry || typeof entry !== 'object') return;
        if (!entry.id) entry.id = k;
        if (!entry.updatedAt) entry.updatedAt = now;
      });
    } else if (Array.isArray(dayVal)) {
      ensureCollectionMeta(dayVal, now);
    }
  });
  return map;
}

export function normalizeState(state = S) {
  const now = Date.now();
  if (!state.uid) state.uid = uid();
  if (!state.updatedAt) state.updatedAt = now;
  if (state.lastSyncAt === undefined || state.lastSyncAt === 0) state.lastSyncAt = null;
  if (state.account === undefined) state.account = null;
  if (state.sessionActive === undefined) state.sessionActive = !!(state.user || state.account);
  if (!state.cfg) state.cfg = { theme: 'auto', unit: 'kg' };
  if (!state.meta) state.meta = { n: '', o: [] };
  if (!Array.isArray(state.meta.o)) state.meta.o = [];
  if (!state.partner) state.partner = DEFAULT_PARTNER();
  if (!state.partner.bSets) state.partner.bSets = {};
  if (!Array.isArray(state.partner.badges)) state.partner.badges = [];
  if (!state.partner.wod) state.partner.wod = { title: 'Reto 100 Reps en Equipo', target: 100, a: 0, b: 0, updatedAt: now };
  if (!state.partner.wod.updatedAt) state.partner.wod.updatedAt = now;
  if (!state.partner.updatedAt) state.partner.updatedAt = now;
  if (state.partner.link) {
    if (!state.partner.link.id) state.partner.link.id = uid();
    if (!state.partner.link.updatedAt) state.partner.link.updatedAt = now;
  }
  if (!Array.isArray(state.tombstones)) state.tombstones = [];
  state.tombstones = state.tombstones
    .filter(t => t && typeof t === 'object' && t.entity)
    .map(t => {
      const ref = String(t.refId || t.id || uid());
      return { id: String(t.id || ref), entity: String(t.entity), refId: ref, deletedAt: t.deletedAt || now };
    });

  if (!Array.isArray(state.syncQueue)) state.syncQueue = [];
  const normQueue = state.syncQueue
    .filter(q => q && typeof q === 'object')
    .map(q => ({
      opId: q.opId || uid(),
      entity: q.entity || 'state',
      refId: String(q.refId ?? 'global'),
      action: q.action || 'upsert',
      ts: q.ts || now,
      status: q.status || 'pending',
      ...(q.syncedAt ? { syncedAt: q.syncedAt } : {})
    }));
  const seenPending = new Map();
  const dedupedQueue = [];
  normQueue.forEach(q => {
    if (q.status === 'pending') {
      const k = `${q.entity}:${q.refId}`;
      const prevIdx = seenPending.get(k);
      if (prevIdx !== undefined) {
        if (q.ts >= dedupedQueue[prevIdx].ts) dedupedQueue[prevIdx] = q;
      } else {
        seenPending.set(k, dedupedQueue.length);
        dedupedQueue.push(q);
      }
    } else {
      dedupedQueue.push(q);
    }
  });
  state.syncQueue = dedupedQueue;

  state.r = ensureCollectionMeta(state.r, now);
  state.cx = ensureCollectionMeta(state.cx, now);
  state.w = ensureCollectionMeta(state.w, now);
  state.m = ensureCollectionMeta(state.m, now);
  state.n = ensureCollectionMeta(state.n, now);
  state.photos = ensureCollectionMeta(state.photos, now);
  state.customPlans = ensureCollectionMeta(state.customPlans, now);
  state.meta.o = ensureCollectionMeta(state.meta.o, now);
  state.meals = ensureDateMapMeta(state.meals, now, false);
  state.sets = ensureDateMapMeta(state.sets, now, true);
  state.partner.bSets = ensureDateMapMeta(state.partner.bSets, now, true);
  return state;
}

let loaded = null;
try { loaded = JSON.parse(localStorage.getItem('ifm')); } catch (e) {}

export const S = normalizeState(Object.assign({
  v: '3.0',
  uid: uid(),
  updatedAt: Date.now(),
  lastSyncAt: null,
  account: null,
  sessionActive: false,
  user: null,
  sex: 'm',
  age: 30,
  photos: [],
  cfg: { theme: 'auto', unit: 'kg' },
  w: [],
  m: [],
  n: [],
  r: [],
  meals: {},
  done: {},
  goal: 2200,
  macros: { p: 150, c: 220, g: 70 },
  customPlans: [],
  cx: [],
  sets: {},
  partner: DEFAULT_PARTNER(),
  tombstones: [],
  syncQueue: [],
  plan: null,
  h: null,
  meta: { n: '', o: [] }
}, loaded || {}));

export const displayName = () => {
  if (S.user && String(S.user).trim()) return String(S.user).trim();
  if (S.account && S.account.email) return String(S.account.email).split('@')[0] || 'Atleta';
  return 'Atleta';
};

export const applyTheme = () => {
  const t = (S.cfg && S.cfg.theme) || 'auto';
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
};
applyTheme();

export function persistLocal() {
  try {
    localStorage.setItem('ifm', JSON.stringify(S));
  } catch (e) {}
}

export function recordTombstone(entity, refId, itemId = refId) {
  const ref = String(refId || itemId || uid());
  const id = String(itemId || ref || uid());
  const deletedAt = Date.now();
  if (!Array.isArray(S.tombstones)) S.tombstones = [];
  const idx = S.tombstones.findIndex(t => t.entity === entity && String(t.refId || t.id) === ref);
  const entry = { id, entity, refId: ref, deletedAt };
  if (idx >= 0) S.tombstones[idx] = entry;
  else S.tombstones.push(entry);
  if (S.tombstones.length > 500) S.tombstones = S.tombstones.slice(-500);
}

/** Builds sync payload for Cloudflare D1 excluding Base64 progress photos. */
export const buildD1Payload = () => {
  const pendingQueue = (S.syncQueue || []).filter(q => q.status === 'pending');
  return {
    v: S.v,
    lastSyncAt: S.lastSyncAt ?? null,
    user: {
      id: S.uid,
      name: S.user,
      sex: S.sex,
      age: S.age,
      height: S.h,
      goal: S.goal,
      macros: S.macros,
      plan: S.plan,
      metaName: S.meta && S.meta.n ? S.meta.n : '',
      updatedAt: S.updatedAt || Date.now()
    },
    routines: S.r,
    sets: S.sets,
    meals: S.meals,
    body: { w: S.w, m: S.m },
    notes: S.n,
    goals: S.meta ? S.meta.o : [],
    customPlans: S.customPlans,
    customExercises: (S.cx || []).map(({ i, ...rest }) => rest),
    partner: {
      link: S.partner.link,
      sharedRid: S.partner.sharedRid,
      bSets: S.partner.bSets,
      badges: S.partner.badges,
      wod: S.partner.wod,
      updatedAt: S.partner.updatedAt || Date.now()
    },
    tombstones: S.tombstones || [],
    syncQueue: pendingQueue,
    queue: pendingQueue
  };
};

const SYNC_QUEUE_MAX = 300;
let isSyncing = false;
let syncPendingAgain = false;
let autoSyncTimer = null;
let syncStatusListener = null;

export const getSyncStatus = () => ({
  isSyncing,
  pending: (S.syncQueue || []).filter(q => q.status === 'pending').length
});

export const onSyncStatus = fn => {
  syncStatusListener = typeof fn === 'function' ? fn : null;
};

function notifySyncStatus(res = null) {
  if (!syncStatusListener) return;
  try {
    syncStatusListener({ ...getSyncStatus(), res });
  } catch (e) {}
}

export function scheduleAutoSync(delayMs = 2500) {
  if (!S.account) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  if (autoSyncTimer) clearTimeout(autoSyncTimer);
  autoSyncTimer = setTimeout(() => {
    autoSyncTimer = null;
    if (S.account && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
      syncState().catch(() => {});
    }
  }, delayMs);
}

export const save = (entity = 'state', refId = 'global', action = 'upsert') => {
  try {
    if (!Array.isArray(S.syncQueue)) S.syncQueue = [];
    const sid = String(refId);
    const ts = Date.now();
    // Deduplica entradas pending del mismo entity + refId conservando el ts más reciente
    S.syncQueue = S.syncQueue.filter(q => !(q.status === 'pending' && q.entity === entity && String(q.refId) === sid));
    S.syncQueue.push({ opId: uid(), entity, refId: sid, action, ts, status: 'pending' });

    if (S.syncQueue.length > SYNC_QUEUE_MAX) {
      const pending = S.syncQueue.filter(q => q.status === 'pending');
      const synced = S.syncQueue.filter(q => q.status !== 'pending');
      if (pending.length >= SYNC_QUEUE_MAX) {
        S.syncQueue = pending.slice(-SYNC_QUEUE_MAX);
      } else {
        const keepSynced = synced.slice(-(SYNC_QUEUE_MAX - pending.length));
        S.syncQueue = [...keepSynced, ...pending].sort((a, b) => a.ts - b.ts);
      }
    }
    persistLocal();
    notifySyncStatus();
    scheduleAutoSync(2500);
  } catch (e) {}
};

function mergeArrayLWW(localArr, remoteArr, entityName, tombMap) {
  const byId = new Map();
  (localArr || []).forEach(item => {
    if (!item || !item.id) return;
    const id = String(item.id);
    const tombTs = tombMap.get(`${entityName}:${id}`) || 0;
    if (tombTs >= (item.updatedAt || 0)) return;
    byId.set(id, item);
  });
  if (Array.isArray(remoteArr)) {
    remoteArr.forEach(rItem => {
      if (!rItem || !rItem.id) return;
      const id = String(rItem.id);
      const tombTs = tombMap.get(`${entityName}:${id}`) || 0;
      const rTs = rItem.updatedAt || 0;
      if (rItem.deletedAt && rItem.deletedAt >= rTs) {
        recordTombstone(entityName, id);
        byId.delete(id);
        return;
      }
      if (tombTs >= rTs) return;
      const lItem = byId.get(id);
      if (!lItem || rTs > (lItem.updatedAt || 0)) byId.set(id, rItem);
    });
  }
  return Array.from(byId.values());
}

function mergeDateArrayMapLWW(localMap, remoteMap, entityName, tombMap) {
  if (!remoteMap || typeof remoteMap !== 'object') return localMap;
  const out = { ...(localMap || {}) };
  Object.entries(remoteMap).forEach(([d, rArr]) => {
    out[d] = mergeArrayLWW(out[d] || [], rArr, entityName, tombMap);
  });
  return out;
}

function mergeSetsMapLWW(localMap, remoteMap, entityName, tombMap) {
  if (!remoteMap || typeof remoteMap !== 'object') return localMap;
  const out = { ...(localMap || {}) };
  Object.entries(remoteMap).forEach(([d, rDay]) => {
    if (!rDay || typeof rDay !== 'object') return;
    const lDay = { ...(out[d] || {}) };
    Object.entries(rDay).forEach(([id, rEntry]) => {
      if (!rEntry) return;
      const tombTs = tombMap.get(`${entityName}:${id}`) || 0;
      const rTs = rEntry.updatedAt || 0;
      if (tombTs >= rTs) return;
      const lEntry = lDay[id];
      if (!lEntry || rTs > (lEntry.updatedAt || 0)) lDay[id] = rEntry;
    });
    out[d] = lDay;
  });
  return out;
}

export async function authSession(action, creds = {}, endpoint = '/api/auth/session') {
  try {
    const isCheck = action === 'check';
    const res = await fetch(endpoint, {
      method: isCheck ? 'GET' : 'POST',
      credentials: 'same-origin',
      headers: isCheck ? undefined : { 'Content-Type': 'application/json' },
      body: isCheck ? undefined : JSON.stringify({ action, localUserId: S.uid, ...creds })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok) {
      return { ok: false, offline: false, status: res.status, error: (data && data.error) || 'No se pudo autenticar.' };
    }
    if (data.authenticated && data.user) {
      S.uid = data.user.userId || S.uid;
      S.account = { email: data.user.email, userId: S.uid, connectedAt: Date.now() };
      S.sessionActive = true;
      persistLocal();
    } else if (action === 'logout' || (isCheck && data.authenticated === false)) {
      S.account = null;
      persistLocal();
    }
    return { ok: true, authenticated: !!data.authenticated, user: data.user || null };
  } catch (err) {
    return { ok: false, offline: true, error: err && err.message ? err.message : 'Sin conexión' };
  }
}

export async function syncState(optsOrEndpoint = '/api/sync', maybeOpts = {}) {
  let endpoint = '/api/sync';
  let opts = {};
  if (typeof optsOrEndpoint === 'string') {
    endpoint = optsOrEndpoint;
    opts = maybeOpts || {};
  } else if (optsOrEndpoint && typeof optsOrEndpoint === 'object') {
    opts = optsOrEndpoint;
    if (typeof opts.endpoint === 'string') endpoint = opts.endpoint;
  }

  if (isSyncing) {
    syncPendingAgain = true;
    const pending = (S.syncQueue || []).filter(q => q.status === 'pending').length;
    return { ok: false, queued: true, pending };
  }

  isSyncing = true;
  notifySyncStatus();

  const payload = buildD1Payload();
  const sentOpIds = new Set(payload.queue.map(q => q.opId));
  let result;
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      ...(opts.keepalive ? { keepalive: true } : {})
    });
    if (!res.ok) {
      result = { ok: false, offline: false, status: res.status, pending: payload.queue.length };
      return result;
    }
    const remote = await res.json();
    if (!remote || typeof remote !== 'object' || remote.ok === false) {
      result = { ok: false, offline: false, status: res.status, pending: payload.queue.length };
      return result;
    }

    const src = remote.changes && typeof remote.changes === 'object' ? remote.changes : remote;

    const tombMap = new Map();
    (S.tombstones || []).forEach(t => tombMap.set(`${t.entity}:${t.refId || t.id}`, t.deletedAt || 0));
    if (Array.isArray(src.tombstones)) {
      src.tombstones.forEach(t => {
        if (!t || !t.entity || (!t.refId && !t.id)) return;
        const ref = String(t.refId || t.id);
        const k = `${t.entity}:${ref}`;
        const prev = tombMap.get(k) || 0;
        if ((t.deletedAt || 0) > prev) {
          tombMap.set(k, t.deletedAt);
          recordTombstone(t.entity, ref, t.id || ref);
        }
      });
    }

    if (src.user && (src.user.updatedAt || 0) > (S.updatedAt || 0)) {
      if (src.user.name != null) S.user = src.user.name;
      if (src.user.sex) S.sex = src.user.sex;
      if (src.user.age != null) S.age = src.user.age;
      if (src.user.height !== undefined) S.h = src.user.height;
      if (src.user.goal != null) S.goal = src.user.goal;
      if (src.user.macros) S.macros = src.user.macros;
      if (src.user.plan !== undefined) S.plan = src.user.plan;
      if (src.user.metaName != null) S.meta.n = src.user.metaName;
      S.updatedAt = src.user.updatedAt;
    }

    S.r = mergeArrayLWW(S.r, src.routines, 'routine', tombMap);
    S.n = mergeArrayLWW(S.n, src.notes, 'note', tombMap);
    S.cx = mergeArrayLWW(S.cx, src.customExercises, 'custom_exercise', tombMap);
    S.customPlans = mergeArrayLWW(S.customPlans, src.customPlans, 'custom_plan', tombMap);
    if (S.meta) S.meta.o = mergeArrayLWW(S.meta.o, src.goals, 'goal_item', tombMap);
    if (src.body) {
      S.w = mergeArrayLWW(S.w, src.body.w, 'weight', tombMap);
      S.m = mergeArrayLWW(S.m, src.body.m, 'measure', tombMap);
    }
    S.meals = mergeDateArrayMapLWW(S.meals, src.meals, 'meal', tombMap);
    S.sets = mergeSetsMapLWW(S.sets, src.sets, 'workout_set', tombMap);

    if (src.partner && (src.partner.updatedAt || 0) > (S.partner.updatedAt || 0)) {
      const linkTomb = tombMap.get(`partner_link:${src.partner.link && src.partner.link.id}`) || 0;
      if (src.partner.link && (src.partner.link.updatedAt || 0) > linkTomb) {
        S.partner.link = src.partner.link;
        S.partner.sharedRid = src.partner.sharedRid;
      } else if (!src.partner.link) {
        S.partner.link = null;
        S.partner.sharedRid = null;
      }
      if (src.partner.wod) S.partner.wod = src.partner.wod;
      if (Array.isArray(src.partner.badges)) S.partner.badges = src.partner.badges;
      S.partner.bSets = mergeSetsMapLWW(S.partner.bSets, src.partner.bSets, 'partner_set', tombMap);
      S.partner.updatedAt = src.partner.updatedAt;
    }

    const ackIds = Array.isArray(remote.syncedOpIds)
      ? remote.syncedOpIds
      : (Array.isArray(remote.ackedOpIds) ? remote.ackedOpIds : null);
    const ackSet = ackIds ? new Set(ackIds) : sentOpIds;
    let syncedCount = 0;
    S.syncQueue = (S.syncQueue || []).map(q => {
      if (q.status === 'pending' && ackSet.has(q.opId)) {
        syncedCount++;
        return { ...q, status: 'synced', syncedAt: Date.now() };
      }
      return q;
    });
    S.lastSyncAt = remote.serverTime || Date.now();
    normalizeState(S);
    persistLocal();
    const remainingPending = (S.syncQueue || []).filter(q => q.status === 'pending').length;
    result = { ok: true, lastSyncAt: S.lastSyncAt, syncedCount, pending: remainingPending };
    return result;
  } catch (err) {
    const pending = (S.syncQueue || []).filter(q => q.status === 'pending').length;
    result = { ok: false, offline: true, pending, error: err && err.message ? err.message : 'offline' };
    return result;
  } finally {
    isSyncing = false;
    notifySyncStatus(result);
    if (syncPendingAgain) {
      syncPendingAgain = false;
      if (S.account && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        queueMicrotask(() => { syncState(endpoint).catch(() => {}); });
      }
    }
  }
}

export const uLbl = () => (S.cfg && S.cfg.unit) === 'lb' ? 'lb' : 'kg';
export const toU = kg => {
  const v = parseFloat(kg);
  if (isNaN(v)) return '';
  return (S.cfg && S.cfg.unit) === 'lb' ? Math.round(v * 2.20462 * 10) / 10 : Math.round(v * 10) / 10;
};
export const fromU = val => {
  const v = parseFloat(val);
  if (isNaN(v)) return '';
  return (S.cfg && S.cfg.unit) === 'lb' ? Math.round((v / 2.20462) * 100) / 100 : v;
};

export const nav = { tab: 'hoy' };
export const draft = { editId: null, name: '', days: [], months: 1, ex: [] };
export const ui = {
  ringIdx: {},
  turn: 'A',
  onboarding: false,
  obStep: 'per',
  nutTour: false,
  hmDomain: 'ex',
  hmMode: 'sets',
  hmDay: null,
  mmDays: 7,
  mmSel: null,
  mmAll: false,
  timerEnd: 0,
  timerSec: 90,
  exFilter: 'all',
  exOpen: false
};

export const routinesOn = k => {
  const list = (S.r || []).filter(r => isAlive(r) && r.days.includes(wd(fromKey(k))) && k >= r.start && k <= r.until);
  if (S.partner && S.partner.link && S.partner.sharedRid) {
    list.sort((a, b) => (String(b.id) === String(S.partner.sharedRid) ? 1 : 0) - (String(a.id) === String(S.partner.sharedRid) ? 1 : 0));
  }
  return list;
};

export const eatenOf = k => (S.meals[k] || []).filter(m => isAlive(m) && m.ok).reduce((a, m) => a + m.k, 0);

export const calcNeeds = () => {
  const aliveW = (S.w || []).filter(isAlive);
  const w = aliveW[aliveW.length - 1];
  if (!S.h || !w) return null;
  const isF = S.sex === 'f', age = +S.age || 30;
  // Mifflin-St Jeor diferencial hombre (+5) vs mujer (-161)
  const bmr = Math.round(10 * w.v + 6.25 * S.h - 5 * age + (isF ? -161 : 5));
  const tdee = Math.round(bmr * 1.55); // actividad moderada gimnasio
  const protPerKg = isF ? 1.8 : 2.1;
  const fatPerKg = isF ? 0.95 : 0.8;
  const p = Math.round(w.v * protPerKg);
  const g = Math.round(w.v * fatPerKg);
  const c = Math.max(40, Math.round((tdee - p * 4 - g * 9) / 4));
  return { bmr, tdee, def: Math.max(1200, tdee - 400), vol: tdee + 300, p, c, g, isF };
};

export const imc = () => {
  const aliveW = (S.w || []).filter(isAlive);
  const w = aliveW[aliveW.length - 1];
  if (!S.h || !w) return null;
  const v = w.v / ((S.h / 100) ** 2), isF = S.sex === 'f';
  const cat = v < 18.5 ? 'Bajo peso' : v < (isF ? 24.5 : 25) ? 'Peso normal' : v < 30 ? 'Sobrepeso' : 'Obesidad';
  const aliveM = (S.m || []).filter(isAlive);
  const m = aliveM[aliveM.length - 1];
  let bf = null;
  if (m && +m.ci > 0 && S.h > 0) {
    // Estimación grasa corporal diferencial (cintura/cadera/altura)
    const ci = +m.ci, ca = +m.ca || ci * 1.15, neck = isF ? 33 : 38;
    if (isF && ci + ca - neck > 0) {
      bf = (163.205 * Math.log10(ci + ca - neck) - 97.684 * Math.log10(S.h) - 78.387).toFixed(1);
    } else if (!isF && ci - neck > 0) {
      bf = (86.010 * Math.log10(ci - neck) - 70.041 * Math.log10(S.h) + 36.76).toFixed(1);
    }
  }
  return [v.toFixed(1), cat, bf];
};

export const pr = o => Math.max(0, Math.min(1, (o.c - o.a) / ((o.m - o.a) || 1)));
export const mp = () => {
  const aliveO = (S.meta && S.meta.o || []).filter(isAlive);
  return aliveO.length ? Math.round(aliveO.reduce((a, o) => a + pr(o), 0) / aliveO.length * 100) : 0;
};
