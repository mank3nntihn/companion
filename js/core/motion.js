// Bewegung für die ganze App: Neigen beim Antippen (.tilt) und
// gestaffeltes Einblenden der Inhalte beim Seitenwechsel.

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- Neigen

let tilted = null;
function tiltTo(el, e) {
  const r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5;
  const y = (e.clientY - r.top) / r.height - 0.5;
  // Große Flächen neigen sich weniger als kleine Kacheln
  const max = r.width > 300 ? 6 : 14;
  el.style.setProperty('--ry', `${(x * max).toFixed(1)}deg`);
  el.style.setProperty('--rx', `${(-y * max).toFixed(1)}deg`);
  el.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(0)}%`);
  el.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(0)}%`);
}
function untilt() {
  if (!tilted) return;
  tilted.classList.remove('is-tilt');
  tilted.style.removeProperty('--rx');
  tilted.style.removeProperty('--ry');
  tilted = null;
}
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.tilt');
  if (!el || reduced()) return;
  tilted = el;
  el.classList.add('is-tilt');
  tiltTo(el, e);
}, { passive: true });
document.addEventListener('pointermove', (e) => {
  if (tilted) tiltTo(tilted, e);
}, { passive: true });
['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, untilt, { passive: true }));
document.addEventListener('scroll', untilt, { passive: true, capture: true });

// ---------------------------------------------------------------- Einblenden

/** Blendet die obersten Bausteine einer Seite nacheinander ein */
export function stagger(root) {
  if (!root || reduced()) return;
  const items = [...root.children].flatMap((el) => (
    // Startseite und Abschnitte: deren Inhalt einzeln einblenden
    el.matches('.home, .tiles') ? [...el.children].flatMap((c) => (c.matches('.tiles') ? [...c.children] : [c])) : [el]
  )).slice(0, 14);
  items.forEach((el, i) => {
    el.classList.remove('rise');
    el.style.setProperty('--n', i);
  });
  void root.offsetWidth;
  items.forEach((el) => el.classList.add('rise'));
}
