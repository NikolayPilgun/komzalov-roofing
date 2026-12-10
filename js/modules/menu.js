'use strict';

export function initMenu() {
  const burgerBtn = document.getElementById('burgerBtn');
  const panel = document.getElementById('mobileDrawer');
  const backdrop = document.getElementById('headerBackdrop');

  if (!burgerBtn || !panel || !backdrop) return;

  const panelLinks = panel.querySelectorAll('.header__panel-link, .header__panel-btn');
  let isOpen = false;

  function openMenu() {
    if (isOpen) return;
    isOpen = true;

    panel.removeAttribute('aria-hidden');
    panel.classList.add('is-active');
    backdrop.classList.add('is-active');
    burgerBtn.classList.add('is-active');
    burgerBtn.setAttribute('aria-expanded', 'true');
    burgerBtn.setAttribute('aria-label', 'Закрыть навигационное меню');

    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.paddingRight = scrollbarWidth > 0 ? `${scrollbarWidth}px` : '';
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    if (!isOpen) return;
    isOpen = false;

    panel.classList.remove('is-active');
    backdrop.classList.remove('is-active');
    burgerBtn.classList.remove('is-active');
    burgerBtn.setAttribute('aria-expanded', 'false');
    burgerBtn.setAttribute('aria-label', 'Открыть навигационное меню');
    panel.setAttribute('aria-hidden', 'true');

    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
  }

  burgerBtn.addEventListener('click', () => (isOpen ? closeMenu() : openMenu()));
  backdrop.addEventListener('click', closeMenu);
  panelLinks.forEach((link) => link.addEventListener('click', closeMenu));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) closeMenu();
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth >= 1024 && isOpen) closeMenu();
  });
}
