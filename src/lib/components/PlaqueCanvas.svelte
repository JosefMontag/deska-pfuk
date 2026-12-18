<script>
  import { onMount } from 'svelte';
  import { clearFontMetricCache, renderPlaque } from '#lib/plaqueRenderer.js';

  let {
    config,
    targetWidth = 1400,
    lazy = false,
    alt = 'Návrh nápisu na desce PF UK'
  } = $props();

  let canvasEl = $state(null);
  let visible = $state(false);
  let mounted = $state(false);

  onMount(() => {
    mounted = true;
    let observer = null;

    if (!lazy || typeof IntersectionObserver === 'undefined') {
      visible = true;
    } else if (canvasEl) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            visible = true;
            observer?.disconnect();
          }
        },
        { rootMargin: '220px' }
      );
      observer.observe(canvasEl);
    }

    const onFontsReady = () => {
      clearFontMetricCache();
      if (canvasEl && visible && config) {
        renderPlaque(canvasEl, config, { targetWidth });
      }
    };

    if (document.fonts) {
      document.fonts.ready.then(onFontsReady);
      document.fonts.addEventListener?.('loadingdone', onFontsReady);
    }

    return () => {
      observer?.disconnect();
      if (document.fonts) {
        document.fonts.removeEventListener?.('loadingdone', onFontsReady);
      }
    };
  });

  $effect(() => {
    if (!mounted || !visible || !canvasEl || !config) return;
    // Track reactive properties explicitly
    const snapshot = {
      text: config.text,
      font_id: config.font_id,
      scale: config.scale,
      tracking: config.tracking,
      per_line_fit: config.per_line_fit,
      uppercase: config.uppercase,
      stone_color: config.stone_color,
      text_color: config.text_color
    };
    const handle = requestAnimationFrame(() => {
      if (canvasEl) renderPlaque(canvasEl, snapshot, { targetWidth });
    });
    return () => cancelAnimationFrame(handle);
  });
</script>

<canvas
  bind:this={canvasEl}
  class="plaque-canvas"
  width="1400"
  height="1019"
  aria-label={alt}
></canvas>

<style>
  .plaque-canvas {
    display: block;
    width: 100%;
    height: auto;
    background: #2b2d30;
  }
</style>
