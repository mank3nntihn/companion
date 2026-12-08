// Modul "Histamin": Lebensmittel und Gerichte prüfen, Mahlzeiten mit Foto festhalten.
//
// Prüfen läuft komplett offline (Liste in foods.js). Das Tagebuch liegt in der
// Tabelle meals, Fotos wie bei den Tickets in documents (meal_id).

import * as db from '../../core/data.js';
import { state } from '../../core/data.js';
import { go, rerender } from '../../core/router.js';
import {
  $, $$, esc, icon, toast, canWrite, errText, todayLocal,
  sheet, openSheet, closeSheet, withBusy, factsHtml,
} from '../../core/ui.js';
import {
  LEVELS, CONTENT, FLAGS, FOODS, DISHES, CATEGORIES, evaluate, suggest, level,
} from './foods.js';

db.registerTable('meals', 'eaten_at');

const PERSON_KEY = 'tb-hist-person';
const MEAL_TYPES = {
  breakfast: 'Frühstück',
  lunch: 'Mittag',
  dinner: 'Abend',
  snack: 'Snack',
  drink: 'Getränk',
};
const REACTIONS = [
  { v: null, label: 'Noch offen' },
  { v: 0, label: 'Keine' },
  { v: 1, label: 'Leicht' },
  { v: 2, label: 'Mittel' },
  { v: 3, label: 'Stark' },
];
const reactionLabel = (v) => REACTIONS.find((r) => r.v === v)?.label || 'Noch offen';

// ================================================================ Helfer

const pad = (n) => String(n).padStart(2, '0');
const localInput = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const dayOf = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const timeOf = (iso) => new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

function dayTitle(key) {
  const today = todayLocal();
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (key === today) return 'Heute';
  if (key === dayOf(y.toISOString())) return 'Gestern';
  return new Date(`${key}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
}

const meals = () => [...(state.meals || [])].sort((a, b) => b.eaten_at.localeCompare(a.eaten_at));
const findMeal = (id) => (state.meals || []).find((m) => m.id === id);
const mealText = (m) => [m.title, m.ingredients].filter(Boolean).join(', ');
const mealEval = (m) => evaluate(mealText(m), { leftover: !!m.leftover });
const photosOf = (id) => state.documents.filter((d) => d.meal_id === id);

const dot = (s) => `<span class="hi-dot hi-t-${level(s)?.tone || 'none'}"></span>`;
const chip = (s) => (s == null ? '' : `<span class="hi-chip hi-t-${level(s).tone}">${esc(level(s).short)}</span>`);
const reactChip = (v) => (v == null ? '' : `<span class="hi-chip hi-react hi-r${v}">${v ? `Reaktion: ${esc(reactionLabel(v))}` : 'Keine Reaktion'}</span>`);
const flagText = (f) => [...f.flags].map((k) => FLAGS[k]).join(', ');

function people() {
  const set = new Set(['Fabienne', 'Robin']);
  for (const m of state.meals || []) if (m.person) set.add(m.person);
  return [...set];
}

// ================================================================ Prüfen

const check = { q: '', done: false, leftover: false };

function renderCheck() {
  const res = check.done && check.q.trim() ? evaluate(check.q, { leftover: check.leftover }) : null;
  $('#view').innerHTML = `
    <section class="hi-check">
      <form id="hi-form" class="hi-search" autocomplete="off">
        <input id="hi-q" class="input" type="search" enterkeyhint="search" value="${esc(check.q)}"
          placeholder="z. B. Pad Thai ohne Fischsauce" aria-label="Lebensmittel oder Gericht">
        <button class="btn" type="submit">Prüfen</button>
      </form>
      <label class="hi-toggle"><input type="checkbox" id="hi-left" ${check.leftover ? 'checked' : ''}>
        <span>Aufgewärmt oder vom Vortag</span></label>
      <div id="hi-sugg">${res ? '' : suggestHtml(check.q)}</div>
      <div id="hi-result">${res ? resultHtml(res) : ''}</div>
      ${res ? '' : startHtml()}
    </section>`;

  const input = $('#hi-q');
  input.addEventListener('input', () => {
    check.q = input.value;
    if (check.done) {
      check.done = false;
      $('#hi-result').innerHTML = '';
    }
    $('#hi-sugg').innerHTML = suggestHtml(check.q);
  });
  $('#hi-form').addEventListener('submit', (e) => {
    e.preventDefault();
    check.q = input.value;
    check.done = !!check.q.trim();
    input.blur();
    renderCheck();
  });
  $('#hi-left').addEventListener('change', (e) => {
    check.leftover = e.target.checked;
    if (check.done) renderCheck();
  });
}

function suggestHtml(q) {
  const list = suggest(q);
  if (!list.length) return '';
  return `<ul class="hi-sugg">${list.map(({ kind, item }) => {
    const s = kind === 'dish' ? evaluate(item.name).score : item.s;
    return `<li><button data-action="h-pick" data-name="${esc(item.name)}">
      ${dot(s)}<span class="hi-s-name">${esc(item.name)}<small>${kind === 'dish' ? `Gericht · ${esc(item.region)}` : esc(item.cat)}</small></span>
      ${chip(s)}</button></li>`;
  }).join('')}</ul>`;
}

function startHtml() {
  const regions = [...new Set(DISHES.map((d) => d.region))];
  return `
    <p class="page-intro">Ein Lebensmittel oder ein ganzes Gericht eingeben, auch mit „ohne …“. Mehrere Zutaten mit Komma trennen, z. B. „Reis, Hähnchen, Gurke“.</p>
    ${regions.map((r) => `
      <div class="section-title">${esc(r)}</div>
      <div class="hi-dishes">${DISHES.filter((d) => d.region === r).map((d) => `
        <button class="hi-dish" data-action="h-pick" data-name="${esc(d.name)}">${dot(evaluate(d.name).score)}${esc(d.name)}</button>`).join('')}
      </div>`).join('')}
    <details class="hi-browse">
      <summary>Alle Lebensmittel (${FOODS.length})</summary>
      ${CATEGORIES.map((c) => `
        <div class="day-head">${esc(c)}</div>
        <ul class="hi-list">${FOODS.filter((f) => f.cat === c).sort((a, b) => a.s - b.s || a.name.localeCompare(b.name)).map((f) => `
          <li><button data-action="h-pick" data-name="${esc(f.name)}">${dot(f.s)}<span>${esc(f.name)}</span>${chip(f.s)}</button></li>`).join('')}
        </ul>`).join('')}
    </details>
    ${legendHtml()}`;
}

function legendHtml() {
  return `
    <div class="hi-legend">
      ${LEVELS.map((l) => `<span>${dot(l.id)}${esc(l.label)}</span>`).join('')}
      <p>Richtwerte aus gängigen Verträglichkeitslisten (u. a. SIGHI) für übliche Mengen. Jeder verträgt anders viel, das Tagebuch hilft, die eigene Grenze zu finden. Kein Ersatz für ärztlichen Rat.</p>
    </div>`;
}

function resultHtml(r) {
  if (r.score == null) {
    return `
      <div class="empty">
        <h2>Nichts erkannt</h2>
        <p>${r.unknown.length ? `„${esc(r.unknown.join('“, „'))}“ kenne ich noch nicht.` : 'Versuch es mit einzelnen Zutaten.'} Probier einzelne Zutaten, z. B. „Reis, Hähnchen, Gurke“.</p>
      </div>`;
  }
  const lv = level(r.score);
  const single = r.items.length === 1 && !r.dishes.length ? r.items[0].food : null;
  const dish = r.dishes.length === 1 ? r.dishes[0] : null;
  const title = single ? single.name : dish ? dish.name : 'Deine Auswahl';
  const items = [...r.items].sort((a, b) => b.food.s - a.food.s || b.food.h - a.food.h);

  return `
    <div class="hi-verdict hi-t-${lv.tone}">
      <div class="hi-v-head">
        <span class="hi-v-badge">${esc(lv.label)}</span>
        <span class="hi-v-content">Histamin: <strong>${esc(CONTENT[r.content])}</strong></span>
      </div>
      <h2 class="hi-v-title">${esc(title)}</h2>
      <p class="hi-v-advice">${esc(lv.advice)}</p>
      ${r.triggers.length && !single ? `<p class="hi-v-why">Vor allem wegen: ${r.triggers.slice(0, 4).map((f) => esc(f.name)).join(', ')}</p>` : ''}
      ${r.reasons.map((x) => `<p class="hi-v-why">${esc(x)}</p>`).join('')}
    </div>

    ${single ? foodFactsHtml(single) : ''}
    ${dish?.tip ? `<div class="hi-tip">${icon('star')}<span><strong>Bestell-Tipp</strong>${esc(dish.tip)}</span></div>` : ''}
    ${r.excluded.length ? `<p class="page-intro">Weggelassen: ${esc(r.excluded.join(', '))}</p>` : ''}

    ${single ? '' : `
      <div class="section-title">Zutaten ${r.dishes.length ? '<small>typisch, kann abweichen</small>' : ''}</div>
      <ul class="hi-list hi-ing">${items.map(({ food, via }) => `
        <li><button data-action="h-pick" data-name="${esc(food.name)}">
          ${dot(food.s)}<span>${esc(food.name)}<small>${esc([flagText(food), food.range && `Histamin ${food.range}`, via && !r.dishes.length ? `aus ${via}` : ''].filter(Boolean).join(' · ') || (food.s ? 'individuell testen' : 'unproblematisch'))}</small></span>
          ${chip(food.s)}</button></li>`).join('')}
      </ul>`}
    ${r.unknown.length ? `<p class="page-intro">Nicht erkannt: ${esc(r.unknown.join(', '))}. Diese Zutaten sind in der Bewertung nicht enthalten.</p>` : ''}

    <div class="hi-actions">
      <button class="btn" data-action="h-log-check">${icon('plus')}Als Mahlzeit eintragen</button>
      <button class="btn btn-ghost" data-action="h-clear">Neu prüfen</button>
    </div>
    ${legendHtml()}`;
}

function foodFactsHtml(f) {
  return `
    ${factsHtml([
      ['Verträglichkeit', level(f.s).label],
      ['Histamingehalt', `${CONTENT[f.h]}${f.range ? ` (${f.range})` : ''}`],
      f.flags && ['Warum', flagText(f)],
      ['Gruppe', f.cat],
    ].filter(Boolean))}
    ${f.note ? `<p class="hi-note">${esc(f.note)}</p>` : ''}`;
}

// ================================================================ Tagebuch

function renderLog() {
  const list = meals();
  if (!list.length) {
    $('#view').innerHTML = `
      <div class="empty">
        <h2>Noch keine Mahlzeiten</h2>
        <p>Tragt ein, was gegessen wurde, gern mit Foto, und später, ob es Beschwerden gab. So zeigt sich mit der Zeit, was gut geht und was nicht.</p>
        <button class="btn" data-action="h-new">${icon('plus')}Mahlzeit eintragen</button>
      </div>`;
    return;
  }
  const groups = new Map();
  for (const m of list) {
    const k = dayOf(m.eaten_at);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(m);
  }
  $('#view').innerHTML = `
    ${patternsHtml()}
    ${[...groups].map(([k, items]) => `
      <div class="day-head${k === todayLocal() ? ' today' : ''}">${esc(dayTitle(k))}</div>
      ${items.map(mealCard).join('')}`).join('')}`;
  loadThumbs($('#view'));
}

function mealCard(m) {
  const r = mealEval(m);
  const photo = photosOf(m.id)[0];
  return `
    <button class="card hi-meal" data-action="h-open" data-id="${m.id}">
      <span class="hi-m-thumb" ${photo ? `data-hthumb="${photo.id}"` : ''}>${photo ? icon('camera') : dot(r.score)}</span>
      <span class="hi-m-body">
        <span class="x-title">${esc(m.title)}</span>
        <span class="x-sub">${esc([timeOf(m.eaten_at), MEAL_TYPES[m.meal_type], m.person].filter(Boolean).join(' · '))}</span>
        <span class="hi-m-chips">${chip(r.score)}${reactChip(m.reaction)}</span>
      </span>
    </button>`;
}

/** Zutaten, die auffällig oft bei Mahlzeiten mit Beschwerden dabei waren */
function patternsHtml() {
  const all = state.meals || [];
  const bad = all.filter((m) => m.reaction >= 2);
  if (!bad.length) return '';
  const count = new Map();
  for (const m of all) {
    const hit = m.reaction >= 2;
    for (const { food } of mealEval(m).items) {
      const c = count.get(food) || { food, n: 0, bad: 0 };
      c.n++;
      if (hit) c.bad++;
      count.set(food, c);
    }
  }
  const top = [...count.values()].filter((c) => c.bad).sort((a, b) => b.bad / b.n - a.bad / a.n || b.bad - a.bad).slice(0, 6);
  return `
    <details class="hi-patterns card">
      <summary><strong>Auffällig bei Beschwerden</strong><small>${bad.length} von ${all.length} Mahlzeiten mit Reaktion ab „Mittel“</small></summary>
      <ul class="hi-list">${top.map((c) => `
        <li><span class="hi-row">${dot(c.food.s)}<span>${esc(c.food.name)}<small>${c.bad} von ${c.n} Mal mit Reaktion</small></span></span></li>`).join('')}
      </ul>
      <p class="page-intro">Nur ein Hinweis, kein Beweis: Oft kommen mehrere Auslöser zusammen, und Beschwerden können auch andere Ursachen haben.</p>
    </details>`;
}

async function loadThumbs(root) {
  for (const el of $$('[data-hthumb]', root)) {
    const doc = state.documents.find((d) => d.id === el.dataset.hthumb);
    if (!doc) continue;
    try {
      const url = URL.createObjectURL(await db.getDocBlob(doc));
      el.innerHTML = `<img src="${url}" alt="">`;
      el.querySelector('img').onload = () => URL.revokeObjectURL(url);
    } catch { /* bleibt Icon */ }
  }
}

// ================================================================ Detail

function openMeal(id) {
  const m = findMeal(id);
  if (!m) return;
  const r = mealEval(m);
  const lv = level(r.score);
  const photos = photosOf(m.id);
  openSheet(esc(m.title), `
    ${photos.length ? `<div class="hi-photos">${photos.map((p) => `
      <button class="hi-photo" data-action="h-photo" data-doc="${p.id}" data-hthumb="${p.id}" aria-label="Foto groß zeigen">${icon('camera')}</button>`).join('')}</div>` : ''}
    ${lv ? `
      <div class="hi-verdict hi-t-${lv.tone} hi-compact">
        <div class="hi-v-head"><span class="hi-v-badge">${esc(lv.label)}</span>
          <span class="hi-v-content">Histamin: <strong>${esc(CONTENT[r.content])}</strong></span></div>
        ${r.triggers.length ? `<p class="hi-v-why">Vor allem wegen: ${r.triggers.slice(0, 4).map((f) => esc(f.name)).join(', ')}</p>` : ''}
      </div>` : ''}
    ${factsHtml([
      ['Wann', `${dayTitle(dayOf(m.eaten_at))}, ${timeOf(m.eaten_at)}`],
      m.meal_type && ['Mahlzeit', MEAL_TYPES[m.meal_type]],
      m.person && ['Für', m.person],
      m.ingredients && ['Zutaten', m.ingredients],
      m.leftover && ['Zubereitung', 'aufgewärmt / vom Vortag'],
      m.symptoms && ['Beschwerden', m.symptoms],
      m.notes && ['Notiz', m.notes],
    ].filter(Boolean))}
    <div class="section-title" style="margin-top:4px">Reaktion</div>
    <div class="segmented hi-react-seg" role="radiogroup" aria-label="Reaktion">
      ${REACTIONS.map((x) => `<button role="radio" aria-checked="${(m.reaction ?? null) === x.v}" data-action="h-react" data-id="${m.id}" data-v="${x.v ?? ''}">${esc(x.v == null ? 'Offen' : x.label)}</button>`).join('')}
    </div>`, `
    <button class="btn btn-danger" data-action="h-delete" data-id="${m.id}">Löschen</button>
    <button class="btn" data-action="h-edit" data-id="${m.id}">Bearbeiten</button>`);
  loadThumbs(sheet);
}

async function openPhoto(docId) {
  const doc = state.documents.find((d) => d.id === docId);
  if (!doc) return;
  try {
    const url = URL.createObjectURL(await db.getDocBlob(doc));
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) { toast(errText(e)); }
}

// ================================================================ Formular

let pending = [];

function openForm(id, prefill = {}) {
  const m = { ...(findMeal(id) || {}), ...prefill };
  pending = [];
  const person = m.person || localStorage.getItem(PERSON_KEY) || 'Fabienne';
  const type = m.meal_type || guessType();
  const reaction = id ? (m.reaction ?? null) : null;
  const photos = id ? photosOf(id) : [];

  openSheet(id ? 'Mahlzeit bearbeiten' : 'Mahlzeit eintragen', `
    <form id="meal-form" autocomplete="off">
      <label class="field"><span>Was gab es?</span>
        <input class="input" name="title" required value="${esc(m.title)}" placeholder="z. B. Khao Man Gai ohne Soße"></label>
      <div id="hi-live" class="hi-live"></div>
      <label class="field"><span>Zutaten oder Details (optional)</span>
        <textarea class="input" name="ingredients" rows="2" placeholder="z. B. Reis, Hähnchen, Gurke, etwas Ingwer">${esc(m.ingredients)}</textarea>
        <small>Verbessert die Bewertung, wenn das Gericht nicht in der Liste ist.</small></label>
      <label class="hi-toggle"><input type="checkbox" name="leftover" ${m.leftover ? 'checked' : ''}><span>Aufgewärmt oder vom Vortag</span></label>

      <div>
        <label class="field"><span>Wann</span>
          <input class="input" type="datetime-local" name="eaten_at" required value="${esc(m.eaten_at ? localInput(new Date(m.eaten_at)) : localInput())}"></label>
        <label class="field"><span>Für</span>
          <input class="input" name="person" list="hi-people" value="${esc(person)}">
          <datalist id="hi-people">${people().map((p) => `<option value="${esc(p)}">`).join('')}</datalist></label>
      </div>

      <div class="field"><span>Mahlzeit</span></div>
      <div class="seg hi-seg">${Object.entries(MEAL_TYPES).map(([k, v]) => `
        <input type="radio" name="meal_type" id="mt-${k}" value="${k}" ${type === k ? 'checked' : ''}><label for="mt-${k}">${esc(v)}</label>`).join('')}
      </div>

      <div class="field"><span>Reaktion</span></div>
      <div class="seg hi-seg">${REACTIONS.map((x, i) => `
        <input type="radio" name="reaction" id="re-${i}" value="${x.v ?? ''}" ${reaction === x.v ? 'checked' : ''}><label for="re-${i}">${esc(x.label)}</label>`).join('')}
      </div>
      <label class="field"><span>Beschwerden (optional)</span>
        <input class="input" name="symptoms" value="${esc(m.symptoms)}" placeholder="z. B. Kopfweh, rote Haut, Bauch, nach 30 Min."></label>

      <div class="field"><span>Foto (optional)</span>
        ${photos.length ? `<div class="hi-photos">${photos.map((p) => `
          <span class="hi-photo" data-hthumb="${p.id}">${icon('camera')}
            <button type="button" class="doc-del" data-action="h-del-photo" data-doc="${p.id}" data-id="${id}" aria-label="Foto löschen">${icon('close')}</button></span>`).join('')}</div>` : ''}
        <label class="btn btn-ghost hi-upload">${icon('camera')}<span>Foto aufnehmen oder wählen</span>
          <input type="file" accept="image/*" multiple hidden data-hphoto></label>
        <div class="pending-files" id="hi-pending"></div>
      </div>

      <label class="field"><span>Notiz (optional)</span>
        <textarea class="input" name="notes" rows="2">${esc(m.notes)}</textarea></label>
    </form>`, `
    <button class="btn btn-ghost" data-close>Abbrechen</button>
    <button class="btn" form="meal-form" type="submit">Speichern</button>`);

  const form = $('#meal-form');
  const live = () => {
    const r = evaluate(`${form.title.value}, ${form.ingredients.value}`, { leftover: form.leftover.checked });
    $('#hi-live').innerHTML = r.score == null ? ''
      : `${dot(r.score)}<span><strong>${esc(level(r.score).label)}</strong>${r.triggers.length ? ` · wegen ${esc(r.triggers.slice(0, 3).map((f) => f.name).join(', '))}` : ''}</span>`;
  };
  form.addEventListener('input', live);
  form.addEventListener('change', live);
  live();
  loadThumbs(sheet);
  form.addEventListener('submit', (e) => { e.preventDefault(); submitForm(form, id); });
}

function guessType() {
  const h = new Date().getHours();
  if (h < 11) return 'breakfast';
  if (h < 15) return 'lunch';
  if (h >= 17 && h < 22) return 'dinner';
  return 'snack';
}

async function submitForm(form, id) {
  if (!canWrite()) return;
  const f = new FormData(form);
  const reactionRaw = f.get('reaction');
  const title = String(f.get('title') || '').trim();
  const ingredients = String(f.get('ingredients') || '').trim();
  const leftover = !!f.get('leftover');
  const person = String(f.get('person') || '').trim();
  const row = {
    ...(id ? { id } : {}),
    title,
    ingredients: ingredients || null,
    leftover,
    eaten_at: new Date(String(f.get('eaten_at'))).toISOString(),
    person: person || null,
    meal_type: f.get('meal_type') || null,
    reaction: reactionRaw === '' || reactionRaw == null ? null : Number(reactionRaw),
    symptoms: String(f.get('symptoms') || '').trim() || null,
    notes: String(f.get('notes') || '').trim() || null,
    score: evaluate(`${title}, ${ingredients}`, { leftover }).score,
    updated_at: new Date().toISOString(),
  };
  if (person) localStorage.setItem(PERSON_KEY, person);
  await withBusy(async () => {
    const saved = await db.save('meals', row);
    const files = pending;
    pending = [];
    let failed = 0;
    for (const file of files) {
      try { await db.uploadDocument(await shrink(file), { meal_id: saved.id }); } catch (e) { failed++; console.warn(e); }
    }
    closeSheet();
    if (failed) toast(`Gespeichert, ${failed === 1 ? 'ein Foto' : `${failed} Fotos`} ging nicht hoch`);
    else toast(id ? 'Gespeichert' : 'Mahlzeit eingetragen');
    go('#/histamin/log');
    rerender();
  });
}

/** Fotos verkleinern, damit sie schnell hochgehen und offline wenig Platz brauchen */
async function shrink(file, max = 1600) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 900000) { bmp.close?.(); return file; }
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.82));
    if (!blob) return file;
    return new File([blob], `${(file.name || 'foto').replace(/\.[^.]+$/, '')}.jpg`, { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

// ================================================================ Ereignisse

function handleAction(action, el) {
  const { id } = el.dataset;
  switch (action) {
    case 'h-pick':
      check.q = el.dataset.name;
      check.done = true;
      if (!/^#\/histamin(\/check)?$/.test(location.hash)) { go('#/histamin/check'); return true; }
      renderCheck();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return true;
    case 'h-clear':
      check.q = '';
      check.done = false;
      renderCheck();
      $('#hi-q')?.focus();
      return true;
    case 'h-log-check':
      openForm(null, { title: check.q, leftover: check.leftover });
      return true;
    case 'h-new': openForm(); return true;
    case 'h-open': openMeal(id); return true;
    case 'h-edit': openForm(id); return true;
    case 'h-photo': openPhoto(el.dataset.doc); return true;
    case 'h-react': {
      if (!canWrite()) return true;
      const v = el.dataset.v === '' ? null : Number(el.dataset.v);
      db.save('meals', { id, reaction: v, updated_at: new Date().toISOString() })
        .then(() => { openMeal(id); rerender(); toast(v == null ? 'Reaktion offen' : `Reaktion: ${reactionLabel(v)}`); })
        .catch((e) => toast(errText(e)));
      return true;
    }
    case 'h-delete':
      if (!canWrite() || !confirm('Mahlzeit und Fotos löschen?')) return true;
      db.remove('meals', id).then(() => { closeSheet(); rerender(); toast('Gelöscht'); })
        .catch((e) => toast(errText(e)));
      return true;
    case 'h-del-photo': {
      if (!canWrite() || !confirm('Foto löschen?')) return true;
      const doc = state.documents.find((d) => d.id === el.dataset.doc);
      if (!doc) return true;
      db.deleteDocument(doc).then(() => { el.closest('.hi-photo')?.remove(); rerender(); toast('Foto gelöscht'); })
        .catch((e) => toast(errText(e)));
      return true;
    }
    default: return false;
  }
}

function handleChange(e) {
  const input = e.target.closest?.('[data-hphoto]');
  if (!input) return false;
  pending.push(...input.files);
  input.value = '';
  const box = $('#hi-pending');
  if (box) box.innerHTML = pending.map((f) => `<span>${icon('camera')} ${esc(f.name || 'Foto')}</span>`).join('');
  return true;
}

// ================================================================ Startseite

function card() {
  const list = meals();
  const today = todayLocal();
  const todays = list.filter((m) => dayOf(m.eaten_at) === today);
  const lines = [];
  if (todays.length) {
    const worst = Math.max(...todays.map((m) => mealEval(m).score ?? 0));
    lines.push(`<li>${icon('food')}<span><strong>Heute ${todays.length} ${todays.length === 1 ? 'Mahlzeit' : 'Mahlzeiten'}</strong>Schlechteste: ${esc(level(worst).label)}</span></li>`);
  }
  const lastReact = list.find((m) => m.reaction >= 1);
  if (lastReact) {
    lines.push(`<li>${icon('clock')}<span><strong>Letzte Reaktion: ${esc(reactionLabel(lastReact.reaction))}</strong>${esc(dayTitle(dayOf(lastReact.eaten_at)))} nach ${esc(lastReact.title)}</span></li>`);
  }
  if (!lines.length) return '<p class="tile-empty">Lebensmittel prüfen und Mahlzeiten festhalten.</p>';
  return `<ul class="tile-list">${lines.join('')}</ul>`;
}

// ================================================================ Vorschau

db.registerDemo(() => {
  const at = (daysAgo, h, min = 0) => { const d = new Date(); d.setDate(d.getDate() - daysAgo); d.setHours(h, min, 0, 0); return d.toISOString(); };
  const rows = [
    { id: 'd-m1', title: 'Jok mit Ingwer', meal_type: 'breakfast', eaten_at: at(0, 8, 30), person: 'Fabienne', reaction: 0 },
    { id: 'd-m2', title: 'Khao Man Gai ohne Soße', meal_type: 'lunch', eaten_at: at(0, 13, 10), person: 'Fabienne', reaction: null },
    { id: 'd-m3', title: 'Pad Thai', ingredients: 'mit Garnelen', meal_type: 'dinner', eaten_at: at(1, 19, 40), person: 'Fabienne', reaction: 2, symptoms: 'Rote Flecken am Hals, Kopfweh nach ca. 40 Min.' },
    { id: 'd-m4', title: 'Mango Sticky Rice', meal_type: 'snack', eaten_at: at(1, 16, 0), person: 'Fabienne', reaction: 0 },
    { id: 'd-m5', title: 'Nasi Goreng', meal_type: 'lunch', eaten_at: at(2, 12, 30), person: 'Fabienne', reaction: 3, symptoms: 'Bauchkrämpfe, Herzklopfen' },
  ];
  return { meals: rows.map((r) => ({ leftover: false, created_at: r.eaten_at, ...r, score: evaluate(`${r.title}, ${r.ingredients || ''}`).score })) };
});

// ================================================================ Modul

export default {
  id: 'histamin',
  name: 'Histamin',
  description: 'Essen prüfen und Mahlzeiten festhalten.',
  icon: 'leaf',
  pageTitle: (sub) => (sub === 'log' ? 'Tagebuch' : 'Histamin prüfen'),
  tabs: [
    { id: 'check', label: 'Prüfen', icon: 'search' },
    { id: 'log', label: 'Tagebuch', icon: 'food' },
  ],
  render(sub) {
    $('#add-btn').setAttribute('aria-label', 'Mahlzeit eintragen');
    if (sub === 'log') renderLog();
    else renderCheck();
  },
  onAdd(sub) {
    if (sub !== 'log' && check.done) openForm(null, { title: check.q, leftover: check.leftover });
    else openForm();
  },
  isBusy: () => document.activeElement?.id === 'hi-q',
  handleAction,
  handleChange,
  card,
};
