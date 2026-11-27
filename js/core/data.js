// Datenschicht für alle Module: Supabase online, lokaler Cache offline.
// Module melden ihre Tabellen mit registerTable() an. Dateien (z. B. Tickets)
// werden zusätzlich im Cache Storage des Geräts abgelegt.

import { SUPABASE_URL, SUPABASE_KEY, USER_DOMAIN } from '../config.js';

const DATA_KEY = 'tb-data-v1';
const DOC_CACHE = 'tb-docs-v1';
const BUCKET = 'documents';

export const isDemo = new URLSearchParams(location.search).has('demo')
  || localStorage.getItem('tb-demo') === '1';
export const isConfigured = !SUPABASE_URL.includes('YOUR-PROJECT') && !SUPABASE_KEY.startsWith('YOUR-');

export const sb = (!isDemo && isConfigured && window.supabase)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

const dataKey = () => (isDemo ? DATA_KEY + '-demo' : DATA_KEY);

export const state = {
  documents: [],
  fetchedAt: null,
  cachedDocs: new Set(),
};

// Tabellen, die beim Aktualisieren geladen werden: name -> Sortierspalte
const tables = { documents: 'created_at' };
const demoProviders = [];
let docFallback = null;

/** Ein Modul meldet eine Tabelle an, die geladen und offline gespeichert wird. */
export function registerTable(name, orderBy = 'created_at') {
  tables[name] = orderBy;
  if (!state[name]) state[name] = [];
}

/** Beispieldaten für die Vorschau (?demo). fn() liefert {tabelle: [...]} */
export function registerDemo(fn) { demoProviders.push(fn); }

/** Vorschau-Dateien ohne Datenbank, fn(doc) -> Blob oder null */
export function registerDocFallback(fn) { docFallback = fn; }

// ---------------------------------------------------------------- Cache

export function loadCache() {
  try {
    const raw = localStorage.getItem(dataKey());
    if (raw) Object.assign(state, JSON.parse(raw), { cachedDocs: state.cachedDocs });
    else if (isDemo) {
      for (const fn of demoProviders) Object.assign(state, fn());
      state.fetchedAt = new Date().toISOString();
    }
  } catch { /* leerer Cache */ }
  return !!state.fetchedAt || isDemo;
}

/** Cache nach eigenen Änderungen speichern (z. B. Offline-Einträge eines Moduls) */
export function persist() { saveCache(); }

// Module können sich vor/nach dem Laden einklinken (z. B. Offline-Warteschlange)
const beforeRefresh = [];
const afterRefresh = [];
export function onRefresh({ before, after } = {}) {
  if (before) beforeRefresh.push(before);
  if (after) afterRefresh.push(after);
}

function saveCache() {
  const out = { fetchedAt: state.fetchedAt };
  for (const t of Object.keys(tables)) out[t] = state[t];
  try {
    localStorage.setItem(dataKey(), JSON.stringify(out));
  } catch { /* Speicher voll – ignorieren */ }
}

export function clearLocal() {
  localStorage.removeItem(DATA_KEY);
  if ('caches' in window) caches.delete(DOC_CACHE);
}

// ---------------------------------------------------------------- Auth

export async function getSession() {
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session;
}

export const usernameToEmail = (u) => `${String(u).trim().toLowerCase()}@${USER_DOMAIN}`;
export const emailToUsername = (e) => String(e || '').replace(new RegExp(`@${USER_DOMAIN.replace(/\./g, '\\.')}$`), '');

export async function signIn(username, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email: usernameToEmail(username), password });
  if (error) throw error;
  return data.session;
}

export async function changePassword(password) {
  const { error } = await sb.auth.updateUser({ password });
  if (error) throw error;
}

export async function signOut() {
  if (sb) await sb.auth.signOut();
  clearLocal();
}

/** true/false, oder null wenn offline nicht prüfbar */
export async function checkMembership(email) {
  if (!sb) return true;
  const { data, error } = await sb.from('members').select('email').eq('email', (email || '').toLowerCase());
  if (error) return null;
  return data.length > 0;
}

// ---------------------------------------------------------------- Laden

// Supabase liefert höchstens 1000 Zeilen pro Abfrage, daher seitenweise laden
async function fetchAll(t) {
  const size = 1000;
  const out = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await sb.from(t).select('*').order(tables[t]).order('id').range(from, from + size - 1);
    if (error) throw error;
    out.push(...data);
    if (data.length < size) return out;
  }
}

export async function refresh() {
  if (isDemo) { saveCache(); return; }
  for (const fn of beforeRefresh) { try { await fn(); } catch (e) { console.warn(e); } }
  const names = Object.keys(tables);
  const results = await Promise.all(names.map(fetchAll));
  names.forEach((t, i) => { state[t] = results[i]; });
  for (const fn of afterRefresh) { try { fn(); } catch (e) { console.warn(e); } }
  state.fetchedAt = new Date().toISOString();
  saveCache();
}

// ---------------------------------------------------------------- Schreiben

function demoWrite(table, row) {
  const list = state[table];
  if (row.id) {
    const i = list.findIndex((x) => x.id === row.id);
    if (i >= 0) list[i] = { ...list[i], ...row };
    else list.push(row);
  } else {
    row = { ...row, id: crypto.randomUUID(), created_at: new Date().toISOString() };
    list.push(row);
  }
  saveCache();
  return list.find((x) => x.id === row.id);
}

export async function save(table, row) {
  if (isDemo) return demoWrite(table, row);
  const { id, ...fields } = row;
  const q = id
    ? sb.from(table).update(fields).eq('id', id).select().single()
    : sb.from(table).insert(fields).select().single();
  const { data, error } = await q;
  if (error) throw error;
  const list = state[table];
  const i = list.findIndex((x) => x.id === data.id);
  if (i >= 0) list[i] = data; else list.push(data);
  saveCache();
  return data;
}

export async function remove(table, id) {
  const docs = state.documents.filter((d) => Object.entries(d).some(([k, v]) => k.endsWith('_id') && k !== 'id' && v === id));
  if (!isDemo) {
    if (docs.length) await sb.storage.from(BUCKET).remove(docs.map((d) => d.storage_path));
    const { error } = await sb.from(table).delete().eq('id', id);
    if (error) throw error;
  }
  state[table] = state[table].filter((x) => x.id !== id);
  state.documents = state.documents.filter((d) => !docs.includes(d));
  for (const d of docs) await uncacheDoc(d);
  saveCache();
}

// ---------------------------------------------------------------- Dokumente

const safeName = (n) => n.normalize('NFKD').replace(/[^\w.\-]+/g, '_').slice(-80);

export async function uploadDocument(file, parent) {
  const [key, val] = Object.entries(parent)[0];
  const folder = `${key.replace(/_id$/, '')}/${val}`;
  const path = `${folder}/${crypto.randomUUID()}-${safeName(file.name || 'dokument')}`;
  const row = {
    ...parent,
    storage_path: path,
    file_name: file.name || 'Dokument',
    mime_type: file.type || 'application/octet-stream',
    size_bytes: file.size,
  };
  if (!isDemo) {
    const { error } = await sb.storage.from(BUCKET).upload(path, file, { contentType: row.mime_type });
    if (error) throw error;
  }
  let saved;
  try {
    saved = await save('documents', row);
  } catch (e) {
    if (!isDemo) await sb.storage.from(BUCKET).remove([path]);
    throw e;
  }
  await putDocCache(saved, file);
  return saved;
}

export async function deleteDocument(doc) {
  if (!isDemo) {
    await sb.storage.from(BUCKET).remove([doc.storage_path]);
    const { error } = await sb.from('documents').delete().eq('id', doc.id);
    if (error) throw error;
  }
  state.documents = state.documents.filter((d) => d.id !== doc.id);
  await uncacheDoc(doc);
  saveCache();
}

const docKey = (doc) => new URL(`./__doc/${encodeURIComponent(doc.storage_path)}`, location.href).href;

async function putDocCache(doc, blob) {
  if (!('caches' in window)) return;
  const c = await caches.open(DOC_CACHE);
  await c.put(docKey(doc), new Response(blob, { headers: { 'content-type': doc.mime_type || blob.type } }));
  state.cachedDocs.add(doc.id);
}

async function uncacheDoc(doc) {
  if (!('caches' in window)) return;
  const c = await caches.open(DOC_CACHE);
  await c.delete(docKey(doc));
  state.cachedDocs.delete(doc.id);
}

/** Datei als Blob – aus dem Gerätespeicher oder (online) frisch geladen. */
export async function getDocBlob(doc) {
  if ('caches' in window) {
    const c = await caches.open(DOC_CACHE);
    const hit = await c.match(docKey(doc));
    if (hit) return hit.blob();
  }
  if (isDemo && docFallback) {
    const blob = docFallback(doc);
    if (blob) return blob;
  }
  if (isDemo || !sb) throw new Error('Datei ist auf diesem Gerät nicht gespeichert.');
  const { data, error } = await sb.storage.from(BUCKET).download(doc.storage_path);
  if (error) throw error;
  await putDocCache(doc, data);
  return data;
}

/** Lädt alle noch fehlenden Dokumente aufs Gerät. Gibt die Anzahl neu gespeicherter zurück. */
export async function syncDocuments(onProgress) {
  if (!('caches' in window)) return 0;
  const c = await caches.open(DOC_CACHE);
  const keys = new Set((await c.keys()).map((r) => r.url));
  const wanted = new Set();
  let added = 0;
  for (const doc of state.documents) {
    const k = docKey(doc);
    wanted.add(k);
    if (keys.has(k) || (isDemo && doc.storage_path.startsWith('demo/'))) { state.cachedDocs.add(doc.id); continue; }
    if (isDemo || !sb || !navigator.onLine) continue;
    try {
      const { data, error } = await sb.storage.from(BUCKET).download(doc.storage_path);
      if (error) throw error;
      await putDocCache(doc, data);
      added++;
      onProgress?.();
    } catch (e) {
      console.warn('Dokument nicht geladen', doc.file_name, e);
    }
  }
  // Dateien gelöschter Dokumente entfernen
  for (const k of keys) if (!wanted.has(k)) await c.delete(k);
  return added;
}

export function docsFor(field, id) {
  return state.documents.filter((d) => d[field] === id);
}
