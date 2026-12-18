import { json } from '@sveltejs/kit';
import { env } from 'cloudflare:workers';
import { REACTIONS } from '#lib/constants.js';
import { getReactionCounts } from '#lib/server/proposals.js';
import { getClientIp, hashId } from '#lib/server/security.js';

const VALID_KINDS = new Set(REACTIONS.map((r) => r.id));

export async function POST({ params, request }) {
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

  const kind = String(body?.kind || '');
  if (!VALID_KINDS.has(kind)) {
    return json({ error: 'Neplatný typ reakce.' }, { status: 400 });
  }

  const exists = await db
    .prepare(`SELECT id FROM proposals WHERE id = ?`)
    .bind(params.id)
    .first();
  if (!exists) {
    return json({ error: 'Návrh neexistuje.' }, { status: 404 });
  }

  const fp = body?.fp ? String(body.fp).slice(0, 128) : '';
  const ip = getClientIp(request);
  const voterHash = await hashId(fp || ip, env);

  const existing = await db
    .prepare(`SELECT 1 FROM reactions WHERE proposal_id = ? AND kind = ? AND voter_hash = ?`)
    .bind(params.id, kind, voterHash)
    .first();

  let active;
  if (existing) {
    await db
      .prepare(`DELETE FROM reactions WHERE proposal_id = ? AND kind = ? AND voter_hash = ?`)
      .bind(params.id, kind, voterHash)
      .run();
    active = false;
  } else {
    await db
      .prepare(`INSERT INTO reactions (proposal_id, kind, voter_hash) VALUES (?, ?, ?)`)
      .bind(params.id, kind, voterHash)
      .run();
    active = true;
  }

  const counts = await getReactionCounts(db, params.id);
  return json({ counts, active });
}
