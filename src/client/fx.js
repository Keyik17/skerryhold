// Small touches shared by the menu and the site: cards that lean toward the pointer.
export function tilt(root = document) {
  if (!matchMedia('(pointer:fine)').matches || matchMedia('(prefers-reduced-motion:reduce)').matches) return; let on = null;
  root.addEventListener('pointermove', e => { const c = e.target.closest?.('[data-tilt]'); if (on && on !== c) { on.style.removeProperty('--rx'); on.style.removeProperty('--ry'); on.style.removeProperty('--mx'); } on = c; if (!c) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, k = +c.dataset.tilt || 7; c.style.setProperty('--rx', `${((.5 - y) * k).toFixed(2)}deg`); c.style.setProperty('--ry', `${((x - .5) * k).toFixed(2)}deg`); c.style.setProperty('--mx', `${(x * 100).toFixed(0)}%`); }, { passive: true });
  root.addEventListener('pointerleave', () => { if (on) { on.style.removeProperty('--rx'); on.style.removeProperty('--ry'); on = null; } });
}
