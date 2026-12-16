'use strict';

/* ==========================================================================
   LIGHTBOX — модальный просмотр фото.
   Один модуль на страницу: ловит клики по [data-lightbox].
   ========================================================================== */

export function initLightbox() {
  if (document.getElementById('lightbox')) return;
  buildDom();
  bindGlobal();
}

let modal, imgEl, captionEl, counterEl, prevBtn, nextBtn, closeBtn, backdropEl;
let items = [];
let current = 0;
let lastFocused = null;
let touchStartX = null;
let touchStartY = null;

/* ====================================================================== */
/*  DOM                                                                    */
/* ====================================================================== */

function buildDom() {
  const html = `
    <div class="lightbox" id="lightbox" role="dialog" aria-modal="true"
         aria-label="Просмотр фотографии" hidden>
      <div class="lightbox__backdrop" data-close></div>

      <button type="button" class="lightbox__close" aria-label="Закрыть">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6 6 L18 18 M18 6 L6 18" stroke="currentColor" stroke-width="2"
                stroke-linecap="round"/>
        </svg>
      </button>

      <button type="button" class="lightbox__nav lightbox__nav--prev" aria-label="Предыдущее фото">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M15 5 L8 12 L15 19" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>

      <button type="button" class="lightbox__nav lightbox__nav--next" aria-label="Следующее фото">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M9 5 L16 12 L9 19" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>

      <figure class="lightbox__figure">
        <img class="lightbox__img" alt="" decoding="async">
        <figcaption class="lightbox__caption" hidden></figcaption>
      </figure>

      <p class="lightbox__counter" aria-live="polite"></p>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', html);

  modal = document.getElementById('lightbox');
  imgEl = modal.querySelector('.lightbox__img');
  captionEl = modal.querySelector('.lightbox__caption');
  counterEl = modal.querySelector('.lightbox__counter');
  prevBtn = modal.querySelector('.lightbox__nav--prev');
  nextBtn = modal.querySelector('.lightbox__nav--next');
  closeBtn = modal.querySelector('.lightbox__close');
  backdropEl = modal.querySelector('.lightbox__backdrop');

  closeBtn.addEventListener('click', close);
  backdropEl.addEventListener('click', close);
  prevBtn.addEventListener('click', () => show(current - 1));
  nextBtn.addEventListener('click', () => show(current + 1));

  modal.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true },
  );

  modal.addEventListener(
    'touchend',
    (e) => {
      if (touchStartX === null) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      touchStartX = null;

      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
      show(current + (dx < 0 ? 1 : -1));
    },
    { passive: true },
  );

  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
}

/* ====================================================================== */
/*  ГЛОБАЛЬНЫЕ ОБРАБОТЧИКИ                                                 */
/* ====================================================================== */

function bindGlobal() {
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-lightbox]');
    if (!trigger) return;
    e.preventDefault();
    openFromTrigger(trigger);
  });

  document.addEventListener('keydown', (e) => {
    if (modal.hidden) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      show(current - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      show(current + 1);
    } else if (e.key === 'Tab') {
      trapFocus(e);
    }
  });
}

function trapFocus(e) {
  const focusable = modal.querySelectorAll('button:not([disabled])');
  if (!focusable.length) return;

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

/* ====================================================================== */
/*  СБОР ЭЛЕМЕНТОВ ГРУППЫ                                                  */
/* ====================================================================== */

function getGroupItems(trigger, group) {
  const selector = `[data-lightbox][data-lightbox-group="${group}"]`;
  const all = Array.from(document.querySelectorAll(selector));

  // Отбрасываем клоны карусели и любые дубли
  const unique = all.filter((el) => !el.closest('[data-clone]'));

  return unique
    .map((el) => {
      const img = el.tagName === 'IMG' ? el : el.querySelector('img');

      const src =
        el.dataset.lightbox || el.getAttribute('href') || (img && img.getAttribute('src')) || '';

      const alt = (img && img.getAttribute('alt')) || '';

      // Подпись: data-lightbox-caption, иначе alt, иначе пусто
      const caption = el.dataset.lightboxCaption || alt || '';

      return { el, src, alt, caption };
    })
    .filter((item) => item.src && item.src.trim() !== '');
}

/* ====================================================================== */
/*  ОТКРЫТИЕ                                                               */
/* ====================================================================== */

function openFromTrigger(trigger) {
  const group = trigger.dataset.lightboxGroup || 'default';

  const groupItems = getGroupItems(trigger, group);

  if (!groupItems.length) {
    console.warn('[lightbox] Группа пуста или все src пустые:', group);
    return;
  }

  const idx = groupItems.findIndex((item) => item.el === trigger);
  if (idx < 0) {
    console.warn('[lightbox] Триггер не найден среди отфильтрованных:', trigger);
    return;
  }

  items = groupItems;
  current = idx;

  savedScrollY = window.scrollY;
  lastFocused = document.activeElement;

  document.documentElement.style.overflow = 'hidden';

  modal.hidden = false;
  requestAnimationFrame(() => modal.classList.add('is-open'));

  show(current);
  closeBtn.focus();
}

let savedScrollY = 0;

/* ====================================================================== */
/*  ПОКАЗ                                                                  */
/* ====================================================================== */

function show(i) {
  if (!items.length) return;

  // Круговое листание
  current = (i + items.length) % items.length;
  const item = items[current];

  if (!item.src) {
    console.error('[lightbox] Пустой src у элемента:', item);
    return;
  }

  imgEl.src = item.src;
  imgEl.alt = item.alt || '';

  // Подпись: у каждого слайда своя
  if (item.caption) {
    captionEl.textContent = item.caption;
    captionEl.hidden = false;
  } else {
    captionEl.textContent = '';
    captionEl.hidden = true;
  }

  // Счётчик — по реальному количеству в группе
  counterEl.textContent = items.length > 1 ? `${current + 1} / ${items.length}` : '';

  const multiple = items.length > 1;
  prevBtn.hidden = !multiple;
  nextBtn.hidden = !multiple;
}

/* ====================================================================== */
/*  ЗАКРЫТИЕ                                                               */
/* ====================================================================== */

function close() {
  modal.classList.remove('is-open');

  let finished = false;

  const done = () => {
    if (finished) return;
    finished = true;

    modal.hidden = true;
    imgEl.removeAttribute('src');
    imgEl.alt = '';
    captionEl.textContent = '';
    captionEl.hidden = true;
    counterEl.textContent = '';

    document.documentElement.style.overflow = '';

    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
    lastFocused = null;
    items = [];
    current = 0;

    // Возврат к позиции прокрутки (на случай, если что-то сбилось)
    window.scrollTo(0, savedScrollY);
  };

  const onEnd = () => {
    modal.removeEventListener('transitionend', onEnd);
    done();
  };

  modal.addEventListener('transitionend', onEnd);
  window.setTimeout(() => {
    modal.removeEventListener('transitionend', onEnd);
    done();
  }, 400);
}
