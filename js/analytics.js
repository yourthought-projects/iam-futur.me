import { S, key, today, nz, isAlive } from './state.js';
import { MUSCLES, getExMeta } from './catalog.js';

export const PT_BADGES = [
  { code: 'DUO_1', icon: '🤝', name: 'Dúo Dinámico', desc: '1ª sesión completada juntos' },
  { code: 'PACTO_4', icon: '🔥', name: 'Pacto Constante', desc: '4+ sesiones en equipo' },
  { code: 'TON_10K', icon: '🏋️', name: '10 Toneladas', desc: '10,000 kg de volumen combinado' },
  { code: 'SYNC_100', icon: '⚡', name: 'Sincronía Total', desc: 'Ambos cierran al 100% una sesión' }
];

export function evalPartnerStats() {
  if (!S.partner || !S.partner.link) return { sessions: 0, teamKg: 0, syncCount: 0 };
  const unlocked = new Set((S.partner.badges || []).map(b => b.code));
  const unlock = code => { if (!unlocked.has(code)) { S.partner.badges.push({ code, d: today() }); unlocked.add(code); } };
  let sessions = 0, teamKg = 0, syncCount = 0;
  const dates = new Set([...Object.keys(S.sets || {}), ...Object.keys(S.partner.bSets || {})]);
  dates.forEach(d => {
    const aDay = S.sets[d] || {}, bDay = S.partner.bSets[d] || {};
    let aOk = 0, aTot = 0, bOk = 0, bTot = 0;
    Object.values(aDay).forEach(e => {
      if (!isAlive(e)) return;
      (e.done || []).forEach((ok, i) => {
        aTot++;
        if (ok) { aOk++; teamKg += (parseFloat((e.v || [])[i]) || 0) * (parseInt((e.reps || [])[i]) || 1); }
      });
    });
    Object.values(bDay).forEach(e => {
      if (!isAlive(e)) return;
      (e.done || []).forEach((ok, i) => {
        bTot++;
        if (ok) { bOk++; teamKg += (parseFloat((e.v || [])[i]) || 0) * (parseInt((e.reps || [])[i]) || 1); }
      });
    });
    if (aOk > 0 && bOk > 0) {
      sessions++;
      if (aOk === aTot && bOk === bTot && aTot > 0) syncCount++;
    }
  });
  if (sessions >= 1) unlock('DUO_1');
  if (sessions >= 4) unlock('PACTO_4');
  if (teamKg >= 10000) unlock('TON_10K');
  if (syncCount >= 1) unlock('SYNC_100');
  return { sessions, teamKg: Math.round(teamKg), syncCount };
}

export function getSetState(k, r, ix, sourceSets = S.sets, isPartner = false) {
  const id = r.id + '|' + ix, ex = r.ex[ix], sCount = Math.max(1, +ex.s || 3);
  const saved = (sourceSets[k] || {})[id];
  const wasLegacyDone = !isPartner && !!((S.done[k] || {})[id]);
  const defKg = ex.kg !== '' && ex.kg != null ? String(ex.kg) : '';
  const defReps = ex.r !== '' && ex.r != null ? String(ex.r) : '10';
  const done = saved && Array.isArray(saved.done) ? [...saved.done] : Array(sCount).fill(wasLegacyDone);
  const v = saved && Array.isArray(saved.v) ? [...saved.v] : Array(sCount).fill(defKg);
  const reps = saved && Array.isArray(saved.reps) ? [...saved.reps] : Array(sCount).fill(defReps);
  while (done.length < sCount) done.push(false);
  while (v.length < sCount) v.push(defKg);
  while (reps.length < sCount) reps.push(defReps);
  return { id, ex, sCount, done: done.slice(0, sCount), v: v.slice(0, sCount), reps: reps.slice(0, sCount) };
}

export function getPRMap(sourceSets = S.sets, includeLegacy = true) {
  const map = {};
  const consider = (name, kgVal, repsVal, dateStr) => {
    const kg = parseFloat(kgVal) || 0, reps = parseInt(repsVal) || 1;
    if (kg <= 0) return;
    const k = nz(name);
    const e1rm = Math.round(kg * (1 + reps / 30));
    if (!map[k] || kg > map[k].kg || (kg === map[k].kg && reps > map[k].reps)) {
      map[k] = { name, kg, reps, e1rm, date: dateStr };
    }
  };
  Object.entries(sourceSets || {}).forEach(([d, dayObj]) => {
    Object.values(dayObj).forEach(entry => {
      if (!isAlive(entry) || !entry.n) return;
      const vs = entry.v || [], rs = entry.reps || [], dn = entry.done;
      vs.forEach((kg, idx) => { if (!dn || dn[idx]) consider(entry.n, kg, rs[idx] || 10, d); });
    });
  });
  if (includeLegacy) Object.entries(S.done).forEach(([d, dayDone]) => {
    Object.entries(dayDone).forEach(([id, ok]) => {
      if (!ok) return;
      const [rid, ix] = id.split('|'), r = S.r.find(x => isAlive(x) && String(x.id) == rid);
      if (r && r.ex[+ix] && r.ex[+ix].kg) consider(r.ex[+ix].n, r.ex[+ix].kg, r.ex[+ix].r || 10, d);
    });
  });
  return map;
}

export function getDailyStats() {
  const stats = {};
  const ensure = d => stats[d] = stats[d] || { sets: 0, vol: 0, exCount: 0 };
  const countedIds = new Set();

  Object.entries(S.sets).forEach(([d, dayObj]) => {
    Object.entries(dayObj).forEach(([id, entry]) => {
      if (!isAlive(entry)) return;
      const dn = Array.isArray(entry.done) ? entry.done : [];
      const vs = entry.v || [], rs = entry.reps || [];
      let completed = 0, vol = 0;
      dn.forEach((ok, i) => {
        if (ok) { completed++; vol += (parseFloat(vs[i]) || 0) * (parseInt(rs[i]) || 1); }
      });
      if (completed > 0) {
        const st = ensure(d); st.sets += completed; st.vol += Math.round(vol); st.exCount += 1;
        countedIds.add(d + '|' + id);
      }
    });
  });

  Object.entries(S.done).forEach(([d, dayDone]) => {
    Object.entries(dayDone).forEach(([id, ok]) => {
      if (!ok || countedIds.has(d + '|' + id)) return;
      const [rid, ix] = id.split('|'), r = S.r.find(x => isAlive(x) && String(x.id) == rid);
      const ex = r && r.ex[+ix];
      const s = ex ? (+ex.s || 3) : 3, rp = ex ? (+ex.r || 10) : 10, kg = ex ? (parseFloat(ex.kg) || 0) : 0;
      const st = ensure(d); st.sets += s; st.vol += Math.round(s * rp * kg); st.exCount += 1;
    });
  });
  return stats;
}

export function getNutritionStats() {
  const stats = {};
  Object.entries(S.meals).forEach(([d, rawList]) => {
    if (!Array.isArray(rawList)) return;
    const list = rawList.filter(isAlive);
    if (!list.length) return;
    const totalItems = list.length;
    const doneItems = list.filter(m => m.ok).length;
    const kc = list.filter(m => m.ok).reduce((a, m) => a + (+m.k || 0), 0);
    // Si tiene lista planeada, mide % de comidas cumplidas; si todo es libre, mide % contra meta calórica
    const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : Math.min(100, Math.round((kc / S.goal) * 100));
    stats[d] = { pct, kc, doneItems, totalItems };
  });
  return stats;
}

export function getMuscleLoad(daysLimit) {
  const load = {}; Object.keys(MUSCLES).forEach(m => load[m] = { sets: 0, vol: 0, planned: 0 });
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - (daysLimit || 3650));
  const cutKey = key(cutoff);
  const countedIds = new Set();

  const apply = (exName, completedSets, vol) => {
    const meta = getExMeta(exName);
    (meta.m1 || []).forEach(m => { if (load[m]) { load[m].sets += completedSets; load[m].vol += vol; } });
    (meta.m2 || []).forEach(m => { if (load[m]) { load[m].sets += completedSets * 0.5; load[m].vol += Math.round(vol * 0.5); } });
  };

  Object.entries(S.sets).forEach(([d, dayObj]) => {
    if (daysLimit && d < cutKey) return;
    Object.entries(dayObj).forEach(([id, entry]) => {
      if (!isAlive(entry) || !entry.n) return;
      const dn = Array.isArray(entry.done) ? entry.done : [];
      const vs = entry.v || [], rs = entry.reps || [];
      let c = 0, vol = 0;
      dn.forEach((ok, i) => { if (ok) { c++; vol += (parseFloat(vs[i]) || 0) * (parseInt(rs[i]) || 1); } });
      if (c > 0) { apply(entry.n, c, vol); countedIds.add(d + '|' + id); }
    });
  });

  Object.entries(S.done).forEach(([d, dayDone]) => {
    if (daysLimit && d < cutKey) return;
    Object.entries(dayDone).forEach(([id, ok]) => {
      if (!ok || countedIds.has(d + '|' + id)) return;
      const [rid, ix] = id.split('|'), r = S.r.find(x => isAlive(x) && String(x.id) == rid);
      const ex = r && r.ex[+ix];
      if (ex) apply(ex.n, +ex.s || 3, (+ex.s || 3) * (+ex.r || 10) * (parseFloat(ex.kg) || 0));
    });
  });

  (S.r || []).filter(isAlive).forEach(r => {
    const freq = Math.max(1, r.days.length) * (daysLimit === 30 ? 4.3 : 1);
    r.ex.forEach(ex => {
      const meta = getExMeta(ex.n), s = (+ex.s || 3) * freq;
      (meta.m1 || []).forEach(m => { if (load[m]) load[m].planned += s; });
      (meta.m2 || []).forEach(m => { if (load[m]) load[m].planned += s * 0.5; });
    });
  });

  return load;
}
