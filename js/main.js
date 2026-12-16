'use strict';

import { initMenu } from './modules/menu.js';
import { initGallery } from './modules/gallery.js';
import { initLightbox } from './modules/lightbox.js';

document.addEventListener('DOMContentLoaded', () => {
  initHeader();
  initMenu();
  initGallery();
  initLightbox();
});

function initHeader() {
  const header = document.getElementById('header');
  if (!header) return;

  const root = document.documentElement;
  let frame = 0;

  /* Шапка position: fixed — её высота не зависит от прокрутки.
     Меряем и пишем в --header-h: от него считаются отступ body,
     верх меню и scroll-padding-top. */
  function syncHeaderHeight() {
    frame = 0;
    root.style.setProperty('--header-h', `${header.offsetHeight}px`);
  }

  function queueSync() {
    if (frame) return;
    frame = requestAnimationFrame(syncHeaderHeight);
  }

  syncHeaderHeight();

  window.addEventListener('resize', queueSync, { passive: true });
  window.addEventListener('orientationchange', queueSync);

  if ('ResizeObserver' in window) {
    new ResizeObserver(queueSync).observe(header);
  }

  // Тень при прокрутке
  let scrolled = false;
  window.addEventListener(
    'scroll',
    () => {
      const next = window.scrollY > 20;
      if (next !== scrolled) {
        scrolled = next;
        header.classList.toggle('is-scrolled', scrolled);
      }
    },
    { passive: true },
  );
}
