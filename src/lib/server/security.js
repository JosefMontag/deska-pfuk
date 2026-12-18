const ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';

export async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(String(input ?? ''));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashId(value, env) {
  if (!value) return '';
  const salt = env?.HASH_SALT || 'dev-local-salt';
  return sha256Hex(`${salt}:${value}`);
}

export function getClientIp(request) {
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return '127.0.0.1';
}

export function generateShortId(len = 6) {
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += ALPHABET[buf[i] % ALPHABET.length];
  }
  return out;
}

export async function verifyTurnstile(token, ip, env) {
  const secret = env?.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return { ok: true, skipped: true };
  }
  if (!token || typeof token !== 'string') {
    return { ok: false, error: 'Chybí ověření proti botům.' };
  }
  try {
    const body = new URLSearchParams({
      secret,
      response: token,
      remoteip: ip || ''
    });
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body
    });
    const data = await res.json();
    if (!data.success) {
      return { ok: false, error: 'Ověření proti botům neprošlo, zkus to znovu.' };
    }
    return { ok: true, skipped: false };
  } catch (err) {
    console.error('Turnstile verify error:', err);
    return { ok: false, error: 'Nepodařilo se ověřit Turnstile.' };
  }
}

export function isAdmin(cookies, env) {
  const expected = env?.ADMIN_TOKEN;
  if (!expected || expected.length < 6) return false;
  const provided = cookies.get('deska_admin') || '';
  if (provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

export async function checkRateLimit(db, ipHash) {
  if (!db || !ipHash) return { ok: true };
  const row10m = await db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM proposals
       WHERE ip_hash = ? AND created_at > datetime('now', '-10 minutes')`
    )
    .bind(ipHash)
    .first();
  if ((row10m?.cnt ?? 0) >= 5) {
    return { ok: false, error: 'Příliš mnoho návrhů za krátkou dobu. Zkus to za chvíli.' };
  }

  const row24h = await db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM proposals
       WHERE ip_hash = ? AND created_at > datetime('now', '-24 hours')`
    )
    .bind(ipHash)
    .first();
  if ((row24h?.cnt ?? 0) >= 20) {
    return { ok: false, error: 'Denní limit návrhů z této adresy byl vyčerpán.' };
  }
  return { ok: true };
}

export async function checkBan(db, ipHash, fpHash) {
  if (!db) return null;
  const hashes = [ipHash, fpHash].filter(Boolean);
  if (!hashes.length) return null;

  const placeholders = hashes.map(() => '?').join(',');
  const rows = await db
    .prepare(
      `SELECT mode FROM bans
       WHERE target_hash IN (${placeholders})
         AND (expires_at IS NULL OR expires_at > datetime('now'))`
    )
    .bind(...hashes)
    .all();

  const modes = (rows?.results || []).map((r) => r.mode);
  if (modes.includes('block')) return 'block';
  if (modes.includes('shadow')) return 'shadow';
  return null;
}

export function validateJpegBase64(b64) {
  if (!b64 || typeof b64 !== 'string') return null;
  const clean = b64.replace(/\s+/g, '');
  if (!clean || clean.length > 600000) return null;
  if (!/^[A-Za-z0-9+/]+=*$/.test(clean)) return null;
  try {
    const bin = atob(clean.slice(0, 12));
    if (
      bin.length < 3 ||
      bin.charCodeAt(0) !== 0xff ||
      bin.charCodeAt(1) !== 0xd8 ||
      bin.charCodeAt(2) !== 0xff
    ) {
      return null;
    }
    return clean;
  } catch {
    return null;
  }
}

export function decodeBase64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}
