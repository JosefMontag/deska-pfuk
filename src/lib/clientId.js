const CID_KEY = 'deska_cid';
const REACTIONS_KEY = 'deska_reactions';

export async function getClientFingerprint() {
  if (typeof window === 'undefined') return '';
  let cid = '';
  try {
    cid = localStorage.getItem(CID_KEY) || '';
    if (!cid) {
      cid = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now();
      localStorage.setItem(CID_KEY, cid);
    }
  } catch {
    cid = 'anon';
  }

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  const raw = `${cid}|${screen?.width || 0}x${screen?.height || 0}|${tz}|${navigator.language || ''}`;

  try {
    if (crypto?.subtle) {
      const bytes = new TextEncoder().encode(raw);
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fallback for non-secure contexts
  }
  return cid;
}

export function getLocalReactions(proposalId) {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(REACTIONS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return Array.isArray(map[proposalId]) ? map[proposalId] : [];
  } catch {
    return [];
  }
}

export function setLocalReaction(proposalId, kind, active) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(REACTIONS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const cur = new Set(Array.isArray(map[proposalId]) ? map[proposalId] : []);
    if (active) cur.add(kind);
    else cur.delete(kind);
    map[proposalId] = Array.from(cur);
    localStorage.setItem(REACTIONS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}
