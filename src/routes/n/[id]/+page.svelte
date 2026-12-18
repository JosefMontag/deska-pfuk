<script>
  import { onMount } from 'svelte';
  import PlaqueCanvas from '#lib/components/PlaqueCanvas.svelte';
  import ReactionBar from '#lib/components/ReactionBar.svelte';
  import { LIMITS } from '#lib/constants.js';
  import { exportPlaqueFormat } from '#lib/plaqueRenderer.js';
  import { getClientFingerprint } from '#lib/clientId.js';

  let { data } = $props();
  const p = $derived(data.proposal);

  let copied = $state(false);
  let canNativeShare = $state(false);
  let downloading = $state(false);

  let showReport = $state(false);
  let reportReason = $state('');
  let reportSending = $state(false);
  let reportDone = $state(false);
  let reportErr = $state('');

  onMount(() => {
    canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  });

  function shareUrl() {
    if (typeof window === 'undefined') return '';
    return window.location.href;
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl());
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      // Fallback ignored
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({
        title: `„${p.text.replace(/\s+/g, ' ')}“ | Vytesáno do kamene`,
        text: p.note || 'Návrh nového nápisu na desku na Právnické fakultě UK.',
        url: shareUrl()
      });
    } catch {
      // User cancelled
    }
  }

  async function downloadFormat(format) {
    if (downloading) return;
    downloading = true;
    try {
      await exportPlaqueFormat(p, format, `deska-${p.id}.png`);
    } finally {
      downloading = false;
    }
  }

  async function submitReport(e) {
    e.preventDefault();
    reportErr = '';
    reportSending = true;
    try {
      const fp = await getClientFingerprint();
      const res = await fetch(`/api/proposals/${encodeURIComponent(p.id)}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reportReason, fp })
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        reportErr = body?.error || 'Nahlášení se nepodařilo odeslat.';
        return;
      }
      reportDone = true;
      showReport = false;
      reportReason = '';
    } catch {
      reportErr = 'Chyba spojení se serverem.';
    } finally {
      reportSending = false;
    }
  }

  function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z');
    return Number.isNaN(d.getTime())
      ? iso
      : d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' });
  }
</script>

<div class="back-row">
  <a href="/" class="small">← Zpět do galerie</a>
</div>

<div class="detail-grid">
  <div class="plaque-col card">
    <div class="canvas-wrap">
      <PlaqueCanvas config={p} targetWidth={1600} alt={p.text} />
    </div>
  </div>

  <aside class="info-col card">
    <div class="author-block">
      <div class="author-line">
        <span class="author-name">{p.author_name}</span>
        {#if p.author_name !== 'Anonym'}
          <span class="badge" title="Podpis nebyl ověřen přihlášením">neověřený podpis</span>
        {/if}
      </div>
      <div class="small muted">{formatDate(p.created_at)}</div>
    </div>

    {#if p.note}
      <p class="note-body">{p.note}</p>
    {:else}
      <p class="small muted">Autor k tomuto návrhu nepřidal žádné sdělení.</p>
    {/if}

    <div class="block">
      <span class="block-label">Reakce</span>
      <ReactionBar proposalId={p.id} counts={p.counts} />
    </div>

    <div class="block">
      <span class="block-label">Sdílet odkaz (Facebook, LinkedIn, Discord)</span>
      <div class="btn-row">
        <button type="button" class="btn btn-sm" onclick={copyLink}>
          {copied ? 'Zkopírováno ✓' : 'Kopírovat odkaz'}
        </button>
        {#if canNativeShare}
          <button type="button" class="btn btn-sm" onclick={nativeShare}>Sdílet…</button>
        {/if}
        <a
          class="btn btn-sm"
          href="https://www.facebook.com/sharer/sharer.php?u={encodeURIComponent(data.og.url)}"
          target="_blank"
          rel="noopener noreferrer"
        >
          Facebook
        </a>
        <a
          class="btn btn-sm"
          href="https://www.linkedin.com/sharing/share-offsite/?url={encodeURIComponent(data.og.url)}"
          target="_blank"
          rel="noopener noreferrer"
        >
          LinkedIn
        </a>
      </div>
    </div>

    <div class="block">
      <span class="block-label">Obrázek ke stažení (Instagram a další)</span>
      <div class="btn-row">
        <button type="button" class="btn btn-sm" disabled={downloading} onclick={() => downloadFormat('raw')}>
          Stáhnout PNG
        </button>
        <button type="button" class="btn btn-sm" disabled={downloading} onclick={() => downloadFormat('ig-square')}>
          IG čtverec (1:1)
        </button>
        <button type="button" class="btn btn-sm" disabled={downloading} onclick={() => downloadFormat('ig-story')}>
          IG Story (9:16)
        </button>
      </div>
    </div>

    <div class="report-area">
      {#if reportDone}
        <span class="small muted">Děkujeme, nahlášení bylo odesláno ke kontrole.</span>
      {:else if !showReport}
        <button type="button" class="link-btn small muted" onclick={() => (showReport = true)}>
          Nahlásit nevhodný obsah
        </button>
      {:else}
        <form class="report-form" onsubmit={submitReport}>
          <label for="repReason" class="small">Důvod nahlášení (nepovinné)</label>
          <textarea
            id="repReason"
            rows="2"
            maxlength={LIMITS.maxReportReason}
            placeholder="Např. vydávání se za cizí osobu, urážky…"
            bind:value={reportReason}
          ></textarea>
          {#if reportErr}
            <div class="alert error">{reportErr}</div>
          {/if}
          <div class="btn-row">
            <button type="submit" class="btn btn-sm btn-danger" disabled={reportSending}>
              {reportSending ? 'Odesílám…' : 'Odeslat nahlášení'}
            </button>
            <button type="button" class="btn btn-sm" onclick={() => (showReport = false)}>Zrušit</button>
          </div>
        </form>
      {/if}
    </div>
  </aside>
</div>

<style>
  .back-row {
    margin-bottom: 12px;
  }

  .back-row a {
    text-decoration: none;
    color: var(--muted);
  }

  .back-row a:hover {
    color: var(--text);
  }

  .detail-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.55fr) minmax(290px, 1fr);
    gap: 18px;
    align-items: start;
  }

  @media (max-width: 900px) {
    .detail-grid {
      grid-template-columns: 1fr;
    }
  }

  .canvas-wrap {
    border-radius: 0;
    border: 1px solid var(--border);
    overflow: hidden;
    background: #232528;
  }

  .info-col {
    display: flex;
    flex-direction: column;
    gap: 15px;
  }

  .author-line {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .author-name {
    font-size: 1.05rem;
    font-weight: 700;
  }

  .note-body {
    margin: 0;
    white-space: pre-wrap;
    font-size: 0.94rem;
    line-height: 1.55;
  }

  .block {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .block-label {
    font-family: var(--font-meta);
    font-size: 0.72rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
  }

  .btn-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .report-area {
    padding-top: 8px;
    border-top: 1px solid var(--border);
  }

  .link-btn {
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    text-decoration: underline;
    font-family: inherit;
  }

  .report-form {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .report-form textarea {
    width: 100%;
    padding: 7px 9px;
    border: 1px solid var(--border);
    border-radius: 0;
    font-family: inherit;
    font-size: 0.88rem;
  }
</style>
