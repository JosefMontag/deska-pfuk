<script>
  import PlaqueCanvas from '#lib/components/PlaqueCanvas.svelte';
  import ReactionBar from '#lib/components/ReactionBar.svelte';

  let { data } = $props();
</script>

<section class="hero card">
  <div class="hero-copy">
    <h1>Co by mělo stát na desce na Právnické fakultě?</h1>
    <p>
      Na podestě mezi druhým a třetím patrem PF UK visí kamenná deska s nápisem
      <em>„La propriété, c'est le vol!“</em>. Právo vlastnit majetek přitom chrání český ústavní pořádek,
      evropské i světové dokumenty o lidských právech a občanský zákoník
      (<a href="/o-projektu#proc">více o motivaci</a>). Navrhni vlastní variantu, napiš k ní krátké
      zdůvodnění a podívej se, co se líbí ostatním.
    </p>
  </div>
  <div class="hero-cta">
    <a href="/novy" class="btn btn-primary">Vytvořit vlastní návrh</a>
  </div>
</section>

<div class="toolbar">
  <div class="sort-tabs">
    <a href="/?sort=top" class="btn btn-sm" class:active={data.sort === 'top'}>Nejoblíbenější</a>
    <a href="/?sort=new" class="btn btn-sm" class:active={data.sort === 'new'}>Nejnovější</a>
  </div>
  <span class="small muted">{data.proposals.length} návrhů</span>
</div>

{#if data.dbMissing}
  <div class="alert warn">
    Databáze D1 není připojená. Spusť aplikaci přes <code>npm run preview</code> nebo nasazenou na Cloudflare Pages.
  </div>
{:else if data.proposals.length === 0}
  <div class="card empty-state">
    <p>Zatím tu nejsou žádné zveřejněné návrhy.</p>
    <a href="/novy" class="btn btn-primary">Přidat první návrh</a>
  </div>
{:else}
  <div class="gallery-grid">
    {#each data.proposals as p (p.id)}
      <article class="proposal-card card">
        <a href="/n/{p.id}" class="thumb-link" aria-label="Otevřít detail návrhu">
          <PlaqueCanvas config={p} targetWidth={640} lazy={true} alt={p.text} />
        </a>

        <div class="card-body">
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
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 18px;
    margin-bottom: 18px;
    flex-wrap: wrap;
  }

  .hero-copy {
    max-width: 740px;
  }

  .hero h1 {
    margin: 0 0 6px;
    font-size: 1.38rem;
    line-height: 1.25;
  }

  .hero p {
    margin: 0;
    color: var(--muted);
    font-size: 0.94rem;
  }

  .toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 14px;
    gap: 10px;
  }

  .sort-tabs {
    display: flex;
    gap: 6px;
  }

  .gallery-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
    gap: 16px;
  }

  .proposal-card {
    padding: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .thumb-link {
    display: block;
    background: #2b2d30;
  }

  .card-body {
    padding: 12px 14px 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex: 1;
  }

  .meta-row {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 0.85rem;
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
    padding-top: 6px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .detail-link {
    font-size: 0.83rem;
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
