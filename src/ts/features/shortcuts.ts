import { toggleTheme } from './theme.js';

let goPressed = false;
let goTimer = 0;

const isEditable = (el: EventTarget | null): boolean => {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName.toLowerCase();
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    el.isContentEditable
  );
};

export function initShortcuts(): void {
  window.addEventListener('keydown', (e) => {
    if (isEditable(e.target)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (
      document.activeElement !== document.body &&
      document.activeElement !== document.documentElement
    ) {
      return;
    }

    const key = e.key.toLowerCase();

    if (key === 'g') {
      goPressed = true;
      window.clearTimeout(goTimer);
      goTimer = window.setTimeout(() => {
        goPressed = false;
      }, 800);
      return;
    }

    if (goPressed && key === 't') {
      goPressed = false;
      window.location.href = '/terminal/';
      return;
    }

    if (key === 't') {
      toggleTheme();
      return;
    }

    if (key === 's') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}
