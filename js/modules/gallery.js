'use strict';

/* ==========================================================================
   GALLERY — карусель с бесконечной круговой прокруткой
   Клонирует крайние слайды, чтобы переход с последнего на первый
   и обратно был непрерывным.
   ========================================================================== */

export function initGallery() {
  const root = document.getElementById('galleryTrack');
  if (!root) return;

  const slider = root.closest('.gallery__slider');
  const viewport = root.closest('.gallery__viewport');
  const prevBtn = document.getElementById('galleryPrev');
  const nextBtn = document.getElementById('galleryNext');
  const dotsBox = document.getElementById('galleryDots');

  const realSlides = Array.from(root.children);
  const total = realSlides.length;
  if (total < 2) return;

  const AUTOPLAY_MS = 5000;
  const SWIPE_THRESHOLD = 40;
  const DRAG_RATIO = 0.35;
  const ANIM_MS = 550;

  let index = 0; // индекс реального слайда: 0..total-1
  let position = 0; // позиция в ленте с клонами
  let clonesCount = 1; // сколько клонов с каждой стороны
  let autoplayTimer = null;
  let isPaused = false;
  let isAnimating = false;
  let prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----------------------------------------------------------------
     КЛОНИРОВАНИЕ
     Сколько слайдов видно одновременно — столько клонов нужно
     с каждой стороны, иначе в щель между слайдами видно пустоту.
     ---------------------------------------------------------------- */

  function buildClones() {
    // Удаляем старые клоны
    root.querySelectorAll('[data-clone]').forEach((el) => el.remove());

    const visible = getVisibleCount();
    clonesCount = Math.min(visible, total);

    const head = [];
    const tail = [];

    for (let i = 0; i < clonesCount; i++) {
      // Клоны последних слайдов — в начало
      const last = realSlides[total - clonesCount + i];
      const cLast = last.cloneNode(true);
      cLast.setAttribute('data-clone', 'tail');
      cLast.setAttribute('aria-hidden', 'true');
      head.push(cLast);

      // Клоны первых слайдов — в конец
      const first = realSlides[i];
      const cFirst = first.cloneNode(true);
      cFirst.setAttribute('data-clone', 'head');
      cFirst.setAttribute('aria-hidden', 'true');
      tail.push(cFirst);
    }

    head.forEach((el) => root.insertBefore(el, root.firstChild));
    tail.forEach((el) => root.appendChild(el));
  }

  /* ----------------------------------------------------------------
     ГЕОМЕТРИЯ
     ---------------------------------------------------------------- */

  function getStep() {
    const slide = root.children[0];
    if (!slide) return 0;
    const width = slide.getBoundingClientRect().width;
    const style = window.getComputedStyle(root);
    const gap = parseFloat(style.columnGap || style.gap) || 0;
    return width + gap;
  }

  function getVisibleCount() {
    const step = getStep();
    if (step <= 0) return 1;
    const style = window.getComputedStyle(root);
    const gap = parseFloat(style.columnGap || style.gap) || 0;
    const viewportWidth = viewport.getBoundingClientRect().width;
    return Math.max(1, Math.min(total, Math.round((viewportWidth + gap) / step)));
  }

  /* ----------------------------------------------------------------
     ОТРИСОВКА
     position — счётчик по ленте с клонами.
     Реальный индекс выводим из позиции.
     ---------------------------------------------------------------- */

  function applyTransform(offset, animate = true) {
    if (!animate) {
      root.style.transition = 'none';
      root.style.transform = `translate3d(${offset}px, 0, 0)`;
      void root.offsetWidth;
      root.style.transition = '';
    } else {
      root.style.transform = `translate3d(${offset}px, 0, 0)`;
    }
  }

  function render(animate = true) {
    const step = getStep();
    const offset = -(position + clonesCount) * step;
    applyTransform(offset, animate);
    syncUI();
  }

  function syncUI() {
    for (let i = 0; i < dots.length; i++) {
      dots[i].setAttribute('aria-selected', i === index ? 'true' : 'false');
      dots[i].tabIndex = i === index ? 0 : -1;
    }

    const visible = getVisibleCount();
    realSlides.forEach((slide, i) => {
      const isActive = i >= index && i < index + visible;
      slide.setAttribute('aria-hidden', isActive ? 'false' : 'true');
    });
  }

  /* ----------------------------------------------------------------
     ПЕРЕХОД НА СЛАЙД
     ---------------------------------------------------------------- */

  function step(direction) {
    if (isAnimating) return;
    isAnimating = true;

    position += direction;
    const stepPx = getStep();
    applyTransform(-(position + clonesCount) * stepPx, true);

    // Новый реальный индекс для точек
    index = ((position % total) + total) % total;
    syncUI();

    window.setTimeout(onTransitionEnd, ANIM_MS);
  }

  function onTransitionEnd() {
    isAnimating = false;

    // Приехали на клон в конце — мгновенно переносим на реальный первый
    if (position >= total) {
      position -= total;
      applyTransform(-(position + clonesCount) * getStep(), false);
    }

    // Приехали на клон в начале — мгновенно переносим на реальный последний
    if (position < 0) {
      position += total;
      applyTransform(-(position + clonesCount) * getStep(), false);
    }
  }

  function goTo(realIndex) {
    if (isAnimating || realIndex === index) return;

    // Кратчайший путь до нужного слайда
    let diff = realIndex - index;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;

    if (diff === 0) return;

    isAnimating = true;
    position += diff;
    applyTransform(-(position + clonesCount) * getStep(), true);
    index = realIndex;
    syncUI();

    window.setTimeout(onTransitionEnd, ANIM_MS);
  }

  /* ----------------------------------------------------------------
     ТОЧКИ
     ---------------------------------------------------------------- */

  const dots = [];
  for (let i = 0; i < total; i++) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'gallery__dot';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', `Слайд ${i + 1}`);
    dot.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    dot.dataset.index = i;
    dotsBox.appendChild(dot);
    dots.push(dot);
  }

  dotsBox.addEventListener('click', (e) => {
    const dot = e.target.closest('.gallery__dot');
    if (!dot) return;
    goTo(parseInt(dot.dataset.index, 10));
    restartAutoplay();
  });

  /* ----------------------------------------------------------------
     АВТОПЛЕЙ
     ---------------------------------------------------------------- */

  function stopAutoplay() {
    if (autoplayTimer) {
      window.clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
  }

  function startAutoplay() {
    if (prefersReduced || isPaused) return;
    stopAutoplay();
    autoplayTimer = window.setInterval(() => {
      if (!document.hidden && !isAnimating) step(1);
    }, AUTOPLAY_MS);
  }

  function restartAutoplay() {
    stopAutoplay();
    startAutoplay();
  }

  /* ----------------------------------------------------------------
     СТРЕЛКИ
     ---------------------------------------------------------------- */

  nextBtn?.addEventListener('click', () => {
    step(1);
    restartAutoplay();
  });

  prevBtn?.addEventListener('click', () => {
    step(-1);
    restartAutoplay();
  });

  /* ----------------------------------------------------------------
     ПАУЗА
     ---------------------------------------------------------------- */

  slider.addEventListener('mouseenter', () => {
    isPaused = true;
    stopAutoplay();
  });

  slider.addEventListener('mouseleave', () => {
    isPaused = false;
    startAutoplay();
  });

  slider.addEventListener('focusin', () => {
    isPaused = true;
    stopAutoplay();
  });

  slider.addEventListener('focusout', (e) => {
    if (!slider.contains(e.relatedTarget)) {
      isPaused = false;
      startAutoplay();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopAutoplay();
    } else if (!isPaused) {
      startAutoplay();
    }
  });

  /* ----------------------------------------------------------------
     КЛАВИАТУРА
     ---------------------------------------------------------------- */

  slider.setAttribute('tabindex', '0');
  slider.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
      restartAutoplay();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
      restartAutoplay();
    }
  });

  /* ----------------------------------------------------------------
     СВАЙП / DRAG
     ---------------------------------------------------------------- */

  let startX = 0;
  let startY = 0;
  let currentX = 0;
  let isDragging = false;
  let isHorizontal = null;
  let activePointer = null;

  viewport.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (isAnimating) return;

    activePointer = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    currentX = e.clientX;
    isDragging = true;
    isHorizontal = null;

    stopAutoplay();
  });

  viewport.addEventListener('pointermove', (e) => {
    if (!isDragging || e.pointerId !== activePointer) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (isHorizontal === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      isHorizontal = Math.abs(dx) > Math.abs(dy);
      if (!isHorizontal) {
        isDragging = false;
        startAutoplay();
        return;
      }
      try {
        viewport.setPointerCapture(e.pointerId);
      } catch (err) {
        /* ignore */
      }
      root.classList.add('is-dragging');
    }

    currentX = e.clientX;
    const base = -(position + clonesCount) * getStep();
    applyTransform(base + dx, false);
  });

  function endDrag(e) {
    if (!isDragging) return;
    if (e.pointerId !== undefined && e.pointerId !== activePointer) return;
    isDragging = false;

    if (isHorizontal === null) {
      startAutoplay();
      return;
    }

    root.classList.remove('is-dragging');

    const dx = currentX - startX;
    const stepPx = getStep();
    const threshold = Math.min(SWIPE_THRESHOLD, stepPx * DRAG_RATIO);

    if (dx < -threshold) {
      position += 1;
      index = ((position % total) + total) % total;
      applyTransform(-(position + clonesCount) * stepPx, true);
      syncUI();
      isAnimating = true;
      window.setTimeout(onTransitionEnd, ANIM_MS);
    } else if (dx > threshold) {
      position -= 1;
      index = ((position % total) + total) % total;
      applyTransform(-(position + clonesCount) * stepPx, true);
      syncUI();
      isAnimating = true;
      window.setTimeout(onTransitionEnd, ANIM_MS);
    } else {
      render(true);
    }

    isHorizontal = null;
    activePointer = null;
    restartAutoplay();
  }

  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);

  viewport.addEventListener(
    'touchmove',
    (e) => {
      if (isDragging && isHorizontal) e.preventDefault();
    },
    { passive: false },
  );

  /* ----------------------------------------------------------------
     РЕСАЙЗ
     ---------------------------------------------------------------- */

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      const wasAnimating = isAnimating;
      isAnimating = false;
      buildClones();
      render(false);
      isAnimating = wasAnimating;
    }, 150);
  });

  /* ----------------------------------------------------------------
     PREFERS-REDUCED-MOTION
     ---------------------------------------------------------------- */

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onMotionChange = (e) => {
    prefersReduced = e.matches;
    if (prefersReduced) {
      stopAutoplay();
    } else if (!isPaused) {
      startAutoplay();
    }
  };

  if (typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', onMotionChange);
  } else if (typeof motionQuery.addListener === 'function') {
    motionQuery.addListener(onMotionChange);
  }

  /* ----------------------------------------------------------------
     СТАРТ
     ---------------------------------------------------------------- */

  buildClones();
  render(false);
  startAutoplay();
}
