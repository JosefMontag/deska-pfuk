import { json } from '@sveltejs/kit';
import { env } from 'cloudflare:workers';
import { getModerationMode, validateProposal } from '#lib/server/proposals.js';
import { notifyAdmin } from '#lib/server/notify.js';
import {
  checkBan,
  checkRateLimit,
  generateShortId,
  getClientIp,
  hashId,
  validateJpegBase64,
  verifyTurnstile
} from '#lib/server/security.js';

export async function POST({ request, url }) {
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

  const ip = getClientIp(request);
  const turnstile = await verifyTurnstile(body?.turnstile_token, ip, env);
  if (!turnstile.ok) {
    return json({ error: turnstile.error }, { status: 400 });
  }

  const validation = validateProposal(body);
  if (!validation.ok) {
    return json({ error: validation.error }, { status: 400 });
  }
  const clean = validation.data;

  const ipHash = await hashId(ip, env);
  const fpHash = body?.fp ? await hashId(String(body.fp).slice(0, 128), env) : '';

  const banMode = await checkBan(db, ipHash, fpHash);
  if (banMode === 'block') {
    return json({ error: 'Odesílání návrhů z tohoto zařízení bylo dočasně omezeno.' }, { status: 403 });
  }

  const rate = await checkRateLimit(db, ipHash);
  if (!rate.ok) {
    return json({ error: rate.error }, { status: 429 });
  }

  const modMode = await getModerationMode(db);
  let status = modMode === 'pre' ? 'pending' : 'published';
  if (banMode === 'shadow') {
    status = 'shadow';
  }

  let id = generateShortId(6);
  for (let attempt = 0; attempt < 4; attempt++) {
    const existing = await db.prepare(`SELECT id FROM proposals WHERE id = ?`).bind(id).first();
    if (!existing) break;
    id = generateShortId(6);
  }

  await db
    .prepare(
      `INSERT INTO proposals (
         id, text, font_id, scale, tracking, per_line_fit, uppercase,
         stone_color, text_color, author_name, note, status, ip_hash, fp_hash
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      clean.text,
      clean.font_id,
      clean.scale,
      clean.tracking,
      clean.per_line_fit,
      clean.uppercase,
      clean.stone_color,
      clean.text_color,
      clean.author_name,
      clean.note,
      status,
      ipHash,
      fpHash || null
    )
    .run();

  const ogB64 = validateJpegBase64(body?.og_jpeg_b64);
  if (ogB64) {
    await db
      .prepare(
        `INSERT INTO og_images (proposal_id, data_b64) VALUES (?, ?)
         ON CONFLICT(proposal_id) DO UPDATE SET data_b64 = excluded.data_b64`
      )
      .bind(id, ogB64)
      .run();
  }

  await notifyAdmin(env, {
    subject: `[Vytesáno do kamene] Nový návrh (${status}): ${clean.text.replace(/\s+/g, ' ').slice(0, 60)}`,
    text: [
      `ID: ${id}`,
      `Stav: ${status}`,
      `Podpis: ${clean.author_name}`,
      `Nápis:\n${clean.text}`,
      clean.note ? `Sdělení:\n${clean.note}` : '',
      `Detail: ${url.origin}/n/${id}`,
      `Správa: ${url.origin}/admin`
    ]
      .filter(Boolean)
      .join('\n\n')
  });

  return json({
    id,
    status: status === 'shadow' ? 'published' : status
  });
}
