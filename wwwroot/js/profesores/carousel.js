import { initBlobs } from './blobs.js';
import { initRibbon } from './ribbon.js';
import { renderProfeImage } from './profeImage.js';

function readProfesData() {
  const dataEl = document.getElementById('profes-data');
  if (!dataEl) return [];

  try {
    const parsed = JSON.parse(dataEl.textContent || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getField(profe, camelKey, pascalKey, fallback = '') {
  if (!profe || typeof profe !== 'object') return fallback;
  if (profe[camelKey] !== undefined && profe[camelKey] !== null) return profe[camelKey];
  if (profe[pascalKey] !== undefined && profe[pascalKey] !== null) return profe[pascalKey];
  return fallback;
}

function formatProfeName(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return '';
  const upper = trimmed.toUpperCase();
  return upper.startsWith('PROF.') ? upper : `PROF. ${upper}`;
}

function formatSpots(spotsValue) {
  if (spotsValue === null || spotsValue === undefined || spotsValue === '') {
    return '10 CUPOS DISPONIBLES';
  }
  if (typeof spotsValue === 'number' || /^\d+$/.test(String(spotsValue).trim())) {
    const count = Number(spotsValue);
    return count === 1 ? '1 CUPO DISPONIBLE' : `${count} CUPOS DISPONIBLES`;
  }
  return String(spotsValue);
}

function renderDisciplineTitle(titleEl, category) {
  if (!titleEl) return;

  const lines = String(category || '')
    .replace(/\\n/g, '\n')
    .split(/\r?\n/);

  titleEl.replaceChildren();

  for (const line of lines) {
    const span = document.createElement('span');
    span.className = 'discipline-line';
    if (line.trim().toUpperCase() === 'MIX') {
      span.classList.add('discipline-line-mix');
    }
    span.textContent = line;
    titleEl.appendChild(span);
  }
}

function getOrCreateStageEl(photoContainer) {
  const existing =
    document.getElementById('profe-photo-stage') ||
    photoContainer?.querySelector('.profe-photo-stage') ||
    document.querySelector('.profe-photo-stage');

  if (existing) return existing;
  if (!photoContainer) return null;

  const stageEl = document.createElement('div');
  stageEl.id = 'profe-photo-stage';
  stageEl.className = 'profe-photo-stage';
  photoContainer.appendChild(stageEl);
  return stageEl;
}

function isEditableTarget(target) {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
}

function initCarousel() {
  const profes = readProfesData();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const blobsCanvas = document.getElementById('blobs-canvas');
  if (blobsCanvas) {
    initBlobs(blobsCanvas, { reducedMotion });
  }

  const ribbonCanvas = document.getElementById('ribbon-canvas');
  const photoContainer = document.getElementById('profe-photo-container');
  if (ribbonCanvas) {
    initRibbon(ribbonCanvas, photoContainer, { reducedMotion });
  }

  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const heroEl = document.querySelector('.profesores-hero');
  const stageEl = getOrCreateStageEl(photoContainer);

  const disciplineTitleEl = document.getElementById('discipline-title');
  const profeNameEl = document.getElementById('profe-name');
  const profeDaysEl = document.getElementById('profe-days');
  const profeTimeEl = document.getElementById('profe-time');
  const profeAgeEl = document.getElementById('profe-age');
  const profeSpotsEl = document.getElementById('profe-spots');
  const counterEl = document.getElementById('carousel-counter');

  if (profes.length <= 1) {
    if (btnPrev) btnPrev.hidden = true;
    if (btnNext) btnNext.hidden = true;
  }

  if (profes.length === 0) return;

  let currentIndex = 0;

  function showProfe(index) {
    const safeIndex = ((index % profes.length) + profes.length) % profes.length;
    currentIndex = safeIndex;
    const profe = profes[safeIndex];

    const name = getField(profe, 'name', 'Name', '');
    const img =
      getField(profe, 'img', 'Img', '') ||
      getField(profe, 'image', 'Image', '') ||
      getField(profe, 'imageUrl', 'ImageUrl', '');
    const category =
      getField(profe, 'category', 'Category', '') ||
      getField(profe, 'discipline', 'Discipline', '');
    const days = getField(profe, 'days', 'Days', '');
    const time = getField(profe, 'time', 'Time', '');
    const age = getField(profe, 'age', 'Age', '');
    const spots = getField(profe, 'spots', 'Spots', null);

    if (stageEl && img) {
      renderProfeImage(stageEl, img, name);
    }

    renderDisciplineTitle(disciplineTitleEl, category);

    if (profeNameEl) profeNameEl.textContent = formatProfeName(name);
    if (profeDaysEl) profeDaysEl.textContent = String(days);
    if (profeTimeEl) profeTimeEl.textContent = String(time);
    if (profeAgeEl) profeAgeEl.textContent = String(age);
    if (profeSpotsEl) profeSpotsEl.textContent = formatSpots(spots);
    if (counterEl) counterEl.textContent = `${safeIndex + 1} / ${profes.length}`;
  }

  function handlePrev() {
    if (profes.length <= 1) return;
    showProfe(currentIndex - 1);
  }

  function handleNext() {
    if (profes.length <= 1) return;
    showProfe(currentIndex + 1);
  }

  if (btnPrev) btnPrev.addEventListener('click', handlePrev);
  if (btnNext) btnNext.addEventListener('click', handleNext);

  document.addEventListener('keydown', (event) => {
    if (profes.length <= 1) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (isEditableTarget(event.target)) return;

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      handlePrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      handleNext();
    }
  });

  if (heroEl && profes.length > 1) {
    let touchStartX = 0;
    let touchStartY = 0;
    let trackingSwipe = false;

    heroEl.addEventListener(
      'touchstart',
      (event) => {
        if (event.touches.length !== 1) return;
        const target = event.target;
        if (target instanceof Element && target.closest('.profesores-topbar')) {
          trackingSwipe = false;
          return;
        }
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
        trackingSwipe = true;
      },
      { passive: true }
    );

    heroEl.addEventListener(
      'touchend',
      (event) => {
        if (!trackingSwipe || event.changedTouches.length === 0) return;
        trackingSwipe = false;

        const dx = event.changedTouches[0].clientX - touchStartX;
        const dy = event.changedTouches[0].clientY - touchStartY;

        if (Math.abs(dx) < 45 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;

        if (dx < 0) {
          handleNext();
        } else {
          handlePrev();
        }
      },
      { passive: true }
    );

    heroEl.addEventListener(
      'touchcancel',
      () => {
        trackingSwipe = false;
      },
      { passive: true }
    );
  }

  const initialAttr = heroEl?.getAttribute('data-initial-index');
  const initialIndex = initialAttr ? Number.parseInt(initialAttr, 10) || 0 : 0;
  showProfe(initialIndex);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCarousel);
} else {
  initCarousel();
}
