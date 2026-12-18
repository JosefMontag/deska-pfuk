import { FONTS, LIMITS, ORIG_GOLD_HEX } from '#lib/constants.js';

const FONT_IDS = new Set(FONTS.map((f) => f.id));
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export async function getModerationMode(db) {
  if (!db) return 'post';
  const row = await db
    .prepare(`SELECT value FROM settings WHERE key = 'moderation_mode'`)
    .first();
  return row?.value === 'pre' ? 'pre' : 'post';
}

export async function setModerationMode(db, mode) {
  const val = mode === 'pre' ? 'pre' : 'post';
  await db
    .prepare(
      `INSERT INTO settings (key, value) VALUES ('moderation_mode', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    )
    .bind(val)
    .run();
  return val;
}

export function validateProposal(body) {
  const rawText = typeof body?.text === 'string' ? body.text.replace(/\r/g, '').trim() : '';
  if (!rawText) {
    return { ok: false, error: 'Nápis nesmí být prázdný.' };
  }
  if (rawText.length > LIMITS.maxText) {
    return { ok: false, error: `Nápis je příliš dlouhý (max ${LIMITS.maxText} znaků).` };
  }

  const fontId = FONT_IDS.has(body?.font_id) ? body.font_id : FONTS[0].id;
  const scaleNum = Number(body?.scale);
  const scale = Number.isFinite(scaleNum) ? Math.min(1.25, Math.max(0.65, scaleNum)) : 1.0;

  const trackNum = Number(body?.tracking);
  const tracking = Number.isFinite(trackNum) ? Math.min(0.14, Math.max(-0.02, trackNum)) : 0.065;

  const perLineFit = body?.per_line_fit === false || body?.per_line_fit === 0 ? 0 : 1;
  const uppercase = body?.uppercase === false || body?.uppercase === 0 ? 0 : 1;

  let stoneColor = null;
  if (typeof body?.stone_color === 'string' && HEX_RE.test(body.stone_color.trim())) {
    stoneColor = body.stone_color.trim().toLowerCase();
  }

  const textColor =
    typeof body?.text_color === 'string' && HEX_RE.test(body.text_color.trim())
      ? body.text_color.trim().toLowerCase()
      : ORIG_GOLD_HEX;

  const rawAuthor = typeof body?.author_name === 'string' ? body.author_name.trim() : '';
  const authorName = rawAuthor ? rawAuthor.slice(0, LIMITS.maxAuthor) : 'Anonym';

  const rawNote = typeof body?.note === 'string' ? body.note.replace(/\r/g, '').trim() : '';
  if (rawNote.length > LIMITS.maxNote) {
    return { ok: false, error: `Sdělení je příliš dlouhé (max ${LIMITS.maxNote} znaků).` };
  }

  return {
    ok: true,
    data: {
      text: rawText,
      font_id: fontId,
      scale,
      tracking,
      per_line_fit: perLineFit,
      uppercase,
      stone_color: stoneColor,
      text_color: textColor,
      author_name: authorName,
      note: rawNote
    }
  };
}

function mapProposalRow(row) {
  if (!row) return null;
  const like = Number(row.like_count || 0);
  const funny = Number(row.funny_count || 0);
  const wall = Number(row.wall_count || 0);
  const neoliberal = Number(row.neoliberal_count || 0);
  const academic = Number(row.academic_count || 0);
  return {
    id: row.id,
    text: row.text,
    font_id: row.font_id,
    scale: Number(row.scale),
    tracking: Number(row.tracking),
    per_line_fit: Boolean(row.per_line_fit),
    uppercase: Boolean(row.uppercase),
    stone_color: row.stone_color || null,
    text_color: row.text_color || ORIG_GOLD_HEX,
    author_name: row.author_name || 'Anonym',
    note: row.note || '',
    status: row.status,
    ip_hash: row.ip_hash || null,
    fp_hash: row.fp_hash || null,
    created_at: row.created_at,
    counts: {
      like,
      funny,
      wall,
      neoliberal,
      academic,
      total: like + funny + wall + neoliberal + academic
    }
  };
}

const SELECT_WITH_COUNTS = `
  SELECT
    p.*,
    COALESCE(SUM(CASE WHEN r.kind = 'like' THEN 1 ELSE 0 END), 0) AS like_count,
    COALESCE(SUM(CASE WHEN r.kind = 'funny' THEN 1 ELSE 0 END), 0) AS funny_count,
    COALESCE(SUM(CASE WHEN r.kind = 'wall' THEN 1 ELSE 0 END), 0) AS wall_count,
    COALESCE(SUM(CASE WHEN r.kind = 'neoliberal' THEN 1 ELSE 0 END), 0) AS neoliberal_count,
    COALESCE(SUM(CASE WHEN r.kind = 'academic' THEN 1 ELSE 0 END), 0) AS academic_count
  FROM proposals p
  LEFT JOIN reactions r ON r.proposal_id = p.id
`;

export async function listProposals(
  db,
  { sort = 'top', viewerIpHash = null, viewerFpHash = null, includeAll = false, limit = 60 } = {}
) {
  if (!db) return [];

  let whereClause = '';
  const binds = [];
  if (!includeAll) {
    if (viewerIpHash || viewerFpHash) {
      whereClause = `WHERE (p.status = 'published' OR (p.status = 'shadow' AND (p.ip_hash = ? OR p.fp_hash = ?)))`;
      binds.push(viewerIpHash || '__none__', viewerFpHash || '__none__');
    } else {
      whereClause = `WHERE p.status = 'published'`;
    }
  }

  const orderClause =
    sort === 'new'
      ? `ORDER BY p.created_at DESC`
      : `ORDER BY (like_count + funny_count + wall_count + neoliberal_count + academic_count) DESC, p.created_at DESC`;

  binds.push(limit);

  const res = await db
    .prepare(
      `${SELECT_WITH_COUNTS}
       ${whereClause}
       GROUP BY p.id
       ${orderClause}
       LIMIT ?`
    )
    .bind(...binds)
    .all();

  return (res?.results || []).map(mapProposalRow);
}

export async function getProposal(
  db,
  id,
  { viewerIpHash = null, viewerFpHash = null, includeAll = false } = {}
) {
  if (!db || !id) return null;
  const row = await db
    .prepare(
      `${SELECT_WITH_COUNTS}
       WHERE p.id = ?
       GROUP BY p.id`
    )
    .bind(id)
    .first();

  if (!row) return null;
  if (!includeAll) {
    if (row.status === 'published') return mapProposalRow(row);
    if (
      row.status === 'shadow' &&
      ((viewerIpHash && row.ip_hash === viewerIpHash) ||
        (viewerFpHash && row.fp_hash === viewerFpHash))
    ) {
      return mapProposalRow(row);
    }
    return null;
  }
  return mapProposalRow(row);
}

export async function getReactionCounts(db, proposalId) {
  const row = await db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN kind = 'like' THEN 1 ELSE 0 END), 0) AS like_count,
         COALESCE(SUM(CASE WHEN kind = 'funny' THEN 1 ELSE 0 END), 0) AS funny_count,
         COALESCE(SUM(CASE WHEN kind = 'wall' THEN 1 ELSE 0 END), 0) AS wall_count,
         COALESCE(SUM(CASE WHEN kind = 'neoliberal' THEN 1 ELSE 0 END), 0) AS neoliberal_count,
         COALESCE(SUM(CASE WHEN kind = 'academic' THEN 1 ELSE 0 END), 0) AS academic_count
       FROM reactions
       WHERE proposal_id = ?`
    )
    .bind(proposalId)
    .first();

  const like = Number(row?.like_count || 0);
  const funny = Number(row?.funny_count || 0);
  const wall = Number(row?.wall_count || 0);
  const neoliberal = Number(row?.neoliberal_count || 0);
  const academic = Number(row?.academic_count || 0);
  return {
    like,
    funny,
    wall,
    neoliberal,
    academic,
    total: like + funny + wall + neoliberal + academic
  };
}
