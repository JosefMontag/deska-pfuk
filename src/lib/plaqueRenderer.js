import {
  BASE_GRANITE_L0,
  FONTS,
  ORIG_GOLD_HEX,
  ORIG_GOLD_STOPS
} from '#lib/constants.js';

const ASPECT = 1165 / 1600;
const N_SIZE = 256;
const N_MASK = 255;

let noiseFine = null;
let noiseCoarse = null;
let defaultGoldLut = null;
let maskCanvas = null;
let maskCtx = null;
let capRatioCache = {};

let baseImgPromise = null;
const baseWidthCache = new Map(); // width -> { w, h, origCanvas, lumBuffer }
const tintedCache = new Map(); // `${width}:${hex || 'orig'}` -> canvas

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function hash2(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

function buildTileableNoise(octaves, seedBase) {
  const arr = new Float32Array(N_SIZE * N_SIZE);
  let ampSum = 0;
  for (let oi = 0; oi < octaves.length; oi++) {
    const [period, amp] = octaves[oi];
    ampSum += amp;
    const freq = N_SIZE / period;
    const gridN = Math.max(2, Math.round(freq));
    const step = N_SIZE / gridN;
    for (let y = 0; y < N_SIZE; y++) {
      const gy = y / step;
      const y0 = Math.floor(gy) % gridN;
      const y1 = (y0 + 1) % gridN;
      const fy = gy - Math.floor(gy);
      const sy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < N_SIZE; x++) {
        const gx = x / step;
        const x0 = Math.floor(gx) % gridN;
        const x1 = (x0 + 1) % gridN;
        const fx = gx - Math.floor(gx);
        const sx = fx * fx * (3 - 2 * fx);
        const v00 = hash2(x0, y0, seedBase + oi);
        const v10 = hash2(x1, y0, seedBase + oi);
        const v01 = hash2(x0, y1, seedBase + oi);
        const v11 = hash2(x1, y1, seedBase + oi);
        const ix0 = v00 + (v10 - v00) * sx;
        const ix1 = v01 + (v11 - v01) * sx;
        const val = ix0 + (ix1 - ix0) * sy;
        arr[y * N_SIZE + x] += (val * 2 - 1) * amp;
      }
    }
  }
  if (ampSum > 0) {
    for (let i = 0; i < arr.length; i++) arr[i] /= ampSum;
  }
  return arr;
}

function ensureStaticBuffers() {
  if (!noiseFine) {
    noiseFine = buildTileableNoise([[2, 0.45], [4, 0.35], [9, 0.25], [21, 0.15]], 11);
  }
  if (!noiseCoarse) {
    noiseCoarse = buildTileableNoise([[18, 0.6], [45, 0.4]], 79);
  }
  if (!defaultGoldLut) {
    defaultGoldLut = buildLutFromStops(ORIG_GOLD_STOPS);
  }
  if (!maskCanvas && typeof document !== 'undefined') {
    maskCanvas = document.createElement('canvas');
    maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
  }
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h, s, l];
}

function hue2rgb(p, q, t) {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

function hslToRgb(h, s, l) {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255)
  ];
}

function buildLutFromStops(stops) {
  const lut = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let s0 = stops[0];
    let s1 = stops[stops.length - 1];
    for (let k = 0; k < stops.length - 1; k++) {
      if (t >= stops[k][0] && t <= stops[k + 1][0]) {
        s0 = stops[k];
        s1 = stops[k + 1];
        break;
      }
    }
    const span = s1[0] - s0[0];
    const u = span > 1e-6 ? (t - s0[0]) / span : 0;
    lut[i * 3] = Math.round(s0[1][0] + (s1[1][0] - s0[1][0]) * u);
    lut[i * 3 + 1] = Math.round(s0[1][1] + (s1[1][1] - s0[1][1]) * u);
    lut[i * 3 + 2] = Math.round(s0[1][2] + (s1[1][2] - s0[1][2]) * u);
  }
  return lut;
}

function getActiveTextLut(hex) {
  ensureStaticBuffers();
  const clean = (hex || ORIG_GOLD_HEX).toLowerCase();
  if (clean === ORIG_GOLD_HEX) return defaultGoldLut;
  const [r, g, b] = hexToRgb(clean);
  const [h, s, l] = rgbToHsl(r, g, b);
  const isDark = l < 0.35;
  const stops = isDark
    ? [
        [0.00, hslToRgb(h, s, clamp(l * 0.35, 0.02, 0.20))],
        [0.25, hslToRgb(h, s, clamp(l * 0.70, 0.04, 0.30))],
        [0.50, [r, g, b]],
        [0.78, hslToRgb(h, s * 0.85, clamp(l + 0.14, 0.12, 0.52))],
        [1.00, hslToRgb(h, s * 0.70, clamp(l + 0.26, 0.22, 0.72))]
      ]
    : [
        [0.00, hslToRgb(h, s * 0.90, clamp(l * 0.38, 0.12, 0.45))],
        [0.18, hslToRgb(h, s * 0.95, clamp(l * 0.68, 0.22, 0.68))],
        [0.50, [r, g, b]],
        [0.78, hslToRgb(h, s * 0.85, clamp(l + (1 - l) * 0.48, 0.45, 0.96))],
        [1.00, hslToRgb(h, s * 0.50, clamp(l + (1 - l) * 0.82, 0.75, 0.99))]
      ];
  return buildLutFromStops(stops);
}

function loadPlaqueImage() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser only'));
  }
  if (!baseImgPromise) {
    baseImgPromise = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (e) => {
        baseImgPromise = null;
        reject(e);
      };
      img.src = '/plaque-clean.webp';
    });
  }
  return baseImgPromise;
}

function getBaseEntry(img, targetWidth) {
  const w = Math.max(200, Math.round(targetWidth));
  const h = Math.round(w * ASPECT);
  const existing = baseWidthCache.get(w);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);

  const origData = ctx.getImageData(0, 0, w, h).data;
  const lumBuffer = new Uint8Array(w * h);
  for (let i = 0; i < lumBuffer.length; i++) {
    const p = i * 4;
    const l = 0.2126 * origData[p] + 0.7152 * origData[p + 1] + 0.0722 * origData[p + 2];
    lumBuffer[i] = l < 0 ? 0 : l > 255 ? 255 : Math.round(l);
  }

  const entry = { w, h, origCanvas: c, lumBuffer };
  baseWidthCache.set(w, entry);
  return entry;
}

function getStoneCanvas(img, targetWidth, stoneHex) {
  const base = getBaseEntry(img, targetWidth);
  const cleanHex = stoneHex && /^#[0-9a-fA-F]{6}$/.test(stoneHex) ? stoneHex.toLowerCase() : null;
  if (!cleanHex) return base.origCanvas;

  const key = `${base.w}:${cleanHex}`;
  const cached = tintedCache.get(key);
  if (cached) {
    // Refresh LRU order
    tintedCache.delete(key);
    tintedCache.set(key, cached);
    return cached;
  }

  const [tr, tg, tb] = hexToRgb(cleanHex);
  const [H, S, Lt] = rgbToHsl(tr, tg, tb);
  const ltClamped = clamp(Lt, 0.08, 0.92);
  const gamma = clamp(Math.log(ltClamped) / Math.log(BASE_GRANITE_L0), 0.35, 3.2);

  const lutR = new Uint8Array(256);
  const lutG = new Uint8Array(256);
  const lutB = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    const lIn = i / 255;
    const lOut = Math.pow(lIn, gamma);
    const hi = lOut > 0.72 ? Math.pow((lOut - 0.72) / 0.28, 1.5) : 0;
    const sOut = S * (1 - 0.5 * hi);
    const [rr, gg, bb] = hslToRgb(H, sOut, lOut);
    lutR[i] = rr;
    lutG[i] = gg;
    lutB[i] = bb;
  }

  const c = document.createElement('canvas');
  c.width = base.w;
  c.height = base.h;
  const ctx = c.getContext('2d');
  const outData = ctx.createImageData(base.w, base.h);
  const dst = outData.data;
  const lum = base.lumBuffer;
  for (let idx = 0; idx < lum.length; idx++) {
    const lv = lum[idx];
    const p = idx * 4;
    dst[p] = lutR[lv];
    dst[p + 1] = lutG[lv];
    dst[p + 2] = lutB[lv];
    dst[p + 3] = 255;
  }
  ctx.putImageData(outData, 0, 0);

  if (tintedCache.size >= 14) {
    const oldestKey = tintedCache.keys().next().value;
    tintedCache.delete(oldestKey);
  }
  tintedCache.set(key, c);
  return c;
}

export function clearFontMetricCache() {
  capRatioCache = {};
}

function getCapRatio(fontObj) {
  if (capRatioCache[fontObj.id]) return capRatioCache[fontObj.id];
  ensureStaticBuffers();
  maskCtx.font = `${fontObj.weight} 200px ${fontObj.family}`;
  maskCtx.textBaseline = 'alphabetic';
  const m = maskCtx.measureText('H');
  const asc = m.actualBoundingBoxAscent || 140;
  const desc = m.actualBoundingBoxDescent || 0;
  const ratio = clamp((asc + desc) / 200, 0.52, 0.85);
  capRatioCache[fontObj.id] = ratio;
  return ratio;
}

const HAS_NATIVE_LETTER_SPACING =
  typeof CanvasRenderingContext2D !== 'undefined' &&
  'letterSpacing' in CanvasRenderingContext2D.prototype;

function setFontAndTracking(ctx, fontObj, px, trackingEm) {
  ctx.font = `${fontObj.weight} ${px.toFixed(2)}px ${fontObj.family}`;
  if (HAS_NATIVE_LETTER_SPACING) {
    ctx.letterSpacing = `${(trackingEm * px).toFixed(2)}px`;
  }
}

function measureTrackedWidth(ctx, text, fontObj, px, trackingEm) {
  setFontAndTracking(ctx, fontObj, px, trackingEm);
  if (HAS_NATIVE_LETTER_SPACING || !text) {
    return ctx.measureText(text).width;
  }
  let sum = 0;
  const extra = trackingEm * px;
  for (let i = 0; i < text.length; i++) {
    sum += ctx.measureText(text[i]).width;
    if (i < text.length - 1) sum += extra;
  }
  return sum;
}

function fillTrackedTextCentered(ctx, text, centerX, baselineY, fontObj, px, trackingEm) {
  setFontAndTracking(ctx, fontObj, px, trackingEm);
  ctx.textBaseline = 'alphabetic';
  if (HAS_NATIVE_LETTER_SPACING || text.length <= 1) {
    ctx.textAlign = 'center';
    ctx.fillText(text, centerX, baselineY);
    return;
  }
  const totalW = measureTrackedWidth(ctx, text, fontObj, px, trackingEm);
  const extra = trackingEm * px;
  ctx.textAlign = 'left';
  let x = centerX - totalW / 2;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, x, baselineY);
    x += ctx.measureText(ch).width + extra;
  }
}

function wrapParagraphWords(ctx, words, maxWidth, fontObj, px, trackingEm) {
  if (words.length === 0) return [''];
  const lines = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = current + ' ' + words[i];
    if (measureTrackedWidth(ctx, test, fontObj, px, trackingEm) <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function computeTextLayout(ctx, rawText, fontObj, boxW, boxH, targetCapH, perLineFit, trackingEm) {
  const trimmed = rawText.replace(/\r/g, '');
  if (!trimmed.trim()) return [];

  const rawLines = trimmed.split('\n');
  const capRatio = getCapRatio(fontObj);
  const lineStepFactor = 1.605;
  const minCap = Math.max(12, targetCapH * 0.24);
  const wrapCapThreshold = Math.max(minCap + 6, targetCapH * 0.45);

  let laidOut = [];

  if (perLineFit) {
    rawLines.forEach((rawLine) => {
      const line = rawLine.trim();
      if (!line) {
        laidOut.push({ text: '', capH: targetCapH * 0.65, fontSize: (targetCapH * 0.65) / capRatio });
        return;
      }
      let capH = targetCapH;
      let px = capH / capRatio;
      const w = measureTrackedWidth(ctx, line, fontObj, px, trackingEm);
      if (w > boxW) {
        capH *= boxW / w;
        px = capH / capRatio;
      }
      if (capH < wrapCapThreshold && line.includes(' ')) {
        const wrapPx = wrapCapThreshold / capRatio;
        const wrapped = wrapParagraphWords(ctx, line.split(/\s+/), boxW, fontObj, wrapPx, trackingEm);
        wrapped.forEach((wl) => {
          const ww = measureTrackedWidth(ctx, wl, fontObj, wrapPx, trackingEm);
          const finalCap = ww > boxW ? Math.max(minCap, wrapCapThreshold * (boxW / ww)) : wrapCapThreshold;
          laidOut.push({ text: wl, capH: finalCap, fontSize: finalCap / capRatio });
        });
      } else {
        const clampedCap = Math.max(minCap, capH);
        laidOut.push({ text: line, capH: clampedCap, fontSize: clampedCap / capRatio });
      }
    });

    const totalH =
      laidOut.length > 0
        ? laidOut.slice(0, -1).reduce((acc, item) => acc + item.capH * lineStepFactor, 0) +
          laidOut[laidOut.length - 1].capH
        : 0;
    if (totalH > boxH) {
      const ratio = boxH / totalH;
      laidOut = laidOut.map((item) => {
        const nc = Math.max(10, item.capH * ratio);
        return { text: item.text, capH: nc, fontSize: nc / capRatio };
      });
    }
  } else {
    let capH = targetCapH;
    while (capH >= minCap) {
      const px = capH / capRatio;
      const wrappedAll = [];
      let tooWideWord = false;
      for (const rawLine of rawLines) {
        const line = rawLine.trim();
        if (!line) {
          wrappedAll.push('');
          continue;
        }
        const words = line.split(/\s+/);
        for (const wd of words) {
          if (measureTrackedWidth(ctx, wd, fontObj, px, trackingEm) > boxW) {
            tooWideWord = true;
            break;
          }
        }
        if (tooWideWord) break;
        const wrapped = wrapParagraphWords(ctx, words, boxW, fontObj, px, trackingEm);
        wrapped.forEach((wl) => wrappedAll.push(wl));
      }
      const totalH =
        wrappedAll.length > 0
          ? (wrappedAll.length - 1) * capH * lineStepFactor + capH
          : 0;
      if (!tooWideWord && totalH <= boxH) {
        laidOut = wrappedAll.map((t) => ({ text: t, capH, fontSize: px }));
        break;
      }
      capH -= Math.max(1.5, targetCapH * 0.025);
    }
    if (laidOut.length === 0) {
      const px = minCap / capRatio;
      rawLines.forEach((rl) => {
        const words = rl.trim().split(/\s+/).filter(Boolean);
        const wrapped = wrapParagraphWords(ctx, words, boxW, fontObj, px, trackingEm);
        wrapped.forEach((wl) => laidOut.push({ text: wl, capH: minCap, fontSize: px }));
      });
    }
  }

  return laidOut;
}

function boxBlur(src, dst, w, h, r, tmp) {
  if (r <= 0) {
    dst.set(src);
    return;
  }
  const inv = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let dx = -r; dx <= r; dx++) {
      const x = dx < 0 ? 0 : dx >= w ? w - 1 : dx;
      sum += src[row + x];
    }
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum * inv;
      const xAdd = x + r + 1;
      const xSub = x - r;
      sum += src[row + (xAdd >= w ? w - 1 : xAdd)] - src[row + (xSub < 0 ? 0 : xSub)];
    }
  }
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let dy = -r; dy <= r; dy++) {
      const y = dy < 0 ? 0 : dy >= h ? h - 1 : dy;
      sum += tmp[y * w + x];
    }
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = sum * inv;
      const yAdd = y + r + 1;
      const ySub = y - r;
      sum += tmp[(yAdd >= h ? h - 1 : yAdd) * w + x] - tmp[(ySub < 0 ? 0 : ySub) * w + x];
    }
  }
}

function norm3(x, y, z) {
  const len = Math.hypot(x, y, z);
  return [x / len, y / len, z / len];
}

const L1 = norm3(0.08, -0.78, 0.62);
const L2 = norm3(-0.75, -0.15, 0.64);
const L3 = norm3(0.75, -0.15, 0.64);
const H1 = norm3(L1[0], L1[1], L1[2] + 1);
const H2 = norm3(L2[0], L2[1], L2[2] + 1);
const H3 = norm3(L3[0], L3[1], L3[2] + 1);

function drawEngravedText25D(ctx, canvasW, canvasH, layout, fontObj, centerX, bandCenterY, trackingEm, textHex) {
  if (!layout.length) return;
  ensureStaticBuffers();
  const lineStepFactor = 1.605;

  const totalSpan =
    layout.length === 1
      ? layout[0].capH
      : layout.slice(0, -1).reduce((acc, it) => acc + it.capH * lineStepFactor, 0) +
        layout[layout.length - 1].capH;

  let cursorTop = bandCenterY - totalSpan / 2;
  const positioned = [];
  let maxW = 0;
  let minTop = Infinity;
  let maxBot = -Infinity;

  for (let i = 0; i < layout.length; i++) {
    const item = layout[i];
    const lineCenterY = cursorTop + item.capH / 2;
    const baselineY = lineCenterY + 0.5 * item.capH;
    if (item.text) {
      const w = measureTrackedWidth(ctx, item.text, fontObj, item.fontSize, trackingEm);
      if (w > maxW) maxW = w;
      const topY = baselineY - item.fontSize * 1.15;
      const botY = baselineY + item.fontSize * 0.35;
      if (topY < minTop) minTop = topY;
      if (botY > maxBot) maxBot = botY;
    }
    positioned.push({ ...item, baselineY });
    cursorTop += item.capH * lineStepFactor;
  }

  if (maxW <= 0 || !isFinite(minTop)) return;

  const padX = Math.max(12, Math.round(32 * (canvasW / 1600)));
  const padY = Math.max(8, Math.round(16 * (canvasW / 1600)));
  const bx = Math.max(0, Math.floor(centerX - maxW / 2 - padX));
  const by = Math.max(0, Math.floor(minTop - padY));
  const bx2 = Math.min(canvasW, Math.ceil(centerX + maxW / 2 + padX));
  const by2 = Math.min(canvasH, Math.ceil(maxBot + padY));
  const bw = bx2 - bx;
  const bh = by2 - by;
  if (bw <= 4 || bh <= 4) return;

  if (maskCanvas.width !== bw || maskCanvas.height !== bh) {
    maskCanvas.width = bw;
    maskCanvas.height = bh;
  } else {
    maskCtx.clearRect(0, 0, bw, bh);
  }
  maskCtx.fillStyle = '#ffffff';
  for (const item of positioned) {
    if (!item.text) continue;
    fillTrackedTextCentered(
      maskCtx,
      item.text,
      centerX - bx,
      item.baselineY - by,
      fontObj,
      item.fontSize,
      trackingEm
    );
  }

  const mData = maskCtx.getImageData(0, 0, bw, bh).data;
  const nPx = bw * bh;
  const a0 = new Float32Array(nPx);
  for (let i = 0; i < nPx; i++) a0[i] = mData[i * 4 + 3] / 255;

  const scaleR = canvasW / 1600;
  const r1 = Math.max(1, Math.round(1 * scaleR));
  const r2 = Math.max(1, Math.round(2 * scaleR));
  const r4 = Math.max(2, Math.round(4 * scaleR));

  const b1 = new Float32Array(nPx);
  const b2 = new Float32Array(nPx);
  const b4 = new Float32Array(nPx);
  const tmp = new Float32Array(nPx);
  boxBlur(a0, b1, bw, bh, r1, tmp);
  boxBlur(a0, b2, bw, bh, r2, tmp);
  boxBlur(a0, b4, bw, bh, r4, tmp);

  const hMap = new Float32Array(nPx);
  for (let i = 0; i < nPx; i++) {
    hMap[i] = 0.50 * b1[i] + 0.35 * b2[i] + 0.15 * b4[i];
  }

  const bgData = ctx.getImageData(bx, by, bw, bh);
  const dst = bgData.data;
  const lut = getActiveTextLut(textHex);
  const slopeScale = 5.2 * (1600 / Math.max(600, canvasW));

  for (let y = 1; y < bh - 1; y++) {
    const row = y * bw;
    const wy = by + y;
    const ny0 = wy & N_MASK;
    const nyPrev = (wy - 1) & N_MASK;
    const nyNext = (wy + 1) & N_MASK;

    for (let x = 1; x < bw - 1; x++) {
      const i = row + x;
      const av = a0[i];
      const b2v = b2[i];
      if (av === 0 && b2v < 0.01 && b4[i] < 0.01) continue;

      const p = i * 4;
      const bgR = dst[p];
      const bgG = dst[p + 1];
      const bgB = dst[p + 2];

      const b2Shift = b2[(y - 1) * bw + (x - 1)];
      const ao = clamp(1 - (0.48 * b2v + 0.25 * b2Shift) * (1 - av), 0.38, 1.0);

      if (av > 0.015) {
        const wx = bx + x;
        const nx0 = wx & N_MASK;
        const nxPrev = (wx - 1) & N_MASK;
        const nxNext = (wx + 1) & N_MASK;

        const fine = noiseFine[ny0 * N_SIZE + nx0];
        const coarse = noiseCoarse[ny0 * N_SIZE + nx0];
        const fgx = (noiseFine[ny0 * N_SIZE + nxNext] - noiseFine[ny0 * N_SIZE + nxPrev]) * 0.5;
        const fgy = (noiseFine[nyNext * N_SIZE + nx0] - noiseFine[nyPrev * N_SIZE + nx0]) * 0.5;

        const gx = (hMap[i + 1] - hMap[i - 1]) * slopeScale + fgx * 1.70;
        const gy = (hMap[i + bw] - hMap[i - bw]) * slopeScale + fgy * 1.70;
        const invLen = 1 / Math.hypot(gx, gy, 1.0);
        const nx = gx * invLen;
        const ny = gy * invLen;
        const nz = invLen;

        const d1 = Math.max(0, nx * L1[0] + ny * L1[1] + nz * L1[2]);
        const d2 = Math.max(0, nx * L2[0] + ny * L2[1] + nz * L2[2]);
        const d3 = Math.max(0, nx * L3[0] + ny * L3[1] + nz * L3[2]);
        const diff = 0.54 * d1 + 0.18 * d2 + 0.16 * d3 + 0.20;

        const s1 = Math.max(0, nx * H1[0] + ny * H1[1] + nz * H1[2]);
        const s2 = Math.max(0, nx * H2[0] + ny * H2[1] + nz * H2[2]);
        const s3 = Math.max(0, nx * H3[0] + ny * H3[1] + nz * H3[2]);
        const spec = 0.42 * Math.pow(s1, 16) + 0.14 * Math.pow(s2, 10) + 0.12 * Math.pow(s3, 10);

        const winBoost = 0.045 * Math.cos((wx / canvasW - 0.5) * Math.PI);
        const bgLum = (0.2126 * bgR + 0.7152 * bgG + 0.0722 * bgB) / 255;
        const mod = 0.21 * fine + 0.08 * coarse - 0.14 * (0.38 - bgLum);

        const shade = clamp(diff + spec + winBoost + mod, 0, 1);
        const lutIdx = Math.round(shade * 255) * 3;
        const mR = lut[lutIdx];
        const mG = lut[lutIdx + 1];
        const mB = lut[lutIdx + 2];

        const cov = av >= 0.96 ? 1.0 : clamp((av - 0.48) * 1.2 + 0.5 + 0.26 * fine, 0, 1);
        const invCov = 1 - cov;
        dst[p] = Math.round(bgR * ao * invCov + mR * cov);
        dst[p + 1] = Math.round(bgG * ao * invCov + mG * cov);
        dst[p + 2] = Math.round(bgB * ao * invCov + mB * cov);
      } else {
        dst[p] = Math.round(bgR * ao);
        dst[p + 1] = Math.round(bgG * ao);
        dst[p + 2] = Math.round(bgB * ao);
      }
    }
  }

  ctx.putImageData(bgData, bx, by);
}

export async function renderPlaque(canvas, config, { targetWidth = 1400 } = {}) {
  if (typeof window === 'undefined' || !canvas) return;
  const img = await loadPlaqueImage();
  const stoneCanvas = getStoneCanvas(img, targetWidth, config?.stone_color);
  const w = stoneCanvas.width;
  const h = stoneCanvas.height;

  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(stoneCanvas, 0, 0);

  const rawText = config?.text || '';
  const processed = config?.uppercase !== false ? rawText.toLocaleUpperCase('cs-CZ') : rawText;
  if (!processed.trim()) return;

  const fontObj = FONTS.find((f) => f.id === config?.font_id) || FONTS[0];
  const scale = clamp(Number(config?.scale ?? 1.0), 0.65, 1.25);
  const trackingEm = clamp(Number(config?.tracking ?? 0.065), -0.02, 0.14);
  const perLineFit = config?.per_line_fit !== false;
  const textHex = config?.text_color || ORIG_GOLD_HEX;

  const boxW = w * 0.84;
  const bandHeight = h * 0.34;
  const bandCenterY = h * 0.4940;
  const targetCapH = h * 0.1063 * scale;

  const layout = computeTextLayout(
    ctx,
    processed,
    fontObj,
    boxW,
    bandHeight,
    targetCapH,
    perLineFit,
    trackingEm
  );
  drawEngravedText25D(ctx, w, h, layout, fontObj, w / 2, bandCenterY, trackingEm, textHex);
}

export async function renderOgJpegBase64(config, footerText = 'tesar.pepam.workers.dev') {
  if (typeof window === 'undefined') return '';
  if (document.fonts) await document.fonts.ready;

  const plaque = document.createElement('canvas');
  await renderPlaque(plaque, config, { targetWidth: 1200 });

  const ogW = 1200;
  const ogH = 630;
  const og = document.createElement('canvas');
  og.width = ogW;
  og.height = ogH;
  const ctx = og.getContext('2d');

  // Crop centered vertically around the text band (1.91:1 aspect ratio)
  const srcY = Math.round((plaque.height - ogH) * 0.46);
  ctx.drawImage(plaque, 0, srcY, ogW, ogH, 0, 0, ogW, ogH);

  if (footerText) {
    ctx.save();
    ctx.font = '500 18px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 4;
    ctx.fillText(footerText, ogW - 22, ogH - 16);
    ctx.restore();
  }

  let dataUrl = og.toDataURL('image/jpeg', 0.78);
  let b64 = dataUrl.split(',')[1] || '';
  if (b64.length > 560000) {
    dataUrl = og.toDataURL('image/jpeg', 0.62);
    b64 = dataUrl.split(',')[1] || '';
  }
  return b64;
}

function triggerBlobDownload(canvas, filename) {
  const trigger = (url) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  if (canvas.toBlob) {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      trigger(url);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, 'image/png');
  } else {
    trigger(canvas.toDataURL('image/png'));
  }
}

export async function exportPlaqueFormat(config, format = 'raw', filename = 'deska-pfuk.png') {
  if (typeof window === 'undefined') return;
  if (document.fonts) await document.fonts.ready;

  const plaque = document.createElement('canvas');
  await renderPlaque(plaque, config, { targetWidth: 1600 });

  if (format === 'raw') {
    triggerBlobDownload(plaque, filename);
    return;
  }

  const hostLabel = window.location.host || 'tesar.pepam.workers.dev';
  const out = document.createElement('canvas');

  if (format === 'ig-square') {
    out.width = 1080;
    out.height = 1080;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#1b1d20';
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.fillStyle = '#d4d0c5';
    ctx.font = '600 26px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VYTESÁNO DO KAMENE', 540, 88);

    const drawW = 980;
    const drawH = Math.round(drawW * (plaque.height / plaque.width));
    const drawX = (1080 - drawW) / 2;
    const drawY = Math.round((1080 - drawH) / 2) - 8;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    ctx.drawImage(plaque, drawX, drawY, drawW, drawH);
    ctx.restore();

    ctx.fillStyle = '#9aa0a8';
    ctx.font = '500 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(`Vlastní nápisy na ${hostLabel}`, 540, 995);

    triggerBlobDownload(out, filename.replace(/\.png$/i, '') + '-ig-ctverec.png');
    return;
  }

  if (format === 'ig-story') {
    out.width = 1080;
    out.height = 1920;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#1b1d20';
    ctx.fillRect(0, 0, 1080, 1920);

    ctx.fillStyle = '#d4d0c5';
    ctx.font = '600 30px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VYTESÁNO DO KAMENE', 540, 310);

    const drawW = 980;
    const drawH = Math.round(drawW * (plaque.height / plaque.width));
    const drawX = (1080 - drawW) / 2;
    const drawY = 440;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 14;
    ctx.drawImage(plaque, drawX, drawY, drawW, drawH);
    ctx.restore();

    ctx.fillStyle = '#9aa0a8';
    ctx.font = '500 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(hostLabel, 540, 1340);

    triggerBlobDownload(out, filename.replace(/\.png$/i, '') + '-ig-story.png');
  }
}
