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

const DEFAULT_PARTNER = () => ({ link: null, sharedRid: null, bSets: {}, badges: [], wod: { title: 'Reto 100 Reps en Equipo', target: 100, a: 0, b: 0 } });

let loaded = null;
try { loaded = JSON.parse(localStorage.getItem('ifm')); } catch (e) {}

export const S = Object.assign({
  v: '3.0',
  uid: uid(),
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
  syncQueue: [],
  plan: null,
  h: null,
  meta: { n: '', o: [] }
}, loaded || {});

if (!S.uid) S.uid = uid();
if (!S.partner) S.partner = DEFAULT_PARTNER();
if (!S.syncQueue) S.syncQueue = [];

export const applyTheme = () => {
  const t = (S.cfg && S.cfg.theme) || 'auto';
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
};
applyTheme();

/** Builds sync payload for Cloudflare D1 excluding Base64 progress photos. */
export const buildD1Payload = () => ({
  v: S.v,
  user: { id: S.uid, name: S.user, sex: S.sex, age: S.age, height: S.h, goal: S.goal, macros: S.macros, updatedAt: Date.now() },
  routines: S.r,
  sets: S.sets,
  meals: S.meals,
  body: { w: S.w, m: S.m },
  partner: { link: S.partner.link, sharedRid: S.partner.sharedRid, bSets: S.partner.bSets, badges: S.partner.badges, wod: S.partner.wod },
  queue: S.syncQueue
});

export const save = (entity = 'state', refId = 'global') => {
  try {
    S.syncQueue.push({ entity, refId, ts: Date.now() });
    if (S.syncQueue.length > 120) S.syncQueue = S.syncQueue.slice(-120);
    localStorage.setItem('ifm', JSON.stringify(S));
  } catch (e) {}
};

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
export const draft = { name: '', days: [], months: 1, ex: [] };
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
  const list = S.r.filter(r => r.days.includes(wd(fromKey(k))) && k >= r.start && k <= r.until);
  if (S.partner && S.partner.link && S.partner.sharedRid) {
    list.sort((a, b) => (String(b.id) === String(S.partner.sharedRid) ? 1 : 0) - (String(a.id) === String(S.partner.sharedRid) ? 1 : 0));
  }
  return list;
};

export const eatenOf = k => (S.meals[k] || []).filter(m => m.ok).reduce((a, m) => a + m.k, 0);

export const calcNeeds = () => {
  const w = S.w[S.w.length - 1];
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
  const w = S.w[S.w.length - 1];
  if (!S.h || !w) return null;
  const v = w.v / ((S.h / 100) ** 2), isF = S.sex === 'f';
  const cat = v < 18.5 ? 'Bajo peso' : v < (isF ? 24.5 : 25) ? 'Peso normal' : v < 30 ? 'Sobrepeso' : 'Obesidad';
  const m = S.m[S.m.length - 1];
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
export const mp = () => S.meta.o.length ? Math.round(S.meta.o.reduce((a, o) => a + pr(o), 0) / S.meta.o.length * 100) : 0;

