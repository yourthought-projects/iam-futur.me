import { json, getAuthenticatedSession } from './_auth.js';

const MAX_BODY_BYTES = 1024 * 1024; // 1 MB hard limit (Base64 photos stay local)
const MAX_ITEMS = 500;

const ENTITY_TABLE = {
  routine: 'routines',
  workout_set: 'workout_sets',
  meal: 'meals',
  weight: 'body_logs',
  measure: 'body_logs',
  note: 'notes',
  goal_item: 'goals',
  custom_plan: 'custom_plans',
  custom_exercise: 'custom_exercises',
  partner_link: 'partner_links',
  partner_set: 'partner_sessions'
};

function asNum(v, def = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}

function asStr(v, max = 500) {
  return String(v ?? '').slice(0, max);
}

function safeJsonParse(str, fallback) {
  try { return JSON.parse(str); } catch { return fallback; }
}

async function getTombstoneTs(db, userId, entity, refId) {
  const row = await db.prepare(
    'SELECT deleted_at FROM tombstones WHERE user_id = ? AND entity = ? AND ref_id = ?'
  ).bind(userId, entity, String(refId)).first();
  return row ? asNum(row.deleted_at, 0) : 0;
}

async function shouldApplyUpsert(db, table, id, userId, entity, incomingTs, userCol = 'user_id') {
  const tombTs = await getTombstoneTs(db, userId, entity, id);
  if (tombTs >= incomingTs) return false;
  const query = userCol
    ? `SELECT updated_at, deleted_at FROM ${table} WHERE id = ? AND ${userCol} = ?`
    : `SELECT updated_at, deleted_at FROM ${table} WHERE id = ?`;
  const stmt = userCol ? db.prepare(query).bind(id, userId) : db.prepare(query).bind(id);
  const existing = await stmt.first();
  if (!existing) return true;
  const existingUpd = asNum(existing.updated_at, 0);
  const existingDel = asNum(existing.deleted_at, 0);
  return incomingTs > existingUpd && incomingTs > existingDel;
}

function isDevRequest(request, env) {
  if (env && (env.ENVIRONMENT === 'development' || env.DEV === 'true')) return true;
  try {
    const host = new URL(request.url).hostname;
    return host === 'localhost' || host === '127.0.0.1' || host === '::1';
  } catch {
    return false;
  }
}

export async function onRequest(context) {
  const { request, env } = context;

  try {
  if (request.method !== 'POST') {
    return json({ ok: false, error: 'Method Not Allowed' }, 405, { Allow: 'POST' });
  }
  if (!env || !env.DB) {
    return json({ ok: false, error: 'Database binding DB is not configured.' }, 503);
  }

  const session = await getAuthenticatedSession(request, env);
  if (!session) {
    return json({ ok: false, error: 'Unauthorized. Inicia sesión para sincronizar.' }, 401);
  }
  const userId = session.userId;

  let payload;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return json({ ok: false, error: 'Payload exceeds 1 MB limit.' }, 413);
    }
    payload = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: 'Invalid JSON payload.' }, 400);
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return json({ ok: false, error: 'Invalid payload structure.' }, 400);
  }
  if ('photos' in payload) {
    return json({ ok: false, error: 'Base64 photos must remain local and are rejected by /api/sync.' }, 400);
  }

  const db = env.DB;
  const serverTime = Date.now();
  const lastSyncAt = asNum(payload.lastSyncAt, 0);

  // 1. Apply incoming tombstones first so deleted items cannot be resurrected
  const incomingTombstones = Array.isArray(payload.tombstones) ? payload.tombstones.slice(0, MAX_ITEMS) : [];
  for (const t of incomingTombstones) {
    if (!t || typeof t !== 'object' || !t.entity) continue;
    const entity = asStr(t.entity, 40);
    const refId = asStr(t.refId || t.id, 120);
    const deletedAt = asNum(t.deletedAt, 0);
    if (!refId || deletedAt <= 0) continue;

    const tombId = `${userId}:${entity}:${refId}`;
    await db.prepare(
      `INSERT INTO tombstones (id, user_id, entity, ref_id, deleted_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, entity, ref_id) DO UPDATE SET deleted_at = MAX(tombstones.deleted_at, excluded.deleted_at)`
    ).bind(tombId, userId, entity, refId, deletedAt).run();

    const table = ENTITY_TABLE[entity];
    if (table && table !== 'partner_links') {
      await db.prepare(
        `UPDATE ${table} SET deleted_at = ? WHERE id = ? AND user_id = ? AND updated_at <= ?`
      ).bind(deletedAt, refId, userId, deletedAt).run();
    } else if (table === 'partner_links') {
      await db.prepare(
        `UPDATE partner_links SET deleted_at = ? WHERE id = ? AND (user_a_id = ? OR user_b_id = ?) AND updated_at <= ?`
      ).bind(deletedAt, refId, userId, userId, deletedAt).run();
    }
  }

  // 2. Upsert user profile (LWW) — always bound to authenticated session.userId
  if (payload.user && typeof payload.user === 'object') {
    const u = payload.user;
    const uTs = asNum(u.updatedAt, 0);
    if (uTs > 0 && await shouldApplyUpsert(db, 'users', userId, userId, 'user_profile', uTs, null)) {
      await db.prepare(
        `INSERT INTO users (id, name, sex, age, height, goal, macros_json, plan, meta_name, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
         ON CONFLICT(id) DO UPDATE SET
           name=excluded.name, sex=excluded.sex, age=excluded.age, height=excluded.height,
           goal=excluded.goal, macros_json=excluded.macros_json, plan=excluded.plan,
           meta_name=excluded.meta_name, updated_at=excluded.updated_at, deleted_at=NULL`
      ).bind(
        userId,
        asStr(u.name, 100),
        u.sex === 'f' ? 'f' : 'm',
        asNum(u.age, 30),
        u.height != null ? asNum(u.height, null) : null,
        asNum(u.goal, 2200),
        JSON.stringify(u.macros || { p: 150, c: 220, g: 70 }),
        u.plan != null ? asStr(u.plan, 80) : null,
        asStr(u.metaName, 200),
        uTs
      ).run();
    }
  }

  // 3. Upsert routines (LWW)
  if (Array.isArray(payload.routines)) {
    for (const r of payload.routines.slice(0, MAX_ITEMS)) {
      if (!r || !r.id || r.deletedAt) continue;
      const id = asStr(r.id, 80), ts = asNum(r.updatedAt, 0);
      if (ts <= 0 || !(await shouldApplyUpsert(db, 'routines', id, userId, 'routine', ts))) continue;
      await db.prepare(
        `INSERT INTO routines (id, user_id, name, days_json, start_date, until_date, ex_json, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)
         ON CONFLICT(id) DO UPDATE SET
           name=excluded.name, days_json=excluded.days_json, start_date=excluded.start_date,
           until_date=excluded.until_date, ex_json=excluded.ex_json, updated_at=excluded.updated_at, deleted_at=NULL`
      ).bind(
        id, userId, asStr(r.name, 120),
        JSON.stringify(Array.isArray(r.days) ? r.days : []),
        asStr(r.start, 20), asStr(r.until, 20),
        JSON.stringify(Array.isArray(r.ex) ? r.ex : []), ts
      ).run();
    }
  }

  // 4. Upsert workout_sets (LWW)
  if (payload.sets && typeof payload.sets === 'object') {
    let count = 0;
    for (const [dateStr, dayObj] of Object.entries(payload.sets)) {
      if (!dayObj || typeof dayObj !== 'object') continue;
      for (const [entryKey, entry] of Object.entries(dayObj)) {
        if (++count > MAX_ITEMS) break;
        if (!entry || entry.deletedAt) continue;
        const id = asStr(`${userId}:${dateStr}:${entryKey}`, 140);
        const ts = asNum(entry.updatedAt, 0);
        if (ts <= 0 || !(await shouldApplyUpsert(db, 'workout_sets', id, userId, 'workout_set', ts))) continue;
        await db.prepare(
          `INSERT INTO workout_sets (id, user_id, date, entry_key, ex_name, sets_json, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
           ON CONFLICT(id) DO UPDATE SET
             ex_name=excluded.ex_name, sets_json=excluded.sets_json, updated_at=excluded.updated_at, deleted_at=NULL`
        ).bind(
          id, userId, asStr(dateStr, 20), asStr(entryKey, 80), asStr(entry.n, 140),
          JSON.stringify({ s: entry.s, done: entry.done || [], v: entry.v || [], reps: entry.reps || [] }), ts
        ).run();
      }
    }
  }

  // 5. Upsert meals (LWW)
  if (payload.meals && typeof payload.meals === 'object') {
    let count = 0;
    for (const [dateStr, list] of Object.entries(payload.meals)) {
      if (!Array.isArray(list)) continue;
      for (const m of list) {
        if (++count > MAX_ITEMS) break;
        if (!m || !m.id || m.deletedAt) continue;
        const id = asStr(m.id, 80), ts = asNum(m.updatedAt, 0);
        if (ts <= 0 || !(await shouldApplyUpsert(db, 'meals', id, userId, 'meal', ts))) continue;
        await db.prepare(
          `INSERT INTO meals (id, user_id, date, name, portion, kcal, protein, carbs, fat, ok, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
           ON CONFLICT(id) DO UPDATE SET
             name=excluded.name, portion=excluded.portion, kcal=excluded.kcal, protein=excluded.protein,
             carbs=excluded.carbs, fat=excluded.fat, ok=excluded.ok, updated_at=excluded.updated_at, deleted_at=NULL`
        ).bind(
          id, userId, asStr(dateStr, 20), asStr(m.n, 180), asStr(m.p, 120),
          asNum(m.k, 0), asNum(m.pr, 0), asNum(m.cb, 0), asNum(m.gr, 0), m.ok ? 1 : 0, ts
        ).run();
      }
    }
  }

  // 6. Upsert body_logs (weight & measures)
  if (payload.body && typeof payload.body === 'object') {
    for (const [kind, entity, arr] of [
      ['weight', 'weight', payload.body.w],
      ['measure', 'measure', payload.body.m]
    ]) {
      if (!Array.isArray(arr)) continue;
      for (const item of arr.slice(0, MAX_ITEMS)) {
        if (!item || !item.id || item.deletedAt) continue;
        const id = asStr(item.id, 80), ts = asNum(item.updatedAt, 0);
        if (ts <= 0 || !(await shouldApplyUpsert(db, 'body_logs', id, userId, entity, ts))) continue;
        await db.prepare(
          `INSERT INTO body_logs (id, user_id, kind, date, payload_json, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, ?, NULL)
           ON CONFLICT(id) DO UPDATE SET
             date=excluded.date, payload_json=excluded.payload_json, updated_at=excluded.updated_at, deleted_at=NULL`
        ).bind(id, userId, kind, asStr(item.d, 20), JSON.stringify(item), ts).run();
      }
    }
  }

  // 7. Upsert notes
  if (Array.isArray(payload.notes)) {
    for (const n of payload.notes.slice(0, MAX_ITEMS)) {
      if (!n || !n.id || n.deletedAt) continue;
      const id = asStr(n.id, 80), ts = asNum(n.updatedAt, 0);
      if (ts <= 0 || !(await shouldApplyUpsert(db, 'notes', id, userId, 'note', ts))) continue;
      await db.prepare(
        `INSERT INTO notes (id, user_id, date, text, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, NULL)
         ON CONFLICT(id) DO UPDATE SET date=excluded.date, text=excluded.text, updated_at=excluded.updated_at, deleted_at=NULL`
      ).bind(id, userId, asStr(n.d, 20), asStr(n.t, 1000), ts).run();
    }
  }

  // 8. Upsert goals
  if (Array.isArray(payload.goals)) {
    for (const g of payload.goals.slice(0, MAX_ITEMS)) {
      if (!g || !g.id || g.deletedAt) continue;
      const id = asStr(g.id, 80), ts = asNum(g.updatedAt, 0);
      if (ts <= 0 || !(await shouldApplyUpsert(db, 'goals', id, userId, 'goal_item', ts))) continue;
      await db.prepare(
        `INSERT INTO goals (id, user_id, title, start_val, target_val, current_val, unit, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)
         ON CONFLICT(id) DO UPDATE SET
           title=excluded.title, start_val=excluded.start_val, target_val=excluded.target_val,
           current_val=excluded.current_val, unit=excluded.unit, updated_at=excluded.updated_at, deleted_at=NULL`
      ).bind(id, userId, asStr(g.t, 140), asNum(g.a, 0), asNum(g.m, 0), asNum(g.c, 0), asStr(g.u, 30), ts).run();
    }
  }

  // 9. Upsert custom_plans
  if (Array.isArray(payload.customPlans)) {
    for (const cp of payload.customPlans.slice(0, MAX_ITEMS)) {
      if (!cp || !cp.id || cp.deletedAt) continue;
      const id = asStr(cp.id, 80), ts = asNum(cp.updatedAt, 0);
      if (ts <= 0 || !(await shouldApplyUpsert(db, 'custom_plans', id, userId, 'custom_plan', ts))) continue;
      await db.prepare(
        `INSERT INTO custom_plans (id, user_id, name, macros_json, meals_json, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL)
         ON CONFLICT(id) DO UPDATE SET
           name=excluded.name, macros_json=excluded.macros_json, meals_json=excluded.meals_json,
           updated_at=excluded.updated_at, deleted_at=NULL`
      ).bind(id, userId, asStr(cp.name, 140), JSON.stringify(cp.macros || {}), JSON.stringify(cp.meals || []), ts).run();
    }
  }

  // 10. Upsert custom_exercises (strip any Base64 image)
  if (Array.isArray(payload.customExercises)) {
    for (const cx of payload.customExercises.slice(0, MAX_ITEMS)) {
      if (!cx || !cx.id || cx.deletedAt) continue;
      const id = asStr(cx.id, 80), ts = asNum(cx.updatedAt, 0);
      if (ts <= 0 || !(await shouldApplyUpsert(db, 'custom_exercises', id, userId, 'custom_exercise', ts))) continue;
      await db.prepare(
        `INSERT INTO custom_exercises (id, user_id, name, m1_json, m2_json, description, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
         ON CONFLICT(id) DO UPDATE SET
           name=excluded.name, m1_json=excluded.m1_json, m2_json=excluded.m2_json,
           description=excluded.description, updated_at=excluded.updated_at, deleted_at=NULL`
      ).bind(
        id, userId, asStr(cx.n, 140),
        JSON.stringify(Array.isArray(cx.m1) ? cx.m1 : []),
        JSON.stringify(Array.isArray(cx.m2) ? cx.m2 : []),
        asStr(cx.d, 500), ts
      ).run();
    }
  }

  // 11. Upsert partner link & session state
  if (payload.partner && typeof payload.partner === 'object') {
    const pt = payload.partner;
    const link = pt.link;
    if (link && link.id) {
      const linkId = asStr(link.id, 80);
      const linkTs = asNum(link.updatedAt || pt.updatedAt, 0);
      const tombTs = await getTombstoneTs(db, userId, 'partner_link', linkId);
      if (linkTs > 0 && linkTs > tombTs) {
        const existing = await db.prepare(
          'SELECT updated_at, deleted_at FROM partner_links WHERE id = ? AND (user_a_id = ? OR user_b_id = ?)'
        ).bind(linkId, userId, userId).first();
        if (!existing || (linkTs > asNum(existing.updated_at, 0) && linkTs > asNum(existing.deleted_at, 0))) {
          await db.prepare(
            `INSERT INTO partner_links (id, user_a_id, user_b_id, partner_name, partner_sex, invite_code, cycle_months, shared_rid, start_date, updated_at, deleted_at)
             VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, NULL)
             ON CONFLICT(id) DO UPDATE SET
               partner_name=excluded.partner_name, partner_sex=excluded.partner_sex,
               cycle_months=excluded.cycle_months, shared_rid=excluded.shared_rid,
               updated_at=excluded.updated_at, deleted_at=NULL`
          ).bind(
            linkId, userId, asStr(link.name, 80), link.sex === 'm' ? 'm' : 'f',
            asStr(link.code, 40), asNum(link.months, 1),
            pt.sharedRid ? asStr(pt.sharedRid, 80) : null,
            asStr(link.start, 20), linkTs
          ).run();
        }
        const sessId = `${linkId}:state`;
        const ptTs = asNum(pt.updatedAt, linkTs);
        const existingSess = await db.prepare(
          'SELECT updated_at, deleted_at FROM partner_sessions WHERE id = ? AND link_id = ?'
        ).bind(sessId, linkId).first();
        if (!existingSess || (ptTs > asNum(existingSess.updated_at, 0) && ptTs > asNum(existingSess.deleted_at, 0))) {
          await db.prepare(
            `INSERT INTO partner_sessions (id, link_id, user_id, date, b_sets_json, wod_json, badges_json, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)
             ON CONFLICT(id) DO UPDATE SET
               b_sets_json=excluded.b_sets_json, wod_json=excluded.wod_json,
               badges_json=excluded.badges_json, updated_at=excluded.updated_at, deleted_at=NULL`
          ).bind(
            sessId, linkId, userId, asStr(link.start, 20),
            JSON.stringify(pt.bSets || {}), JSON.stringify(pt.wod || {}),
            JSON.stringify(Array.isArray(pt.badges) ? pt.badges : []), ptTs
          ).run();
        }
      }
    }
  }

  // 12. Query remote changes since lastSyncAt for this authenticated user
  const userRow = await db.prepare('SELECT * FROM users WHERE id = ? AND updated_at > ?').bind(userId, lastSyncAt).first();
  const routineRows = (await db.prepare('SELECT * FROM routines WHERE user_id = ? AND updated_at > ? AND deleted_at IS NULL').bind(userId, lastSyncAt).all()).results || [];
  const setRows = (await db.prepare('SELECT * FROM workout_sets WHERE user_id = ? AND updated_at > ? AND deleted_at IS NULL').bind(userId, lastSyncAt).all()).results || [];
  const mealRows = (await db.prepare('SELECT * FROM meals WHERE user_id = ? AND updated_at > ? AND deleted_at IS NULL').bind(userId, lastSyncAt).all()).results || [];
  const bodyRows = (await db.prepare('SELECT * FROM body_logs WHERE user_id = ? AND updated_at > ? AND deleted_at IS NULL').bind(userId, lastSyncAt).all()).results || [];
  const noteRows = (await db.prepare('SELECT * FROM notes WHERE user_id = ? AND updated_at > ? AND deleted_at IS NULL').bind(userId, lastSyncAt).all()).results || [];
  const goalRows = (await db.prepare('SELECT * FROM goals WHERE user_id = ? AND updated_at > ? AND deleted_at IS NULL').bind(userId, lastSyncAt).all()).results || [];
  const planRows = (await db.prepare('SELECT * FROM custom_plans WHERE user_id = ? AND updated_at > ? AND deleted_at IS NULL').bind(userId, lastSyncAt).all()).results || [];
  const cxRows = (await db.prepare('SELECT * FROM custom_exercises WHERE user_id = ? AND updated_at > ? AND deleted_at IS NULL').bind(userId, lastSyncAt).all()).results || [];
  const linkRow = await db.prepare('SELECT * FROM partner_links WHERE (user_a_id = ? OR user_b_id = ?) AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 1').bind(userId, userId).first();
  const tombRows = (await db.prepare('SELECT entity, ref_id, deleted_at FROM tombstones WHERE user_id = ? AND deleted_at > ?').bind(userId, lastSyncAt).all()).results || [];

  const mergedRoutines = [...routineRows];
  if (linkRow && linkRow.shared_rid && !mergedRoutines.some(r => String(r.id) === String(linkRow.shared_rid))) {
    const sharedRow = await db.prepare(
      'SELECT * FROM routines WHERE id = ? AND deleted_at IS NULL AND updated_at > ?'
    ).bind(linkRow.shared_rid, lastSyncAt).first();
    if (sharedRow) mergedRoutines.push(sharedRow);
  }

  const setsMap = {};
  for (const row of setRows) {
    const parsed = safeJsonParse(row.sets_json, {});
    setsMap[row.date] = setsMap[row.date] || {};
    setsMap[row.date][row.entry_key] = {
      id: row.entry_key, n: row.ex_name, s: parsed.s,
      done: parsed.done || [], v: parsed.v || [], reps: parsed.reps || [], updatedAt: row.updated_at
    };
  }

  const mealsMap = {};
  for (const row of mealRows) {
    mealsMap[row.date] = mealsMap[row.date] || [];
    mealsMap[row.date].push({
      id: row.id, n: row.name, p: row.portion || '', k: row.kcal,
      pr: row.protein, cb: row.carbs, gr: row.fat, ok: !!row.ok, updatedAt: row.updated_at
    });
  }

  const bodyW = [], bodyM = [];
  for (const row of bodyRows) {
    const parsed = safeJsonParse(row.payload_json, {});
    const item = { ...parsed, id: row.id, d: row.date, updatedAt: row.updated_at };
    if (row.kind === 'weight') bodyW.push(item);
    else bodyM.push(item);
  }

  let partnerChange = null;
  if (linkRow) {
    const sessRow = await db.prepare('SELECT * FROM partner_sessions WHERE link_id = ? AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 1').bind(linkRow.id).first();
    const maxPtTs = Math.max(asNum(linkRow.updated_at, 0), sessRow ? asNum(sessRow.updated_at, 0) : 0);
    if (maxPtTs > lastSyncAt) {
      let displayPartnerName = linkRow.partner_name;
      let displayPartnerSex = linkRow.partner_sex;
      if (linkRow.user_b_id && linkRow.user_b_id === userId) {
        const userARow = await db.prepare('SELECT name, sex FROM users WHERE id = ?').bind(linkRow.user_a_id).first();
        if (userARow && userARow.name) displayPartnerName = userARow.name;
        if (userARow && userARow.sex) displayPartnerSex = userARow.sex;
      }
      partnerChange = {
        link: {
          id: linkRow.id, name: displayPartnerName, sex: displayPartnerSex,
          months: linkRow.cycle_months, code: linkRow.invite_code, start: linkRow.start_date,
          updatedAt: linkRow.updated_at
        },
        sharedRid: linkRow.shared_rid,
        bSets: sessRow ? safeJsonParse(sessRow.b_sets_json, {}) : {},
        wod: sessRow ? safeJsonParse(sessRow.wod_json, null) : null,
        badges: sessRow ? safeJsonParse(sessRow.badges_json, []) : [],
        updatedAt: maxPtTs
      };
    }
  }

  const incomingQueue = Array.isArray(payload.syncQueue)
    ? payload.syncQueue
    : (Array.isArray(payload.queue) ? payload.queue : []);
  const syncedOpIds = incomingQueue
    .filter(q => q && q.opId && q.status === 'pending')
    .map(q => String(q.opId));

  return json({
    ok: true,
    syncedOpIds,
    serverTime,
    changes: {
      user: userRow ? {
        id: userRow.id, name: userRow.name, sex: userRow.sex, age: userRow.age,
        height: userRow.height, goal: userRow.goal, macros: safeJsonParse(userRow.macros_json, { p: 150, c: 220, g: 70 }),
        plan: userRow.plan, metaName: userRow.meta_name || '', updatedAt: userRow.updated_at
      } : null,
      routines: mergedRoutines.map(r => ({
        id: r.id, name: r.name, days: safeJsonParse(r.days_json, []),
        start: r.start_date, until: r.until_date, ex: safeJsonParse(r.ex_json, []), updatedAt: r.updated_at
      })),
      sets: setsMap,
      meals: mealsMap,
      body: { w: bodyW, m: bodyM },
      notes: noteRows.map(n => ({ id: n.id, d: n.date, t: n.text, updatedAt: n.updated_at })),
      goals: goalRows.map(g => ({ id: g.id, t: g.title, a: g.start_val, m: g.target_val, c: g.current_val, u: g.unit, updatedAt: g.updated_at })),
      customPlans: planRows.map(cp => ({
        id: cp.id, name: cp.name, macros: safeJsonParse(cp.macros_json, {}), meals: safeJsonParse(cp.meals_json, []), updatedAt: cp.updated_at
      })),
      customExercises: cxRows.map(cx => ({
        id: cx.id, n: cx.name, m1: safeJsonParse(cx.m1_json, []), m2: safeJsonParse(cx.m2_json, []), d: cx.description || '', i: '', updatedAt: cx.updated_at
      })),
      partner: partnerChange,
      tombstones: tombRows.map(t => ({ id: t.ref_id, entity: t.entity, refId: t.ref_id, deletedAt: t.deleted_at }))
    }
  });
  } catch (err) {
    const dev = isDevRequest(request, env);
    return json(
      {
        ok: false,
        error: 'Error interno al sincronizar.',
        ...(dev ? { detail: err && err.message ? err.message : String(err) } : {})
      },
      500
    );
  }
}

