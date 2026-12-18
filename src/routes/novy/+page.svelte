<script>
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import PlaqueCanvas from '#lib/components/PlaqueCanvas.svelte';
  import {
    DEFAULT_CONFIG,
    FONTS,
    LIMITS,
    ORIG_GOLD_HEX,
    PRESETS,
    STONE_SWATCHES,
    TEXT_SWATCHES
  } from '#lib/constants.js';
  import { exportPlaqueFormat, renderOgJpegBase64 } from '#lib/plaqueRenderer.js';
  import { getClientFingerprint } from '#lib/clientId.js';

  let { data } = $props();

  let config = $state({ ...DEFAULT_CONFIG });
  let authorName = $state('');
  let note = $state('');
  let stonePickerHex = $state('#5c6064');

  let turnstileEl = $state(null);
  let turnstileToken = $state('');
  let submitting = $state(false);
  let downloading = $state(false);
  let errorMsg = $state('');
  let pendingSuccess = $state(false);

  onMount(() => {
    if (!data.turnstileSiteKey) return;
    let widgetId = null;

    const renderWidget = () => {
      if (window.turnstile && turnstileEl && widgetId === null) {
        widgetId = window.turnstile.render(turnstileEl, {
          sitekey: data.turnstileSiteKey,
          callback: (token) => {
            turnstileToken = token;
          },
          'expired-callback': () => {
            turnstileToken = '';
          }
        });
      }
    };

    if (window.turnstile) {
      renderWidget();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = renderWidget;
    document.head.appendChild(script);
  });

  async function downloadAs(format) {
    if (downloading) return;
    downloading = true;
    try {
      await exportPlaqueFormat({ ...config }, format, 'deska-pfuk.png');
    } finally {
      downloading = false;
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    errorMsg = '';
    pendingSuccess = false;

    if (!config.text.trim()) {
      errorMsg = 'Nápis nesmí být prázdný.';
      return;
    }
    if (data.turnstileSiteKey && !turnstileToken) {
      errorMsg = 'Dokonči prosím ověření proti botům.';
      return;
    }

    submitting = true;
    try {
      const fp = await getClientFingerprint();
      const hostLabel = window.location.host || 'tesar.pepam.workers.dev';
      const ogJpegB64 = await renderOgJpegBase64({ ...config }, hostLabel);

      const res = await fetch('/api/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...config,
          author_name: authorName,
          note,
          fp,
          turnstile_token: turnstileToken,
          og_jpeg_b64: ogJpegB64
        })
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        errorMsg = body?.error || 'Návrh se nepodařilo uložit.';
        return;
      }

      if (body.status === 'pending') {
        pendingSuccess = true;
        return;
      }

      await goto(`/n/${encodeURIComponent(body.id)}`);
    } catch {
      errorMsg = 'Chyba spojení se serverem. Zkus to prosím znovu.';
    } finally {
      submitting = false;
    }
  }
</script>

<div class="editor-header">
  <h1>Vytesej si svou desku</h1>
  <p class="muted small">Ruční zalamování funguje přes Enter, dlouhé řádky se přizpůsobí automaticky.</p>
</div>

<div class="editor-grid">
  <div class="preview-col card">
    <div class="canvas-box">
      <PlaqueCanvas {config} targetWidth={1400} alt="Náhled vytvářeného nápisu" />
    </div>
    <div class="download-bar">
      <span class="small muted">Stáhnout obrázek:</span>
      <div class="btn-row">
        <button type="button" class="btn btn-sm" disabled={downloading} onclick={() => downloadAs('raw')}>
          PNG (deska)
        </button>
        <button type="button" class="btn btn-sm" disabled={downloading} onclick={() => downloadAs('ig-square')}>
          IG čtverec (1:1)
        </button>
        <button type="button" class="btn btn-sm" disabled={downloading} onclick={() => downloadAs('ig-story')}>
          IG Story (9:16)
        </button>
      </div>
    </div>
  </div>

  <form class="controls-col card" onsubmit={handleSubmit}>
    <div class="field">
      <div class="field-header">
        <label for="textInput">Nápis na desce</label>
        <span class="count" class:warn={config.text.length > 120}>
          {config.text.length} / {LIMITS.maxText}
        </span>
      </div>
      <textarea
        id="textInput"
        rows="3"
        maxlength={LIMITS.maxText}
        spellcheck="false"
        bind:value={config.text}
      ></textarea>
      <div class="btn-row">
        <button type="button" class="btn btn-sm" onclick={() => (config.text = PRESETS.original)}>Původní</button>
        <button type="button" class="btn btn-sm" onclick={() => (config.text = PRESETS.proposal)}>Ukázkový návrh</button>
        <button type="button" class="btn btn-sm" onclick={() => (config.text = PRESETS.clear)}>Vymazat</button>
      </div>
    </div>

    <div class="field checks">
      <label class="toggle">
        <input type="checkbox" bind:checked={config.per_line_fit} />
        <span>Přizpůsobit velikost každého řádku</span>
      </label>
      <label class="toggle">
        <input type="checkbox" bind:checked={config.uppercase} />
        <span>Velká písmena (kapitálky)</span>
      </label>
    </div>

    <div class="field">
      <label for="fontSelect">Font</label>
      <select id="fontSelect" bind:value={config.font_id}>
        {#each FONTS as f}
          <option value={f.id}>{f.label} ({f.note})</option>
        {/each}
      </select>
    </div>

    <div class="two-sliders">
      <div class="field">
        <div class="field-header">
          <label for="scaleRange">Velikost písma</label>
          <span class="count">{Math.round(config.scale * 100)} %</span>
        </div>
        <input id="scaleRange" type="range" min="0.65" max="1.25" step="0.01" bind:value={config.scale} />
      </div>

      <div class="field">
        <div class="field-header">
          <label for="trackingRange">Rozestup písmen</label>
          <span class="count">{config.tracking >= 0 ? '+' : ''}{Number(config.tracking).toFixed(3)} em</span>
        </div>
        <input id="trackingRange" type="range" min="-0.02" max="0.14" step="0.005" bind:value={config.tracking} />
      </div>
    </div>

    <div class="field">
      <span class="field-label">Barva žuly (zachová zrno a odraz)</span>
      <div class="color-row">
        <input
          type="color"
          value={stonePickerHex}
          oninput={(e) => {
            stonePickerHex = e.currentTarget.value;
            config.stone_color = stonePickerHex;
          }}
        />
        <button
          type="button"
          class="btn btn-sm"
          class:active={config.stone_color === null}
          onclick={() => (config.stone_color = null)}
        >
          Původní žula
        </button>
        {#each STONE_SWATCHES as sw}
          <button
            type="button"
            class="swatch"
            class:active={config.stone_color?.toLowerCase() === sw.hex}
            style="background: {sw.hex}"
            title={sw.label}
            onclick={() => {
              stonePickerHex = sw.hex;
              config.stone_color = sw.hex;
            }}
          ></button>
        {/each}
      </div>
    </div>

    <div class="field">
      <span class="field-label">Barva písma</span>
      <div class="color-row">
        <input type="color" bind:value={config.text_color} />
        {#each TEXT_SWATCHES as sw}
          <button
            type="button"
            class="swatch"
            class:active={(config.text_color || ORIG_GOLD_HEX).toLowerCase() === sw.hex}
            style="background: {sw.hex}"
            title={sw.label}
            onclick={() => (config.text_color = sw.hex)}
          ></button>
        {/each}
      </div>
    </div>

    <hr class="divider" />

    <div class="field">
      <label for="authorInput">Podpis (nepovinné)</label>
      <input
        id="authorInput"
        type="text"
        maxlength={LIMITS.maxAuthor}
        placeholder="Anonym"
        bind:value={authorName}
      />
      <span class="small muted">Nevyplněno = Anonym. Neuváděj cizí jména; podpis se zobrazí jako neověřený.</span>
    </div>

    <div class="field">
      <div class="field-header">
        <label for="noteInput">Krátké sdělení k návrhu (nepovinné)</label>
        <span class="count">{note.length} / {LIMITS.maxNote}</span>
      </div>
      <textarea
        id="noteInput"
        rows="3"
        maxlength={LIMITS.maxNote}
        placeholder="Proč právě tenhle nápis? (max cca 100 slov)"
        bind:value={note}
      ></textarea>
    </div>

    <div class="rules-box">
      Návrhy musí zůstat v mezích slušnosti, bez osobních útoků, vydávání se za cizí osoby a nezákonného obsahu.
      Provozovatel si vyhrazuje právo nevhodný návrh odstranit nebo skrýt.
    </div>

    {#if data.turnstileSiteKey}
      <div bind:this={turnstileEl}></div>
    {/if}

    {#if errorMsg}
      <div class="alert error">{errorMsg}</div>
    {/if}

    {#if pendingSuccess}
      <div class="alert ok">
        Návrh byl přijat a čeká na schválení administrátorem.
      </div>
    {/if}

    <button type="submit" class="btn btn-primary submit-btn" disabled={submitting}>
      {submitting ? 'Tesám…' : 'Vytesat'}
    </button>
  </form>
</div>

<style>
  .editor-header {
    margin-bottom: 14px;
  }

  .editor-header h1 {
    margin: 0 0 6px;
    font-family: var(--font-serif);
    font-size: clamp(1.8rem, 3.5vw, 2.5rem);
    font-weight: 500;
    line-height: 1.08;
    letter-spacing: -0.02em;
  }

  .editor-header p {
    margin: 0;
  }

  .editor-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(300px, 1fr);
    gap: 18px;
    align-items: start;
  }

  @media (max-width: 920px) {
    .editor-grid {
      grid-template-columns: 1fr;
    }
  }

  .preview-col {
    position: sticky;
    top: 68px;
  }

  @media (max-width: 920px) {
    .preview-col {
      position: static;
    }
  }

  .canvas-box {
    border-radius: 0;
    border: 1px solid var(--border);
    overflow: hidden;
    background: #232528;
  }

  .download-bar {
    margin-top: 12px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .controls-col {
    display: flex;
    flex-direction: column;
    gap: 13px;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .field-header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }

  label,
  .field-label {
    font-size: 0.87rem;
    font-weight: 600;
  }

  .count {
    font-size: 0.78rem;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  .count.warn {
    color: var(--warn);
    font-weight: 600;
  }

  textarea,
  input[type='text'],
  select {
    width: 100%;
    padding: 8px 10px;
    border: 1px solid var(--border);
    border-radius: 0;
    font-family: inherit;
    font-size: 0.92rem;
    background: #fff;
  }

  textarea:focus,
  input[type='text']:focus,
  select:focus {
    outline: 2px solid rgba(155, 28, 28, 0.28);
    border-color: var(--accent);
  }

  .btn-row {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }

  .checks {
    gap: 7px;
  }

  .toggle {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.87rem;
    font-weight: 500;
    cursor: pointer;
  }

  .toggle input {
    width: 16px;
    height: 16px;
    accent-color: var(--accent);
  }

  .two-sliders {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  @media (max-width: 500px) {
    .two-sliders {
      grid-template-columns: 1fr;
    }
  }

  input[type='range'] {
    width: 100%;
    accent-color: var(--accent);
  }

  .color-row {
    display: flex;
    align-items: center;
    gap: 7px;
    flex-wrap: wrap;
  }

  input[type='color'] {
    width: 36px;
    height: 30px;
    padding: 2px;
    border: 1px solid var(--border);
    border-radius: 0;
    background: #fff;
    cursor: pointer;
  }

  .swatch {
    width: 26px;
    height: 26px;
    border-radius: 0;
    border: 1px solid var(--border);
    padding: 0;
    cursor: pointer;
  }

  .swatch.active {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px #fff, 0 0 0 3.5px var(--accent);
  }

  .divider {
    border: none;
    border-top: 1px solid var(--border);
    margin: 2px 0;
  }

  .rules-box {
    font-size: 0.8rem;
    color: var(--muted);
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 0;
    padding: 9px 11px;
  }

  .submit-btn {
    padding: 10px 16px;
    font-size: 0.95rem;
  }
</style>
