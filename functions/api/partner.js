import { json, getAuthenticatedSession } from './_auth.js';

function isDevRequest(request, env) {
  if (env && (env.ENVIRONMENT === 'development' || env.DEV === 'true')) return true;
  try {
    const host = new URL(request.url).hostname;
    return host === 'localhost' || host === '127.0.0.1' || host === '::1';
  } catch {
    return false;
  }
}

function safeJsonParse(str, fallback) {
  try { return JSON.parse(str); } catch { return fallback; }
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
      return json({ ok: false, error: 'Inicia sesión en la nube para unirte a un equipo.' }, 401);
    }

    let body;
    try {
      const raw = await request.text();
      if (!raw || !raw.trim()) return json({ ok: false, error: 'El cuerpo JSON está vacío.' }, 400);
      if (raw.length > 8192) return json({ ok: false, error: 'Payload too large.' }, 413);
      body = JSON.parse(raw);
    } catch {
      return json({ ok: false, error: 'JSON inválido en la solicitud.' }, 400);
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return json({ ok: false, error: 'El cuerpo debe ser un objeto JSON válido.' }, 400);
    }

    if (body.action !== 'join') {
      return json({ ok: false, error: 'Acción no soportada (usa action: "join").' }, 400);
    }

    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    if (!code || code.length < 4 || code.length > 40 || !/^[A-Z0-9-]+$/.test(code)) {
      return json({ ok: false, error: 'Código de equipo no válido.' }, 400);
    }

    const db = env.DB;
    const linkRow = await db.prepare(
      'SELECT * FROM partner_links WHERE UPPER(invite_code) = ? AND deleted_at IS NULL'
    ).bind(code).first();

    if (!linkRow) {
      return json({ ok: false, error: 'Código de equipo no encontrado o inactivo.' }, 404);
    }
    if (linkRow.user_a_id === session.userId) {
      return json({ ok: false, error: 'No puedes vincularte usando tu propio código de equipo.' }, 400);
    }
    if (linkRow.user_b_id && linkRow.user_b_id !== session.userId) {
      return json({ ok: false, error: 'Este código de equipo ya fue utilizado por otro usuario.' }, 409);
    }

    const now = Date.now();
    await db.prepare(
      'UPDATE partner_links SET user_b_id = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL'
    ).bind(session.userId, now, linkRow.id).run();

    const userARow = await db.prepare('SELECT name, sex FROM users WHERE id = ?').bind(linkRow.user_a_id).first();
    let partnerDisplayName = userARow && userARow.name ? String(userARow.name).trim() : '';
    if (!partnerDisplayName) {
      const accARow = await db.prepare('SELECT email FROM accounts WHERE user_id = ?').bind(linkRow.user_a_id).first();
      partnerDisplayName = accARow && accARow.email ? String(accARow.email).split('@')[0] : 'Partner';
    }

    let sharedRoutine = null;
    if (linkRow.shared_rid) {
      const rRow = await db.prepare(
        'SELECT * FROM routines WHERE id = ? AND user_id = ? AND deleted_at IS NULL'
      ).bind(linkRow.shared_rid, linkRow.user_a_id).first();
      if (rRow) {
        sharedRoutine = {
          id: rRow.id,
          name: rRow.name,
          days: safeJsonParse(rRow.days_json, []),
          start: rRow.start_date,
          until: rRow.until_date,
          ex: safeJsonParse(rRow.ex_json, []),
          updatedAt: rRow.updated_at
        };
      }
    }

    return json({
      ok: true,
      link: {
        id: linkRow.id,
        name: partnerDisplayName,
        sex: (userARow && userARow.sex === 'f') ? 'f' : 'm',
        months: linkRow.cycle_months || 1,
        code: linkRow.invite_code,
        start: linkRow.start_date,
        sharedRid: linkRow.shared_rid || null,
        updatedAt: now
      },
      sharedRoutine
    });
  } catch (err) {
    const dev = isDevRequest(request, env);
    return json(
      {
        ok: false,
        error: 'Error interno al procesar el vínculo de equipo.',
        ...(dev ? { detail: err && err.message ? err.message : String(err) } : {})
      },
      500
    );
  }
}

