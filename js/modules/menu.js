'use strict';

export function initMenu() {
  const burgerBtn = document.getElementById('burgerBtn');
  const panel = document.getElementById('mobileDrawer');
  const backdrop = document.getElementById('headerBackdrop');
  const header = document.getElementById('header');

  if (!burgerBtn || !panel || !backdrop) return;

  const panelLinks = panel.querySelectorAll('.header__panel-link, .header__panel-btn');
  const desktopQuery = window.matchMedia('(min-width: 1024px)');
  const root = document.documentElement;
  const body = document.body;

  /* Бургер остаётся доступным в шапке — он и есть кнопка закрытия.
     Инертным становится только контент страницы. */
  const pageRoots = () =>
    [document.getElementById('main'), document.querySelector('footer')].filter(Boolean);

  /* Остальные элементы шапки (лого, навигация, телефон) — вне фокуса,
     чтобы Tab не уводил из диалога */
  const headerFocusables = () =>
    Array.from(header ? header.querySelectorAll('a[href], button') : []).filter(
      (el) => el !== burgerBtn,
    );

  let isOpen = false;
  let lastFocused = null;
  let openViewport = { w: 0, h: 0, scale: 1 };

  function getFocusable() {
    return Array.from(
      panel.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.offsetParent !== null || el === document.activeElement);
  }

  function lockScroll() {
    const scrollbarWidth = window.innerWidth - root.clientWidth;
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
    root.classList.add('is-menu-open');
  }

  function unlockScroll() {
    root.classList.remove('is-menu-open');
    body.style.paddingRight = '';
  }

  function setContentInert(state) {
    pageRoots().forEach((el) => {
      if (state) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    });

    headerFocusables().forEach((el) => {
      if (state) el.setAttribute('tabindex', '-1');
      else el.removeAttribute('tabindex');
    });
  }

  function openMenu() {
    if (isOpen) return;
    isOpen = true;

    lastFocused = document.activeElement;
    openViewport = {
      w: window.innerWidth,
      h: window.innerHeight,
      scale: window.visualViewport ? window.visualViewport.scale : 1,
    };

    lockScroll();

    panel.removeAttribute('inert');
    panel.classList.add('is-active');
    backdrop.classList.add('is-active');
    backdrop.removeAttribute('inert');

    burgerBtn.classList.add('is-active');
    burgerBtn.setAttribute('aria-expanded', 'true');
    burgerBtn.setAttribute('aria-label', 'Закрыть навигационное меню');

    setContentInert(true);
    panel.scrollTop = 0;

    // Фокус — на первый пункт меню (своей кнопки закрытия в панели нет)
    const focusables = getFocusable();
    if (focusables.length) {
      focusables[0].focus({ preventScroll: true });
    } else {
      panel.setAttribute('tabindex', '-1');
      panel.focus({ preventScroll: true });
    }
  }

  function closeMenu({ restoreFocus = true } = {}) {
    if (!isOpen) return;
    isOpen = false;

    panel.classList.remove('is-active');
    panel.setAttribute('inert', '');
    backdrop.classList.remove('is-active');
    backdrop.setAttribute('inert', '');

    burgerBtn.classList.remove('is-active');
    burgerBtn.setAttribute('aria-expanded', 'false');
    burgerBtn.setAttribute('aria-label', 'Открыть навигационное меню');

    setContentInert(false);
    unlockScroll();

    const target = lastFocused && document.contains(lastFocused) ? lastFocused : burgerBtn;
    if (restoreFocus) target.focus({ preventScroll: true });
    lastFocused = null;
  }

  burgerBtn.addEventListener('click', () => (isOpen ? closeMenu() : openMenu()));
  backdrop.addEventListener('click', () => closeMenu());
  panelLinks.forEach((link) =>
    link.addEventListener('click', () => closeMenu({ restoreFocus: false })),
  );

  /* ---- ESC + ловушка фокуса (WCAG 2.1.2, 2.4.3) ---- */
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu();
      return;
    }

    if (e.key !== 'Tab') return;

    const focusables = getFocusable();
    if (!focusables.length) {
      e.preventDefault();
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;

    /* Tab замыкается внутри панели + бургера-крестика в шапке:
       назад с первого пункта → крестик, вперёд с крестика → первый пункт. */
    const onBurger = active === burgerBtn;

    if (e.shiftKey && (active === first || onBurger || !panel.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      burgerBtn.focus();
    } else if (!e.shiftKey && onBurger) {
      e.preventDefault();
      first.focus();
    }
  });

  /* ---- Закрытие при смене разрешения ---- */
  function handleDesktopChange(e) {
    if (e.matches && isOpen) closeMenu({ restoreFocus: false });
  }

  if (typeof desktopQuery.addEventListener === 'function') {
    desktopQuery.addEventListener('change', handleDesktopChange);
  } else {
    desktopQuery.addListener(handleDesktopChange);
  }

  let resizeTimer = 0;

  function handleViewportChange() {
    if (!isOpen) return;
    const changed =
      Math.abs(window.innerWidth - openViewport.w) > 40 ||
      Math.abs(window.innerHeight - openViewport.h) > 40;
    if (changed) closeMenu({ restoreFocus: false });
  }

  window.addEventListener(
    'resize',
    () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(handleViewportChange, 150);
    },
    { passive: true },
  );

  window.addEventListener(
    'orientationchange',
    () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(handleViewportChange, 250);
    },
    { passive: true },
  );

  // Смена зума браузера — тоже новое разрешение
  if (window.visualViewport) {
    let vvTimer = 0;
    window.visualViewport.addEventListener(
      'resize',
      () => {
        if (!isOpen) return;
        clearTimeout(vvTimer);
        vvTimer = setTimeout(() => {
          const scale = window.visualViewport.scale || 1;
          if (Math.abs(scale - openViewport.scale) > 0.05) closeMenu({ restoreFocus: false });
        }, 200);
      },
      { passive: true },
    );
  }

  /* ---- Клик мимо меню ---- */
  document.addEventListener('click', (e) => {
    if (!isOpen) return;
    if (panel.contains(e.target) || burgerBtn.contains(e.target)) return;
    closeMenu();
  });
}
