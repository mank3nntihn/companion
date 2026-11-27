// Spielregeln und Wertung für die Spielezettel.
// Jeder Zettel besteht aus Feldern pro Spieler: entries[player][field] = value.

export const GAMES = {
  phase10: {
    name: 'Phase 10',
    kind: 'phase',
    icon: 'cards',
    hint: 'Kartenspiel · wenigste Punkte nach Phase 10',
    cardPoints: '1–9: 5 · 10–12: 10 · Aussetzen: 15 · Joker: 25',
    quick: [5, 10, 15, 25],
    phases: [
      '2 Drillinge',
      '1 Drilling + 1 Viererfolge',
      '1 Vierling + 1 Viererfolge',
      '1 Siebenerfolge',
      '1 Achterfolge',
      '1 Neunerfolge',
      '2 Vierlinge',
      '7 Karten einer Farbe',
      '1 Fünfling + 1 Zwilling',
      '1 Fünfling + 1 Drilling',
    ],
  },
  phase10flip: {
    name: 'Phase 10 Flip',
    kind: 'phase',
    icon: 'cards',
    hint: 'Farbfolgen · wenigste Punkte nach Phase 10',
    cardPoints: '1–9: 5 · 10–12: 10 · Stern: 20',
    quick: [5, 10, 20],
    phases: [
      '2 Farbfolgen à 2',
      '1 Farbfolge à 2 + 1 Zwilling',
      '1 Farbfolge à 2 + 1 Drilling',
      '1 Farbfolge à 3 + 1 Zwilling',
      '1 Farbfolge à 4 + 1 Zwilling',
      '2 Farbfolgen à 3',
      '1 Farbfolge à 3 + 1 Drilling',
      '1 Farbfolge à 5 + 1 Zwilling',
      '1 Farbfolge à 2 + 1 Vierling',
      '1 Farbfolge à 3 + 2 Zwillinge',
    ],
  },
  kniffel: {
    name: 'Kniffel',
    kind: 'kniffel',
    icon: 'dice',
    hint: 'Würfelspiel · meiste Punkte',
  },
  qwixx: {
    name: 'Qwixx',
    kind: 'qwixx',
    icon: 'dice',
    hint: 'Würfelspiel · meiste Punkte',
  },
};

// ================================================================ Phase 10 / Flip

/** Runden 1..n, die irgendein Spieler schon eingetragen hat */
export function phaseRounds(entries) {
  let max = 0;
  for (const p of entries) for (const f of Object.keys(p)) {
    const m = /^r(\d+)$/.exec(f);
    if (m && p[f] != null) max = Math.max(max, +m[1]);
  }
  return max;
}

/** Stand eines Spielers: Punkte, geschaffte Phasen, Phase pro Runde */
export function phaseState(p, rounds) {
  let points = 0;
  let done = 0;
  const perRound = [];
  for (let r = 1; r <= rounds; r++) {
    const v = p[`r${r}`];
    const phase = Math.min(done + 1, 10);
    perRound.push({ phase, value: v || null });
    if (v) {
      points += Number(v.p) || 0;
      if (v.d && done < 10) done++;
    }
  }
  return { points, done, current: Math.min(done + 1, 10), perRound, finished: done >= 10 };
}

function phaseResult(entries) {
  const rounds = phaseRounds(entries);
  const st = entries.map((p) => phaseState(p, rounds));
  return {
    totals: st.map((s) => s.points),
    // Zuerst zählt die Phase, dann die wenigsten Punkte
    rank: st.map((s) => [-s.done, s.points]),
    over: st.some((s) => s.finished),
    states: st,
    rounds,
  };
}

// ================================================================ Kniffel

export const KNIFFEL_UPPER = [
  { id: 'ones', label: 'Einser', face: 1 },
  { id: 'twos', label: 'Zweier', face: 2 },
  { id: 'threes', label: 'Dreier', face: 3 },
  { id: 'fours', label: 'Vierer', face: 4 },
  { id: 'fives', label: 'Fünfer', face: 5 },
  { id: 'sixes', label: 'Sechser', face: 6 },
];
export const KNIFFEL_LOWER = [
  { id: 'three', label: 'Dreierpasch', sum: true, hint: 'alle Augen zählen' },
  { id: 'four', label: 'Viererpasch', sum: true, hint: 'alle Augen zählen' },
  { id: 'full', label: 'Full House', fixed: 25 },
  { id: 'small', label: 'Kleine Straße', fixed: 30 },
  { id: 'large', label: 'Große Straße', fixed: 40 },
  { id: 'kniffel', label: 'Kniffel', fixed: 50 },
  { id: 'chance', label: 'Chance', sum: true, hint: 'alle Augen zählen' },
];
export const KNIFFEL_FIELDS = [...KNIFFEL_UPPER, ...KNIFFEL_LOWER];

const num = (v) => (typeof v === 'number' ? v : 0);

export function kniffelState(p) {
  const upper = KNIFFEL_UPPER.reduce((a, f) => a + num(p[f.id]), 0);
  const bonus = upper >= 63 ? 35 : 0;
  const lower = KNIFFEL_LOWER.reduce((a, f) => a + num(p[f.id]), 0);
  const extra = num(p.extra);
  const filled = KNIFFEL_FIELDS.filter((f) => typeof p[f.id] === 'number').length;
  // Wie viel fehlt oben noch zum Bonus
  const openUpper = KNIFFEL_UPPER.filter((f) => typeof p[f.id] !== 'number');
  const parUpper = KNIFFEL_UPPER.reduce((a, f) => a + (typeof p[f.id] === 'number' ? 0 : f.face * 3), 0);
  return {
    upper, bonus, upperTotal: upper + bonus, lower, extra,
    total: upper + bonus + lower + extra,
    filled, complete: filled === KNIFFEL_FIELDS.length,
    bonusMissing: bonus ? 0 : Math.max(0, 63 - upper),
    bonusReachable: bonus > 0 || upper + openUpper.reduce((a, f) => a + f.face * 5, 0) >= 63,
    onPar: upper - (63 - parUpper),
  };
}

/** Mögliche Werte für ein Kniffel-Feld (Knöpfe im Eingabefenster) */
export function kniffelOptions(f) {
  if (f.face) return [1, 2, 3, 4, 5].map((n) => ({ value: n * f.face, label: `${n}× = ${n * f.face}` }));
  if (f.fixed) return [{ value: f.fixed, label: `${f.fixed}` }];
  return null; // freie Eingabe 5–30
}

function kniffelResult(entries) {
  const st = entries.map(kniffelState);
  return {
    totals: st.map((s) => s.total),
    rank: st.map((s) => [-s.total]),
    over: st.length > 0 && st.every((s) => s.complete),
    states: st,
  };
}

// ================================================================ Qwixx

const UP = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const DOWN = [...UP].reverse();
export const QWIXX_ROWS = [
  { id: 'red', label: 'Rot', nums: UP },
  { id: 'yellow', label: 'Gelb', nums: UP },
  { id: 'green', label: 'Grün', nums: DOWN },
  { id: 'blue', label: 'Blau', nums: DOWN },
];

export const triangle = (n) => (n * (n + 1)) / 2;

export function qwixxRow(p, row) {
  const v = p[row.id] || {};
  const x = Array.isArray(v.x) ? v.x : [];
  const idx = x.map((n) => row.nums.indexOf(n)).filter((i) => i >= 0);
  const last = idx.length ? Math.max(...idx) : -1;
  const count = x.length + (v.l ? 1 : 0);
  return { x, locked: !!v.l, last, count, score: triangle(count) };
}

export function qwixxState(p) {
  const rows = QWIXX_ROWS.map((r) => qwixxRow(p, r));
  const pen = Math.min(4, num(p.pen));
  const total = rows.reduce((a, r) => a + r.score, 0) - pen * 5;
  return { rows, pen, total };
}

/** Reihen, die irgendein Spieler geschlossen hat */
export function qwixxClosed(entries) {
  return QWIXX_ROWS.filter((r) => entries.some((p) => p[r.id]?.l)).map((r) => r.id);
}

function qwixxResult(entries) {
  const st = entries.map(qwixxState);
  return {
    totals: st.map((s) => s.total),
    rank: st.map((s) => [-s.total]),
    over: qwixxClosed(entries).length >= 2 || st.some((s) => s.pen >= 4),
    states: st,
  };
}

// ================================================================ Allgemein

/** Ergebnis einer Partie: Punkte, Platzierung, Gewinner, Spielende erreicht? */
export function result(game, entries) {
  const kind = GAMES[game]?.kind;
  const r = kind === 'phase' ? phaseResult(entries)
    : kind === 'kniffel' ? kniffelResult(entries)
      : qwixxResult(entries);
  const cmp = (a, b) => (a[0] - b[0]) || ((a[1] ?? 0) - (b[1] ?? 0));
  const order = r.rank.map((k, i) => i).sort((a, b) => cmp(r.rank[a], r.rank[b]));
  const best = order.length ? r.rank[order[0]] : null;
  r.leaders = best ? order.filter((i) => cmp(r.rank[i], best) === 0) : [];
  r.order = order;
  return r;
}
