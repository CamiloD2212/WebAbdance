// Caché en memoria para no reprocesar la misma imagen al navegar por el carrusel
const processedCache = new Map();

// Proporción alto/ancho objetivo desde la coronilla hacia abajo
const MAX_VISIBLE_HEIGHT_RATIO = 1.35;
const MIN_VISIBLE_FRACTION = 0.62;
const ALPHA_THRESHOLD = 20;

function measureSliceFill(data, scanW, yRow, scanMinX, scanMaxX) {
  let minX = scanW;
  let maxX = -1;
  const rowOffset = yRow * scanW * 4;
  for (let x = scanMinX; x <= scanMaxX; x++) {
    if (data[rowOffset + x * 4 + 3] > ALPHA_THRESHOLD) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
  }
  const span = maxX >= minX ? maxX - minX + 1 : 0;
  return span / Math.max(1, scanMaxX - scanMinX + 1);
}

function createZoomMotionBlur(sharpCanvas) {
  const scale = 0.65;
  const mw = Math.max(1, Math.round(sharpCanvas.width * scale));
  const mh = Math.max(1, Math.round(sharpCanvas.height * scale));

  const motionCanvas = document.createElement('canvas');
  motionCanvas.width = mw;
  motionCanvas.height = mh;
  const ctx = motionCanvas.getContext('2d');
  if (!ctx) return sharpCanvas;

  // Desenfoque radial/zoom centrado cerca del rostro-cuello (0.5, 0.25):
  // deja el centro quieto y estira/difumina progresivamente hombros, brazos y ropa hacia afuera
  const steps = 18;
  const pivotX = mw * 0.5;
  const pivotY = mh * 0.25;
  const maxZoom = 1.09;

  let cumWeight = 0;
  ctx.filter = 'blur(2.5px)';

  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1); // 0 .. 1
    const weight = Math.exp(-0.5 * Math.pow(t * 1.4, 2));
    cumWeight += weight;
    ctx.globalAlpha = weight / cumWeight;

    const zoom = 1 + t * (maxZoom - 1);
    const dw = mw * zoom;
    const dh = mh * zoom;
    const dx = pivotX - pivotX * zoom;
    const dy = pivotY - pivotY * zoom;
    ctx.drawImage(sharpCanvas, dx, dy, dw, dh);
  }

  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  return motionCanvas;
}

function computeNormalizedImages(img) {
  const origW = img.naturalWidth;
  const origH = img.naturalHeight;
  if (!origW || !origH) return null;

  const scanScale = Math.min(1, 320 / Math.max(origW, origH));
  const scanW = Math.max(1, Math.round(origW * scanScale));
  const scanH = Math.max(1, Math.round(origH * scanScale));

  const scanCanvas = document.createElement('canvas');
  scanCanvas.width = scanW;
  scanCanvas.height = scanH;
  const scanCtx = scanCanvas.getContext('2d', { willReadFrequently: true });
  if (!scanCtx) return null;

  scanCtx.drawImage(img, 0, 0, scanW, scanH);
  const { data } = scanCtx.getImageData(0, 0, scanW, scanH);

  let minX = scanW;
  let minY = scanH;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < scanH; y++) {
    const rowOffset = y * scanW * 4;
    for (let x = 0; x < scanW; x++) {
      if (data[rowOffset + x * 4 + 3] > ALPHA_THRESHOLD) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const pad = 2;
  const sx = Math.max(0, Math.floor(minX / scanScale) - pad);
  const sy = Math.max(0, Math.floor(minY / scanScale) - pad);
  const ex = Math.min(origW, Math.ceil((maxX + 1) / scanScale) + pad);
  const ey = Math.min(origH, Math.ceil((maxY + 1) / scanScale) + pad);

  const bw = ex - sx;
  const bh = ey - sy;
  const aspectHB = bh / Math.max(1, bw);

  const scanBodyH = maxY - minY + 1;
  const bottomY1 = Math.min(maxY, Math.round(minY + scanBodyH * 0.88));
  const bottomY2 = Math.min(maxY, Math.round(minY + scanBodyH * 0.94));
  const bottomFill = Math.max(
    measureSliceFill(data, scanW, bottomY1, minX, maxX),
    measureSliceFill(data, scanW, bottomY2, minX, maxX)
  );
  const touchesBottom = ey >= origH * 0.95;

  let visH = Math.min(
    bh,
    Math.max(Math.round(bw * MAX_VISIBLE_HEIGHT_RATIO), Math.round(bh * MIN_VISIBLE_FRACTION))
  );

  if (aspectHB > 1.05 && bottomFill < 0.45 && !touchesBottom) {
    visH = Math.min(visH, Math.round(bh * 0.72));
  }

  const isTorsoCloseup = touchesBottom && aspectHB < 1.38 && bottomFill > 0.55;
  const bottomPad = isTorsoCloseup ? Math.round(visH * 0.14) : 0;

  const scanVisMaxY = Math.min(scanH - 1, Math.ceil((sy + visH) * scanScale));
  const scanVisMinY = Math.max(0, Math.floor(sy * scanScale));
  let visMinX = scanW;
  let visMaxX = -1;

  for (let y = scanVisMinY; y <= scanVisMaxY; y++) {
    const rowOffset = y * scanW * 4;
    for (let x = 0; x < scanW; x++) {
      if (data[rowOffset + x * 4 + 3] > ALPHA_THRESHOLD) {
        if (x < visMinX) visMinX = x;
        if (x > visMaxX) visMaxX = x;
      }
    }
  }

  const visSx = visMaxX >= visMinX ? Math.max(0, Math.floor(visMinX / scanScale) - pad) : sx;
  const visEx = visMaxX >= visMinX ? Math.min(origW, Math.ceil((visMaxX + 1) / scanScale) + pad) : ex;
  const visW = Math.max(1, visEx - visSx);

  const totalBodyH = visH + bottomPad;
  const padX = Math.round(visW * 0.08);
  const padTop = Math.round(totalBodyH * 0.06);

  const sharpCanvas = document.createElement('canvas');
  sharpCanvas.width = visW + padX * 2;
  sharpCanvas.height = totalBodyH + padTop;
  const outCtx = sharpCanvas.getContext('2d');
  if (!outCtx) return null;

  outCtx.drawImage(img, visSx, sy, visW, visH, padX, padTop, visW, visH);

  const motionCanvas = createZoomMotionBlur(sharpCanvas);
  return { sharpCanvas, motionCanvas };
}

function canvasToBlobUrl(canvas) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      resolve(blob ? URL.createObjectURL(blob) : null);
    }, 'image/png');
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function ensureChild(stageEl, className, tagName) {
  let el = stageEl.querySelector(`:scope > ${tagName}.${className}`);
  if (!el) {
    el = document.createElement(tagName);
    el.className = className;
    stageEl.appendChild(el);
  }
  return el;
}

function applyEntryToStage(stageEl, entry, alt) {
  stageEl.classList.add('profe-photo-stage');
  stageEl.style.setProperty('--profe-mask', `url("${entry.sharpUrl}")`);

  // 1. Resplandor violeta difuso por detrás (centrado sin desplazamiento doble)
  const auraEl = ensureChild(stageEl, 'profe-photo-aura', 'img');
  auraEl.alt = '';
  auraEl.setAttribute('aria-hidden', 'true');
  if (auraEl.getAttribute('src') !== entry.sharpUrl) {
    auraEl.src = entry.sharpUrl;
  }

  // 2. Persona nítida base
  const sharpEl = ensureChild(stageEl, 'profe-photo', 'img');
  sharpEl.alt = alt || '';
  if (sharpEl.getAttribute('src') !== entry.sharpUrl) {
    sharpEl.src = entry.sharpUrl;
  }

  // 3. Copia encima con Radial/Zoom Motion Blur enmascarada de arriba hacia abajo (rostro limpio)
  const motionEl = ensureChild(stageEl, 'profe-photo-motion-overlay', 'img');
  motionEl.alt = '';
  motionEl.setAttribute('aria-hidden', 'true');
  if (motionEl.getAttribute('src') !== entry.motionUrl) {
    motionEl.src = entry.motionUrl;
  }

  // 4. Toque tenue en modo Screen para que la luz del fondo muerda el contorno
  const rimEl = ensureChild(stageEl, 'profe-photo-rim', 'div');
  rimEl.setAttribute('aria-hidden', 'true');
}

/**
 * Normaliza y renderiza la foto de un profesor en el escenario compuesto de 4 capas.
 * Protege contra condiciones de carrera si se navega rápidamente entre slides.
 */
export async function renderProfeImage(stageEl, src, alt = '') {
  if (!stageEl || !src) return;

  stageEl.dataset.requestSrc = src;

  if (processedCache.has(src)) {
    applyEntryToStage(stageEl, processedCache.get(src), alt);
    return;
  }

  try {
    const img = await loadImage(src);
    if (stageEl.dataset.requestSrc !== src) return;

    const res = computeNormalizedImages(img);
    if (!res) {
      const fallback = { sharpUrl: src, motionUrl: src };
      processedCache.set(src, fallback);
      if (stageEl.dataset.requestSrc === src) {
        applyEntryToStage(stageEl, fallback, alt);
      }
      return;
    }

    const [sharpUrl, motionUrl] = await Promise.all([
      canvasToBlobUrl(res.sharpCanvas),
      canvasToBlobUrl(res.motionCanvas),
    ]);

    const entry = {
      sharpUrl: sharpUrl || src,
      motionUrl: motionUrl || sharpUrl || src,
    };
    processedCache.set(src, entry);

    if (stageEl.dataset.requestSrc !== src) return;
    applyEntryToStage(stageEl, entry, alt);
  } catch {
    const fallback = { sharpUrl: src, motionUrl: src };
    processedCache.set(src, fallback);
    if (stageEl.dataset.requestSrc === src) {
      applyEntryToStage(stageEl, fallback, alt);
    }
  }
}
