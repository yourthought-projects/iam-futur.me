import {
  json, randomHex, hashPassword, verifyPassword, extractToken, sha256Hex,
  buildSessionCookie, createSession, getAuthenticatedSession, isValidEmail, isValidId
} from '../_auth.js';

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
    if (!env || !env.DB) {
      return json({ ok: false, error: 'Database binding DB is not configured.' }, 503);
    }

    if (request.method === 'GET') {
      const session = await getAuthenticatedSession(request, env);
      if (!session) return json({ ok: true, authenticated: false });
      return json({ ok: true, authenticated: true, user: { userId: session.userId, email: session.email } });
    }

    if (request.method !== 'POST') {
      return json({ ok: false, error: 'Method Not Allowed' }, 405, { Allow: 'GET, POST' });
    }

    let body;
    try {
      const raw = await request.text();
      if (!raw || !raw.trim()) {
        return json({ ok: false, error: 'El cuerpo JSON está vacío.' }, 400);
      }
      if (raw.length > 16384) {
        return json({ ok: false, error: 'Payload too large.' }, 413);
      }
      body = JSON.parse(raw);
    } catch {
      return json({ ok: false, error: 'JSON inválido en la solicitud.' }, 400);
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return json({ ok: false, error: 'El cuerpo debe ser un objeto JSON válido.' }, 400);
    }

    const action = typeof body.action === 'string' ? body.action.trim() : '';
    if (!['register', 'login', 'logout'].includes(action)) {
      return json({ ok: false, error: 'Acción faltante o no soportada (usa register, login o logout).' }, 400);
    }

    if (action === 'logout') {
      const token = extractToken(request);
      if (token) {
        const tokenHash = await sha256Hex(token);
        await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
      }
      return json(
        { ok: true, authenticated: false },
        200,
        { 'Set-Cookie': buildSessionCookie(request, '', 0) }
      );
    }

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return json({ ok: false, error: 'Faltan correo electrónico o contraseña.' }, 400);
    }
    if (!isValidEmail(email)) {
      return json({ ok: false, error: 'Correo electrónico no válido.' }, 400);
    }
    if (password.length < 8 || password.length > 128) {
      return json({ ok: false, error: 'La contraseña debe tener entre 8 y 128 caracteres.' }, 400);
    }

    const now = Date.now();

    if (action === 'register') {
      const existing = await env.DB.prepare('SELECT id FROM accounts WHERE email = ?').bind(email).first();
      if (existing) {
        return json({ ok: false, error: 'Este correo ya está registrado. Inicia sesión.' }, 409);
      }
      const accountId = 'acc_' + randomHex(12);
      const localUid = isValidId(body.localUserId) ? body.localUserId : 'usr_' + randomHex(12);
      const uidTaken = await env.DB.prepare('SELECT id FROM accounts WHERE user_id = ?').bind(localUid).first();
      const userId = uidTaken ? 'usr_' + randomHex(12) : localUid;
      const { hash, salt } = await hashPassword(password);

      await env.DB.prepare(
        'INSERT INTO accounts (id, email, password_hash, password_salt, user_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).bind(accountId, email, hash, salt, userId, now, now).run();

      const { token } = await createSession(env, accountId, userId);
      return json(
        { ok: true, authenticated: true, user: { userId, email } },
        201,
        { 'Set-Cookie': buildSessionCookie(request, token) }
      );
    }

    const account = await env.DB.prepare(
      'SELECT id, email, password_hash, password_salt, user_id FROM accounts WHERE email = ?'
    ).bind(email).first();

    if (!account) {
      return json({ ok: false, error: 'Credenciales inválidas.' }, 401);
    }
    const valid = await verifyPassword(password, account.password_hash, account.password_salt);
    if (!valid) {
      return json({ ok: false, error: 'Credenciales inválidas.' }, 401);
    }

    const { token } = await createSession(env, account.id, account.user_id);
    return json(
      { ok: true, authenticated: true, user: { userId: account.user_id, email: account.email } },
      200,
      { 'Set-Cookie': buildSessionCookie(request, token) }
    );
  } catch (err) {
    const dev = isDevRequest(request, env);
    return json(
      {
        ok: false,
        error: 'Error interno al procesar la sesión.',
        ...(dev ? { detail: err && err.message ? err.message : String(err) } : {})
      },
      500
    );
  }
}
