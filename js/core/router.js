// Routen: "#/" = Übersicht, "#/<modul>/<unterseite>" = Modul.
//
// Verlauf wie in einer echten App: Der Zurück-Swipe springt eine Ebene hoch,
// nicht durch jeden einzelnen Tab-Wechsel.
//   Ebene 0  Übersicht
//   Ebene 1  Modul (Tabs der unteren Leiste ersetzen sich gegenseitig)
//   Ebene 2  Unterseite (Menü-Seite, Spiel-Partie …)
//   Einstellungen legen sich über die aktuelle Seite.
// Offene Dialoge bekommen einen eigenen Eintrag: Zurück-Swipe schließt sie.

let renderFn = () => {};
let depthOf = (hash) => (norm(hash) === '#/' ? 0 : 1);
let isOverlay = () => false;

export function setRenderer(fn) { renderFn = fn; }
export function rerender() { renderFn(); }

/** depth(hash) → 0/1/2, overlay(hash) → true für Seiten, die sich drüberlegen */
export function setNavConfig({ depth, overlay }) {
  if (depth) depthOf = depth;
  if (overlay) isOverlay = overlay;
}

const norm = (h) => (!h || h === '#' ? '#/' : h);
const cur = () => norm(location.hash);

export function parseRoute(hash = location.hash) {
  let h = norm(hash);
  // alte Links aus der ersten Version
  if (h === '#tickets') h = '#/travel/tickets';
  if (h === '#stays') h = '#/travel/stays';
  const [module = '', sub = ''] = h.replace(/^#\/?/, '').split('/');
  return { module, sub };
}

// ---------------------------------------------------------------- Verlauf

const navOf = (st) => (Array.isArray(st?.nav) && st.nav.length ? st.nav : null);
const stack = () => navOf(history.state) || [cur()];
const modalLevel = () => history.state?.modal || 0;

/** Kette von der Übersicht bis zum Ziel, z. B. ['#/', '#/travel', '#/travel/docs'] */
function chain(target) {
  if (isOverlay(target)) return [...stack(), target];
  const d = depthOf(target);
  if (d <= 0) return ['#/'];
  if (d === 1) return ['#/', target];
  return ['#/', `#/${parseRoute(target).module}`, target];
}

/** Passt ein vorhandener Eintrag zur Ziel-Kette? Auf Ebene 1 zählt nur das Modul. */
function sameStep(a, b, i) {
  if (i === 0) return true;
  if (i === 1 && !isOverlay(a) && !isOverlay(b)) return parseRoute(a).module === parseRoute(b).module;
  return a === b;
}

let ignorePops = 0;
let popResolve = null;

function backBy(n) {
  if (n <= 0) return Promise.resolve();
  return new Promise((resolve) => {
    ignorePops += 1;
    const done = () => { clearTimeout(timer); popResolve = null; resolve(); };
    const timer = setTimeout(() => { ignorePops = Math.max(0, ignorePops - 1); done(); }, 800);
    popResolve = done;
    history.go(-n);
  });
}

const push = (nav, url, extra = {}) => history.pushState({ nav, ...extra }, '', url);
const replace = (nav, url, extra = {}) => history.replaceState({ nav, ...extra }, '', url);

function saveScroll() {
  try { history.replaceState({ ...history.state, nav: stack(), y: window.scrollY }, ''); } catch { /* egal */ }
}

// Alles nacheinander abarbeiten, damit sich history.go() und push nicht überholen
let queue = Promise.resolve();
const enqueue = (fn) => (queue = queue.then(fn).catch((e) => console.warn('Navigation', e)));

/** Zu einer Route springen; wenn sie schon offen ist, neu zeichnen. */
export function go(hash) { return enqueue(() => navigate(norm(hash))); }

/** Eine Ebene zurück, wie der Zurück-Swipe */
export function back() {
  return enqueue(async () => {
    closeDialogs();
    await reconcileModals();
    if (stack().length > 1) { await backBy(1); afterPop('back'); return; }
    if (cur() !== '#/') await navigate('#/');
  });
}

async function navigate(target) {
  closeDialogs();
  await reconcileModals();
  if (target === cur()) { renderFn(); return; }
  saveScroll();

  const S = stack();
  const T = chain(target);
  let k = 0;
  while (k < S.length && k < T.length && sameStep(S[k], T[k], k)) k++;
  k = Math.max(k, 1);

  const pops = S.length - k;
  let dir;
  if (k === T.length) {
    // Ziel liegt auf einer schon vorhandenen Ebene (z. B. Tab-Wechsel): zurück und ersetzen
    await backBy(pops);
    const base = stack().slice(0, T.length - 1);
    replace([...base, target], target);
    dir = pops ? 'back' : 'tab';
  } else {
    // Gemeinsamen Teil behalten, Rest der Kette anhängen. Ein Eintrag wird ersetzt statt zurück+vor.
    let nav = S.slice(0, k);
    let from = k;
    if (pops > 0) {
      await backBy(pops - 1);
      nav = [...nav, T[k]];
      replace(nav, T[k]);
      from = k + 1;
    }
    for (let i = from; i < T.length; i++) { nav = [...nav, T[i]]; push(nav, T[i]); }
    dir = 'forward';
  }
  renderFn({ dir });
  window.scrollTo(0, 0);
}

function afterPop(dir = 'pop') {
  renderFn({ dir });
  const y = history.state?.y || 0;
  requestAnimationFrame(() => window.scrollTo(0, y));
}

// ---------------------------------------------------------------- Dialoge

const dialogs = [];
const openOrder = [];

/** Dialog am Verlauf anmelden: Zurück-Swipe schließt ihn statt die Seite zu wechseln. */
export function trackDialog(dlg) {
  if (!dlg || dialogs.includes(dlg)) return;
  dialogs.push(dlg);
  const show = dlg.showModal.bind(dlg);
  dlg.showModal = () => {
    show();
    if (!openOrder.includes(dlg)) openOrder.push(dlg);
    enqueue(reconcileModals);
  };
  dlg.addEventListener('close', () => {
    const i = openOrder.indexOf(dlg);
    if (i >= 0) openOrder.splice(i, 1);
    enqueue(reconcileModals);
  });
}

const openCount = () => dialogs.filter((d) => d.open).length;
function closeDialogs() { dialogs.forEach((d) => { if (d.open) d.close(); }); }

/** Sorgt dafür, dass genau so viele Dialog-Einträge im Verlauf liegen, wie Dialoge offen sind. */
async function reconcileModals() {
  const want = openCount();
  let have = modalLevel();
  while (have < want) { have += 1; push(stack(), location.href, { modal: have }); }
  if (have > want) await backBy(have - want);
}

// ---------------------------------------------------------------- Start & Zurück-Geste

/** Beim Start: Verlauf so aufbauen, dass Zurück zur Übersicht führt statt die App zu verlassen. */
export function initHistory() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const target = cur();
  const nav = navOf(history.state);
  if (nav && nav[nav.length - 1] === target) {
    // Nach einem Neuladen: übrig gebliebene Dialog-Einträge aufräumen
    if (modalLevel()) replace(nav, target);
    return;
  }
  const T = isOverlay(target) ? ['#/', target] : chain(target);
  replace([T[0]], T[0]);
  for (let i = 1; i < T.length; i++) push(T.slice(0, i + 1), T[i]);
}

window.addEventListener('popstate', () => {
  if (ignorePops > 0) {
    ignorePops -= 1;
    popResolve?.();
    return;
  }
  // Zurück-Swipe bei offenem Dialog: nur den obersten Dialog schließen
  if (openCount() > modalLevel()) {
    const top = openOrder[openOrder.length - 1] || dialogs.find((d) => d.open);
    top?.close();
    return;
  }
  afterPop();
});
