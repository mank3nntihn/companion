// Effekte für das Spiele-Modul: 3D-Würfel und -Karten (reines CSS),
// 3D-Pokal, Konfetti, hochzählende Zahlen, Neigen beim Antippen, Vibration.
// Alles ohne Bibliothek, damit es offline läuft.

import { esc } from '../../core/ui.js';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Kurzes Vibrieren (nur Android, iPhone ignoriert das) */
export function haptic(pattern = 8) {
  try { navigator.vibrate?.(pattern); } catch { /* egal */ }
}

// ================================================================ 3D-Würfel

const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
// Gegenüberliegende Seiten ergeben 7, wie bei echten Würfeln
const FACES = [[1, 'front'], [6, 'back'], [3, 'right'], [4, 'left'], [5, 'top'], [2, 'bottom']];

const face = (n, side) => `<i class="d3-f d3-${side}">${Array.from({ length: 9 }, (_, k) => `<b${PIPS[n].includes(k) ? ' class="on"' : ''}></b>`).join('')}</i>`;

/** Würfel aus sechs Flächen. tone: white | red | yellow | green | blue */
export function die3d({ tone = 'white', size = 44, delay = 0, spin = 'a' } = {}) {
  return `<span class="d3 d3-${tone} d3-spin-${spin}" style="--s:${size}px;animation-delay:${delay}s">${FACES.map(([n, s]) => face(n, s)).join('')}</span>`;
}

// ================================================================ 3D-Karten

const CARD_COLORS = ['#E2483E', '#2E6DB6', '#2F9A58', '#E9B824'];

export function cardFan() {
  return `<span class="c3-fan">${[12, 7, 3].map((n, i) => `
    <span class="c3" style="--i:${i - 1};--c:${CARD_COLORS[i]}"><span class="c3-front"><b>${n}</b><small>${n}</small></span></span>`).join('')}</span>`;
}

/** Karte, die sich dreht: vorne Zahl, hinten die "Flip"-Seite */
export function flipCard() {
  return `<span class="c3-flip"><span class="c3 c3-turn" style="--c:${CARD_COLORS[3]}">
    <span class="c3-front"><b>9</b><small>9</small></span>
    <span class="c3-back"><b>★</b><small>FLIP</small></span></span></span>`;
}

/** Passendes 3D-Objekt für ein Spiel */
export function stageFor(game, size = 1) {
  if (game === 'phase10') return `<span class="g-stage" style="--k:${size}">${cardFan()}</span>`;
  if (game === 'phase10flip') return `<span class="g-stage" style="--k:${size}">${flipCard()}</span>`;
  if (game === 'qwixx') {
    return `<span class="g-stage" style="--k:${size}">${die3d({ tone: 'red', size: 34 * size, spin: 'a' })}${die3d({ tone: 'blue', size: 30 * size, delay: -2.5, spin: 'b' })}</span>`;
  }
  return `<span class="g-stage" style="--k:${size}">${die3d({ size: 36 * size, spin: 'a' })}${die3d({ size: 30 * size, delay: -3, spin: 'b' })}</span>`;
}

// ================================================================ 3D-Pokal

// Pokal aus einfachen Formen (viewBox 0 0 100 120). Mehrere Schichten hintereinander
// ergeben echte Tiefe, wenn er sich dreht.
const trophyShape = (paint) => `
  <g fill="${paint}" stroke="${paint}">
    <path d="M26 10H74V36C74 52 63 62 50 62S26 52 26 36Z" stroke="none"/>
    <path d="M27 18H16C14 34 20 43 31 45M73 18H84C86 34 80 43 69 45" fill="none" stroke-width="6" stroke-linecap="round"/>
    <rect x="45" y="60" width="10" height="18" stroke="none"/>
    <rect x="35" y="76" width="30" height="7" rx="2" stroke="none"/>
    <rect x="27" y="84" width="46" height="26" rx="4" stroke="none"/>
  </g>`;

export function trophy3d() {
  const layers = 14;
  return `<div class="t3" aria-hidden="true">${Array.from({ length: layers }, (_, i) => {
    const front = i === layers - 1;
    const back = i === 0;
    const z = i - layers / 2;
    const paint = front || back ? 'url(#t3g)' : `hsl(38 78% ${30 + i * 1.5}%)`;
    return `<svg class="t3-l" viewBox="0 0 100 120" style="transform:translateZ(${(z * 1.6).toFixed(1)}px)${back ? ' rotateY(180deg)' : ''}">
      ${front ? `<defs><linearGradient id="t3g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#FFF3B0"/><stop offset=".35" stop-color="#F6C744"/><stop offset=".7" stop-color="#D8971C"/><stop offset="1" stop-color="#FFE27A"/></linearGradient></defs>` : ''}
      ${trophyShape(paint)}
      ${front ? '<path d="M34 16C33 34 38 46 45 52" stroke="#fff" stroke-opacity=".65" stroke-width="4" fill="none" stroke-linecap="round"/><text x="50" y="101" text-anchor="middle" font-size="10" font-weight="900" fill="#8A5A0B" font-family="system-ui" letter-spacing="1">SIEG</text>' : ''}
    </svg>`;
  }).join('')}</div>`;
}

// ================================================================ Zahlen hochzählen

const seen = new Map();

/** Animiert alle [data-count] von ihrem alten zum neuen Wert. data-key identifiziert die Zahl. */
export function countUp(root) {
  for (const el of root.querySelectorAll('[data-count]')) {
    const key = el.dataset.key;
    const to = Number(el.dataset.count);
    const from = el.dataset.from != null ? Number(el.dataset.from) : (key && seen.has(key) ? seen.get(key) : to);
    if (key) seen.set(key, to);
    if (from === to || reduced()) { el.textContent = to; continue; }
    const t0 = performance.now();
    const dur = Math.min(900, 300 + Math.abs(to - from) * 8);
    el.classList.add('counting');
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      const e = 1 - (1 - k) ** 3;
      el.textContent = Math.round(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step); else el.classList.remove('counting');
    };
    el.textContent = from;
    requestAnimationFrame(step);
  }
}

export const count = (value, key, from) => `<span data-count="${value}"${key ? ` data-key="${esc(key)}"` : ''}${from != null ? ` data-from="${from}"` : ''}>${value}</span>`;

// ================================================================ Neigen beim Antippen

let tilted = null;
function tiltTo(el, e) {
  const r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5;
  const y = (e.clientY - r.top) / r.height - 0.5;
  el.style.setProperty('--ry', `${(x * 14).toFixed(1)}deg`);
  el.style.setProperty('--rx', `${(-y * 14).toFixed(1)}deg`);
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
  else if (e.pointerType === 'mouse') {
    const el = e.target.closest('.tilt');
    if (el && !reduced()) tiltTo(el, e);
  }
}, { passive: true });
['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => document.addEventListener(t, untilt, { passive: true }));

// ================================================================ Sieger-Show

function confetti(canvas) {
  if (reduced()) return () => {};
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio || 1);
  const resize = () => { canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; };
  resize();
  const colors = ['#F4B63F', '#FFE27A', '#128C7E', '#3CC1AE', '#E2483E', '#2E6DB6', '#ffffff'];
  const W = () => canvas.width;
  const H = () => canvas.height;
  const make = (burst) => ({
    x: burst ? W() / 2 + (Math.random() - 0.5) * 60 * dpr : Math.random() * W(),
    y: burst ? H() * 0.38 : -20 * dpr,
    vx: burst ? (Math.random() - 0.5) * 16 * dpr : (Math.random() - 0.5) * 2 * dpr,
    vy: burst ? (-Math.random() * 14 - 4) * dpr : (Math.random() * 2 + 1) * dpr,
    w: (6 + Math.random() * 6) * dpr,
    h: (3 + Math.random() * 4) * dpr,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    flip: Math.random() * Math.PI,
    c: colors[(Math.random() * colors.length) | 0],
  });
  let parts = Array.from({ length: 140 }, () => make(true));
  let raf = 0;
  const t0 = performance.now();
  const tick = (t) => {
    const age = t - t0;
    if (age < 3500 && parts.length < 260) parts.push(make(false), make(false));
    ctx.clearRect(0, 0, W(), H());
    for (const p of parts) {
      p.vy += 0.28 * dpr;
      p.vx *= 0.99;
      p.vy = Math.min(p.vy, 6 * dpr);
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      p.flip += 0.12;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.scale(1, Math.cos(p.flip));
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    parts = parts.filter((p) => p.y < H() + 40);
    if (parts.length) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  addEventListener('resize', resize);
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); };
}

/**
 * Großer Auftritt für den Sieger.
 * ranking: [{ name, score, sub, win }] in Platzierungsreihenfolge
 */
export function celebrate({ title, gameName, ranking, rematch }) {
  document.querySelector('.g-party')?.remove();
  const el = document.createElement('div');
  el.className = 'g-party';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', title);
  el.innerHTML = `
    <canvas class="g-party-fx"></canvas>
    <div class="g-party-inner">
      <div class="g-party-glow"></div>
      ${trophy3d()}
      <p class="g-party-game">${esc(gameName)}</p>
      <h2 class="g-party-title">${esc(title)}</h2>
      <ol class="g-podium">
        ${ranking.map((r, i) => `
          <li class="${r.win ? 'win' : ''}" style="--d:${0.5 + i * 0.15}s">
            <span class="g-place">${r.win ? '★' : i + 1}</span>
            <span class="g-pname">${esc(r.name)}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span>
            <b>${count(r.score, null, 0)}</b>
          </li>`).join('')}
      </ol>
      <div class="g-party-actions">
        ${rematch ? '<button class="btn btn-light" data-party="rematch">Revanche</button>' : ''}
        <button class="btn btn-ghost" data-party="close">Weiter</button>
      </div>
    </div>`;
  document.body.append(el);
  const stop = confetti(el.querySelector('canvas'));
  haptic([40, 60, 40, 60, 120]);
  requestAnimationFrame(() => {
    el.classList.add('show');
    setTimeout(() => countUp(el), 450);
  });
  const close = () => {
    stop();
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-party]');
    if (!b) return;
    close();
    if (b.dataset.party === 'rematch') rematch?.();
  });
  return close;
}
