export function initBackToTop(): void {
  const el = document.querySelector<HTMLButtonElement>('#back-to-top');
  if (!el) return;

  const SCROLL_THRESHOLD = 300;
  let ticking = false;

  const update = (): void => {
    const visible = window.scrollY > SCROLL_THRESHOLD;
    el.classList.toggle('visible', visible);
    el.setAttribute('aria-hidden', String(!visible));
    el.tabIndex = visible ? 0 : -1;
    ticking = false;
  };

  const onScroll = (): void => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', onScroll, { passive: true });

  el.addEventListener('click', () => {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)')
      .matches
      ? 'instant'
      : 'smooth';
    window.scrollTo({ top: 0, behavior });
  });

  update();

  window.addEventListener(
    'pagehide',
    () => window.removeEventListener('scroll', onScroll),
    { once: true },
  );
}
