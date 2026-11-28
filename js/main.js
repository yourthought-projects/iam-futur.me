import {
  $, esc, uid, key, wd, today, S, applyTheme, save, fromU, uLbl, toU, nav, draft, ui, eatenOf
} from './state.js';
import { getSetState } from './analytics.js';
import {
  openM, openSheet, closeModals, syncModalLock, openRecipesSheet, openSettingsSheet,
  openTemplatesSheet, openDayModal, openAIRoutineSheet, openAINutritionSheet,
  buildRoutineAIPrompt, buildNutritionAIPrompt, draftSmartRoutineFromAnswers,
  generateSmartMealPlanFromAnswers, ROUTINE_TPL, PL, dayMenu, est, compressPhoto,
  renderExDropdown, updateExPRHint, render
} from './views.js';

let timerIv = null;

function startTimer(sec) {
  ui.timerEnd = Date.now() + sec * 1000;
  if (timerIv) clearInterval(timerIv);
  timerIv = setInterval(() => {
    if (Date.now() >= ui.timerEnd) { ui.timerEnd = 0; clearInterval(timerIv); timerIv = null; }
    if (nav.tab === 'hoy') render();
  }, 1000);
}

function sync() {
  const rn = $('#rn');
  if (rn) { draft.name = rn.value; draft.months = +$('#rm').value; }
}

document.addEventListener('input', e => {
  if (e.target.id === 'exn') { ui.exOpen = true; updateExPRHint(); renderExDropdown(); }
});

document.addEventListener('focusin', e => {
  if (e.target.id === 'exn') { ui.exOpen = true; renderExDropdown(); }
});

document.addEventListener('click', e => {
  if (ui.exOpen && !e.target.closest('#ex-picker-box') && !e.target.closest('[data-a="ex-mf"]')) {
    ui.exOpen = false;
    renderExDropdown();
  }
  const b = e.target.closest('[data-a]');
  if (!b || b.type == 'checkbox') return;
  sync();
  const a = b.dataset.a, k = today(), i = +b.dataset.i;

  if (a == 'close') { if (b.classList.contains('ov') && e.target !== b) return; $('.ov').remove(); return; }
  else if (a == 'view' || a == 'viewf') { const n = a == 'view' ? b.dataset.n : $('#exn').value.trim(); if (n) { if ($('.ov')) $('.ov').remove(); openM(n); } return; }
  else if (a == 'tab') { if ($('.ov')) $('.ov').remove(); nav.tab = b.dataset.t; }
  else if (a == 'finish-ob') { ui.obStep = 'ej'; nav.tab = 'ej'; }
  else if (a == 'stay-ej') { ui.onboarding = false; nav.tab = 'ej'; }
  else if (a == 'finish-all-ob') { ui.obStep = 'hoy'; nav.tab = 'hoy'; }
  else if (a == 'go-nut-tour') { ui.onboarding = false; ui.nutTour = true; nav.tab = 'nut'; }
  else if (a == 'stay-nut') { ui.nutTour = false; ui.onboarding = false; nav.tab = 'nut'; }
  else if (a == 'go-his-tour') { ui.nutTour = false; ui.onboarding = false; nav.tab = 'his'; }
  else if (a == 'sel-ring') { ui.ringIdx[b.dataset.r] = i; }
  else if (a == 'pt-turn') { ui.turn = b.dataset.t; }
  else if (a == 'pt-share') { S.partner.sharedRid = b.dataset.id; save('partner_routine', b.dataset.id); }
  else if (a == 'pt-unlink') { S.partner.link = null; S.partner.sharedRid = null; ui.turn = 'A'; save('partner_link', 'unlink'); }
  else if (a == 'wod-add') {
    if (!S.partner.wod) S.partner.wod = { title: 'Reto 100 Reps en Equipo', target: 100, a: 0, b: 0 };
    if (b.dataset.w === 'a') S.partner.wod.a = (S.partner.wod.a || 0) + 10;
    else S.partner.wod.b = (S.partner.wod.b || 0) + 10;
    save('partner_wod', 'add');
  }
  else if (a == 'wod-rst') { S.partner.wod = { title: 'Reto 100 Reps en Equipo', target: 100, a: 0, b: 0 }; save('partner_wod', 'rst'); }
  else if (a == 'view-d1') {
    openSheet(`<h2>Esquema SQL Cloudflare D1</h2>
      <p class="mut" style="margin-top:0">ID de dispositivo/usuario: <b>${esc(S.uid)}</b> · Pendientes de sync: <b>${(S.syncQueue || []).length}</b></p>
      <pre style="background:var(--bg);border:1px solid var(--ln);border-radius:12px;padding:10px;font-size:11px;overflow-x:auto">CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, sex TEXT, age INT, height REAL, goal INT, macros_json TEXT, updated_at INT);
CREATE TABLE routines (id TEXT PRIMARY KEY, user_id TEXT, name TEXT, days_json TEXT, start_date TEXT, until_date TEXT, ex_json TEXT, updated_at INT);
CREATE TABLE workout_sets (id TEXT PRIMARY KEY, user_id TEXT, date TEXT, routine_id TEXT, ex_idx INT, ex_name TEXT, sets_json TEXT, updated_at INT);
CREATE TABLE partner_links (id TEXT PRIMARY KEY, user_a_id TEXT, user_b_id TEXT, partner_name TEXT, partner_sex TEXT, invite_code TEXT UNIQUE, cycle_months INT, shared_rid TEXT, updated_at INT);
CREATE TABLE partner_sessions (id TEXT PRIMARY KEY, link_id TEXT, date TEXT, b_sets_json TEXT, wod_json TEXT, updated_at INT);</pre>
      <button type="button" class="btn g" style="width:100%;margin-top:10px" data-a="close">Cerrar</button>`, 'Esquema SQL Cloudflare D1');
    return;
  }
  else if (a == 't-adj') { const s = +b.dataset.s; if (s === 0) { ui.timerEnd = 0; } else { ui.timerEnd = Math.max(Date.now(), ui.timerEnd) + s * 1000; } }
  else if (a == 'hm-dom') { ui.hmDomain = b.dataset.v; }
  else if (a == 'hm-mode') { ui.hmMode = b.dataset.m; }
  else if (a == 'hm-day') { ui.hmDay = b.dataset.d; openDayModal(b.dataset.d); return; }
  else if (a == 'mm-range') { ui.mmDays = +b.dataset.d; }
  else if (a == 'mm-part') { ui.mmSel = b.dataset.m; }
  else if (a == 'mm-more') { ui.mmAll = !ui.mmAll; }
  else if (a == 'ex-mf') { ui.exFilter = b.dataset.m; ui.exOpen = true; render(); return; }
  else if (a == 'toggle-exdd') { ui.exOpen = !ui.exOpen; renderExDropdown(); return; }
  else if (a == 'use-pr') { $('#exkg').value = b.dataset.kg; return; }
  else if (a == 'pick-ex') { $('#exn').value = b.dataset.n; if (b.dataset.kg) $('#exkg').value = b.dataset.kg; ui.exOpen = false; updateExPRHint(); renderExDropdown(); return; }
  else if (a == 'delc') S.cx.splice(i, 1);
  else if (a == 'delob') S.meta.o = S.meta.o.filter(x => x.id != b.dataset.id);
  else if (a == 'open-recipes') { openRecipesSheet(); return; }
  else if (a == 'open-ai-rut') { openAIRoutineSheet(); return; }
  else if (a == 'open-ai-nut') { openAINutritionSheet(); return; }
  else if (a == 'prev-ai-rut') {
    const f = document.querySelector('form[data-f="ai-rut"]'); if (!f) return;
    const q = Object.fromEntries(new FormData(f));
    const pTxt = buildRoutineAIPrompt(q);
    $('#ai-rut-preview').innerHTML = `<div class="prompt-box">${esc(pTxt)}</div>`;
    return;
  }
  else if (a == 'prev-ai-nut') {
    const f = document.querySelector('form[data-f="ai-nut"]'); if (!f) return;
    const q = Object.fromEntries(new FormData(f));
    const pTxt = buildNutritionAIPrompt(q);
    $('#ai-nut-preview').innerHTML = `<div class="prompt-box">${esc(pTxt)}</div>`;
    return;
  }
  else if (a == 'open-tpl') { openTemplatesSheet(); return; }
  else if (a == 'pick-plan' || a == 'plan') {
    const pid = b.dataset.t; S.plan = pid;
    if (PL[pid]) { S.goal = PL[pid][1]; S.macros = { ...PL[pid][2] }; }
    else { const cp = (S.customPlans || []).find(x => x.id === pid); if (cp) { S.goal = cp.meals.reduce((s, m) => s + m.k, 0) || 2200; S.macros = { ...cp.macros }; } }
    if ($('.ov')) $('.ov').remove();
  }
  else if (a == 'del-cplan') { S.customPlans.splice(i, 1); save(); openRecipesSheet(); return; }
  else if (a == 'apply-tpl') {
    const tpl = ROUTINE_TPL.find(x => x.id === b.dataset.id);
    if (tpl) {
      const s = new Date(), u = new Date(s); u.setMonth(u.getMonth() + 1);
      tpl.sessions.forEach(ses => {
        S.r.push({ id: uid(), name: ses.name, days: [...ses.days], start: key(s), until: key(u), ex: ses.ex.map(e => ({ ...e, w: true })), updatedAt: Date.now() });
      });
    }
    if ($('.ov')) $('.ov').remove();
  }
  else if (a == 'usep') { S.meals[k] = [...(S.meals[k] || []).filter(m => m.ok), ...dayMenu(S.plan, wd(new Date())).map(x => ({ ...x, ok: false }))]; }
  else if (a == 'day') draft.days = draft.days.includes(i) ? draft.days.filter(x => x != i) : [...draft.days, i];
  else if (a == 'rmex') draft.ex.splice(i, 1);
  else if (a == 'delr') S.r = S.r.filter(r => r.id != b.dataset.id);
  else if (a == 'delm') S.meals[k].splice(i, 1);
  else if (a == 'deln') S.n.splice(i, 1);
  else if (a == 'out') S.user = null;
  else if (a == 'set-sex') { S.sex = b.dataset.v; }
  else if (a == 'apply-calc') {
    const n = calcNeedsCompat();
    if (n) { S.goal = +b.dataset.k; S.macros = { p: n.p, c: n.c, g: n.g }; nav.tab = 'nut'; }
  }
  else if (a == 'open-settings') { openSettingsSheet(); return; }
  else if (a == 'cfg-theme') { S.cfg = S.cfg || {}; S.cfg.theme = b.dataset.v; applyTheme(); save(); openSettingsSheet(); return; }
  else if (a == 'cfg-unit') { S.cfg = S.cfg || {}; S.cfg.unit = b.dataset.v; save(); openSettingsSheet(); render(); return; }
  else if (a == 'export-json') {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), aEl = document.createElement('a');
    aEl.href = url; aEl.download = 'iam-futur-respaldo-' + today() + '.json'; aEl.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); return;
  }
  else if (a == 'del-photo') { S.photos.splice(i, 1); }
  else if (a == 'view-photo') {
    const ph = S.photos[i];
    if (ph) openSheet(`<h2>Progreso · ${ph.d}</h2>${ph.w ? `<p class="mut">Peso: ${toU(ph.w)} ${uLbl()}</p>` : ''}<img src="${ph.src}" alt="Foto progreso" style="width:100%;max-height:62vh;object-fit:contain;border-radius:14px"><button type="button" class="btn g" style="width:100%;margin-top:12px" data-a="close">Cerrar</button>`, 'Foto de progreso');
    return;
  }
  else if (a == 'est') { const r = est($('#mn').value); if (r.k) { $('#mk').value = r.k; $('#mpr').value = r.p; $('#mcb').value = r.c; $('#mgr').value = r.g; } $('#mh').textContent = r.msg; return; }
  else if (a == 'saver') {
    if (!draft.name.trim() || !draft.days.length || !draft.ex.length) { $('#err').textContent = 'Falta el nombre, al menos un día y un ejercicio.'; return; }
    const s = new Date(), u = new Date(s); if (draft.months > 0) u.setMonth(u.getMonth() + draft.months); else u.setDate(u.getDate() + 6);
    S.r.push({ id: uid(), name: draft.name.trim(), days: [...draft.days].sort(), start: key(s), until: key(u), ex: draft.ex, updatedAt: Date.now() });
    Object.assign(draft, { name: '', days: [], months: 1, ex: [] });
  }
  else if (a == 'sug') {
    const L = [['Desayuno: 2 huevos, tostada y fruta', 380, 22, 28, 18], ['Colación: yogur con almendras', 190, 14, 12, 9], ['Comida: pollo, arroz y ensalada', 600, 45, 62, 15], ['Colación: batido de proteína y plátano', 225, 26, 27, 2], ['Cena: pescado con verduras y aguacate', 450, 35, 20, 24], ['Extra: avena con leche', 270, 13, 39, 8], ['Extra: tortillas con frijoles', 330, 14, 55, 4]];
    const keep = (S.meals[k] || []).filter(m => m.ok); let t = eatenOf(k); const add = [];
    for (const x of L) { if (t >= S.goal - 200) break; add.push({ n: x[0], k: x[1], pr: x[2], cb: x[3], gr: x[4], ok: false }); t += x[1]; }
    S.meals[k] = [...keep, ...add];
  }
  else return;
  save(); render();
});

import { calcNeeds as calcNeedsCompat } from './state.js';

document.addEventListener('change', e => {
  const t = e.target, k = today();
  if (t.dataset.a == 'ck-set' || t.dataset.a == 'sw') {
    const id = t.dataset.k, [rid, ix] = id.split('|'), r = S.r.find(x => String(x.id) == rid);
    if (!r) return;
    const isShared = S.partner && S.partner.link && String(r.id) === String(S.partner.sharedRid);
    const isTurnB = isShared && ui.turn === 'B';
    const targetSets = isTurnB ? S.partner.bSets : S.sets;
    const st = getSetState(k, r, +ix, targetSets, isTurnB), j = +t.dataset.j;
    if (t.dataset.a == 'ck-set') {
      st.done[j] = t.checked;
      if (t.checked) {
        startTimer(ui.timerSec);
        if (isShared) ui.turn = ui.turn === 'A' ? 'B' : 'A';
      }
    } else {
      st[t.dataset.f][j] = t.value;
    }
    targetSets[k] = targetSets[k] || {};
    targetSets[k][id] = { n: st.ex.n, s: st.sCount, done: st.done, v: st.v, reps: st.reps, updatedAt: Date.now() };
    if (!isTurnB) {
      if (st.done.every(Boolean)) (S.done[k] = S.done[k] || {})[id] = true;
      else if (S.done[k]) delete S.done[k][id];
    }
    save(isTurnB ? 'partner_set' : 'workout_set', id);
    if (t.dataset.a == 'ck-set') render();
    return;
  }
  else if (t.dataset.a == 'mk') S.meals[k][+t.dataset.i].ok = t.checked;
  else if (t.dataset.a == 'oc') S.meta.o.find(x => x.id == t.dataset.id).c = +t.value;
  else if (t.dataset.a == 'import-json') {
    const fl = t.files[0]; if (!fl) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const parsed = JSON.parse(rd.result);
        if (parsed && typeof parsed === 'object') {
          Object.assign(S, parsed); applyTheme(); save();
          if ($('.ov')) $('.ov').remove();
          render();
        }
      } catch (err) { alert('Archivo JSON no válido.'); }
    };
    rd.readAsText(fl); return;
  }
  else return;
  save(); render();
});

document.addEventListener('submit', e => {
  e.preventDefault(); sync(); const f = e.target, d = Object.fromEntries(new FormData(f)), k = today(), t = f.dataset.f;
  if (t == 'login') {
    const isFirstLogin = !(S.consent && S.consent.accepted);
    S.user = d.u.trim() || 'atleta'; S.sex = d.sex || 'm'; S.age = +d.age || 30;
    if (!S.uid) S.uid = uid();
    if (isFirstLogin) {
      S.consent = { accepted: true, d: k, v: '3.0' };
      ui.onboarding = true;
      ui.obStep = 'per';
      nav.tab = 'per';
    } else {
      ui.onboarding = false;
      nav.tab = 'hoy';
    }
  }
  else if (t == 'ai-rut') {
    draftSmartRoutineFromAnswers(d);
    closeModals();
    save('ai_routine_draft', 'generated');
    render();
    return;
  }
  else if (t == 'ai-nut') {
    generateSmartMealPlanFromAnswers(d);
    closeModals();
    save('ai_nutrition_plan', S.plan);
    render();
    return;
  }
  else if (t == 'partner') {
    S.partner.link = { id: uid(), name: d.pname.trim() || 'Partner', sex: d.psex || 'f', months: +d.pmonths || 1, code: 'FUTUR-' + Math.random().toString(36).slice(2, 6).toUpperCase(), start: k, updatedAt: Date.now() };
    S.partner.sharedRid = d.prid || (S.r[0] ? S.r[0].id : null);
    save('partner_link', S.partner.link.id);
  }
  else if (t == 'profile') { S.age = +d.age || 30; S.h = +d.h || null; }
  else if (t == 'photo') {
    const fl = f.pic.files[0]; if (!fl) return;
    compressPhoto(fl, src => { const lw = S.w[S.w.length - 1]; S.photos.unshift({ d: k, src, w: lw ? lw.v : null }); save(); render(); });
    return;
  }
  else if (t == 'meal') (S.meals[k] = S.meals[k] || []).push({ id: uid(), n: d.n.trim(), p: d.p.trim(), k: +d.k || 0, pr: +d.pr || 0, cb: +d.cb || 0, gr: +d.gr || 0, ok: true, updatedAt: Date.now() });
  else if (t == 'goal') { S.goal = +d.g || 2200; S.macros = { p: +d.mp || 150, c: +d.mc || 220, g: +d.mg || 70 }; }
  else if (t == 'cplan') {
    const lines = d.items.split('\n').map(l => l.trim()).filter(Boolean);
    const meals = lines.map(l => { const pts = l.split('|').map(x => x.trim()); return { n: pts[0] || 'Comida', k: +pts[1] || 300, p: '', pr: +pts[2] || 0, cb: +pts[3] || 0, gr: +pts[4] || 0 }; });
    const id = uid();
    S.customPlans.push({ id, name: d.name.trim(), macros: { p: +d.p || 150, c: +d.c || 220, g: +d.g || 70 }, meals });
    S.plan = id; S.goal = meals.reduce((a, x) => a + x.k, 0) || 2200; S.macros = { p: +d.p || 150, c: +d.c || 220, g: +d.g || 70 };
    if ($('.ov')) $('.ov').remove();
  }
  else if (t == 'h') S.h = +d.h || null;
  else if (t == 'mn') S.meta.n = d.n.trim();
  else if (t == 'ob') S.meta.o.push({ id: uid(), t: d.t.trim(), a: +d.a, m: +d.m, c: +d.a, u: d.u.trim() });
  else if (t == 'ex') { draft.ex.push({ n: d.n.trim(), s: +d.s || 3, r: +d.r || 10, kg: d.kg || '', w: true }); ui.exOpen = false; }
  else if (t == 'cx') {
    const fl = f.img.files[0], add = u => { S.cx.push({ n: d.n.trim(), m1: d.m1 ? [d.m1] : [], m2: [], d: d.d.trim(), i: u || '' }); save(); render(); };
    if (fl) { if (fl.size > 400000) { $('#cxe').textContent = 'La imagen pesa más de 400 KB.'; return; } const rd = new FileReader(); rd.onload = () => add(rd.result); rd.readAsDataURL(fl); return; }
    add(); return;
  }
  else if (t == 'w') { const kgVal = fromU(+d.v); const i = S.w.findIndex(x => x.d == k), o = { id: uid(), d: k, v: kgVal, updatedAt: Date.now() }; if (i >= 0) S.w[i] = o; else S.w.push(o); }
  else if (t == 'm') S.m.push({ id: uid(), d: k, pe: d.pe || '–', ci: d.ci || '–', ca: d.ca || '–', br: d.br || '–', updatedAt: Date.now() });
  else if (t == 'n') S.n.unshift({ d: k, t: d.t.trim() });
  save(); render();
});

const modalObs = new MutationObserver(syncModalLock);
modalObs.observe(document.body, { childList: true });

let _touchStartY = 0;
document.addEventListener('touchstart', e => {
  if (e.touches.length) _touchStartY = e.touches[0].clientY;
}, { passive: true });

document.addEventListener('touchmove', e => {
  const ov = e.target.closest('.ov');
  if (!ov) return;
  const md = e.target.closest('.md');
  if (!md) { e.preventDefault(); return; }
  const dy = e.touches[0].clientY - _touchStartY;
  const atTop = md.scrollTop <= 0;
  const atBottom = md.scrollTop + md.clientHeight >= md.scrollHeight - 1;
  if ((atTop && dy > 0) || (atBottom && dy < 0) || md.scrollHeight <= md.clientHeight) {
    e.preventDefault();
  }
}, { passive: false });

document.addEventListener('keydown', e => { if (e.key == 'Escape' && $('.ov')) closeModals(); });

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

render();

