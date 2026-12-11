// Modul "Spiele": Spielezettel für Phase 10, Phase 10 Flip, Kniffel und Qwixx.
//
// Sync: Jede Partie ist eine Zeile in game_sessions, jedes Feld eines Zettels
// eine Zeile in game_entries. Änderungen landen sofort lokal und in einer
// Warteschlange, die an Supabase geht, sobald Internet da ist. Über Supabase
// Realtime sieht das andere Handy jede Eintragung direkt.

import * as db from '../../core/data.js';
import { state } from '../../core/data.js';
import { go, rerender, parseRoute } from '../../core/router.js';
import {
  $, esc, icon, toast, sheet, openSheet, closeSheet, errText,
} from '../../core/ui.js';
import {
  GAMES, result, phaseRounds, phaseState,
  KNIFFEL_UPPER, KNIFFEL_LOWER, KNIFFEL_FIELDS, kniffelState, kniffelOptions,
  QWIXX_ROWS, qwixxRow, qwixxState, qwixxClosed,
} from './rules.js';
import * as fx from './fx.js';

db.registerTable('game_sessions', 'created_at');
db.registerTable('game_entries', 'updated_at');

const QKEY = db.isDemo ? 'tb-games-queue-demo' : 'tb-games-queue';
const PKEY = 'tb-games-players';
const MKEY = 'tb-games-members';

// ================================================================ Daten

const sessions = () => state.game_sessions || [];
const findSession = (id) => sessions().find((s) => s.id === id);
const playersOf = (s) => (Array.isArray(s.players) ? s.players : []);

/** entries[player][field] = value für eine Partie */
function entriesFor(s) {
  const out = playersOf(s).map(() => ({}));
  for (const e of state.game_entries || []) {
    if (e.session_id !== s.id || e.value == null || !out[e.player]) continue;
    out[e.player][e.field] = e.value;
  }
  return out;
}

const resultOf = (s) => result(s.game, entriesFor(s));

/** Wer in Runde n anfängt (Index), reihum ab dem Startspieler von Runde 1 */
function starterFor(s, n) {
  const len = playersOf(s).length;
  if (s.starter == null || !len) return null;
  return (((s.starter + n - 1) % len) + len) % len;
}

// Zuletzt geändertes Feld bekommt eine kleine Animation
let popKey = '';
const popCls = (key) => (key === popKey ? ' pop' : '');

// ---------------------------------------------------------------- Warteschlange

let queue = [];
try { queue = JSON.parse(localStorage.getItem(QKEY) || '[]'); } catch { queue = []; }
const saveQueue = () => { try { localStorage.setItem(QKEY, JSON.stringify(queue)); } catch { /* voll */ } };

const entryKey = (r) => `e:${r.session_id}:${r.player}:${r.field}`;

function upsertLocal(list, row, match) {
  const i = list.findIndex(match);
  if (i >= 0) list[i] = { ...list[i], ...row }; else list.push(row);
}

function applyOp(op) {
  if (op.t === 's') {
    upsertLocal(state.game_sessions, op.row, (x) => x.id === op.row.id);
  } else if (op.t === 'e') {
    const r = op.row;
    upsertLocal(state.game_entries, r, (x) => x.session_id === r.session_id && x.player === r.player && x.field === r.field);
  } else if (op.t === 'd') {
    state.game_sessions = state.game_sessions.filter((x) => x.id !== op.id);
    state.game_entries = state.game_entries.filter((x) => x.session_id !== op.id);
  }
}

function enqueue(op) {
  op.k = op.t === 'e' ? entryKey(op.row) : `${op.t}:${op.row?.id || op.id}`;
  applyOp(op);
  db.persist();
  if (db.isDemo) return;
  if (op.t === 'd') queue = queue.filter((o) => o.row?.id !== op.id && o.row?.session_id !== op.id);
  // Gleiche Änderung an derselben Stelle ersetzen (Reihenfolge bleibt, wegen Fremdschlüssel)
  const i = queue.findIndex((o) => o.k === op.k);
  if (i >= 0) queue[i] = op; else queue.push(op);
  saveQueue();
  flush();
}

let flushing = null;
function flush() {
  if (db.isDemo || !db.sb || !navigator.onLine || !queue.length) return Promise.resolve();
  if (flushing) return flushing;
  flushing = (async () => {
    try {
      while (queue.length && navigator.onLine) {
        const op = queue[0];
        let res;
        if (op.t === 's') res = await db.sb.from('game_sessions').upsert(op.row);
        else if (op.t === 'e') res = await db.sb.from('game_entries').upsert(op.row, { onConflict: 'session_id,player,field' });
        else res = await db.sb.from('game_sessions').delete().eq('id', op.id);
        if (res.error) {
          const m = res.error.message || '';
          if (/fetch|network|timeout|load failed/i.test(m)) break; // später nochmal
          console.warn('Spiel-Änderung verworfen', op, res.error);
          toast(errText(res.error));
        }
        queue.shift();
        saveQueue();
      }
    } catch (e) {
      console.warn('Spiele-Sync später', e);
    } finally {
      flushing = null;
      softRender();
    }
  })();
  return flushing;
}

// Vor dem Laden erst eigene Änderungen hochschicken, danach noch Offenes wieder anwenden
db.onRefresh({
  before: () => flush(),
  after: () => { for (const op of queue) applyOp(op); },
});
window.addEventListener('online', () => flush());

// ---------------------------------------------------------------- Schreiben

function setEntry(s, player, field, value) {
  enqueue({ t: 'e', row: { session_id: s.id, player, field, value: value ?? null, updated_at: new Date().toISOString() } });
}

function saveSession(s, changes = {}) {
  const row = { ...s, ...changes, updated_at: new Date().toISOString() };
  enqueue({ t: 's', row });
  return row;
}

// ---------------------------------------------------------------- Live

let live = false;
let me = '';
let dirty = false;

const cap = (n) => (n ? n.charAt(0).toUpperCase() + n.slice(1) : n);

function softRender() {
  const { module } = parseRoute();
  if (module !== 'games' && module !== '') return;
  if (sheet.open) { dirty = true; return; }
  rerender();
}
sheet.addEventListener('close', () => { if (dirty) { dirty = false; softRender(); } });

function onRemote(table) {
  return (payload) => {
    const row = payload.new && Object.keys(payload.new).length ? payload.new : null;
    if (payload.eventType === 'DELETE') {
      const old = payload.old || {};
      if (table === 'game_sessions') applyOp({ t: 'd', id: old.id });
      else state.game_entries = state.game_entries.filter((x) => x.id !== old.id);
    } else if (row) {
      if (table === 'game_sessions' && row.finished_at && !findSession(row.id)?.finished_at && currentSession()?.id === row.id) {
        setTimeout(() => celebrateSession(findSession(row.id)), 50);
      }
      if (table === 'game_sessions') upsertLocal(state.game_sessions, row, (x) => x.id === row.id);
      else upsertLocal(state.game_entries, row, (x) => x.session_id === row.session_id && x.player === row.player && x.field === row.field);
    }
    for (const op of queue) applyOp(op); // eigene, noch nicht gesendete Änderungen gewinnen
    db.persist();
    softRender();
  };
}

async function startLive() {
  if (db.isDemo || !db.sb) return;
  let session = null;
  try { session = await db.getSession(); } catch { return; }
  if (!session) return;
  me = cap(session.user.user_metadata?.username || db.emailToUsername(session.user.email));
  db.sb.channel('games-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'game_sessions' }, onRemote('game_sessions'))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'game_entries' }, onRemote('game_entries'))
    .subscribe((status) => {
      const was = live;
      live = status === 'SUBSCRIBED';
      if (live !== was) softRender();
    });
  flush();
  if (navigator.onLine) {
    const { data } = await db.sb.from('members').select('email');
    if (data?.length) localStorage.setItem(MKEY, JSON.stringify(data.map((m) => cap(db.emailToUsername(m.email)))));
  }
}
setTimeout(startLive, 0);

function defaultPlayers() {
  try {
    const last = JSON.parse(localStorage.getItem(PKEY) || 'null');
    if (Array.isArray(last) && last.length) return last;
  } catch { /* egal */ }
  let members = [];
  try { members = JSON.parse(localStorage.getItem(MKEY) || '[]'); } catch { /* egal */ }
  if (db.isDemo) members = ['Robin', 'Fabienne'];
  if (me) members = [me, ...members.filter((m) => m !== me)];
  return members.length ? members : ['', ''];
}

// ================================================================ Hilfen

const fmtDate = (iso) => new Date(iso).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtTime = (iso) => new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const byNewest = (a, b) => (b.created_at || '').localeCompare(a.created_at || '');

function syncNote() {
  if (db.isDemo) return '<p class="sync-line">Vorschau: Einträge bleiben auf diesem Gerät.</p>';
  if (queue.length) return `<p class="sync-line g-wait">${icon('cloudoff')} ${queue.length} ${queue.length === 1 ? 'Eintrag wartet' : 'Einträge warten'} auf Internet und wird dann übertragen.</p>`;
  if (live) return '<p class="sync-line"><span class="g-dot"></span>Live: Einträge erscheinen sofort auf beiden Handys.</p>';
  return '';
}

function scoreLine(s, r) {
  const g = GAMES[s.game];
  return playersOf(s).map((name, i) => {
    const lead = r.leaders.includes(i) && (s.finished_at || r.totals.some((t) => t));
    const extra = g.kind === 'phase' ? `<small>Ph. ${r.states[i].current}${r.states[i].finished ? ' ✓' : ''}</small>` : '';
    return `<span class="g-score${lead ? ' lead' : ''}">${esc(name)} <b>${r.totals[i]}</b>${extra}</span>`;
  }).join('');
}

function sessionCard(s) {
  const g = GAMES[s.game];
  const r = resultOf(s);
  const chip = s.finished_at
    ? `<span class="chip">${icon('trophy')}${esc(s.winner || '–')}</span>`
    : '<span class="chip warn">läuft</span>';
  return `
    <a class="card g-card tilt" href="#/games/${s.id}">
      <div class="g-card-head">
        <span class="g-card-icon">${icon(g.icon)}</span>
        <span class="g-card-title">${esc(g.name)}<small>${esc(fmtDate(s.created_at))}, ${esc(fmtTime(s.created_at))}</small></span>
        ${chip}
      </div>
      <div class="g-scores">${scoreLine(s, r)}</div>
    </a>`;
}

// ================================================================ Seite: Spielen

const openFinished = { v: false };

function renderPlay() {
  const all = [...sessions()].sort(byNewest);
  const running = all.filter((s) => !s.finished_at);
  const done = all.filter((s) => s.finished_at);
  $('#view').innerHTML = `
    <h2 class="section-title">Neue Partie</h2>
    <div class="g-games">
      ${Object.entries(GAMES).map(([id, g]) => `
        <button class="g-game tilt g-game-${id}" data-action="g-new" data-game="${id}">
          ${fx.stageFor(id)}
          <span class="g-game-name">${esc(g.name)}<small>${esc(g.hint)}</small></span>
        </button>`).join('')}
    </div>
    ${running.length ? `<h2 class="section-title">Läuft gerade <small>${running.length}</small></h2>${running.map(sessionCard).join('')}` : ''}
    ${done.length ? `
      <h2 class="section-title">Beendet <small>${done.length}</small></h2>
      ${done.slice(0, 5).map(sessionCard).join('')}
      ${done.length > 5 ? `<details class="past g-more"${openFinished.v ? ' open' : ''}><summary>${done.length - 5} ältere Partien</summary>
        ${done.slice(5).map(sessionCard).join('')}</details>` : ''}` : ''}
    ${!all.length ? '<p class="page-intro">Wählt oben ein Spiel. Ihr tragt beide auf euren Handys ein, der Zettel ist immer bei beiden gleich, auch offline.</p>' : ''}
    ${syncNote()}`;
  $('.g-more')?.addEventListener('toggle', (e) => { openFinished.v = e.target.open; });
}

// ================================================================ Seite: Statistik

function renderStats() {
  const done = sessions().filter((s) => s.finished_at);
  if (!done.length) {
    $('#view').innerHTML = `
      <div class="empty">
        <h2>Noch keine Statistik</h2>
        <p>Sobald ihr eine Partie beendet, steht hier, wer wie oft gewonnen hat.</p>
        <a class="btn" href="#/games/play">${icon('dice')}Partie starten</a>
      </div>`;
    return;
  }
  const names = [...new Set(done.flatMap(playersOf))];
  const winsOf = (list, name) => list.filter((s) => (s.winner || '').split(' & ').includes(name)).length;

  const rows = Object.entries(GAMES).map(([id, g]) => {
    const list = done.filter((s) => s.game === id);
    if (!list.length) return '';
    // Bestwert: bei Würfelspielen höchste, bei Phase 10 niedrigste Punktzahl eines Siegers
    let best = null;
    for (const s of list) {
      const r = resultOf(s);
      const cand = g.kind === 'phase' ? r.leaders.map((i) => [r.totals[i], playersOf(s)[i]]) : r.totals.map((t, i) => [t, playersOf(s)[i]]);
      for (const [v, n] of cand) {
        if (best == null || (g.kind === 'phase' ? v < best[0] : v > best[0])) best = [v, n];
      }
    }
    return `
      <section class="card g-stat">
        <div class="g-card-head">
          <span class="g-card-icon">${icon(g.icon)}</span>
          <span class="g-card-title">${esc(g.name)}<small>${list.length} ${list.length === 1 ? 'Partie' : 'Partien'}</small></span>
        </div>
        <div class="g-bars">
          ${names.map((n) => {
            const w = winsOf(list, n);
            return `<div class="g-bar"><span>${esc(n)}</span><i style="--w:${Math.round((w / list.length) * 100)}%"></i><b>${w}</b></div>`;
          }).join('')}
        </div>
        ${best ? `<p class="g-best">${icon('star')}${g.kind === 'phase' ? 'Bester Sieg' : 'Rekord'}: <b>${best[0]}</b> Punkte (${esc(best[1])})</p>` : ''}
      </section>`;
  }).join('');

  $('#view').innerHTML = `
    <h2 class="section-title">Siege gesamt <small>${done.length} Partien</small></h2>
    <div class="g-total">
      ${names.map((n) => `<div class="g-total-item"><b>${winsOf(done, n)}</b><span>${esc(n)}</span></div>`).join('')}
    </div>
    ${rows}`;
}

// ================================================================ Seite: Partie

const qwixxSeat = {}; // Partie-ID -> angezeigter Spieler

function renderSession(s) {
  const g = GAMES[s.game];
  const e = entriesFor(s);
  const r = result(s.game, e);
  const players = playersOf(s);
  const add = $('#add-btn');
  // Phase 10 hat einen großen "Runde eintragen"-Button, Kniffel und Qwixx brauchen keinen
  add.hidden = true;
  add.setAttribute('aria-label', 'Runde eintragen');

  let body = '';
  if (g.kind === 'phase') body = phaseSheet(s, e, r);
  else if (g.kind === 'kniffel') body = kniffelSheet(s, e, r);
  else body = qwixxSheet(s, e, r);

  const leaders = r.leaders.map((i) => players[i]).join(' & ');
  const banner = s.finished_at
    ? `<div class="g-banner done">${icon('trophy')}<span><strong>${esc(s.winner || leaders)} gewinnt</strong>Beendet am ${esc(fmtDate(s.finished_at))}</span></div>`
    : r.over
      ? `<div class="g-banner">${icon('trophy')}<span><strong>Spielende erreicht</strong>${esc(leaders)} liegt vorn.</span>
          <button class="btn" data-action="g-finish">Beenden</button></div>`
      : '';

  const status = s.finished_at ? 'Beendet'
    : g.kind === 'phase' ? (r.rounds ? `Runde ${r.rounds + 1}` : 'Erste Runde')
      : g.kind === 'kniffel' ? `${Math.min(...r.states.map((x) => x.filled))} von 13 Feldern`
        : 'Läuft';
  let turn = '';
  if (g.kind === 'phase' && !s.finished_at) {
    const st = starterFor(s, r.rounds + 1);
    turn = st == null
      ? `<button class="g-turn g-turn-unset" data-action="g-starter">${icon('dice')}Wer fängt an? Festlegen</button>`
      : `<button class="g-turn" data-action="g-starter" aria-label="Startspieler ändern">
          <span class="g-turn-play">${icon('play')}</span><span><small>Runde ${r.rounds + 1} beginnt</small><b>${esc(players[st])}</b></span>
          <span class="g-turn-edit">ändern</span></button>`;
  }
  $('#view').innerHTML = `
    <div class="g-hero">
      ${fx.stageFor(s.game, 1.15)}
      <div class="g-hero-text"><small>${esc(fmtDate(s.created_at))} · ${esc(fmtTime(s.created_at))}</small><b>${esc(status)}</b>
        <span>${players.map((p) => esc(p)).join(' · ')}</span></div>
    </div>
    ${turn}
    ${banner}
    ${body}
    <div class="g-actions">
      ${s.finished_at
        ? `<button class="btn" data-action="g-rematch">${icon('refresh')}Revanche</button>
           <button class="btn btn-ghost" data-action="g-reopen">Wieder öffnen</button>`
        : `<button class="btn btn-ghost" data-action="g-finish">${icon('check')}Partie beenden</button>`}
      <button class="btn btn-danger" data-action="g-delete">Löschen</button>
    </div>
    ${syncNote()}`;
  fx.countUp($('#view'));
  popKey = '';
}

// ---------------------------------------------------------------- Phase 10

function phaseSheet(s, e, r) {
  const g = GAMES[s.game];
  const players = playersOf(s);
  const rows = [];
  for (let n = 1; n <= r.rounds; n++) {
    rows.push(`<tr data-action="g-round" data-round="${n}"><th>${n}</th>${players.map((_, i) => {
      const pr = r.states[i].perRound[n - 1];
      const v = pr.value;
      const first = starterFor(s, n) === i;
      const mark = first ? `<i class="g-startmark" title="hat angefangen">${icon('play')}</i>` : '';
      if (!v) return `<td class="empty-cell${first ? ' g-started' : ''}">${mark}·</td>`;
      return `<td${first ? ' class="g-started"' : ''}>${mark}<b>${Number(v.p) || 0}</b><small class="${v.d ? 'ok' : ''}">${v.d ? icon('check') : ''}Ph. ${pr.phase}</small></td>`;
    }).join('')}</tr>`);
  }
  return `
    <div class="g-phase-status">
      ${players.map((name, i) => {
        const st = r.states[i];
        return `
        <div class="g-ps${r.leaders.includes(i) && r.rounds ? ' lead' : ''}${!s.finished_at && starterFor(s, r.rounds + 1) === i ? ' starts' : ''}">
          <div class="g-ps-head"><span>${esc(name)}${!s.finished_at && starterFor(s, r.rounds + 1) === i ? `<em class="g-starts">${icon('play')}beginnt</em>` : ''}</span><b>${fx.count(st.points, `${s.id}:p${i}`)}<small> P.</small></b></div>
          <div class="g-ps-phase">${st.finished ? 'Alle Phasen geschafft' : `Phase ${st.current}`}</div>
          <div class="g-ps-desc">${st.finished ? '' : esc(g.phases[st.current - 1])}</div>
          <div class="g-pips" aria-label="${st.done} von 10 Phasen">${Array.from({ length: 10 }, (_, k) => `<i class="${k < st.done ? 'on' : ''}"></i>`).join('')}</div>
        </div>`;
      }).join('')}
    </div>
    ${r.rounds ? `
    <div class="g-table-wrap">
      <table class="g-table g-rounds">
        <thead><tr><th>Rd.</th>${players.map((p) => `<th>${esc(p)}</th>`).join('')}</tr></thead>
        <tbody>${rows.join('')}</tbody>
        <tfoot><tr><th>Σ</th>${r.totals.map((t, i) => `<td>${fx.count(t, `${s.id}:t${i}`)}</td>`).join('')}</tr></tfoot>
      </table>
    </div>
    <p class="page-intro">Tippt auf eine Runde, um sie zu ändern.</p>` : ''}
    ${s.finished_at ? '' : `<button class="btn btn-block" data-action="g-round" data-round="${r.rounds + 1}">${icon('plus')}Runde ${r.rounds + 1} eintragen</button>`}
    ${r.rounds && s.starter != null ? `<p class="page-intro">${icon('play')} markiert, wer in der Runde angefangen hat.</p>` : ''}
    <details class="past g-ref"><summary>Phasen & Kartenwerte</summary>
      <ol class="plain-list">${g.phases.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>
      <p class="page-intro">Restkarten: ${esc(g.cardPoints)}</p>
    </details>`;
}

function openRoundSheet(s, n) {
  const g = GAMES[s.game];
  const e = entriesFor(s);
  const rounds = phaseRounds(e);
  const players = playersOf(s);
  openSheet(`Runde ${n}`, `
    <form id="g-round-form" data-round="${n}" autocomplete="off">
      ${players.map((name, i) => {
        const st = phaseState(e[i], Math.max(rounds, n));
        const pr = st.perRound[n - 1];
        const v = pr?.value;
        const phase = pr?.phase || st.current;
        return `
        <fieldset class="group g-round-player">
          <legend>${esc(name)}${starterFor(s, n) === i ? ` <em class="g-starts">${icon('play')}hat angefangen</em>` : ''} <small>Phase ${phase}: ${esc(g.phases[phase - 1])}</small></legend>
          <label class="check"><input type="checkbox" name="d${i}" ${v?.d ? 'checked' : ''}>Phase ${phase} geschafft</label>
          <div class="g-pts">
            <input class="input" name="p${i}" type="number" inputmode="numeric" min="0" step="5" placeholder="Punkte" value="${v ? Number(v.p) || 0 : ''}" aria-label="Punkte ${esc(name)}">
            <button type="button" class="btn btn-ghost" data-action="g-out" data-i="${i}">Raus (0)</button>
          </div>
          <div class="g-quick">${g.quick.map((q) => `<button type="button" class="chip plain" data-action="g-add-pts" data-i="${i}" data-n="${q}">+${q}</button>`).join('')}
            <button type="button" class="chip plain" data-action="g-add-pts" data-i="${i}" data-n="0">Leeren</button></div>
        </fieldset>`;
      }).join('')}
      <p class="page-intro">Restkarten: ${esc(g.cardPoints)}</p>
    </form>`, `
    ${n <= rounds ? '<button class="btn btn-danger" data-action="g-round-del">Runde löschen</button>' : '<button class="btn btn-ghost" data-close>Abbrechen</button>'}
    <button class="btn" form="g-round-form" type="submit">Speichern</button>`);
  sheet.dataset.session = s.id;
}

function saveRound(form) {
  const s = currentSession();
  if (!s) return;
  const n = +form.dataset.round;
  const e = entriesFor(s);
  playersOf(s).forEach((_, i) => {
    const raw = form[`p${i}`].value.trim();
    const done = form[`d${i}`].checked;
    const old = e[i][`r${n}`] || null;
    const next = raw === '' && !done ? null : { p: Math.max(0, parseInt(raw, 10) || 0), d: done };
    if (JSON.stringify(old) !== JSON.stringify(next)) setEntry(s, i, `r${n}`, next);
  });
  closeSheet();
  rerender();
}

// ---------------------------------------------------------------- Kniffel

function kniffelSheet(s, e, r) {
  const players = playersOf(s);
  const cell = (i, f) => {
    const v = e[i][f.id];
    const txt = typeof v !== 'number' ? '<span class="g-empty">·</span>' : v === 0 && f.id !== 'extra' ? '<span class="g-x">✕</span>' : v;
    return `<td><button class="g-cell${typeof v === 'number' ? ' set' : ''}${popCls(`k:${i}:${f.id}`)}" data-action="g-cell" data-i="${i}" data-field="${f.id}" aria-label="${esc(f.label)} ${esc(players[i])}">${txt}</button></td>`;
  };
  const row = (f) => `<tr><th>${esc(f.label)}</th>${players.map((_, i) => cell(i, f)).join('')}</tr>`;
  const sum = (label, fn, cls = '') => `<tr class="g-sum ${cls}"><th>${label}</th>${r.states.map((st, i) => `<td>${fn(st, i)}</td>`).join('')}</tr>`;
  return `
    <div class="g-table-wrap">
      <table class="g-table g-kniffel">
        <thead><tr><th></th>${players.map((p, i) => `<th class="${r.leaders.includes(i) && r.totals.some((t) => t) ? 'lead' : ''}">${esc(p)}</th>`).join('')}</tr></thead>
        <tbody>
          ${KNIFFEL_UPPER.map(row).join('')}
          ${sum('Summe oben', (st, i) => fx.count(st.upper, `${s.id}:u${i}`))}
          ${sum('Bonus <small>ab 63</small>', (st) => (st.bonus ? '+35' : st.bonusReachable ? `<small>noch ${st.bonusMissing}</small>` : '<small>–</small>'))}
          ${KNIFFEL_LOWER.map(row).join('')}
          ${row({ id: 'extra', label: 'Extra-Kniffel' })}
          ${sum('Gesamt', (st, i) => `<b>${fx.count(st.total, `${s.id}:g${i}`)}</b>`, 'g-grand')}
        </tbody>
      </table>
    </div>
    <p class="page-intro">Tippt auf ein Feld zum Eintragen oder Streichen. ✕ heißt gestrichen (0 Punkte).</p>`;
}

function openKniffelCell(s, i, fieldId) {
  const f = fieldId === 'extra' ? { id: 'extra', label: 'Extra-Kniffel' } : KNIFFEL_FIELDS.find((x) => x.id === fieldId);
  if (!f) return;
  const cur = entriesFor(s)[i][f.id];
  const opts = f.id === 'extra'
    ? [1, 2, 3, 4].map((n) => ({ value: n * 50, label: `${n}× = ${n * 50}` }))
    : kniffelOptions(f);
  const body = opts
    ? `<div class="g-opts">${opts.map((o) => `<button class="btn${cur === o.value ? '' : ' btn-ghost'}" data-action="g-set" data-value="${o.value}">${esc(o.label)}</button>`).join('')}</div>`
    : `<form id="g-sum-form" class="quick-add" autocomplete="off">
         <input class="input" name="v" type="number" inputmode="numeric" min="5" max="30" placeholder="Augensumme (5–30)" value="${typeof cur === 'number' && cur ? cur : ''}" aria-label="Augensumme">
         <button class="btn" type="submit" aria-label="Eintragen">${icon('check')}</button>
       </form>
       <p class="page-intro">${esc(f.hint)}</p>`;
  openSheet(`${esc(f.label)} · ${esc(playersOf(s)[i])}`, `
    ${body}
    <div class="g-opts g-opts-2">
      ${f.id === 'extra' ? '' : `<button class="btn btn-ghost${cur === 0 ? ' is-on' : ''}" data-action="g-set" data-value="0">✕ Streichen</button>`}
      ${typeof cur === 'number' ? '<button class="btn btn-ghost" data-action="g-set" data-value="">Feld leeren</button>' : ''}
    </div>`);
  sheet.dataset.session = s.id;
  sheet.dataset.player = i;
  sheet.dataset.field = f.id;
  setTimeout(() => $('#g-sum-form input')?.focus(), 50);
}

function setKniffel(value) {
  const s = currentSession();
  if (!s) return;
  setEntry(s, +sheet.dataset.player, sheet.dataset.field, value === '' || value == null ? null : Number(value));
  popKey = `k:${sheet.dataset.player}:${sheet.dataset.field}`;
  fx.haptic(10);
  closeSheet();
  rerender();
}

// ---------------------------------------------------------------- Qwixx

function qwixxSheet(s, e, r) {
  const players = playersOf(s);
  if (qwixxSeat[s.id] == null) {
    const mine = players.findIndex((p) => p.toLowerCase() === me.toLowerCase());
    qwixxSeat[s.id] = mine >= 0 ? mine : 0;
  }
  const seat = Math.min(qwixxSeat[s.id], players.length - 1);
  const p = e[seat];
  const st = qwixxState(p);
  const closed = qwixxClosed(e);
  const ro = !!s.finished_at;

  const rowsHtml = QWIXX_ROWS.map((row, ri) => {
    const rs = st.rows[ri];
    const isClosed = closed.includes(row.id) && !rs.locked;
    return `
    <div class="qx-row qx-${row.id}${isClosed ? ' qx-closed' : ''}">
      ${row.nums.map((n, k) => {
        const on = rs.x.includes(n);
        const skipped = !on && k < rs.last;
        return `<button class="qx-cell${on ? ' on' : ''}${skipped ? ' skip' : ''}${popCls(`q:${seat}:${row.id}:${n}`)}" data-action="g-qx" data-row="${row.id}" data-n="${n}" ${ro ? 'disabled' : ''} aria-label="${row.label} ${n}${on ? ' angekreuzt' : ''}">${n}</button>`;
      }).join('')}
      <span class="qx-lock${rs.locked ? ' on' : ''}${rs.locked && popKey === `q:${seat}:${row.id}:${row.nums[row.nums.length - 1]}` ? ' pop' : ''}" aria-label="${rs.locked ? 'geschlossen' : 'Schloss'}">${icon('lock')}</span>
    </div>`;
  }).join('');

  return `
    <div class="g-seats">
      ${players.map((name, i) => `
        <button class="g-seat${i === seat ? ' on' : ''}" data-action="g-seat" data-i="${i}" aria-pressed="${i === seat}">
          ${esc(name)}<b>${fx.count(r.totals[i], `${s.id}:s${i}`)}</b></button>`).join('')}
    </div>
    <div class="qx-sheet">
      ${rowsHtml}
      <div class="qx-foot">
        <span class="qx-pen-label">Fehlwürfe</span>
        <div class="qx-pens">${[1, 2, 3, 4].map((k) => `<button class="qx-pen${st.pen >= k ? ' on' : ''}" data-action="g-pen" data-k="${k}" ${ro ? 'disabled' : ''} aria-label="Fehlwurf ${k}">${st.pen >= k ? '✕' : ''}</button>`).join('')}</div>
      </div>
    </div>
    <div class="qx-score">
      ${QWIXX_ROWS.map((row, ri) => `<span class="qx-s qx-${row.id}"><b>${fx.count(st.rows[ri].score, `${s.id}:${seat}:${row.id}`)}</b><small>${st.rows[ri].count}×</small></span>`).join('<i>+</i>')}
      <i>−</i><span class="qx-s qx-pen-s"><b>${st.pen * 5}</b><small>Fehl</small></span>
      <i>=</i><span class="qx-s qx-total"><b>${fx.count(st.total, `${s.id}:qt${seat}`)}</b><small>${esc(players[seat])}</small></span>
    </div>
    <p class="page-intro">Von links nach rechts ankreuzen. Das letzte Kreuz einer Reihe lässt sich durch Antippen zurücknehmen. Die letzte Zahl (12 bzw. 2) geht erst ab 5 Kreuzen und schließt die Reihe.</p>`;
}

function tapQwixx(rowId, n) {
  const s = currentSession();
  if (!s || s.finished_at) return;
  const seat = qwixxSeat[s.id] ?? 0;
  const e = entriesFor(s);
  const row = QWIXX_ROWS.find((r) => r.id === rowId);
  const rs = qwixxRow(e[seat], row);
  const k = row.nums.indexOf(n);
  const lastK = row.nums.length - 1;
  let x = [...rs.x];
  let l = rs.locked;

  if (x.includes(n)) {
    if (k !== rs.last) { toast('Nur das letzte Kreuz lässt sich zurücknehmen.'); return; }
    x = x.filter((v) => v !== n);
    if (k === lastK) l = false;
  } else {
    if (qwixxClosed(e).includes(rowId) && !rs.locked) { toast(`Die Reihe ${row.label} ist schon geschlossen.`); return; }
    if (k < rs.last) { toast('Nur rechts vom letzten Kreuz.'); return; }
    if (k === lastK) {
      if (x.length < 5) { toast('Die letzte Zahl geht erst ab 5 Kreuzen.'); return; }
      l = true;
    }
    x.push(n);
  }
  setEntry(s, seat, rowId, x.length || l ? { x, l } : null);
  popKey = x.includes(n) ? `q:${seat}:${rowId}:${n}` : '';
  fx.haptic(l && k === lastK ? [20, 40, 30] : 10);
  rerender();
}

// ================================================================ Neue Partie

function openNewGame(game, players = defaultPlayers()) {
  const g = GAMES[game];
  const slots = Math.max(4, players.length);
  openSheet(`Neue Partie: ${esc(g.name)}`, `
    <form id="g-new-form" data-game="${game}" autocomplete="off">
      ${Array.from({ length: slots }, (_, i) => `
        <label class="field"><span>Spieler ${i + 1}${i >= 2 ? ' (optional)' : ''}</span>
          <input class="input" name="pl" value="${esc(players[i] || '')}" maxlength="20" autocapitalize="words"></label>`).join('')}
      ${g.kind === 'phase' ? `
      <div class="field"><span>Wer fängt an?</span>
        <div class="g-starter-pick" id="g-starter-pick"></div>
        <input type="hidden" name="starter" value="random"></div>` : ''}
      <p class="page-intro">Die Reihenfolge ist die Reihenfolge der Spalten auf dem Zettel.${g.kind === 'phase' ? ' Danach wechselt der Start jede Runde reihum.' : ''}</p>
    </form>`, `
    <button class="btn btn-ghost" data-close>Abbrechen</button>
    <button class="btn" form="g-new-form" type="submit">${icon('dice')}Los geht's</button>`);
  if (g.kind === 'phase') renderStarterPick();
}

/** Auswahl "Wer fängt an?" passend zu den eingetippten Namen */
function renderStarterPick() {
  const form = $('#g-new-form');
  const box = $('#g-starter-pick');
  if (!form || !box) return;
  const names = [...form.querySelectorAll('[name=pl]')].map((i) => i.value.trim()).filter(Boolean);
  const hidden = form.starter;
  if (hidden.value !== 'random' && +hidden.value >= names.length) hidden.value = 'random';
  box.innerHTML = [
    ...names.map((n, i) => `<button type="button" class="g-pick${hidden.value === String(i) ? ' on' : ''}" data-action="g-pick-starter" data-v="${i}">${esc(n)}</button>`),
    `<button type="button" class="g-pick${hidden.value === 'random' ? ' on' : ''}" data-action="g-pick-starter" data-v="random">${icon('dice')}Zufall</button>`,
  ].join('');
}
document.addEventListener('input', (e) => { if (e.target.closest('#g-new-form') && e.target.name === 'pl') renderStarterPick(); });

function openStarterSheet(s) {
  const r = resultOf(s);
  const n = r.rounds + 1;
  const cur = starterFor(s, n);
  openSheet(`Wer fängt Runde ${n} an?`, `
    <div class="g-opts">
      ${playersOf(s).map((p, i) => `<button class="btn${cur === i ? '' : ' btn-ghost'}" data-action="g-set-starter" data-i="${i}">${icon('play')}${esc(p)}</button>`).join('')}
      <button class="btn btn-ghost" data-action="g-set-starter" data-i="random">${icon('dice')}Zufall</button>
    </div>
    <p class="page-intro">Danach geht es reihum weiter. Bereits gespielte Runden werden entsprechend markiert.</p>`);
  sheet.dataset.session = s.id;
}

function createSession(game, players, starter = null) {
  const now = new Date().toISOString();
  const s = { id: crypto.randomUUID(), game, players, starter, finished_at: null, winner: null, created_at: now, updated_at: now };
  if (starter != null) setTimeout(() => toast(`${players[starter]} fängt an!`), 350);
  saveSession(s);
  try { localStorage.setItem(PKEY, JSON.stringify(players)); } catch { /* egal */ }
  go(`#/games/${s.id}`);
}

// ================================================================ Ereignisse

function currentSession() {
  const { module, sub } = parseRoute();
  return module === 'games' ? findSession(sub) : null;
}

function finish(s) {
  const r = resultOf(s);
  const winner = r.leaders.map((i) => playersOf(s)[i]).join(' & ');
  const saved = saveSession(s, { finished_at: new Date().toISOString(), winner });
  rerender();
  celebrateSession(saved);
}

/** Revanche: gleiche Leute, beim Kartenspiel fängt der Nächste an */
function rematch(s) {
  const players = playersOf(s);
  const starter = GAMES[s.game].kind === 'phase'
    ? (s.starter == null ? Math.floor(Math.random() * players.length) : (s.starter + 1) % players.length)
    : null;
  createSession(s.game, players, starter);
}

function celebrateSession(s) {
  if (!s) return;
  const g = GAMES[s.game];
  const r = resultOf(s);
  const players = playersOf(s);
  const winners = r.leaders.map((i) => players[i]);
  fx.celebrate({
    title: winners.length > 1 ? `${winners.join(' & ')} gewinnen!` : `${winners[0] || ''} gewinnt!`,
    gameName: g.name,
    ranking: r.order.map((i) => ({
      name: players[i],
      score: r.totals[i],
      win: r.leaders.includes(i),
      sub: g.kind === 'phase' ? (r.states[i].finished ? 'alle Phasen' : `Phase ${r.states[i].current}`) : '',
    })),
    rematch: () => rematch(s),
  });
}

document.addEventListener('submit', (e) => {
  const form = e.target;
  if (form.id === 'g-new-form') {
    e.preventDefault();
    const players = [...form.querySelectorAll('[name=pl]')].map((i) => i.value.trim()).filter(Boolean);
    if (!players.length) { toast('Mindestens einen Namen eintragen.'); return; }
    if (new Set(players.map((p) => p.toLowerCase())).size !== players.length) { toast('Jeder Name nur einmal, bitte.'); return; }
    if (form.dataset.game !== 'kniffel' && players.length < 2) { toast('Dafür braucht ihr mindestens zwei.'); return; }
    let starter = null;
    if (form.starter) {
      starter = form.starter.value === 'random' ? Math.floor(Math.random() * players.length) : Math.min(+form.starter.value, players.length - 1);
    }
    closeSheet();
    createSession(form.dataset.game, players, starter);
  } else if (form.id === 'g-round-form') {
    e.preventDefault();
    saveRound(form);
  } else if (form.id === 'g-sum-form') {
    e.preventDefault();
    const v = parseInt(form.v.value, 10);
    if (!(v >= 5 && v <= 30)) { toast('Die Augensumme liegt zwischen 5 und 30.'); return; }
    setKniffel(v);
  }
});

function handleAction(action, el) {
  if (!action.startsWith('g-')) return false;
  const s = currentSession();
  switch (action) {
    case 'g-new': openNewGame(el.dataset.game); return true;
    case 'g-round': if (s && !s.finished_at) openRoundSheet(s, +el.dataset.round); return true;
    case 'g-add-pts': {
      const input = $(`#g-round-form [name=p${el.dataset.i}]`);
      const n = +el.dataset.n;
      input.value = n ? (parseInt(input.value, 10) || 0) + n : '';
      return true;
    }
    case 'g-out': {
      $(`#g-round-form [name=p${el.dataset.i}]`).value = 0;
      $(`#g-round-form [name=d${el.dataset.i}]`).checked = true;
      return true;
    }
    case 'g-round-del': {
      if (!s) return true;
      const n = +$('#g-round-form').dataset.round;
      if (!confirm(`Runde ${n} löschen?`)) return true;
      playersOf(s).forEach((_, i) => setEntry(s, i, `r${n}`, null));
      closeSheet();
      rerender();
      return true;
    }
    case 'g-cell': if (s && !s.finished_at) openKniffelCell(s, +el.dataset.i, el.dataset.field); return true;
    case 'g-set': setKniffel(el.dataset.value); return true;
    case 'g-seat': if (s) { qwixxSeat[s.id] = +el.dataset.i; rerender(); } return true;
    case 'g-qx': tapQwixx(el.dataset.row, +el.dataset.n); return true;
    case 'g-pen': {
      if (!s || s.finished_at) return true;
      const seat = qwixxSeat[s.id] ?? 0;
      const cur = Number(entriesFor(s)[seat].pen) || 0;
      const k = +el.dataset.k;
      setEntry(s, seat, 'pen', cur >= k ? k - 1 : k);
      fx.haptic(cur >= k ? 8 : [30, 30, 30]);
      rerender();
      return true;
    }
    case 'g-finish': if (s) finish(s); return true;
    case 'g-reopen': if (s) { saveSession(s, { finished_at: null, winner: null }); rerender(); } return true;
    case 'g-rematch': if (s) rematch(s); return true;
    case 'g-pick-starter': { const f = $('#g-new-form'); if (f) { f.starter.value = el.dataset.v; renderStarterPick(); } return true; }
    case 'g-starter': if (s && !s.finished_at) openStarterSheet(s); return true;
    case 'g-set-starter': {
      if (!s) return true;
      const len = playersOf(s).length;
      const n = resultOf(s).rounds + 1;
      const want = el.dataset.i === 'random' ? Math.floor(Math.random() * len) : +el.dataset.i;
      // Startspieler von Runde 1 so wählen, dass Runde n bei "want" landet
      saveSession(s, { starter: (((want - (n - 1)) % len) + len) % len });
      closeSheet();
      fx.haptic(10);
      if (el.dataset.i === 'random') toast(`${playersOf(s)[want]} fängt an!`);
      rerender();
      return true;
    }
    case 'g-delete':
      if (s && confirm(`${GAMES[s.game].name} vom ${fmtDate(s.created_at)} löschen?`)) {
        enqueue({ t: 'd', id: s.id });
        go('#/games/play');
      }
      return true;
    default: return false;
  }
}

// ================================================================ Startseite

function card() {
  const all = [...sessions()].sort(byNewest);
  const running = all.filter((s) => !s.finished_at);
  const last = all.find((s) => s.finished_at);
  const lines = running.slice(0, 2).map((s) => {
    const r = resultOf(s);
    const lead = r.leaders.map((i) => playersOf(s)[i]).join(' & ');
    return `<li>${icon(GAMES[s.game].icon)}<span><strong>${esc(GAMES[s.game].name)} läuft</strong>${r.totals.some((t) => t) ? `${esc(lead)} vorn` : 'noch nichts eingetragen'}</span></li>`;
  });
  if (last) lines.push(`<li>${icon('trophy')}<span><strong>${esc(last.winner || '–')}</strong>hat zuletzt ${esc(GAMES[last.game].name)} gewonnen</span></li>`);
  if (!lines.length) return '<p class="tile-empty">Phase 10, Flip, Kniffel und Qwixx.</p>';
  return `<ul class="tile-list">${lines.join('')}</ul>`;
}

// ================================================================ Vorschau

db.registerDemo(() => {
  const t = (h) => new Date(Date.now() - h * 3600000).toISOString();
  const k = { id: 'd-g1', game: 'kniffel', players: ['Robin', 'Fabienne'], created_at: t(28), updated_at: t(27), finished_at: t(27), winner: 'Fabienne' };
  const p = { id: 'd-g2', game: 'phase10', players: ['Robin', 'Fabienne'], starter: 1, created_at: t(1), updated_at: t(0.2), finished_at: null, winner: null };
  const ke = [
    [3, 8, 9, 16, 20, 18, 22, 0, 25, 30, 40, 0, 21],
    [2, 6, 12, 12, 25, 24, 26, 19, 25, 30, 0, 50, 23],
  ];
  const entries = [];
  ke.forEach((vals, player) => KNIFFEL_FIELDS.forEach((f, j) => entries.push({ id: `d-k${player}${j}`, session_id: k.id, player, field: f.id, value: vals[j], updated_at: k.updated_at })));
  [[{ p: 0, d: true }, { p: 35, d: false }], [{ p: 20, d: true }, { p: 0, d: true }], [{ p: 0, d: true }, { p: 45, d: false }]]
    .forEach((round, r) => round.forEach((value, player) => entries.push({ id: `d-p${r}${player}`, session_id: p.id, player, field: `r${r + 1}`, value, updated_at: p.updated_at })));
  return { game_sessions: [k, p], game_entries: entries };
});

// ================================================================ Modul

export default {
  id: 'games',
  name: 'Spiele',
  description: 'Spielezettel, live auf beiden Handys.',
  icon: 'dice',
  pageTitle: (sub) => {
    const s = findSession(sub);
    if (s) return GAMES[s.game].name;
    return sub === 'stats' ? 'Statistik' : 'Spiele';
  },
  tabs: [
    { id: 'play', label: 'Spielen', icon: 'dice' },
    { id: 'stats', label: 'Statistik', icon: 'trophy' },
  ],
  render(sub) {
    const add = $('#add-btn');
    const s = findSession(sub);
    if (s) { renderSession(s); return; }
    add.hidden = sub === 'stats';
    add.setAttribute('aria-label', 'Neue Partie');
    if (sub === 'stats') renderStats();
    else if (sub && sub !== 'play') {
      // Partie gibt es (noch) nicht, z. B. gerade auf dem anderen Handy gelöscht
      $('#view').innerHTML = `<div class="empty"><h2>Partie nicht gefunden</h2><p>Vielleicht wurde sie gelöscht.</p><a class="btn" href="#/games/play">Zu den Spielen</a></div>`;
    } else renderPlay();
  },
  onAdd(sub) {
    const s = findSession(sub);
    if (s) { if (GAMES[s.game].kind === 'phase' && !s.finished_at) openRoundSheet(s, phaseRounds(entriesFor(s)) + 1); return; }
    openSheet('Neue Partie', `
      <div style="display:grid;gap:10px">
        ${Object.entries(GAMES).map(([id, g]) => `<button class="btn btn-ghost" data-action="g-new" data-game="${id}">${icon(g.icon)}${esc(g.name)}</button>`).join('')}
      </div>`);
  },
  handleAction,
  card,
};
