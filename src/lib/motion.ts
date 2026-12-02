const storageKey = 'birthday-postcard-motion';
const system = typeof window === 'undefined' ? null : window.matchMedia('(prefers-reduced-motion: reduce)');
const listeners = new Set<() => void>();
let manualPause = false;
let systemPause = system?.matches ?? false;

export function motionPaused(): boolean {
  return manualPause || systemPause;
}

function notify() {
  document.documentElement.dataset.motion = motionPaused() ? 'off' : 'on';
  listeners.forEach(listener => listener());
}

function readPreference() {
  try { manualPause = window.localStorage.getItem(storageKey) === 'off'; }
  catch { /* The in-memory preference still works when storage is unavailable. */ }
}

if (system) {
  readPreference();
  notify();
  system.addEventListener('change', event => {
    systemPause = event.matches;
    notify();
  });
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) {
      readPreference();
      notify();
    }
  });
}

export function toggleMotion(): void {
  if (!system || systemPause) return;
  manualPause = !manualPause;
  try {
    if (manualPause) window.localStorage.setItem(storageKey, 'off');
    else window.localStorage.removeItem(storageKey);
  } catch { /* Keep the choice for the current visit. */ }
  notify();
}

export function onMotionChange(listener: () => void): void {
  listeners.add(listener);
}
