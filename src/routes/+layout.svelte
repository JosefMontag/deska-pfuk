<script>
  import '../app.css';
  import { page } from '$app/state';
  import { GOOGLE_FONTS_URL } from '#lib/constants.js';

  let { children } = $props();

  const og = $derived(
    page.data?.og || {
      title: 'Vytesáno do kamene | Co vytesat do kamene?',
      description:
        'Navrhni vlastní nápis na žulovou desku na Právnické fakultě UK v Praze.',
      image: `${page.url.origin}/og-image.jpg`,
      url: page.url.href
    }
  );
</script>

<svelte:head>
  <title>{og.title}</title>
  <meta name="description" content={og.description} />
  <meta name="theme-color" content="#111111" />

  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Vytesáno do kamene" />
  <meta property="og:locale" content="cs_CZ" />
  <meta property="og:url" content={og.url} />
  <meta property="og:title" content={og.title} />
  <meta property="og:description" content={og.description} />
  <meta property="og:image" content={og.image} />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={og.title} />
  <meta name="twitter:description" content={og.description} />
  <meta name="twitter:image" content={og.image} />

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
  <link href={GOOGLE_FONTS_URL} rel="stylesheet" />
</svelte:head>

<div class="shell">
  {#if page.url.pathname !== '/'}
    <header class="site-header">
      <div class="container header-inner">
        <div class="header-left">
          <a href="/" class="brand">
            <span class="brand-mark">V</span>
            <span>Vytesáno do kamene</span>
          </a>
          {#if page.url.pathname !== '/novy'}
            <a href="/novy" class="btn btn-primary btn-sm">Vytesej si svou</a>
          {/if}
        </div>
        <nav class="nav">
          <a href="/" class="nav-link" class:active={page.url.pathname === '/'}>Galerie</a>
          <a href="/o-projektu" class="nav-link" class:active={page.url.pathname === '/o-projektu'}>O projektu</a>
        </nav>
      </div>
    </header>
  {/if}

  <main class="container main-content" class:home={page.url.pathname === '/'}>
    {@render children()}
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <span>© 2026 Pepa Montag · Neoficiální, neoliberální iniciativa.</span>
      <span class="footer-links">
        <a href="/o-projektu">O projektu</a>
        <span>·</span>
        <a href="/admin">Správa</a>
      </span>
    </div>
  </footer>
</div>

<style>
  .shell {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }

  .site-header {
    background: var(--bg);
    border-bottom: 2px solid var(--border);
    position: sticky;
    top: 0;
    z-index: 20;
  }

  .header-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding-top: 13px;
    padding-bottom: 13px;
    flex-wrap: wrap;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
  }

  .brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-family: var(--font-serif);
    font-weight: 600;
    font-size: 1.18rem;
    letter-spacing: -0.01em;
    text-decoration: none;
    color: var(--text);
  }

  .brand-mark {
    width: 28px;
    height: 28px;
    border-radius: 0;
    background: #111111;
    color: #fafaf7;
    border: 1px solid #111111;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-family: var(--font-serif);
    font-size: 1rem;
    font-weight: 600;
  }

  .nav {
    display: flex;
    align-items: center;
    gap: 18px;
    flex-wrap: wrap;
  }

  .nav-link {
    text-decoration: none;
    color: var(--muted);
    font-size: 0.92rem;
    font-weight: 500;
  }

  .nav-link:hover,
  .nav-link.active {
    color: var(--text);
  }

  .main-content {
    flex: 1;
    width: 100%;
    padding-top: 30px;
    padding-bottom: 52px;
  }

  .main-content.home {
    padding-top: 38px;
  }

  .site-footer {
    border-top: 2px solid var(--border);
    background: var(--bg);
    padding: 16px 0;
    font-size: 0.82rem;
    color: var(--muted);
  }

  .footer-inner {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }

  .footer-links {
    display: inline-flex;
    gap: 8px;
    align-items: center;
  }

  .footer-links a {
    color: var(--muted);
    text-decoration: none;
  }

  .footer-links a:hover {
    text-decoration: underline;
  }
</style>
