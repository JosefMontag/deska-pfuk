<script>
  import { onMount } from 'svelte';
  import { REACTIONS } from '#lib/constants.js';
  import { getClientFingerprint, getLocalReactions, setLocalReaction } from '#lib/clientId.js';

  function normalizeCounts(src) {
    const out = {};
    for (const r of REACTIONS) {
      out[r.id] = Number(src?.[r.id] || 0);
    }
    return out;
  }

  let {
    proposalId,
    counts = normalizeCounts(null),
    compact = false
  } = $props();

  let localCounts = $state(normalizeCounts(null));
  let mine = $state([]);
  let busyKind = $state('');

  $effect(() => {
    localCounts = normalizeCounts(counts);
  });

  onMount(() => {
    mine = getLocalReactions(proposalId);
  });

  async function toggle(kind) {
    if (busyKind) return;
    busyKind = kind;

    const wasActive = mine.includes(kind);
    const nextActive = !wasActive;
    mine = nextActive ? [...mine, kind] : mine.filter((k) => k !== kind);
    localCounts = {
      ...localCounts,
      [kind]: Math.max(0, (localCounts[kind] || 0) + (nextActive ? 1 : -1))
    };
    setLocalReaction(proposalId, kind, nextActive);

    try {
      const fp = await getClientFingerprint();
      const res = await fetch(`/api/proposals/${encodeURIComponent(proposalId)}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, fp })
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.counts) {
          localCounts = data.counts;
        }
        if (typeof data?.active === 'boolean') {
          const has = mine.includes(kind);
          if (data.active && !has) mine = [...mine, kind];
          if (!data.active && has) mine = mine.filter((k) => k !== kind);
          setLocalReaction(proposalId, kind, data.active);
        }
      }
    } catch {
      // Revert on network failure
      mine = wasActive ? [...mine, kind] : mine.filter((k) => k !== kind);
      localCounts = {
        ...localCounts,
        [kind]: Math.max(0, (localCounts[kind] || 0) + (wasActive ? 1 : -1))
      };
      setLocalReaction(proposalId, kind, wasActive);
    } finally {
      busyKind = '';
    }
  }
</script>

<div class="reactions" class:compact>
  {#each REACTIONS as r}
    {@const active = mine.includes(r.id)}
    <button
      type="button"
      class="react-btn"
      class:active
      disabled={busyKind === r.id}
      onclick={() => toggle(r.id)}
    >
      <span class="react-label">{r.label}</span>
      <span class="react-count">{localCounts[r.id] || 0}</span>
    </button>
  {/each}
</div>

<style>
  .reactions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .react-btn {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 5px 10px;
    border: 1px solid var(--border);
    border-radius: 0;
    background: var(--surface);
    color: var(--text);
    font-family: var(--font-meta);
    font-size: 0.78rem;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
  }

  .compact {
    gap: 4px;
    flex-wrap: wrap;
  }

  .compact .react-btn {
    padding: 3px 6px;
    font-size: 0.7rem;
    gap: 4px;
    white-space: nowrap;
  }

  .react-btn:hover {
    background: #efefea;
    border-color: var(--border);
  }

  .react-btn.active {
    background: var(--accent);
    border-color: var(--border);
    color: #fff;
  }

  .react-count {
    font-variant-numeric: tabular-nums;
    opacity: 0.85;
    font-weight: 600;
  }
</style>
