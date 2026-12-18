<script>
  import PlaqueCanvas from '#lib/components/PlaqueCanvas.svelte';
  import ReactionBar from '#lib/components/ReactionBar.svelte';

  let { data } = $props();

  function countLabel(n) {
    if (n === 1) return '1 návrh';
    if (n >= 2 && n <= 4) return `${n} návrhy`;
    return `${n} návrhů`;
  }
</script>

<section class="hero">
  <div class="hero-eyebrow">Právnická fakulta UK · schodiště mezi 2. a 3. patrem</div>
  <h1>Co vytesat do kamene?</h1>
  <p class="hero-desc">
    Na podestě mezi druhým a třetím patrem PF UK visí kamenná deska s nápisem
    <em>„La propriété, c'est le vol!“</em>. Právo vlastnit majetek přitom chrání český ústavní pořádek,
    evropské i světové dokumenty o lidských právech a občanský zákoník
    (<a href="/o-projektu#proc">více o motivaci</a>). Navrhni vlastní variantu, napiš k ní krátké
    zdůvodnění a podívej se, co se líbí ostatním.
  </p>
  <div class="hero-actions">
    <a href="/novy" class="btn btn-primary hero-cta-btn">Vytesej si svou</a>
    <a href="/o-projektu#proc" class="hero-secondary-link">Právní kontext a pravidla →</a>
  </div>
</section>

<div class="toolbar">
  <div class="sort-tabs">
    <a href="/?sort=top" class="btn btn-sm sort-tab" class:active={data.sort === 'top'}>Nejoblíbenější</a>
    <a href="/?sort=new" class="btn btn-sm sort-tab" class:active={data.sort === 'new'}>Nejnovější</a>
  </div>
  <span class="toolbar-count">{countLabel(data.proposals.length)}</span>
</div>

{#if data.dbMissing}
  <div class="alert warn">
    Databáze D1 není připojená. Spusť aplikaci přes <code>npm run preview</code> nebo nasazenou na Cloudflare Pages.
  </div>
{:else if data.proposals.length === 0}
  <div class="card empty-state">
    <p>Zatím tu nejsou žádné zveřejněné návrhy.</p>
    <a href="/novy" class="btn btn-primary">Vytesej si svou</a>
  </div>
{:else}
  <div class="gallery-grid">
    {#each data.proposals as p, i (p.id)}
      <article class="proposal-card">
        <a href="/n/{p.id}" class="thumb-link" aria-label="Otevřít detail návrhu">
          <PlaqueCanvas config={p} targetWidth={640} lazy={true} alt={p.text} />
        </a>

        <div class="card-body">
          <div class="card-index">Č. {String(i + 1).padStart(2, '0')}</div>
          <div class="meta-row">
            <span class="author">{p.author_name}</span>
            {#if p.author_name !== 'Anonym'}
              <span class="badge" title="Podpis nebyl ověřen přihlášením">neověřený</span>
            {/if}
          </div>

          {#if p.note}
            <p class="note-excerpt">{p.note}</p>
          {/if}

          <div class="card-footer">
            <ReactionBar proposalId={p.id} counts={p.counts} compact={true} />
            <a href="/n/{p.id}" class="detail-link">Detail →</a>
          </div>
        </div>
      </article>
    {/each}
  </div>
{/if}

<style>
  .hero {
    border-bottom: 2px solid var(--border);
    padding-bottom: 30px;
    margin-bottom: 22px;
  }

  .hero-eyebrow {
    font-family: var(--font-meta);
    font-size: 0.74rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--accent);
    margin-bottom: 10px;
  }

  .hero h1 {
    margin: 0 0 14px;
    font-family: var(--font-serif);
    font-size: clamp(2.4rem, 5.2vw, 3.8rem);
    font-weight: 500;
    line-height: 0.99;
    letter-spacing: -0.028em;
    max-width: 18ch;
  }

  .hero-desc {
    margin: 0 0 22px;
    color: var(--muted);
    font-size: 1.02rem;
    max-width: 64ch;
  }

  .hero-actions {
    display: flex;
    align-items: center;
    gap: 18px;
    flex-wrap: wrap;
  }

  .hero-cta-btn {
    padding: 10px 20px;
    font-size: 0.94rem;
  }

  .hero-secondary-link {
    color: var(--muted);
    font-size: 0.9rem;
    font-weight: 500;
    text-decoration: none;
    border-bottom: 1px solid var(--border);
    padding-bottom: 2px;
  }

  .hero-secondary-link:hover {
    color: var(--text);
  }

  .toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    gap: 10px;
  }

  .sort-tabs {
    display: flex;
    gap: 6px;
  }

  .sort-tab {
    font-family: var(--font-meta);
    font-size: 0.8rem;
  }

  .toolbar-count {
    font-family: var(--font-meta);
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
  }

  .gallery-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0;
    border-top: 1px solid var(--border);
    border-left: 1px solid var(--border);
  }

  @media (max-width: 980px) {
    .gallery-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 640px) {
    .gallery-grid {
      grid-template-columns: 1fr;
    }
  }

  .proposal-card {
    background: var(--bg);
    border-right: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
    padding: 14px;
    display: flex;
    flex-direction: column;
  }

  .thumb-link {
    display: block;
    background: #232528;
    border: 1px solid var(--border);
    margin-bottom: 12px;
  }

  .card-body {
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex: 1;
  }

  .card-index {
    font-family: var(--font-meta);
    font-size: 0.72rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--accent);
  }

  .meta-row {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 0.88rem;
    flex-wrap: wrap;
  }

  .author {
    font-weight: 600;
  }

  .note-excerpt {
    margin: 0;
    font-size: 0.88rem;
    color: var(--muted);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .card-footer {
    margin-top: auto;
    padding-top: 10px;
    border-top: 1px solid var(--hairline);
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .detail-link {
    align-self: flex-end;
    font-family: var(--font-meta);
    font-size: 0.78rem;
    font-weight: 600;
    text-decoration: none;
    color: var(--accent);
    white-space: nowrap;
  }

  .detail-link:hover {
    text-decoration: underline;
  }

  .empty-state {
    text-align: center;
    padding: 36px 20px;
  }
</style>
