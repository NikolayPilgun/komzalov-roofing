'use strict';

import { initMenu } from './modules/menu.js';

document.addEventListener('DOMContentLoaded', () => {
  initMenu();
  initHeader();
});

function initHeader() {
  const header = document.getElementById('header');
  if (!header) return;

  /* --- Высота шапки в CSS-переменную --header-h --- */
  const root = document.documentElement;

  function syncHeaderHeight() {
    root.style.setProperty('--header-h', `${header.offsetHeight}px`);
  }

  syncHeaderHeight();

  if ('ResizeObserver' in window) {
    new ResizeObserver(syncHeaderHeight).observe(header);
  } else {
    window.addEventListener('resize', syncHeaderHeight, { passive: true });
  }

  window.addEventListener('orientationchange', syncHeaderHeight);

  /* --- Тень при прокрутке --- */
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
