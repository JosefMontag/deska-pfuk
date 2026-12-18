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
  <meta name="theme-color" content="#edcf87" />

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
  <header class="site-header">
    <div class="container header-inner">
      <a href="/" class="brand">
        <span class="brand-mark">V</span>
        <span>Vytesáno do kamene</span>
      </a>
      <nav class="nav">
        <a href="/" class="nav-link" class:active={page.url.pathname === '/'}>Galerie</a>
        <a href="/o-projektu" class="nav-link" class:active={page.url.pathname === '/o-projektu'}>O projektu</a>
        <a href="/novy" class="btn btn-primary btn-sm">Nechat vytesat</a>
      </nav>
    </div>
  </header>

  <main class="container main-content">
    {@render children()}
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <span>© 2026 Pepa Montag · Neoficiální, neoliberální a akademická iniciativa.</span>
      <span class="footer-links">
        <a href="/o-projektu">Pravidla a o projektu</a>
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
    background: var(--card);
    border-bottom: 1px solid var(--border);
    position: sticky;
    top: 0;
    z-index: 20;
  }

  .header-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-top: 11px;
    padding-bottom: 11px;
    flex-wrap: wrap;
  }

  .brand {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    font-weight: 700;
    font-size: 1.05rem;
    text-decoration: none;
    color: var(--text);
  }

  .brand-mark {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    background: #35383c;
    color: #edcf87;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-family: Georgia, serif;
    font-size: 1rem;
    font-weight: 600;
  }

  .nav {
    display: flex;
    align-items: center;
    gap: 14px;
    flex-wrap: wrap;
  }

  .nav-link {
    text-decoration: none;
    color: var(--muted);
    font-size: 0.9rem;
    font-weight: 500;
  }

  .nav-link:hover,
  .nav-link.active {
    color: var(--text);
  }

  .main-content {
    flex: 1;
    width: 100%;
    padding-top: 22px;
    padding-bottom: 44px;
  }

  .site-footer {
    border-top: 1px solid var(--border);
    background: var(--card);
    padding: 14px 0;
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
