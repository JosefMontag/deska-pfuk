<script>
  import { onMount } from 'svelte';
  import { REACTIONS } from '#lib/constants.js';
  import { getClientFingerprint, getLocalReactions, setLocalReaction } from '#lib/clientId.js';

  let {
    proposalId,
    counts = { like: 0, funny: 0, wall: 0 },
    compact = false
  } = $props();

  let localCounts = $state({ like: 0, funny: 0, wall: 0 });
  let mine = $state([]);
  let busyKind = $state('');

  $effect(() => {
    localCounts = {
      like: Number(counts?.like || 0),
      funny: Number(counts?.funny || 0),
      wall: Number(counts?.wall || 0)
    };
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
    gap: 6px;
    padding: 5px 10px;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: #fff;
    color: var(--text);
    font-size: 0.82rem;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.12s ease, border-color 0.12s ease;
  }

  .compact .react-btn {
    padding: 4px 9px;
    font-size: 0.78rem;
  }

  .react-btn:hover {
    background: #f0efe9;
    border-color: #bbb8af;
  }

  .react-btn.active {
    background: var(--accent);
    border-color: var(--accent);
    color: #fff;
  }

  .react-count {
    font-variant-numeric: tabular-nums;
    opacity: 0.85;
    font-weight: 600;
  }
</style>
