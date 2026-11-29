import {
  $, esc, uid, key, fromKey, wd, today, S, isAlive, normalizeState, applyTheme, save, persistLocal,
  recordTombstone, buildD1Payload, syncState, scheduleAutoSync, onSyncStatus, authSession,
  fromU, uLbl, toU, nav, draft, ui, eatenOf, calcNeeds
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
let partnerPollIv = null;
let lastPartnerDoneCount = 0;

function countPartnerDoneToday() {
  const bDay = (S.partner && S.partner.bSets && S.partner.bSets[today()]) || {};
  return Object.values(bDay).reduce((sum, entry) => {
    if (!entry || !Array.isArray(entry.done)) return sum;
    return sum + entry.done.filter(Boolean).length;
  }, 0);
}

function stopPartnerPolling() {
  if (partnerPollIv) {
    clearInterval(partnerPollIv);
    partnerPollIv = null;
  }
}

function unlockYourTurn() {
  stopPartnerPolling();
  ui.turn = 'A';
  ui.turnBannerUntil = Date.now() + 4500;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(120);
  }
  render();
  setTimeout(() => {
    if (ui.turnBannerUntil && Date.now() >= ui.turnBannerUntil) {
      ui.turnBannerUntil = 0;
      if (nav.tab === 'hoy') render();
    }
  }, 4600);
}

function syncPartnerPolling() {
  const shouldPoll = nav.tab === 'hoy' && !!(S.partner && S.partner.link) && ui.turn === 'B';
  if (!shouldPoll) {
    stopPartnerPolling();
    return;
  }
  if (partnerPollIv) return;
  lastPartnerDoneCount = countPartnerDoneToday();
  partnerPollIv = setInterval(async () => {
    if (nav.tab !== 'hoy' || !(S.partner && S.partner.link) || ui.turn !== 'B') {
      stopPartnerPolling();
      return;
    }
    if (document.visibilityState !== 'visible') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (!S.account) return;
    const res = await syncState().catch(() => ({ ok: false }));
    if (res && res.ok) {
      const nowDone = countPartnerDoneToday();
      if (nowDone > lastPartnerDoneCount) {
        lastPartnerDoneCount = nowDone;
        unlockYourTurn();
      }
    }
  }, 6000);
}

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

function deleteById(arr, id) {
  const sid = String(id);
  const idx = Array.isArray(arr) ? arr.findIndex(x => x && String(x.id) === sid) : -1;
  if (idx >= 0) {
    const [removed] = arr.splice(idx, 1);
    return removed;
  }
  return null;
}

document.addEventListener('input', e => {
  if (e.target.id === 'exn') { ui.exOpen = true; updateExPRHint(); renderExDropdown(); }
  else if (e.target.dataset && e.target.dataset.a === 'dex') {
    const idx = +e.target.dataset.i, field = e.target.dataset.f;
    if (draft.ex[idx]) {
      draft.ex[idx][field] = field === 'kg' ? e.target.value : (parseInt(e.target.value, 10) || '');
    }
  }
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
  const a = b.dataset.a, k = today(), i = +b.dataset.i, now = Date.now();

  if (a == 'close') { if (b.classList.contains('ov') && e.target !== b) return; $('.ov').remove(); return; }
  else if (a == 'view' || a == 'viewf') { const n = a == 'view' ? b.dataset.n : $('#exn').value.trim(); if (n) { if ($('.ov')) $('.ov').remove(); openM(n); } return; }
  else if (a == 'tab') { if ($('.ov')) $('.ov').remove(); nav.tab = b.dataset.t; syncPartnerPolling(); }
  else if (a == 'finish-ob') { ui.obStep = 'ej'; nav.tab = 'ej'; }
  else if (a == 'stay-ej') { ui.onboarding = false; nav.tab = 'ej'; }
  else if (a == 'finish-all-ob') { ui.obStep = 'hoy'; nav.tab = 'hoy'; }
  else if (a == 'go-nut-tour') { ui.onboarding = false; ui.nutTour = true; nav.tab = 'nut'; }
  else if (a == 'stay-nut') { ui.nutTour = false; ui.onboarding = false; nav.tab = 'nut'; }
  else if (a == 'go-his-tour') { ui.nutTour = false; ui.onboarding = false; nav.tab = 'his'; }
  else if (a == 'sel-ring') { ui.ringIdx[b.dataset.r] = i; }
  else if (a == 'pt-turn') {
    ui.turn = b.dataset.t;
    if (ui.turn === 'A') ui.turnBannerUntil = 0;
    syncPartnerPolling();
    render();
    return;
  }
  else if (a == 'pt-refresh') {
    const prevDone = countPartnerDoneToday();
    const prevTxt = b.textContent;
    b.textContent = '↻ ...';
    syncState().then(res => {
      if (res && res.ok && ui.turn === 'B' && countPartnerDoneToday() > prevDone) {
        unlockYourTurn();
      } else {
        if (b.isConnected) b.textContent = prevTxt;
        render();
      }
    }).catch(() => {
      if (b.isConnected) b.textContent = prevTxt;
    });
    return;
  }
  else if (a == 'pt-share') {
    S.partner.sharedRid = b.dataset.id;
    S.partner.updatedAt = now;
    save('partner_routine', b.dataset.id);
    render();
    return;
  }
  else if (a == 'pt-copy') {
    const code = b.dataset.code || '';
    if (!code) return;
    const done = () => {
      const prev = b.textContent;
      b.textContent = '✓ Copiado';
      setTimeout(() => { if (b.isConnected) b.textContent = prev; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(done).catch(() => {});
    } else {
      const ta = document.createElement('textarea');
      ta.value = code; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch {}
      ta.remove();
    }
    return;
  }
  else if (a == 'pt-unlink') {
    const prevId = (S.partner.link && S.partner.link.id) || 'unlink';
    if (S.partner.link && S.partner.link.id) recordTombstone('partner_link', S.partner.link.id);
    S.partner.link = null;
    S.partner.sharedRid = null;
    S.partner.updatedAt = now;
    ui.turn = 'A';
    stopPartnerPolling();
    save('partner_link', prevId, 'delete');
    render();
    return;
  }
  else if (a == 'wod-add') {
    if (!S.partner.wod) S.partner.wod = { title: 'Reto 100 Reps en Equipo', target: 100, a: 0, b: 0, updatedAt: now };
    if (b.dataset.w === 'a') S.partner.wod.a = (S.partner.wod.a || 0) + 10;
    else S.partner.wod.b = (S.partner.wod.b || 0) + 10;
    S.partner.wod.updatedAt = now;
    S.partner.updatedAt = now;
    save('partner_wod', 'wod');
    render();
    return;
  }
  else if (a == 'wod-rst') {
    S.partner.wod = { title: 'Reto 100 Reps en Equipo', target: 100, a: 0, b: 0, updatedAt: now };
    S.partner.updatedAt = now;
    save('partner_wod', 'wod');
    render();
    return;
  }
  else if (a == 'local-enter') {
    const isFirstLogin = !(S.consent && S.consent.accepted);
    if (isFirstLogin) {
      const cb = $('#login-consent');
      if (cb && !cb.checked) {
        cb.focus();
        const msgEl = $('#cloud-auth-msg');
        if (msgEl) msgEl.textContent = 'Acepta el aviso de privacidad para continuar.';
        return;
      }
      S.consent = { accepted: true, d: k, v: '3.0' };
      ui.onboarding = true;
      ui.obStep = 'per';
      nav.tab = 'per';
    } else {
      ui.onboarding = false;
      nav.tab = 'hoy';
    }
    S.sessionActive = true;
    S.updatedAt = now;
    if (!S.uid) S.uid = uid();
    save('user_profile', S.uid, 'upsert');
    render();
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
  else if (a == 'delc') {
    const id = b.dataset.id || (S.cx[i] && S.cx[i].id);
    if (id) { recordTombstone('custom_exercise', id); deleteById(S.cx, id); save('custom_exercise', id, 'delete'); }
    render(); return;
  }
  else if (a == 'delob') {
    const id = b.dataset.id;
    if (id) { recordTombstone('goal_item', id); deleteById(S.meta.o, id); save('goal_item', id, 'delete'); }
    render(); return;
  }
  else if (a == 'open-recipes') { openRecipesSheet(); return; }
  else if (a == 'open-ai-rut') { openAIRoutineSheet(); return; }
  else if (a == 'open-ai-nut') { openAINutritionSheet(); return; }
  else if (a == 'prev-ai-rut') {
    const f = document.querySelector('form[data-f="ai-rut"]'); if (!f) return;
    const q = Object.fromEntries(new FormData(f));
    $('#ai-rut-preview').innerHTML = `<div class="prompt-box">${esc(buildRoutineAIPrompt(q))}</div>`;
    return;
  }
  else if (a == 'prev-ai-nut') {
    const f = document.querySelector('form[data-f="ai-nut"]'); if (!f) return;
    const q = Object.fromEntries(new FormData(f));
    $('#ai-nut-preview').innerHTML = `<div class="prompt-box">${esc(buildNutritionAIPrompt(q))}</div>`;
    return;
  }
  else if (a == 'open-tpl') { openTemplatesSheet(); return; }
  else if (a == 'pick-plan' || a == 'plan') {
    const pid = b.dataset.t; S.plan = pid; S.updatedAt = now;
    if (PL[pid]) { S.goal = PL[pid][1]; S.macros = { ...PL[pid][2] }; }
    else { const cp = (S.customPlans || []).find(x => isAlive(x) && x.id === pid); if (cp) { S.goal = cp.meals.reduce((s, m) => s + m.k, 0) || 2200; S.macros = { ...cp.macros }; } }
    if ($('.ov')) $('.ov').remove();
    save('user_profile', S.uid);
    render(); return;
  }
  else if (a == 'del-cplan') {
    const id = b.dataset.id || (S.customPlans[i] && S.customPlans[i].id);
    if (id) { recordTombstone('custom_plan', id); deleteById(S.customPlans, id); save('custom_plan', id, 'delete'); }
    openRecipesSheet(); return;
  }
  else if (a == 'apply-tpl') {
    const tpl = ROUTINE_TPL.find(x => x.id === b.dataset.id);
    if (tpl) {
      const s = new Date(), u = new Date(s); u.setMonth(u.getMonth() + 1);
      tpl.sessions.forEach(ses => {
        const rid = uid();
        S.r.push({ id: rid, name: ses.name, days: [...ses.days], start: key(s), until: key(u), ex: ses.ex.map(e => ({ ...e, w: true })), updatedAt: now });
        save('routine', rid);
      });
    }
    if ($('.ov')) $('.ov').remove();
    render(); return;
  }
  else if (a == 'usep') {
    const kept = (S.meals[k] || []).filter(m => isAlive(m) && m.ok);
    const added = dayMenu(S.plan, wd(new Date())).map(x => ({ ...x, id: uid(), ok: false, updatedAt: now }));
    S.meals[k] = [...kept, ...added];
    save('meal', k); render(); return;
  }
  else if (a == 'day') draft.days = draft.days.includes(i) ? draft.days.filter(x => x != i) : [...draft.days, i];
  else if (a == 'rmex') draft.ex.splice(i, 1);
  else if (a == 'editr') {
    const r = (S.r || []).find(x => isAlive(x) && String(x.id) === String(b.dataset.id));
    if (!r) return;
    let months = 1;
    if (r.start && r.until) {
      const diffDays = Math.round((fromKey(r.until) - fromKey(r.start)) / 86400000);
      if (diffDays <= 10) months = 0;
      else if (diffDays <= 45) months = 1;
      else if (diffDays <= 75) months = 2;
      else if (diffDays <= 120) months = 3;
      else if (diffDays <= 240) months = 6;
      else months = 12;
    }
    Object.assign(draft, {
      editId: r.id,
      name: r.name || '',
      days: Array.isArray(r.days) ? [...r.days] : [],
      months,
      ex: Array.isArray(r.ex) ? r.ex.map(e => ({ ...e })) : []
    });
    render();
    requestAnimationFrame(() => {
      const el = $('#rut-editor');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return;
  }
  else if (a == 'cancel-editr') {
    Object.assign(draft, { editId: null, name: '', days: [], months: 1, ex: [] });
    render();
    return;
  }
  else if (a == 'delr') {
    const id = b.dataset.id;
    if (id) {
      if (String(draft.editId) === String(id)) Object.assign(draft, { editId: null, name: '', days: [], months: 1, ex: [] });
      recordTombstone('routine', id); deleteById(S.r, id); save('routine', id, 'delete');
    }
    render(); return;
  }
  else if (a == 'delm') {
    const id = b.dataset.id || (S.meals[k] && S.meals[k][i] && S.meals[k][i].id);
    if (id && S.meals[k]) { recordTombstone('meal', id); deleteById(S.meals[k], id); save('meal', id, 'delete'); }
    render(); return;
  }
  else if (a == 'deln') {
    const id = b.dataset.id || (S.n[i] && S.n[i].id);
    if (id) { recordTombstone('note', id); deleteById(S.n, id); save('note', id, 'delete'); }
    render(); return;
  }
  else if (a == 'out') {
    (async () => {
      const hadAccount = !!S.account;
      const pending = (S.syncQueue || []).filter(q => q.status === 'pending').length;
      if (hadAccount && pending > 0 && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        await syncState().catch(() => {});
      }
      S.sessionActive = false;
      ui.onboarding = false;
      ui.nutTour = false;
      S.account = null;
      stopPartnerPolling();
      persistLocal();
      if (hadAccount) await authSession('logout').catch(() => {});
      render();
    })();
    return;
  }
  else if (a == 'set-sex') { S.sex = b.dataset.v; S.updatedAt = now; save('user_profile', S.uid); render(); return; }
  else if (a == 'apply-calc') {
    const n = calcNeeds();
    if (n) { S.goal = +b.dataset.k; S.macros = { p: n.p, c: n.c, g: n.g }; S.updatedAt = now; nav.tab = 'nut'; save('user_profile', S.uid); render(); return; }
  }
  else if (a == 'open-settings') { openSettingsSheet(); return; }
  else if (a == 'sync-now') {
    const msgEl = $('#cloud-sync-msg');
    if (msgEl) msgEl.textContent = 'Sincronizando...';
    syncState().then(res => {
      if (res.ok) {
        if ($('.ov')) openSettingsSheet();
        const m = $('#cloud-sync-msg');
        if (m) m.textContent = `✓ Sincronizado (${res.syncedCount} ops confirmadas).`;
        render();
      } else if (msgEl) {
        msgEl.textContent = res.offline ? 'Modo offline: cambios guardados en cola local.' : `No se pudo sincronizar (HTTP ${res.status || 0}).`;
      }
    });
    return;
  }
  else if (a == 'cloud-logout') {
    authSession('logout').then(() => {
      if ($('.ov')) openSettingsSheet();
      render();
    });
    return;
  }
  else if (a == 'cfg-theme') { S.cfg = S.cfg || {}; S.cfg.theme = b.dataset.v; S.updatedAt = now; applyTheme(); save('user_cfg', S.uid); openSettingsSheet(); return; }
  else if (a == 'cfg-unit') { S.cfg = S.cfg || {}; S.cfg.unit = b.dataset.v; S.updatedAt = now; save('user_cfg', S.uid); openSettingsSheet(); render(); return; }
  else if (a == 'export-json') {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), aEl = document.createElement('a');
    aEl.href = url; aEl.download = 'iam-futur-respaldo-' + today() + '.json'; aEl.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); return;
  }
  else if (a == 'del-photo') {
    const id = b.dataset.id || (S.photos[i] && S.photos[i].id);
    if (id) { recordTombstone('photo', id); deleteById(S.photos, id); save('photo', id, 'delete'); }
    render(); return;
  }
  else if (a == 'view-photo') {
    const ph = b.dataset.id ? S.photos.find(x => isAlive(x) && String(x.id) === String(b.dataset.id)) : S.photos[i];
    if (ph) openSheet(`<h2>Progreso · ${ph.d}</h2>${ph.w ? `<p class="mut">Peso: ${toU(ph.w)} ${uLbl()}</p>` : ''}<img src="${ph.src}" alt="Foto progreso" style="width:100%;max-height:62vh;object-fit:contain;border-radius:14px"><button type="button" class="btn g" style="width:100%;margin-top:12px" data-a="close">Cerrar</button>`, 'Foto de progreso');
    return;
  }
  else if (a == 'est') { const r = est($('#mn').value); if (r.k) { $('#mk').value = r.k; $('#mpr').value = r.p; $('#mcb').value = r.c; $('#mgr').value = r.g; } $('#mh').textContent = r.msg; return; }
  else if (a == 'saver') {
    if (!draft.name.trim() || !draft.days.length || !draft.ex.length) { $('#err').textContent = 'Falta el nombre, al menos un día y un ejercicio.'; return; }
    const cleanEx = draft.ex.map(e => ({
      ...e,
      s: Math.max(1, parseInt(e.s, 10) || 3),
      r: Math.max(1, parseInt(e.r, 10) || 10),
      kg: e.kg === '' || e.kg == null ? '' : e.kg
    }));
    const s = new Date(), u = new Date(s);
    if (draft.months > 0) u.setMonth(u.getMonth() + draft.months); else u.setDate(u.getDate() + 6);

    if (draft.editId) {
      const existing = (S.r || []).find(x => isAlive(x) && String(x.id) === String(draft.editId));
      if (existing) {
        const startDate = existing.start || key(s);
        const uBase = fromKey(startDate);
        if (draft.months > 0) uBase.setMonth(uBase.getMonth() + draft.months); else uBase.setDate(uBase.getDate() + 6);
        const untilDate = key(uBase) < key(s) ? key(u) : key(uBase);
        existing.name = draft.name.trim();
        existing.days = [...draft.days].sort();
        existing.start = startDate;
        existing.until = untilDate;
        existing.ex = cleanEx;
        existing.updatedAt = now;
        Object.assign(draft, { editId: null, name: '', days: [], months: 1, ex: [] });
        save('routine', existing.id, 'upsert');
        render();
        return;
      }
    }
    const rid = uid();
    S.r.push({ id: rid, name: draft.name.trim(), days: [...draft.days].sort(), start: key(s), until: key(u), ex: cleanEx, updatedAt: now });
    Object.assign(draft, { editId: null, name: '', days: [], months: 1, ex: [] });
    save('routine', rid, 'upsert'); render(); return;
  }
  else if (a == 'sug') {
    const L = [['Desayuno: 2 huevos, tostada y fruta', 380, 22, 28, 18], ['Colación: yogur con almendras', 190, 14, 12, 9], ['Comida: pollo, arroz y ensalada', 600, 45, 62, 15], ['Colación: batido de proteína y plátano', 225, 26, 27, 2], ['Cena: pescado con verduras y aguacate', 450, 35, 20, 24], ['Extra: avena con leche', 270, 13, 39, 8], ['Extra: tortillas con frijoles', 330, 14, 55, 4]];
    const keep = (S.meals[k] || []).filter(m => isAlive(m) && m.ok); let t = eatenOf(k); const add = [];
    for (const x of L) { if (t >= S.goal - 200) break; add.push({ id: uid(), n: x[0], k: x[1], pr: x[2], cb: x[3], gr: x[4], ok: false, updatedAt: now }); t += x[1]; }
    S.meals[k] = [...keep, ...add];
    save('meal', k); render(); return;
  }
  else return;

  save(); render();
});

document.addEventListener('change', e => {
  const t = e.target, k = today(), now = Date.now();
  if (t.dataset.a == 'ck-set' || t.dataset.a == 'sw') {
    const id = t.dataset.k, [rid, ix] = id.split('|'), r = S.r.find(x => isAlive(x) && String(x.id) == rid);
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
    targetSets[k][id] = { id, n: st.ex.n, s: st.sCount, done: st.done, v: st.v, reps: st.reps, updatedAt: now };
    if (!isTurnB) {
      if (st.done.every(Boolean)) (S.done[k] = S.done[k] || {})[id] = true;
      else if (S.done[k]) delete S.done[k][id];
    }
    save(isTurnB ? 'partner_set' : 'workout_set', `${k}:${id}`);
    if (t.dataset.a == 'ck-set') {
      syncPartnerPolling();
      render();
    }
    return;
  }
  else if (t.dataset.a == 'mk') {
    const list = S.meals[k] || [];
    const meal = t.dataset.id ? list.find(x => isAlive(x) && String(x.id) === String(t.dataset.id)) : list[+t.dataset.i];
    if (!meal) return;
    if (!meal.id) meal.id = uid();
    meal.ok = t.checked;
    meal.updatedAt = now;
    save('meal', meal.id);
    render();
    return;
  }
  else if (t.dataset.a == 'oc') {
    const obj = S.meta.o.find(x => isAlive(x) && String(x.id) === String(t.dataset.id));
    if (!obj) return;
    obj.c = +t.value;
    obj.updatedAt = now;
    save('goal_item', obj.id);
    render();
    return;
  }
  else if (t.dataset.a == 'import-json') {
    const fl = t.files[0]; if (!fl) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const parsed = JSON.parse(rd.result);
        if (parsed && typeof parsed === 'object') {
          Object.assign(S, parsed);
          normalizeState(S);
          applyTheme();
          save('import', S.uid);
          if ($('.ov')) $('.ov').remove();
          render();
        }
      } catch (err) { alert('Archivo JSON no válido.'); }
    };
    rd.readAsText(fl); return;
  }
});

document.addEventListener('submit', e => {
  e.preventDefault(); sync();
  const f = e.target, d = Object.fromEntries(new FormData(f)), k = today(), t = f.dataset.f, now = Date.now();

  if (t == 'cloud-auth') {
    const mode = (e.submitter && e.submitter.dataset && e.submitter.dataset.mode) || 'login';
    const msgEl = f.querySelector('#cloud-auth-msg');
    const inModal = !!$('.ov');
    if (msgEl) msgEl.textContent = 'Conectando...';
    authSession(mode, { email: d.email, password: d.password }).then(async res => {
      if (!res.ok) {
        if (msgEl) msgEl.textContent = res.offline ? 'Sin conexión o backend no disponible. Puedes usar el modo local.' : res.error;
        return;
      }
      const isFirstLogin = !(S.consent && S.consent.accepted);
      if (isFirstLogin) S.consent = { accepted: true, d: today(), v: '3.0' };
      S.sessionActive = true;
      if (!inModal) {
        if (mode === 'register' || isFirstLogin) {
          ui.onboarding = true;
          ui.obStep = 'per';
          nav.tab = 'per';
        } else {
          ui.onboarding = false;
          nav.tab = 'hoy';
        }
      }
      persistLocal();
      const syncRes = await syncState();
      if (inModal && $('.ov')) openSettingsSheet();
      render();
      const sMsg = $('#cloud-sync-msg');
      if (sMsg && syncRes.ok) sMsg.textContent = `✓ Cuenta vinculada y sincronizada (${syncRes.syncedCount} ops).`;
    });
    return;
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
    save('custom_plan', S.plan || 'ai');
    render();
    return;
  }
  else if (t == 'partner') {
    const linkId = uid();
    S.partner.link = { id: linkId, name: d.pname.trim() || 'Partner', sex: d.psex || 'f', months: +d.pmonths || 1, code: 'FUTUR-' + Math.random().toString(36).slice(2, 6).toUpperCase(), start: k, updatedAt: now };
    S.partner.sharedRid = d.prid || ((S.r || []).find(isAlive) ? S.r.find(isAlive).id : null);
    S.partner.updatedAt = now;
    save('partner_link', linkId); render(); return;
  }
  else if (t == 'partner-join') {
    const code = (d.code || '').trim().toUpperCase();
    const msgEl = $('#pt-join-msg');
    if (!code) return;
    if (msgEl) msgEl.textContent = 'Buscando equipo...';
    fetch('/api/partner', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'join', code })
    })
      .then(async res => {
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) {
          if (msgEl) msgEl.textContent = (data && data.error) || 'No se pudo unir al equipo.';
          return;
        }
        const lnk = data.link;
        S.partner.link = {
          id: lnk.id,
          name: lnk.name || 'Partner',
          sex: lnk.sex || 'm',
          months: lnk.months || 1,
          code: lnk.code,
          start: lnk.start || k,
          updatedAt: lnk.updatedAt || Date.now()
        };
        const sr = data.sharedRoutine;
        if (sr && sr.id) {
          const existing = (S.r || []).find(x => isAlive(x) && String(x.id) === String(sr.id));
          if (!existing) {
            S.r.push({ ...sr, updatedAt: sr.updatedAt || Date.now() });
          } else if ((sr.updatedAt || 0) > (existing.updatedAt || 0)) {
            Object.assign(existing, sr);
          }
        }
        S.partner.sharedRid = lnk.sharedRid || (sr ? sr.id : null);
        S.partner.updatedAt = Date.now();
        save('partner_link', lnk.id, 'upsert');
        render();
        syncState().then(sRes => { if (sRes.ok) render(); }).catch(() => {});
      })
      .catch(() => {
        if (msgEl) msgEl.textContent = 'Sin conexión. Necesitas red para unirte con un código.';
      });
    return;
  }
  else if (t == 'profile') {
    const nameVal = typeof d.name === 'string' ? d.name.trim() : '';
    if (nameVal) S.user = nameVal;
    S.age = +d.age || 30;
    if (d.h !== '' && d.h != null) S.h = +d.h || null;
    S.updatedAt = now;
    save('user_profile', S.uid, 'upsert');
    render();
    return;
  }
  else if (t == 'photo') {
    const fl = f.pic.files[0]; if (!fl) return;
    compressPhoto(fl, src => {
      const aliveW = (S.w || []).filter(isAlive);
      const lw = aliveW[aliveW.length - 1];
      const pid = uid();
      S.photos.unshift({ id: pid, d: k, src, w: lw ? lw.v : null, updatedAt: Date.now() });
      save('photo', pid); render();
    });
    return;
  }
  else if (t == 'meal') {
    const mid = uid();
    (S.meals[k] = S.meals[k] || []).push({ id: mid, n: d.n.trim(), p: d.p.trim(), k: +d.k || 0, pr: +d.pr || 0, cb: +d.cb || 0, gr: +d.gr || 0, ok: true, updatedAt: now });
    save('meal', mid); render(); return;
  }
  else if (t == 'goal') {
    S.goal = +d.g || 2200; S.macros = { p: +d.mp || 150, c: +d.mc || 220, g: +d.mg || 70 };
    S.updatedAt = now;
    save('user_profile', S.uid); render(); return;
  }
  else if (t == 'cplan') {
    const lines = d.items.split('\n').map(l => l.trim()).filter(Boolean);
    const meals = lines.map(l => { const pts = l.split('|').map(x => x.trim()); return { n: pts[0] || 'Comida', k: +pts[1] || 300, p: '', pr: +pts[2] || 0, cb: +pts[3] || 0, gr: +pts[4] || 0 }; });
    const id = uid();
    S.customPlans.push({ id, name: d.name.trim(), macros: { p: +d.p || 150, c: +d.c || 220, g: +d.g || 70 }, meals, updatedAt: now });
    S.plan = id; S.goal = meals.reduce((a, x) => a + x.k, 0) || 2200; S.macros = { p: +d.p || 150, c: +d.c || 220, g: +d.g || 70 };
    S.updatedAt = now;
    if ($('.ov')) $('.ov').remove();
    save('custom_plan', id); render(); return;
  }
  else if (t == 'h') { S.h = +d.h || null; S.updatedAt = now; save('user_profile', S.uid); render(); return; }
  else if (t == 'mn') { S.meta.n = d.n.trim(); S.updatedAt = now; save('user_profile', S.uid); render(); return; }
  else if (t == 'ob') {
    const oid = uid();
    S.meta.o.push({ id: oid, t: d.t.trim(), a: +d.a, m: +d.m, c: +d.a, u: d.u.trim(), updatedAt: now });
    save('goal_item', oid); render(); return;
  }
  else if (t == 'ex') { draft.ex.push({ n: d.n.trim(), s: +d.s || 3, r: +d.r || 10, kg: d.kg || '', w: true }); ui.exOpen = false; render(); return; }
  else if (t == 'cx') {
    const fl = f.img.files[0];
    const add = u => {
      const cid = uid();
      S.cx.push({ id: cid, n: d.n.trim(), m1: d.m1 ? [d.m1] : [], m2: [], d: d.d.trim(), i: u || '', updatedAt: Date.now() });
      save('custom_exercise', cid); render();
    };
    if (fl) { if (fl.size > 400000) { $('#cxe').textContent = 'La imagen pesa más de 400 KB.'; return; } const rd = new FileReader(); rd.onload = () => add(rd.result); rd.readAsDataURL(fl); return; }
    add(); return;
  }
  else if (t == 'w') {
    const kgVal = fromU(+d.v), idx = S.w.findIndex(x => isAlive(x) && x.d == k);
    const wid = idx >= 0 && S.w[idx].id ? S.w[idx].id : uid();
    const o = { id: wid, d: k, v: kgVal, updatedAt: now };
    if (idx >= 0) S.w[idx] = o; else S.w.push(o);
    save('weight', wid); render(); return;
  }
  else if (t == 'm') {
    const mid = uid();
    S.m.push({ id: mid, d: k, pe: d.pe || '–', ci: d.ci || '–', ca: d.ca || '–', br: d.br || '–', updatedAt: now });
    save('measure', mid); render(); return;
  }
  else if (t == 'n') {
    const nid = uid();
    S.n.unshift({ id: nid, d: k, t: d.t.trim(), updatedAt: now });
    save('note', nid); render(); return;
  }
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

onSyncStatus(({ isSyncing, pending, res }) => {
  const statusEl = $('#cloud-sync-status');
  if (statusEl) {
    const label = isSyncing
      ? 'Sincronizando...'
      : (pending === 0 ? 'Sincronizado' : `${pending} ${pending === 1 ? 'pendiente' : 'pendientes'}`);
    const lastTxt = S.account && S.lastSyncAt ? ` · Última sync: ${new Date(S.lastSyncAt).toLocaleString('es')}` : '';
    statusEl.textContent = label + lastTxt;
  }
  if (!isSyncing && res && res.ok) {
    const activeTag = document.activeElement && document.activeElement.tagName;
    if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA' && activeTag !== 'SELECT') {
      render();
    }
  }
});

window.addEventListener('online', () => {
  const pending = (S.syncQueue || []).filter(q => q.status === 'pending').length;
  if (S.account && pending > 0) syncState().catch(() => {});
});

document.addEventListener('visibilitychange', () => {
  if (!S.account) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  const pending = (S.syncQueue || []).filter(q => q.status === 'pending').length;
  if (document.visibilityState === 'hidden') {
    if (pending > 0) syncState({ keepalive: true }).catch(() => {});
  } else if (document.visibilityState === 'visible') {
    const elapsed = Date.now() - (S.lastSyncAt || 0);
    if (elapsed > 60000) syncState().catch(() => {});
  }
});

window.S = S;
window.save = save;
window.buildD1Payload = buildD1Payload;
window.syncState = syncState;
window.scheduleAutoSync = scheduleAutoSync;
window.authSession = authSession;
window.__IFM__ = { S, save, buildD1Payload, syncState, scheduleAutoSync, authSession, recordTombstone, normalizeState };

render();
