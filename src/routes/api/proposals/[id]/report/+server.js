import { json } from '@sveltejs/kit';
import { env } from 'cloudflare:workers';
import { LIMITS } from '#lib/constants.js';
import { notifyAdmin } from '#lib/server/notify.js';
import { getClientIp, hashId } from '#lib/server/security.js';

export async function POST({ params, request, url }) {
  const db = env?.DB;
  if (!db) {
    return json({ error: 'Databáze není dostupná.' }, { status: 503 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Neplatný JSON.' }, { status: 400 });
  }

  const proposal = await db
    .prepare(`SELECT id, text FROM proposals WHERE id = ?`)
    .bind(params.id)
    .first();
  if (!proposal) {
    return json({ error: 'Návrh nebyl nalezen.' }, { status: 404 });
  }

  const reason =
    typeof body?.reason === 'string'
      ? body.reason.trim().slice(0, LIMITS.maxReportReason)
      : '';
  const reporterHash = await hashId(body?.fp || getClientIp(request), env);

  await db
    .prepare(`INSERT INTO reports (proposal_id, reason, reporter_hash) VALUES (?, ?, ?)`)
    .bind(params.id, reason, reporterHash)
    .run();

  await notifyAdmin(env, {
    subject: `[Vytesáno do kamene] Nahlášení návrhu ${params.id}`,
    text: [
      `Nápis: ${proposal.text}`,
      reason ? `Důvod: ${reason}` : 'Bez uvedeného důvodu.',
      `Detail: ${url.origin}/n/${params.id}`,
      `Správa: ${url.origin}/admin`
    ].join('\n\n')
  });

  return json({ ok: true });
}
