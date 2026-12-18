import { error } from '@sveltejs/kit';
import { env } from 'cloudflare:workers';
import { getProposal } from '#lib/server/proposals.js';
import { getClientIp, hashId, isAdmin } from '#lib/server/security.js';

export async function load({ params, request, cookies, url }) {
  const db = env?.DB;
  if (!db) {
    throw error(503, 'Databáze není dostupná.');
  }

  const ipHash = await hashId(getClientIp(request), env);
  const admin = isAdmin(cookies, env);
  const proposal = await getProposal(db, params.id, {
    viewerIpHash: ipHash,
    includeAll: admin
  });

  if (!proposal) {
    throw error(404, 'Návrh nebyl nalezen.');
  }

  const oneLine = proposal.text.replace(/\s+/g, ' ').trim();
  const shortTitle = oneLine.length > 58 ? `${oneLine.slice(0, 55)}…` : oneLine;
  const desc = proposal.note
    ? proposal.note.replace(/\s+/g, ' ').trim().slice(0, 180)
    : `Návrh nového nápisu na desku PF UK. Podpis: ${proposal.author_name}.`;

  const origin = url.origin;

  return {
    proposal,
    og: {
      title: `„${shortTitle}“ | Vytesáno do kamene`,
      description: desc,
      image: `${origin}/api/proposals/${encodeURIComponent(proposal.id)}/og.jpg`,
      url: `${origin}/n/${encodeURIComponent(proposal.id)}`
    }
  };
}
