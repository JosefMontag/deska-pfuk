import { fail } from '@sveltejs/kit';
import { env } from 'cloudflare:workers';
import { getModerationMode, listProposals, setModerationMode } from '#lib/server/proposals.js';
import { isAdmin } from '#lib/server/security.js';

export async function load({ cookies }) {
  const db = env?.DB;
  const loggedIn = isAdmin(cookies, env);

  if (!loggedIn) {
    return {
      loggedIn: false,
      adminConfigured: Boolean(env?.ADMIN_TOKEN && env.ADMIN_TOKEN.length >= 6)
    };
  }

  if (!db) {
    return {
      loggedIn: true,
      dbMissing: true,
      mode: 'post',
      proposals: [],
      reports: [],
      bans: []
    };
  }

  const [mode, proposals, reportsRes, bansRes] = await Promise.all([
    getModerationMode(db),
    listProposals(db, { sort: 'new', includeAll: true, limit: 150 }),
    db
      .prepare(
        `SELECT r.*, p.text AS proposal_text
         FROM reports r
         LEFT JOIN proposals p ON p.id = r.proposal_id
         ORDER BY r.created_at DESC
         LIMIT 50`
      )
      .all(),
    db.prepare(`SELECT * FROM bans ORDER BY created_at DESC LIMIT 50`).all()
  ]);

  return {
    loggedIn: true,
    dbMissing: false,
    mode,
    proposals,
    reports: reportsRes?.results || [],
    bans: bansRes?.results || []
  };
}

export const actions = {
  login: async ({ request, cookies }) => {
    const expected = env?.ADMIN_TOKEN;
    if (!expected || expected.length < 6) {
      return fail(500, { error: 'Na serveru není nastavený ADMIN_TOKEN (min. 6 znaků).' });
    }
    const form = await request.formData();
    const token = String(form.get('token') || '');
    if (token !== expected) {
      return fail(403, { error: 'Nesprávné heslo.' });
    }
    cookies.set('deska_admin', expected, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7
    });
    return { ok: true };
  },

  logout: async ({ cookies }) => {
    cookies.delete('deska_admin', { path: '/' });
    return { ok: true };
  },

  toggleMode: async ({ cookies, request }) => {
    if (!isAdmin(cookies, env)) return fail(403, { error: 'Nepřihlášen.' });
    const db = env?.DB;
    if (!db) return fail(503, { error: 'Chybí DB.' });
    const form = await request.formData();
    const nextMode = form.get('mode') === 'pre' ? 'pre' : 'post';
    await setModerationMode(db, nextMode);
    return { ok: true };
  },

  setStatus: async ({ cookies, request }) => {
    if (!isAdmin(cookies, env)) return fail(403, { error: 'Nepřihlášen.' });
    const db = env?.DB;
    const form = await request.formData();
    const id = String(form.get('id') || '');
    const status = String(form.get('status') || '');
    if (!id || !['published', 'hidden', 'pending', 'shadow'].includes(status)) {
      return fail(400, { error: 'Neplatný parametr.' });
    }
    await db.prepare(`UPDATE proposals SET status = ? WHERE id = ?`).bind(status, id).run();
    return { ok: true };
  },

  anonymize: async ({ cookies, request }) => {
    if (!isAdmin(cookies, env)) return fail(403, { error: 'Nepřihlášen.' });
    const db = env?.DB;
    const form = await request.formData();
    const id = String(form.get('id') || '');
    if (!id) return fail(400, { error: 'Chybí ID.' });
    await db.prepare(`UPDATE proposals SET author_name = 'Anonym' WHERE id = ?`).bind(id).run();
    return { ok: true };
  },

  delete: async ({ cookies, request }) => {
    if (!isAdmin(cookies, env)) return fail(403, { error: 'Nepřihlášen.' });
    const db = env?.DB;
    const form = await request.formData();
    const id = String(form.get('id') || '');
    if (!id) return fail(400, { error: 'Chybí ID.' });
    await db.prepare(`DELETE FROM proposals WHERE id = ?`).bind(id).run();
    return { ok: true };
  },

  ban: async ({ cookies, request }) => {
    if (!isAdmin(cookies, env)) return fail(403, { error: 'Nepřihlášen.' });
    const db = env?.DB;
    const form = await request.formData();
    const targetHash = String(form.get('target_hash') || '');
    const targetType = form.get('target_type') === 'fp' ? 'fp' : 'ip';
    const mode = form.get('mode') === 'shadow' ? 'shadow' : 'block';
    const hours = Number(form.get('hours') || 24);
    const reason = String(form.get('reason') || 'Moderace').slice(0, 200);
    if (!targetHash) return fail(400, { error: 'Návrh nemá uložený hash odesílatele.' });

    if (hours > 0) {
      await db
        .prepare(
          `INSERT INTO bans (target_hash, target_type, mode, reason, expires_at)
           VALUES (?, ?, ?, ?, datetime('now', ?))`
        )
        .bind(targetHash, targetType, mode, reason, `+${Math.round(hours)} hours`)
        .run();
    } else {
      await db
        .prepare(
          `INSERT INTO bans (target_hash, target_type, mode, reason, expires_at)
           VALUES (?, ?, ?, ?, NULL)`
        )
        .bind(targetHash, targetType, mode, reason)
        .run();
    }
    return { ok: true };
  },

  unban: async ({ cookies, request }) => {
    if (!isAdmin(cookies, env)) return fail(403, { error: 'Nepřihlášen.' });
    const db = env?.DB;
    const form = await request.formData();
    const id = Number(form.get('ban_id'));
    if (!Number.isFinite(id)) return fail(400, { error: 'Neplatné ID banu.' });
    await db.prepare(`DELETE FROM bans WHERE id = ?`).bind(id).run();
    return { ok: true };
  }
};
