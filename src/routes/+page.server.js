import { env } from 'cloudflare:workers';
import { listProposals } from '#lib/server/proposals.js';
import { getClientIp, hashId } from '#lib/server/security.js';

export async function load({ url, request }) {
  const sort = url.searchParams.get('sort') === 'new' ? 'new' : 'top';
  const db = env?.DB;
  if (!db) {
    return {
      sort,
      proposals: [],
      dbMissing: true
    };
  }

  const ipHash = await hashId(getClientIp(request), env);
  const proposals = await listProposals(db, { sort, viewerIpHash: ipHash });
  return {
    sort,
    proposals,
    dbMissing: false
  };
}
