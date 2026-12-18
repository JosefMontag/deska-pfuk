import { redirect } from '@sveltejs/kit';
import { env } from 'cloudflare:workers';
import { decodeBase64ToBytes, isAdmin } from '#lib/server/security.js';

export async function GET({ params, cookies }) {
  const db = env?.DB;
  if (!db) {
    throw redirect(302, '/og-image.jpg');
  }

  const proposal = await db
    .prepare(`SELECT status FROM proposals WHERE id = ?`)
    .bind(params.id)
    .first();

  if (!proposal) {
    return new Response('Not found', { status: 404 });
  }

  if (proposal.status !== 'published' && !isAdmin(cookies, env)) {
    return new Response('Not found', { status: 404 });
  }

  const ogRow = await db
    .prepare(`SELECT data_b64 FROM og_images WHERE proposal_id = ?`)
    .bind(params.id)
    .first();

  if (!ogRow?.data_b64) {
    throw redirect(302, '/og-image.jpg');
  }

  const bytes = decodeBase64ToBytes(ogRow.data_b64);
  return new Response(bytes, {
    status: 200,
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=86400'
    }
  });
}
