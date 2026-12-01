'use strict';
/* Liftlog: a workout log that keeps everything in localStorage. No build step, no dependencies. */

const KEY = 'liftlog.v1';
const KG_LB = 2.2046226218;
const KM_MI = 1.609344;

// ---------- small helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let uidN = 0;
const uid = () => Date.now().toString(36) + (uidN++).toString(36) + Math.random().toString(36).slice(2, 6);
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => iso(new Date());
const addDays = (s, n) => { const d = parseIso(s); d.setDate(d.getDate() + n); return iso(d); };
const fmtDate = (s, o) => parseIso(s).toLocaleDateString(undefined, o || { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const shortDate = (s) => fmtDate(s, { day: 'numeric', month: 'short' });
const num = (x) => String(Math.round(x * 100) / 100);
const parseNum = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
function dayLabel(s) {
  const t = today();
  if (s === t) return 'Today';
  if (s === addDays(t, -1)) return 'Yesterday';
  if (s === addDays(t, 1)) return 'Tomorrow';
  return fmtDate(s);
}
function fmtTime(sec) {
  sec = Math.round(sec || 0);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

// ---------- icons (24px line icons, drawn for this app) ----------
const ICONS = {
  log: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  progress: '<path d="M4 19.5h16"/><path d="M5 15.5l4.5-4.5 3.5 3 6.5-7"/><path d="M15.5 7h4v4"/>',
  dumbbell: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  settings: '<path d="M4 7h9.5M18.5 7H20M4 17h3.5M12.5 17H20"/><circle cx="16" cy="7" r="2.5"/><circle cx="10" cy="17" r="2.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  left: '<path d="M14.5 6l-6 6 6 6"/>',
  right: '<path d="M9.5 6l6 6-6 6"/>',
  more: '<circle cx="5.5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
  timer: '<circle cx="12" cy="13.5" r="7"/><path d="M12 10v3.5l2.5 1.5M10 3h4M18 6.5l1.2-1.2"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5.5v1a3 3 0 0 0 3 3M16 6h2.5v1a3 3 0 0 1-3 3M12 13v3.5M8.5 20h7M9.5 16.5h5"/>',
  note: '<path d="M5.5 4h9l4 4v12h-13z"/><path d="M14.5 4v4h4M8.5 12.5h7M8.5 16h4.5"/>',
  comment: '<path d="M4.5 5.5h15v10h-8.5l-4.5 3.5v-3.5h-2z"/>',
  flame: '<path d="M12 3.5c.6 3.1 4.8 5.2 4.8 9.9a4.8 4.8 0 0 1-9.6 0c0-2.3 1.2-3.8 2.4-4.8.2 1.7 1 2.7 2 3-.5-2.7-.6-5.4.4-8.1z"/>',
  copy: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/><path d="M15.5 8.5V5.5a1.5 1.5 0 0 0-1.5-1.5H5.5A1.5 1.5 0 0 0 4 5.5V14a1.5 1.5 0 0 0 1.5 1.5h3"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  tag: '<path d="M3.5 12.3V4.5a1 1 0 0 1 1-1h7.8l8.2 8.2a1 1 0 0 1 0 1.4l-7 7a1 1 0 0 1-1.4 0z"/><circle cx="8" cy="8" r="1.4"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 13.5l5-5 5 5M5 4h14"/>',
  check: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.2l2.4 2.4 4.6-5"/>',
  alert: '<path d="M12 4.5l8.5 15h-17z"/><path d="M12 10.5v4M12 17.3v.2"/>',
  sync: '<path d="M19.5 9A8 8 0 0 0 5.2 8.5M4.5 15a8 8 0 0 0 14.3.5"/><path d="M19.5 4.5V9H15M4.5 19.5V15H9"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
};
const icon = (name, size = 20, cls = '') => `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

// ---------- default data ----------
const DEFAULTS = [
  ['Shoulders', '#f59e0b', ['Overhead Press', 'Seated Dumbbell Press', 'Arnold Press', 'Lateral Raise', 'Rear Delt Fly', 'Face Pull']],
  ['Chest', '#ef4444', ['Flat Barbell Bench Press', 'Incline Barbell Bench Press', 'Flat Dumbbell Bench Press', 'Incline Dumbbell Press', 'Cable Crossover', 'Chest Dip', 'Push Up']],
  ['Back', '#3b82f6', ['Deadlift', 'Barbell Row', 'Pull Up', 'Chin Up', 'Lat Pulldown', 'Seated Cable Row', 'One Arm Dumbbell Row']],
  ['Legs', '#22c55e', ['Barbell Squat', 'Front Squat', 'Leg Press', 'Romanian Deadlift', 'Leg Extension', 'Lying Leg Curl', 'Standing Calf Raise', 'Walking Lunge']],
  ['Biceps', '#a855f7', ['Barbell Curl', 'Dumbbell Curl', 'Hammer Curl', 'Preacher Curl', 'Cable Curl']],
  ['Triceps', '#ec4899', ['Close Grip Bench Press', 'Rope Pushdown', 'Skullcrusher', 'Overhead Tricep Extension']],
  ['Abs', '#14b8a6', ['Plank', 'Hanging Leg Raise', 'Cable Crunch', 'Ab Wheel Rollout']],
  ['Cardio', '#f97316', ['Running', 'Cycling', 'Rowing Machine', 'Walking']],
];
const TYPE_OF = { 'Push Up': 'r', 'Pull Up': 'r', 'Chin Up': 'r', 'Hanging Leg Raise': 'r', 'Ab Wheel Rollout': 'r', 'Chest Dip': 'r', Plank: 't', Running: 'dt', Cycling: 'dt', 'Rowing Machine': 'dt', Walking: 'dt' };
const TYPES = { wr: 'Weight and reps', r: 'Reps only', t: 'Time', dt: 'Distance and time' };
const COLORS = ['#f59e0b', '#ef4444', '#3b82f6', '#22c55e', '#a855f7', '#ec4899', '#14b8a6', '#f97316', '#eab308', '#64748b'];

// Category and exercise ids come from their names, so two devices that create "Chest" or import the same
// FitNotes exercise end up with the same record instead of duplicates after syncing.
const slug = (s) => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const now = () => Date.now();
const csvId = (date, i) => `csv:${date}:${i}`;
function seed(u = 1) {
  const categories = [], exercises = [];
  for (const [name, color, list] of DEFAULTS) {
    const cat = { id: `c:${slug(name)}`, name, color, u };
    categories.push(cat);
    for (const ex of list) exercises.push({ id: `x:${slug(ex)}`, name: ex, cat: cat.id, type: TYPE_OF[ex] || 'wr', inc: null, notes: '', u });
  }
  return { version: 2, settings: { unit: 'kg', dist: 'km', rest: 90, autoRest: true }, settingsU: 0, categories, exercises, sets: [], notes: {}, noteU: {}, dead: {} };
}
// Version 1 data (before sync) used random ids; move it onto name-based ids.
function migrate(s) {
  s.notes = s.notes || {}; s.noteU = s.noteU || {}; s.dead = s.dead || {}; s.settingsU = s.settingsU || 0;
  if (s.version >= 2) return s;
  const catId = {}, exId = {}, cats = new Map(), exs = new Map();
  for (const k of s.categories) { const id = `c:${slug(k.name)}`; catId[k.id] = id; if (!cats.has(id)) cats.set(id, { ...k, id, u: 1 }); }
  for (const e of s.exercises) { const id = `x:${slug(e.name)}`; exId[e.id] = id; if (!exs.has(id)) exs.set(id, { ...e, id, cat: catId[e.cat] || e.cat, u: 1 }); }
  s.categories = [...cats.values()];
  s.exercises = [...exs.values()];
  s.sets = s.sets.map((x) => {
    const y = { ...x, ex: exId[x.ex] || x.ex, u: 1 };
    // Imported sets had ts = midnight + row index. Older "copy workout" copies also kept src: 'csv' but have
    // real timestamps; those are the user's own sets, not imports.
    const i = x.ts - parseIso(x.date).getTime();
    if (x.src === 'csv' && i >= 0 && i < 10000) y.id = csvId(x.date, i);
    else delete y.src;
    return y;
  });
  for (const d of Object.keys(s.notes)) s.noteU[d] = 1;
  s.version = 2;
  return s;
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (valid(s)) return migrate(s);
  } catch { /* fall through to a fresh start */ }
  return seed();
}
const valid = (s) => s && Array.isArray(s.categories) && Array.isArray(s.exercises) && Array.isArray(s.sets) && s.settings;
function store() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch { toast('Could not save: storage is full or blocked'); }
}
function save() { store(); scheduleSync(); }
// Delete records so the deletion also reaches other devices.
function kill(ids) {
  const t = now(), gone = new Set(ids);
  for (const id of gone) S.dead[id] = t;
  for (const k of ['categories', 'exercises', 'sets']) S[k] = S[k].filter((r) => !gone.has(r.id));
}
function freeId(base) {
  let id = base, n = 2;
  while (S.categories.some((r) => r.id === id) || S.exercises.some((r) => r.id === id)) id = `${base}-${n++}`;
  return id;
}
// Replace everything (backup import, delete all): tombstone what's here now, then add the new records as newer.
function replaceAll(data) {
  const t = now();
  kill([...S.categories, ...S.exercises, ...S.sets].map((r) => r.id));
  for (const d of Object.keys(S.notes)) S.noteU[d] = t;
  const stamp = (r) => ({ ...r, u: t + 1 });
  S.categories = data.categories.map(stamp);
  S.exercises = data.exercises.map(stamp);
  S.sets = data.sets.map(stamp);
  S.notes = { ...data.notes };
  for (const d of Object.keys(S.notes)) S.noteU[d] = t + 1;
  S.settings = data.settings;
  S.settingsU = t + 1;
}

let S = load();

// ---------- data access ----------
const exById = (id) => S.exercises.find((e) => e.id === id);
const catById = (id) => S.categories.find((c) => c.id === id);
const catColor = (ex) => catById(ex?.cat)?.color || '#888';
const byTime = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.ts - b.ts);
const setsOn = (date) => S.sets.filter((s) => s.date === date).sort(byTime);
const setsFor = (exId) => S.sets.filter((s) => s.ex === exId).sort(byTime);
const sortedExercises = () => [...S.exercises].sort((a, b) => a.name.localeCompare(b.name));

// ---------- units ----------
const U = () => S.settings.unit;
const DU = () => S.settings.dist;
const wOut = (kg) => (U() === 'kg' ? kg : kg * KG_LB);
const wIn = (v) => (U() === 'kg' ? v : v / KG_LB);
const dOut = (km) => (DU() === 'km' ? km : km / KM_MI);
const dIn = (v) => (DU() === 'km' ? v : v * KM_MI);
const fmtW = (kg) => `${num(wOut(kg))} ${U()}`;
const fmtW1 = (kg) => `${Math.round(wOut(kg) * 10) / 10} ${U()}`;
const fmtD = (km) => `${num(dOut(km))} ${DU()}`;
const step = (ex) => (ex.inc != null ? Math.round(wOut(ex.inc) * 100) / 100 : U() === 'kg' ? 2.5 : 5);

function setParts(s, ex) {
  switch (ex.type) {
    case 'wr': return [isAssisted(ex) ? `${fmtW(s.w)} assist` : fmtW(s.w), `${s.r} rep${s.r === 1 ? '' : 's'}`];
    case 'r': return [`${s.r} rep${s.r === 1 ? '' : 's'}`, ''];
    case 't': return [fmtTime(s.t), ''];
    case 'dt': return [s.d ? fmtD(s.d) : '—', s.t ? fmtTime(s.t) : ''];
  }
  return ['', ''];
}
const e1rm = (w, r) => (r <= 1 ? w : w * (1 + r / 30));
// Assisted machines (dips, chin-ups…): the weight is help, so less weight is progress. Detected from the
// name unless set in the exercise editor. Their strength is estimated on bodyweight minus assistance.
const isAssisted = (ex) => ex?.type === 'wr' && (ex.assisted ?? /assist/i.test(ex.name));
const DEFAULT_BW = 75;
const bodyweight = () => S.settings.bw || DEFAULT_BW;
const liftLoad = (s, ex) => (isAssisted(ex) ? Math.max(0, bodyweight() - s.w) : s.w); // weight actually moved
function score(s, ex) {
  switch (ex.type) {
    case 'wr': return e1rm(liftLoad(s, ex), s.r);
    case 'r': return s.r;
    case 't': return s.t;
    case 'dt': return s.d || 0;
  }
  return 0;
}
// A set is a PR when it beats every earlier set of that exercise (est. 1RM for weight × reps).
function prIds(exId) {
  const ex = exById(exId), ids = new Set();
  let best = -Infinity;
  for (const s of setsFor(exId)) {
    const v = score(s, ex);
    if (v > best && v > 0) { ids.add(s.id); best = v; }
  }
  return ids;
}
function exercisesOn(date) {
  const order = [];
  for (const s of setsOn(date)) if (!order.includes(s.ex)) order.push(s.ex);
  return order.map(exById).filter(Boolean);
}
const workoutDates = () => [...new Set(S.sets.map((s) => s.date))].sort();

// ---------- navigation ----------
// stack[0] is the active tab. Pushing a sub-view also pushes browser history so the phone's back gesture works.
let logDate = today();
let stack = [{ v: 'log' }];
const cur = () => stack[stack.length - 1];
function go(v, p = {}) { stack.push({ v, ...p }); history.pushState({ depth: stack.length }, ''); render(); scrollTo(0, 0); }
function back() { if (stack.length > 1) history.back(); }
let ignorePops = 0;
addEventListener('popstate', () => {
  if (ignorePops) { ignorePops--; return; }
  if (stack.length > 1) { stack.pop(); render(); }
});
// Replace the view stack in one go, rewinding browser history to match.
function jumpTo(next) {
  const n = stack.length - next.length;
  stack = next;
  if (n > 0) { ignorePops++; history.go(-n); }
  else for (let i = n; i < 0; i++) history.pushState({}, '');
  render(); scrollTo(0, 0);
}
function tab(v) { stack = [{ v }]; render(); scrollTo(0, 0); }

// ---------- rendering ----------
const app = $('#app');
function render() {
  const c = cur();
  const r = VIEWS[c.v](c);
  const root = stack.length === 1;
  app.innerHTML = `<header class="top">${r.head}</header><main>${r.body}</main>${r.fab || ''}${root ? tabbar(c.v) : ''}`;
  document.body.classList.toggle('no-tabs', !root);
  r.after?.();
  renderTimer();
}
const tabbar = (on) => `<nav class="tabs">${[['log', 'log', 'Log'], ['cal', 'calendar', 'Calendar'], ['progress', 'progress', 'Progress'], ['lib', 'dumbbell', 'Exercises'], ['settings', 'settings', 'Settings']]
  .map(([v, i, l]) => `<button class="${on === v ? 'on' : ''}" data-a="tab" data-v="${v}" ${on === v ? 'aria-current="page"' : ''}>${icon(i, 22)}${l}</button>`).join('')}</nav>`;
const backBtn = `<button class="icon-btn" data-a="back" aria-label="Back">${icon('back', 22)}</button>`;
const iconBtn = (action, name, label, extra = '') => `<button class="icon-btn" data-a="${action}" ${extra} aria-label="${label}" title="${label}">${icon(name, 21)}</button>`;
const catTag = (ex) => { const k = catById(ex?.cat); return k ? `<span class="cat-tag"><span class="dot" style="background:${k.color}"></span>${esc(k.name)}</span>` : ''; };

function setLines(sets, ex, prs, opts = {}) {
  return sets.map((s, i) => {
    const [a, b] = setParts(s, ex);
    const tag = opts.button ? 'button' : 'div';
    const attrs = opts.button ? `data-a="selSet" data-id="${s.id}"` : '';
    return `<${tag} class="set-line ${opts.sel === s.id ? 'sel' : ''}" ${attrs}>
      <span class="n">${i + 1}</span>
      <span class="v"><span class="a">${esc(a)}</span><span class="b">${esc(b)}</span>${s.c ? `<span class="cmt">${icon('comment', 14)}${esc(s.c)}</span>` : ''}</span>
      ${prs.has(s.id) ? `<span class="trophy" title="Personal record" aria-label="Personal record">${icon('trophy', 18)}</span>` : ''}
    </${tag}>`;
  }).join('');
}

const VIEWS = {};

// ----- Log (one day) -----
VIEWS.log = () => {
  const exs = exercisesOn(logDate);
  const note = S.notes[logDate];
  let body;
  if (!exs.length) {
    body = `<div class="empty"><div class="big">${icon('dumbbell', 30)}</div><h3>No workout yet</h3>
      <p class="muted">${esc(fmtDate(logDate))}</p>
      <button class="btn primary" data-a="addEx">${icon('plus', 18)} Start a workout</button><br>
      <button class="btn" data-a="copyPrev">${icon('copy', 18)} Copy a previous workout</button><br>
      <button class="btn" data-a="copyFrom">${icon('calendar', 18)} Copy from a date</button></div>`;
  } else {
    body = exs.map((ex) => {
      const prs = prIds(ex.id);
      return `<button class="ex-card" data-a="openEx" data-id="${ex.id}">
        <div class="head"><span class="name">${esc(ex.name)}</span>${catTag(ex)}</div>${setLines(setsOn(logDate).filter((s) => s.ex === ex.id), ex, prs)}</button>`;
    }).join('');
  }
  if (note) body += `<button class="card note-card ex-card" data-a="note">${icon('note', 18)}<span>${esc(note)}</span></button>`;
  if (logDate === today()) {
    const st = weekStreaks();
    if (st.perWeek.size) {
      const msg = st.current
        ? `<b>${st.current}-week streak</b> · ${st.doneThisWeek ? 'this week done' : 'train this week to keep it'}${st.best > st.current ? ` · best ${st.best}` : ''}`
        : `<b>No streak yet</b> · train this week to start one${st.best ? ` · best ${st.best}` : ''}`;
      body = `<button class="streak-line" data-a="tab" data-v="progress">${icon('flame', 19, 'flame')}<span class="grow">${msg}</span><span class="chev">${icon('right', 18)}</span></button>${body}`;
    }
  }
  return {
    head: `${iconBtn('day', 'left', 'Previous day', 'data-n="-1"')}
      <button class="title" data-a="tab" data-v="cal">${esc(dayLabel(logDate))}<small>${exs.length ? `${exs.length} exercise${exs.length > 1 ? 's' : ''} · ${setsOn(logDate).length} sets` : esc(logDate === today() ? fmtDate(logDate, { weekday: 'long', day: 'numeric', month: 'long' }) : 'Tap for calendar')}</small></button>
      ${iconBtn('day', 'right', 'Next day', 'data-n="1"')}
      ${iconBtn('goToday', 'target', 'Go to today', logDate === today() ? 'disabled' : '')}
      ${iconBtn('dayMenu', 'more', 'Day options')}`,
    body,
    fab: `<button class="fab" data-a="addEx" aria-label="Add exercise">${icon('plus', 26)}</button>`,
  };
};

// ----- Pick an exercise to add to the day -----
const searchBox = (c, placeholder) => `<div class="search-wrap">${icon('search', 18)}<input class="search" id="q" type="search" placeholder="${esc(placeholder)}" value="${esc(c.q)}" autocomplete="off"></div>`;
VIEWS.pick = (c) => {
  c.q = c.q || '';
  c.cat = c.cat || '';
  return {
    head: `${backBtn}<h1>Add exercise</h1>${iconBtn('newEx', 'plus', 'New exercise')}`,
    body: `${searchBox(c, 'Search exercises')}
      ${catChips(c.cat)}<div id="results">${exList(c.q, c.cat, 'pickEx')}</div>`,
    after: () => bindSearch(c, 'pickEx'),
  };
};
function catChips(on) {
  return `<div class="chip-row"><button class="chip ${on ? '' : 'on'}" data-a="chip" data-id="">All</button>${S.categories
    .map((k) => `<button class="chip ${on === k.id ? 'on' : ''}" data-a="chip" data-id="${k.id}">${esc(k.name)}</button>`).join('')}</div>`;
}
function exList(q, cat, action) {
  q = q.trim().toLowerCase();
  const counts = {};
  for (const s of S.sets) counts[s.ex] = (counts[s.ex] || 0) + 1;
  const groups = S.categories.filter((k) => !cat || k.id === cat).map((k) => {
    const items = sortedExercises().filter((e) => e.cat === k.id && (!q || e.name.toLowerCase().includes(q)));
    if (!items.length) return '';
    return `<h2 class="sec"><span class="dot" style="background:${k.color}"></span> ${esc(k.name)}</h2><div class="list">${items.map((e) =>
      `<button class="item" data-a="${action}" data-id="${e.id}"><span class="grow">${esc(e.name)}<div class="sub">${TYPES[e.type]}${isAssisted(e) ? ' · assisted' : ''}${counts[e.id] ? ` · ${counts[e.id]} sets` : ''}</div></span><span class="chev">${icon('right', 18)}</span></button>`).join('')}</div>`;
  }).join('');
  return groups || `<div class="empty"><div class="big">${icon('search', 28)}</div><h3>No matches</h3><p class="muted">Nothing called “${esc(q)}” yet.</p><button class="btn primary" data-a="newEx" data-name="${esc(q)}">${icon('plus', 18)} Create “${esc(q)}”</button></div>`;
}
function bindSearch(c, action) {
  const q = $('#q');
  q.addEventListener('input', () => { c.q = q.value; $('#results').innerHTML = exList(c.q, c.cat, action); });
}

// ----- Exercise: track / history / graph / records -----
VIEWS.ex = (c) => {
  const ex = exById(c.id);
  if (!ex) { stack.pop(); return VIEWS[cur().v](cur()); }
  c.tab = c.tab || 'track';
  const tabs = [['track', 'Track'], ['hist', 'History'], ['graph', 'Graph'], ['rec', 'Records']];
  const body = `<div class="seg">${tabs.map(([k, l]) => `<button class="${c.tab === k ? 'on' : ''}" data-a="exTab" data-t="${k}">${l}</button>`).join('')}</div>`
    + ({ track: trackTab, hist: histTab, graph: graphTab, rec: recTab })[c.tab](c, ex);
  return {
    head: `${backBtn}<h1>${esc(ex.name)}</h1>
      ${iconBtn('startRest', 'timer', 'Start rest timer')}
      ${iconBtn('editEx', 'edit', 'Edit exercise', `data-id="${ex.id}"`)}`,
    body,
    after: () => c.tab === 'track' && bindTrack(c, ex),
  };
};

function formFromSet(s, ex) {
  if (!s) return { w: '', r: '', d: '', m: '', sec: '', c: '' };
  return {
    w: ex.type === 'wr' ? num(wOut(s.w)) : '',
    r: s.r != null ? String(s.r) : '',
    d: s.d ? num(dOut(s.d)) : '',
    m: s.t ? String(Math.floor(s.t / 60)) : '',
    sec: s.t ? String(Math.round(s.t % 60)) : '',
    c: '',
  };
}
function trackTab(c, ex) {
  const day = setsOn(c.date).filter((s) => s.ex === ex.id);
  if (!c.form) {
    // Start from the last set today, or from the last time this exercise was done.
    const prev = day[day.length - 1] || setsFor(ex.id).filter((s) => s.date < c.date).pop();
    c.form = formFromSet(prev, ex);
  }
  const f = c.form, editing = !!c.sel;
  const stepper = (key, label, unit) => `<div class="field num-field"><label for="f-${key}">${label}${unit ? ` (${unit})` : ''}</label>
    <div class="stepper"><button data-a="step" data-k="${key}" data-d="-1" aria-label="Decrease ${label.toLowerCase()}">${icon('minus', 22)}</button>
    <input id="f-${key}" inputmode="decimal" value="${esc(f[key])}" placeholder="0" autocomplete="off" aria-label="${label}">
    <button data-a="step" data-k="${key}" data-d="1" aria-label="Increase ${label.toLowerCase()}">${icon('plus', 22)}</button></div></div>`;
  const time = `<div class="field num-field"><label for="f-m">Time (min : sec)</label><div class="time-in">
    <input id="f-m" inputmode="numeric" value="${esc(f.m)}" placeholder="min" aria-label="Minutes"><b>:</b>
    <input id="f-sec" inputmode="numeric" value="${esc(f.sec)}" placeholder="sec"></div></div>`;
  let fields = '';
  if (ex.type === 'wr') fields = stepper('w', isAssisted(ex) ? 'Assistance' : 'Weight', U()) + stepper('r', 'Reps');
  if (ex.type === 'r') fields = stepper('r', 'Reps');
  if (ex.type === 't') fields = time;
  if (ex.type === 'dt') fields = stepper('d', 'Distance', DU()) + time;
  fields += `<div class="field"><label>Comment (optional)</label><input id="f-c" value="${esc(f.c)}" placeholder="e.g. paused reps, felt easy" autocomplete="off"></div>`;
  const buttons = editing
    ? `<button class="btn primary" data-a="saveSet">Update</button><button class="btn danger" data-a="delSet">Delete</button><button class="btn" data-a="cancelSel">Cancel</button>`
    : `<button class="btn primary" data-a="saveSet">Save</button><button class="btn" data-a="clearForm">Clear</button>`;
  const prs = prIds(ex.id);
  return `${c.date !== today() ? `<div class="banner">${icon('calendar', 17)}Logging for ${esc(fmtDate(c.date))}</div>` : ''}
    <div class="track-form">${fields}<div class="btn-row">${buttons}</div></div>
    <h2 class="sec">${c.date === today() ? 'Today' : esc(shortDate(c.date))}${day.length ? ` · ${day.length} set${day.length > 1 ? 's' : ''}` : ''}</h2>
    ${day.length ? `<div class="sets">${setLines(day, ex, prs, { button: true, sel: c.sel })}</div>
      <p class="hint">Tap a set to edit or delete it.</p>`
      : `<p class="muted small" style="margin:0 2px">No sets yet.</p>`}
    ${ex.notes ? `<div class="card note-card" style="margin-top:16px">${icon('note', 18)}<span>${esc(ex.notes)}</span></div>` : ''}`;
}
function bindTrack(c) {
  for (const k of ['w', 'r', 'd', 'm', 'sec', 'c']) {
    const el = $(`#f-${k}`);
    if (el) el.addEventListener('input', () => { c.form[k] = el.value; });
  }
}

function histTab(c, ex) {
  const all = setsFor(ex.id);
  if (!all.length) return `<div class="empty"><div class="big">${icon('clock', 28)}</div><h3>No history yet</h3><p class="muted">Sets you log for this exercise show up here.</p></div>`;
  const prs = prIds(ex.id);
  const days = [...new Set(all.map((s) => s.date))].reverse();
  return days.map((d) => {
    const ds = all.filter((s) => s.date === d);
    const vol = ex.type === 'wr' && !isAssisted(ex) ? ds.reduce((a, s) => a + s.w * s.r, 0) : 0;
    return `<div class="hist-day"><div class="head"><button data-a="gotoDay" data-d="${d}"><b>${esc(fmtDate(d))}</b>${icon('right', 15)}</button>
      <span>${ds.length} set${ds.length > 1 ? 's' : ''}${vol ? ` · ${fmtW(vol)}` : ''}</span></div>
      <div class="card">${setLines(ds, ex, prs)}</div></div>`;
  }).join('');
}

// Per-day metrics for the graph, by exercise type.
function metrics(ex) {
  const sum = (f) => (ss) => ss.reduce((a, s) => a + f(s), 0);
  const max = (f) => (ss) => Math.max(...ss.map(f));
  const W = (v) => fmtW(v), R = (v) => `${num(v)} reps`, T = (v) => fmtTime(v), D = (v) => fmtD(v);
  const conv = { W: wOut, D: dOut };
  const m = {
    wr: isAssisted(ex) ? [['assist', 'Assistance (least)', (ss) => Math.min(...ss.map((s) => s.w)), W, 'W'],
      ['e1rm', 'Est. 1RM (bodyweight − assist)', max((s) => e1rm(liftLoad(s, ex), s.r)), fmtW1, 'W'],
      ['maxr', 'Max reps', max((s) => s.r), R], ['reps', 'Total reps', sum((s) => s.r), R]]
      : [['e1rm', 'Est. 1 rep max', max((s) => e1rm(s.w, s.r)), fmtW1, 'W'], ['maxw', 'Max weight', max((s) => s.w), W, 'W'],
      ['vol', 'Volume', sum((s) => s.w * s.r), W, 'W'], ['reps', 'Total reps', sum((s) => s.r), R], ['maxr', 'Max reps', max((s) => s.r), R]],
    r: [['maxr', 'Max reps', max((s) => s.r), R], ['reps', 'Total reps', sum((s) => s.r), R]],
    t: [['maxt', 'Longest', max((s) => s.t), T], ['tot', 'Total time', sum((s) => s.t), T]],
    dt: [['dist', 'Distance', sum((s) => s.d || 0), D, 'D'], ['time', 'Time', sum((s) => s.t || 0), T],
      ['pace', `Pace (min/${DU()})`, (ss) => { const d = ss.reduce((a, s) => a + (s.d || 0), 0), t = ss.reduce((a, s) => a + (s.t || 0), 0); return d && t ? t / dOut(d) : NaN; }, T]],
  }[ex.type];
  return m.map(([key, label, agg, fmt, u]) => ({ key, label, agg, fmt, toAxis: u ? conv[u] : (v) => v }));
}
const RANGES = { '1m': 31, '3m': 92, '6m': 183, '1y': 366, all: Infinity };
const RANGE_WORDS = { '1m': 'month', '3m': '3 months', '6m': '6 months', '1y': 'year', all: '' };
const rangeChips = (on, action) => `<div class="chip-row">${Object.keys(RANGES).map((r) =>
  `<button class="chip ${on === r ? 'on' : ''}" data-a="${action}" data-r="${r}">${r === 'all' ? 'All' : r.toUpperCase()}</button>`).join('')}</div>`;
const lowerIsBetter = (m) => m.key === 'pace' || m.key === 'assist';
// One point per day the exercise was done, for metric m, on or after `from`.
function exPoints(ex, m, from = '') {
  const all = setsFor(ex.id).filter((s) => s.date >= from);
  return [...new Set(all.map((s) => s.date))].map((d) => ({ date: d, v: m.agg(all.filter((s) => s.date === d)) })).filter((p) => Number.isFinite(p.v));
}
// "+7.5 kg (+12%)" from the first to the last point.
function changeText(pts, m) {
  if (pts.length < 2) return '';
  const a = pts[0].v, b = pts[pts.length - 1].v, d = b - a;
  const better = lowerIsBetter(m) ? d < 0 : d > 0;
  const arrow = d === 0 ? '→' : better ? '↑' : '↓';
  const abs = m.fmt === fmtTime || /^(maxt|tot|time|pace)$/.test(m.key) ? fmtTime(Math.abs(d)) : m.fmt(Math.abs(d));
  const pct = a ? ` (${d >= 0 ? '+' : '−'}${Math.abs(Math.round((d / a) * 100))}%)` : '';
  if (d === 0) return `${arrow} no change`;
  if (m.key === 'assist') return `${arrow} ${abs} ${d < 0 ? 'less' : 'more'} help`;
  if (m.key === 'pace') return `${arrow} ${abs} ${d < 0 ? 'faster' : 'slower'}`;
  return `${arrow} ${d > 0 ? '+' : '−'}${abs}${pct}`;
}
function graphTab(c, ex) {
  const ms = metrics(ex);
  const m = ms.find((x) => x.key === c.metric) || ms[0];
  c.range = c.range || '3m';
  const days = RANGES[c.range];
  const pts = exPoints(ex, m, days === Infinity ? '' : addDays(today(), -days));
  return `<div class="chip-row">${ms.map((x) => `<button class="chip ${x === m ? 'on' : ''}" data-a="metric" data-k="${x.key}">${esc(x.label)}</button>`).join('')}</div>
    ${rangeChips(c.range, 'range')}${lineChart(pts, m)}`;
}

// ---------- charts ----------
// Each chart registers its point positions and tooltip text; one pointer handler gives every chart
// a hover (mouse) / tap (touch) tooltip, with a crosshair on line charts.
const CHARTS = {};
let chartSeq = 0;
const CW = 340;
const isTimeMetric = (m) => m.fmt === fmtTime || /^(maxt|tot|time|pace)$/.test(m.key);
function axisLabel(v, span, time) { return time ? fmtTime(v) : v >= 10000 ? `${Math.round(v / 1000)}k` : String(span >= 6 ? Math.round(v) : Math.round(v * 10) / 10); }

function lineChart(pts, m, o = {}) {
  if (pts.length < 2) return `<div class="card center muted">${pts.length ? 'Log this exercise on at least two days in this range to see a graph.' : 'No data in this range.'}</div>`;
  const id = `ch${++chartSeq}`, H = o.h || 210, P = { l: 44, r: 14, t: 16, b: 26 };
  const xs = pts.map((p) => parseIso(p.date).getTime()), ys = pts.map((p) => m.toAxis(p.v));
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (x0 === x1) x1 = x0 + 1;
  const padY = (y1 - y0) * 0.12 || Math.max(1, y1 * 0.1);
  y0 = Math.max(0, y0 - padY); y1 += padY;
  const sx = (x) => P.l + ((x - x0) / (x1 - x0)) * (CW - P.l - P.r);
  const sy = (y) => H - P.b - ((y - y0) / (y1 - y0)) * (H - P.t - P.b);
  let grid = '';
  for (let i = 0; i <= 3; i++) {
    const v = y0 + ((y1 - y0) * i) / 3, y = sy(v).toFixed(1);
    grid += `<line class="grid" x1="${P.l}" x2="${CW - P.r}" y1="${y}" y2="${y}"/><text x="${P.l - 6}" y="${+y + 3}" text-anchor="end">${axisLabel(v, y1 - y0, isTimeMetric(m))}</text>`;
  }
  const px = xs.map(sx), py = ys.map(sy);
  const line = px.map((x, i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${py[i].toFixed(1)}`).join(' ');
  const area = `${line} L${px[px.length - 1].toFixed(1)},${H - P.b} L${px[0].toFixed(1)},${H - P.b} Z`;
  const dots = pts.length <= 30 ? px.map((x, i) => `<circle class="dot-m" cx="${x.toFixed(1)}" cy="${py[i].toFixed(1)}" r="4"/>`).join('') : '';
  CHARTS[id] = { kind: 'line', H, xs: px, ys: py, tips: pts.map((p) => `<b>${esc(m.fmt(p.v))}</b><span>${esc(fmtDate(p.date))}</span>`) };
  const best = pts.reduce((b, p) => (lowerIsBetter(m) ? (p.v < b.v ? p : b) : p.v > b.v ? p : b), pts[0]);
  const foot = o.foot ?? `<div class="chart-info"><span><span class="muted small">Best </span><b>${esc(m.fmt(best.v))}</b> <span class="muted small">${esc(shortDate(best.date))}</span></span>
    <span><span class="muted small">Change </span><b>${esc(changeText(pts, m))}</b></span></div>`;
  return `<div class="chart"><svg data-chart="${id}" viewBox="0 0 ${CW} ${H}" role="img" aria-label="${esc(m.label)} over time">
    <defs><linearGradient id="g${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c6f135" stop-opacity=".22"/><stop offset="1" stop-color="#c6f135" stop-opacity="0"/></linearGradient></defs>
    ${grid}<path d="${area}" fill="url(#g${id})"/><path class="line" d="${line}"/>${dots}
    <line class="xhair" y1="${P.t}" y2="${H - P.b}" style="display:none"/><circle class="hl" r="5" style="display:none"/>
    <text x="${P.l}" y="${H - 8}">${esc(shortDate(pts[0].date))}</text><text x="${CW - P.r}" y="${H - 8}" text-anchor="end">${esc(shortDate(pts[pts.length - 1].date))}</text>
    </svg><div class="tip" hidden></div>${foot}</div>`;
}

// bins: [{ label, v, tip }]. Bars grow from the baseline with 4px rounded tops and a 2px gap between them.
function barChart(bins, o = {}) {
  const id = `ch${++chartSeq}`, H = o.h || 180, P = { l: 40, r: 8, t: 14, b: 24 };
  // Round tick steps (1, 2, 5 × 10ⁿ), so counts get whole-number gridlines.
  const max = Math.max(...bins.map((b) => b.v), 0) || 1;
  const raw = max / 3, mag = 10 ** Math.floor(Math.log10(raw));
  const tick = Math.max(o.minTick || 0, [1, 2, 5, 10].map((k) => k * mag).find((s) => s >= raw));
  const y1 = tick * Math.ceil(max / tick);
  const step = (CW - P.l - P.r) / bins.length, bw = Math.max(2, step - 2);
  const sy = (v) => H - P.b - (v / y1) * (H - P.t - P.b);
  let grid = '';
  for (let v = 0; v <= y1 + 1e-9; v += tick) {
    const y = sy(v).toFixed(1);
    grid += `<line class="grid" x1="${P.l}" x2="${CW - P.r}" y1="${y}" y2="${y}"/><text x="${P.l - 6}" y="${+y + 3}" text-anchor="end">${axisLabel(v, y1, false)}</text>`;
  }
  const every = o.every || Math.ceil(bins.length / 6);
  let bars = '', labels = '';
  bins.forEach((b, i) => {
    const x = P.l + i * step + (step - bw) / 2, y = sy(b.v), h = H - P.b - y, r = Math.min(4, bw / 2, h);
    if (b.v > 0) bars += `<path class="bar" data-i="${i}" d="M${x.toFixed(1)},${H - P.b} V${(y + r).toFixed(1)} Q${x.toFixed(1)},${y.toFixed(1)} ${(x + r).toFixed(1)},${y.toFixed(1)} H${(x + bw - r).toFixed(1)} Q${(x + bw).toFixed(1)},${y.toFixed(1)} ${(x + bw).toFixed(1)},${(y + r).toFixed(1)} V${H - P.b} Z"/>`;
    if (i % every === 0) labels += `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(b.label)}</text>`;
  });
  // Optional dashed average line, labelled at the right.
  const avgLine = o.avg > 0 ? `<line class="avg" x1="${P.l}" x2="${CW - P.r}" y1="${sy(o.avg).toFixed(1)}" y2="${sy(o.avg).toFixed(1)}"/><text class="avg-t" x="${CW - P.r}" y="${(sy(o.avg) - 4).toFixed(1)}" text-anchor="end">${esc(o.avgLabel || 'avg')}</text>` : '';
  CHARTS[id] = { kind: 'bar', H, xs: bins.map((_, i) => P.l + i * step + step / 2), ys: bins.map((b) => sy(b.v)), tips: bins.map((b) => b.tip) };
  return `<div class="chart"><svg data-chart="${id}" viewBox="0 0 ${CW} ${H}" role="img" aria-label="${esc(o.label || 'Bar chart')}">
    ${grid}<line class="axis" x1="${P.l}" x2="${CW - P.r}" y1="${H - P.b}" y2="${H - P.b}"/>${bars}${labels}${avgLine}</svg><div class="tip" hidden></div>${o.foot || ''}</div>`;
}

function chartPoint(e) {
  const svg = e.target.closest?.('svg[data-chart]');
  const C = svg && CHARTS[svg.dataset.chart];
  if (!C) return;
  const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * CW;
  let i = 0;
  C.xs.forEach((v, k) => { if (Math.abs(v - x) < Math.abs(C.xs[i] - x)) i = k; });
  const tip = svg.parentElement.querySelector('.tip');
  tip.innerHTML = C.tips[i];
  tip.hidden = false;
  // Position relative to the chart card (SVG elements have no offsetTop).
  const box = svg.parentElement.getBoundingClientRect();
  const left = r.left - box.left + (C.xs[i] / CW) * r.width, half = tip.offsetWidth / 2 + 4;
  tip.style.left = `${Math.min(box.width - half, Math.max(half, left))}px`;
  tip.style.top = `${r.top - box.top + (C.ys[i] / C.H) * r.height}px`;
  if (C.kind === 'line') {
    const xh = svg.querySelector('.xhair'), hl = svg.querySelector('.hl');
    xh.setAttribute('x1', C.xs[i]); xh.setAttribute('x2', C.xs[i]); xh.style.display = '';
    hl.setAttribute('cx', C.xs[i]); hl.setAttribute('cy', C.ys[i]); hl.style.display = '';
  } else {
    svg.querySelectorAll('.bar').forEach((b) => b.classList.toggle('on', +b.dataset.i === i));
  }
}
function hideTip(svg) {
  svg.parentElement.querySelector('.tip').hidden = true;
  svg.querySelectorAll('.xhair,.hl').forEach((el) => { el.style.display = 'none'; });
  svg.querySelectorAll('.bar.on').forEach((b) => b.classList.remove('on'));
}
document.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') chartPoint(e); });
document.addEventListener('pointerdown', chartPoint);
document.addEventListener('pointerout', (e) => {
  const svg = e.pointerType === 'mouse' && e.target.closest?.('svg[data-chart]');
  if (svg && !svg.contains(e.relatedTarget)) hideTip(svg);
});
const sparkline = (vals) => {
  if (vals.length < 2) return '';
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  const pts = vals.map((v, i) => `${((i / (vals.length - 1)) * 58 + 1).toFixed(1)},${(19 - ((v - lo) / span) * 18).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 60 20" aria-hidden="true"><polyline points="${pts}"/></svg>`;
};

function recTab(c, ex) {
  const all = setsFor(ex.id);
  if (!all.length) return `<div class="empty"><p class="muted">No records yet. Log some sets first.</p></div>`;
  const days = new Set(all.map((s) => s.date)).size;
  if (isAssisted(ex)) {
    const least = {};
    let top = all[0];
    for (const s of all) {
      if (!least[s.r] || s.w < least[s.r].w) least[s.r] = s;
      if (score(s, ex) > score(top, ex)) top = s;
    }
    const minW = all.reduce((a, s) => (s.w < a.w ? s : a), all[0]);
    const maxR = all.reduce((a, s) => (s.r > a.r ? s : a), all[0]);
    const reps = Object.keys(least).map(Number).sort((a, b) => a - b);
    return `<div class="stat-grid">
      <div class="stat"><b>${fmtW(minW.w)}</b><span>Least assistance · ${esc(shortDate(minW.date))}</span></div>
      <div class="stat"><b>${maxR.r} reps</b><span>Most reps in a set (${fmtW(maxR.w)} assist)</span></div>
      <div class="stat"><b>${fmtW1(score(top, ex))}</b><span>Est. 1RM, bodyweight − assist (${fmtW(top.w)} × ${top.r})</span></div>
      <div class="stat"><b>${days}</b><span>Workouts · ${all.length} sets</span></div></div>
      <div class="card"><table class="rec"><tr><th>Reps</th><th>Least assistance</th><th></th></tr>
      ${reps.map((r) => `<tr><td>${r}</td><td><b>${fmtW(least[r].w)}</b></td><td class="d">${esc(shortDate(least[r].date))}</td></tr>`).join('')}
      </table></div><p class="footnote">Assisted exercise: less weight means you’re lifting more of yourself. Strength estimates use your bodyweight (${fmtW(bodyweight())}${S.settings.bw ? '' : ', the default; set yours in Settings'}).</p>`;
  }
  if (ex.type === 'wr') {
    const best = {};
    let top = all[0], vol = { v: 0 };
    for (const s of all) {
      if (!best[s.r] || s.w > best[s.r].w) best[s.r] = s;
      if (e1rm(s.w, s.r) > e1rm(top.w, top.r)) top = s;
    }
    for (const d of new Set(all.map((s) => s.date))) {
      const v = all.filter((s) => s.date === d).reduce((a, s) => a + s.w * s.r, 0);
      if (v > vol.v) vol = { v, d };
    }
    const reps = Object.keys(best).map(Number).sort((a, b) => a - b);
    return `<div class="stat-grid">
      <div class="stat"><b>${fmtW1(e1rm(top.w, top.r))}</b><span>Est. 1 rep max (${fmtW(top.w)} × ${top.r})</span></div>
      <div class="stat"><b>${fmtW(Math.max(...all.map((s) => s.w)))}</b><span>Heaviest weight</span></div>
      <div class="stat"><b>${fmtW(vol.v)}</b><span>Best day volume · ${esc(shortDate(vol.d))}</span></div>
      <div class="stat"><b>${days}</b><span>Workouts · ${all.length} sets</span></div></div>
      <div class="card"><table class="rec"><tr><th>Reps</th><th>Best weight</th><th>Est. 1RM</th><th></th></tr>
      ${reps.map((r) => { const s = best[r]; return `<tr><td>${r}</td><td><b>${fmtW(s.w)}</b></td><td>${fmtW1(e1rm(s.w, r))}</td><td class="d">${esc(shortDate(s.date))}</td></tr>`; }).join('')}
      </table></div><p class="footnote">Est. 1RM uses the Epley formula: weight × (1 + reps ÷ 30).</p>`;
  }
  const ms = metrics(ex).filter((m) => m.key !== 'pace');
  const perDay = [...new Set(all.map((s) => s.date))].map((d) => all.filter((s) => s.date === d));
  return `<div class="stat-grid">${ms.map((m) => {
    const vals = perDay.map((ss) => m.agg(ss));
    return `<div class="stat"><b>${esc(m.fmt(Math.max(...vals)))}</b><span>Best ${esc(m.label.toLowerCase())} in a day</span></div>`;
  }).join('')}<div class="stat"><b>${days}</b><span>Workouts · ${all.length} sets</span></div></div>`;
}

// ----- Calendar -----
VIEWS.cal = (c) => {
  c.month = c.month || logDate.slice(0, 7);
  const [y, mo] = c.month.split('-').map(Number);
  const first = new Date(y, mo - 1, 1);
  const startOffset = (first.getDay() + 6) % 7; // weeks start on Monday
  const cats = {};
  for (const s of S.sets) {
    const col = catColor(exById(s.ex));
    (cats[s.date] = cats[s.date] || new Set()).add(col);
  }
  let cells = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => `<div class="wd">${d}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(y, mo - 1, 1 - startOffset + i), s = iso(d);
    if (i >= 35 && d.getMonth() !== mo - 1) break;
    const dots = [...(cats[s] || [])].slice(0, 4).map((col) => `<i style="background:${col}"></i>`).join('');
    cells += `<button class="${d.getMonth() !== mo - 1 ? 'out' : ''} ${s === today() ? 'today' : ''} ${s === logDate ? 'sel' : ''} ${cats[s] ? 'has' : ''}" data-a="calDay" data-d="${s}">${d.getDate()}<span class="dots">${dots}</span></button>`;
  }
  const inMonth = workoutDates().filter((d) => d.startsWith(c.month));
  const copying = c.mode === 'copy';
  return {
    head: `${copying ? backBtn : ''}${iconBtn('month', 'left', 'Previous month', 'data-n="-1"')}
      <div class="title">${first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}<small>${inMonth.length} workout${inMonth.length === 1 ? '' : 's'}</small></div>
      ${iconBtn('month', 'right', 'Next month', 'data-n="1"')}
      ${iconBtn('calToday', 'target', 'Go to today')}`,
    body: `${copying ? `<div class="banner">${icon('copy', 17)}Pick a day with a workout to copy it to ${esc(dayLabel(logDate).toLowerCase())}.</div>` : ''}
      <div class="cal"><div class="cal-grid">${cells}</div></div>
      <div class="legend" style="margin:12px 4px 0">${S.categories.map((k) => `<span><span class="dot" style="background:${k.color}"></span>${esc(k.name)}</span>`).join('')}</div>
      ${inMonth.length ? `<h2 class="sec">This month</h2><div class="list">${inMonth.slice().reverse().map((d) => {
        const exs = exercisesOn(d);
        return `<button class="item" data-a="calDay" data-d="${d}"><span class="grow"><b>${esc(fmtDate(d))}</b><div class="sub">${esc(exs.map((e) => e.name).join(', '))}</div></span><span class="chev">${icon('right', 18)}</span></button>`;
      }).join('')}</div>` : ''}`,
  };
};

// ----- Progress -----
const prog = { range: '3m', metric: 'workouts', ex: null, exMetric: null };
const daysBetween = (a, b) => Math.round((parseIso(b) - parseIso(a)) / 864e5);
const weekStart = (d) => addDays(d, -((parseIso(d).getDay() + 6) % 7));
// Volume = weight × reps for weighted sets (assistance isn't weight lifted, so assisted sets don't count).
const volOf = (ss) => ss.reduce((a, s) => a + (s.w != null && s.r && !isAssisted(exById(s.ex)) ? s.w * s.r : 0), 0);
const fmtVol = (kg) => { const v = wOut(kg); return `${v >= 100000 ? `${Math.round(v / 1000)}k` : v >= 10000 ? `${(v / 1000).toFixed(1)}k` : Math.round(v).toLocaleString()} ${U()}`; };
function agoText(d) {
  const n = daysBetween(d, today());
  return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n < 14 ? `${n} days ago` : n < 60 ? `${Math.round(n / 7)} weeks ago` : `${Math.round(n / 30)} months ago`;
}
// Weeks in a row (ending this week, or last week if nothing yet this week) with at least one workout, and the best run.
// The current streak stays alive through this week even before you've trained (thisWeek tells you whether you have).
function weekStreaks() {
  const perWeek = new Map();
  for (const d of workoutDates()) { const w = weekStart(d); perWeek.set(w, (perWeek.get(w) || 0) + 1); }
  const thisWeek = weekStart(today());
  let w = perWeek.has(thisWeek) ? thisWeek : addDays(thisWeek, -7);
  let current = 0;
  while (perWeek.has(w)) { current++; w = addDays(w, -7); }
  let best = 0, run = 0, prev = null, bestEnd = null;
  for (const x of [...perWeek.keys()].sort()) {
    run = prev && addDays(prev, 7) === x ? run + 1 : 1;
    if (run > best) { best = run; bestEnd = x; }
    prev = x;
  }
  return { current, best, bestEnd, perWeek, thisWeek, doneThisWeek: perWeek.get(thisWeek) || 0 };
}
function streakCard() {
  const st = weekStreaks();
  if (!st.perWeek.size) return '';
  const N = 16, cells = [];
  for (let i = N - 1; i >= 0; i--) {
    const w = addDays(st.thisWeek, -7 * i), n = st.perWeek.get(w) || 0;
    const label = `${i === 0 ? 'This week' : i === 1 ? 'Last week' : `Week of ${fmtDate(w, { day: 'numeric', month: 'short' })}`}: ${n ? `${n} workout${n > 1 ? 's' : ''}` : 'no workouts'}`;
    cells.push(`<button class="wk ${n ? 'on' : ''} ${i === 0 ? 'now' : ''}" data-a="weekCell" data-l="${esc(label)}" aria-label="${esc(label)}">${n || ''}</button>`);
  }
  const next = st.current + (st.doneThisWeek ? 0 : 1);
  const status = st.doneThisWeek
    ? `${icon('check', 17)}<span>This week done (${st.doneThisWeek} workout${st.doneThisWeek > 1 ? 's' : ''}). Train next week to make it ${st.current + 1}.</span>`
    : st.current ? `${icon('clock', 17)}<span>Train by Sunday to make it ${next} week${next > 1 ? 's' : ''}.</span>` : `${icon('dumbbell', 17)}<span>Train this week to start a new streak.</span>`;
  const bestNote = st.best > st.current
    ? `Best: <b>${st.best} weeks</b>, ending ${esc(fmtDate(addDays(st.bestEnd, 6), { day: 'numeric', month: 'short', year: 'numeric' }))}`
    : st.best ? '<b>This is your best streak yet.</b>' : '';
  return `<div class="streak-card">
    <div class="streak-top"><span class="flame-box">${icon('flame', 26)}</span>
      <div class="grow"><div class="streak-num">${st.current} week${st.current === 1 ? '' : 's'}</div><div class="muted small">in a row with a workout</div></div>
      <div class="streak-best"><div class="streak-num small-num">${st.best}</div><div class="muted small">best</div></div></div>
    <div class="weeks-strip" role="list">${cells.join('')}</div>
    <div class="weeks-axis"><span>${N} weeks ago</span><span>This week</span></div>
    <p class="small streak-status">${status}</p>${bestNote ? `<p class="muted small streak-status" style="padding-left:25px"><span>${bestNote}</span></p>` : ''}</div>`;
}
// A PR is a day whose best set beats every earlier day for that exercise (the first day doesn't count).
function prEvents() {
  const out = [];
  for (const ex of S.exercises) {
    const days = new Map();
    for (const s of setsFor(ex.id)) { const v = score(s, ex); const b = days.get(s.date); if (v > 0 && (!b || v > b.v)) days.set(s.date, { s, v }); }
    let best = -Infinity;
    for (const [, { s, v }] of days) { if (best > 0 && v > best) out.push({ s, ex, v, prev: best }); best = Math.max(best, v); }
  }
  return out.sort((a, b) => byTime(b.s, a.s));
}
function deltaLine(a, b, fmt, word) {
  if (b == null) return '';
  if (a === b) return `<span class="delta">Same as previous ${word}</span>`;
  const d = a - b, pct = b ? ` (${d > 0 ? '+' : '−'}${Math.abs(Math.round((d / b) * 100))}%)` : '';
  return `<span class="delta ${d > 0 ? 'up' : ''}">${d > 0 ? '↑' : '↓'} ${fmt(Math.abs(d))}${pct} vs previous ${word}</span>`;
}

// Muscle groups: sets per category, and when each was last trained (spots neglected groups).
function muscleGroups(sets, title = 'Muscle groups') {
  const lastEver = {};
  for (const s of S.sets) { const c = exById(s.ex)?.cat; if (c && (!lastEver[c] || s.date > lastEver[c])) lastEver[c] = s.date; }
  const perCat = S.categories.map((k) => ({ k, n: sets.filter((s) => exById(s.ex)?.cat === k.id).length })).filter((x) => x.n || lastEver[x.k.id]).sort((a, b) => b.n - a.n);
  const maxCat = Math.max(1, ...perCat.map((x) => x.n)), total = Math.max(1, sets.length);
  return perCat.length ? `<h2 class="sec">${esc(title)}</h2><div class="card hbars">${perCat.map(({ k, n: c }) => `
    <div class="hbar"><div class="hbar-top"><span>${esc(k.name)}</span><span class="muted small">${c} sets${c ? ` · ${Math.round((c / total) * 100)}%` : ''} · last ${esc(agoText(lastEver[k.id]))}</span></div>
      <div class="hbar-track"><div class="hbar-fill" style="width:${c ? Math.max(2, (c / maxCat) * 100) : 0}%;background:${k.color}"></div></div></div>`).join('')}</div>` : '';
}
function prRow(p) {
  const [a, b] = setParts(p.s, p.ex);
  const gain = isAssisted(p.ex) ? 'new best for the help used' : p.ex.type === 'wr' ? `+${fmtW1(p.v - p.prev)} est. 1RM` : p.ex.type === 't' ? `+${fmtTime(p.v - p.prev)}` : p.ex.type === 'dt' ? `+${fmtD(p.v - p.prev)}` : `+${p.v - p.prev} reps`;
  return `<button class="item" data-a="progOpenEx" data-id="${p.ex.id}"><span class="lead trophy">${icon('trophy', 18)}</span><span class="grow"><b>${esc(p.ex.name)}</b>
    <div class="sub">${esc(a)}${b ? ` × ${esc(b)}` : ''} · ${esc(gain)}</div></span><span class="sub">${esc(shortDate(p.s.date))}</span></button>`;
}
// Accent bars with a label and value, for "share of" breakdowns (one colour, so the label carries identity).
// `total` is the whole amount (not just these rows), so percentages are shares of everything.
function shareBars(rows, fmt, total) {
  const max = Math.max(1e-9, ...rows.map((r) => r.v));
  total = total || rows.reduce((a, r) => a + r.v, 0) || 1;
  return `<div class="card hbars">${rows.map((r) => `<div class="hbar"><div class="hbar-top"><span>${esc(r.label)}</span><span class="muted small">${esc(fmt(r.v))} · ${Math.round((r.v / total) * 100)}%</span></div>
    <div class="hbar-track"><div class="hbar-fill" style="width:${Math.max(2, (r.v / max) * 100)}%;background:var(--accent)"></div></div></div>`).join('')}</div>`;
}

// Everything the Progress page and its stat detail pages share for the selected range.
const countDays = (ss) => new Set(ss.map((s) => s.date)).size;
const n1 = (x) => String(Math.round(x * 10) / 10);
function progCtx() {
  const dates = workoutDates();
  const end = today(), days = RANGES[prog.range];
  const from = days === Infinity ? dates[0] : addDays(end, -days + 1);
  const prevFrom = days === Infinity ? null : addDays(from, -days);
  const sets = S.sets.filter((s) => s.date >= from && s.date <= end);
  const prev = prevFrom ? S.sets.filter((s) => s.date >= prevFrom && s.date < from) : null;
  const allPrs = prEvents();
  // Weekly bins, or monthly ones for long ranges.
  const monthly = daysBetween(from, end) > 26 * 7;
  const bins = [];
  if (monthly) {
    for (let d = new Date(parseIso(from).getFullYear(), parseIso(from).getMonth(), 1); iso(d) <= end; d.setMonth(d.getMonth() + 1)) {
      bins.push({ key: iso(d).slice(0, 7), start: iso(d), label: d.toLocaleDateString(undefined, { month: 'short' }),
        when: d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) });
    }
  } else {
    for (let w = weekStart(from); w <= end; w = addDays(w, 7)) bins.push({ key: w, start: w, label: shortDate(w), when: `Week of ${fmtDate(w, { day: 'numeric', month: 'short' })}` });
  }
  return {
    dates, end, from, prevFrom, sets, prev, monthly, bins, word: RANGE_WORDS[prog.range],
    binOf: (d) => (monthly ? d.slice(0, 7) : weekStart(d)),
    weeksSpan: Math.max(1, (daysBetween(from, end) + 1) / 7),
    prs: allPrs.filter((p) => p.s.date >= from),
    prevPrs: prev ? allPrs.filter((p) => p.s.date >= prevFrom && p.s.date < from) : null,
  };
}
// The six headline stats: value now, value in the previous period, and how to show it.
const STATS = {
  workouts: { label: 'Workouts', get: (ss) => countDays(ss), fmt: (v) => String(v) },
  perweek: { label: 'Workouts per week', get: (ss, x) => countDays(ss) / x.weeksSpan, fmt: n1 },
  sets: { label: 'Sets', get: (ss) => ss.length, fmt: (v) => String(v) },
  volume: { label: 'Volume lifted', get: (ss) => volOf(ss), fmt: (v) => fmtVol(v) },
  spw: { label: 'Sets per workout', get: (ss) => (countDays(ss) ? ss.length / countDays(ss) : 0), fmt: n1 },
  prs: { label: 'Personal records', get: (ss, x, isPrev) => (isPrev ? x.prevPrs.length : x.prs.length), fmt: (v) => String(v) },
};
function statValues(k, x) {
  const st = STATS[k], now = st.get(x.sets, x, false);
  const before = x.prev && (k !== 'spw' || countDays(x.prev)) ? st.get(x.prev, x, true) : null;
  return { st, now, before, delta: deltaLine(now, before, st.fmt, x.word) };
}

VIEWS.progress = () => {
  const head = `<h1 class="title-lg">Progress</h1>`;
  if (!workoutDates().length) return { head, body: `<div class="empty"><div class="big">${icon('progress', 30)}</div><h3>Nothing to show yet</h3><p class="muted">Log a workout and your progress shows up here.</p></div>` };

  const x = progCtx();
  const { from, end, sets, monthly, bins, binOf, prs } = x;
  const count = countDays;
  const tiles = `<div class="stat-grid six">${Object.keys(STATS).map((k) => {
    const { st, now, delta } = statValues(k, x);
    return `<button class="stat" data-a="statOpen" data-k="${k}" aria-label="${esc(st.label)}: ${esc(st.fmt(now))}. Show details">
      <b>${esc(st.fmt(now))}</b><span>${esc(st.label)}${icon('right', 14, 'stat-chev')}</span>${delta}</button>`;
  }).join('')}</div>`;

  const metric = { workouts: ['Workouts', (ss) => count(ss), (v) => `${v} workout${v === 1 ? '' : 's'}`],
    sets: ['Sets', (ss) => ss.length, (v) => `${v} sets`], volume: ['Volume', volOf, fmtVol] }[prog.metric] || [];
  const [mLabel, mAgg, mFmt] = metric;
  const barBins = bins.map((b) => {
    const ss = sets.filter((s) => binOf(s.date) === b.key);
    const v = mAgg(ss);
    return { label: b.label, v: prog.metric === 'volume' ? wOut(v) : v, tip: `<b>${esc(mFmt(v))}</b><span>${esc(b.when)} · ${count(ss)} workouts · ${ss.length} sets</span>` };
  });
  const overTime = `<h2 class="sec">Training per ${monthly ? 'month' : 'week'}</h2>
    <div class="chip-row">${[['workouts', 'Workouts'], ['sets', 'Sets'], ['volume', 'Volume']].map(([k, l]) => `<button class="chip ${prog.metric === k ? 'on' : ''}" data-a="progMetric" data-k="${k}">${l}</button>`).join('')}</div>
    ${barChart(barBins, { label: `${mLabel} per ${monthly ? 'month' : 'week'}`, minTick: prog.metric === 'volume' ? 0 : 1 })}`;

  // Exercise progress: pick any exercise done in this range (most recently done first).
  const lastDone = {};
  for (const s of sets) if (!lastDone[s.ex] || s.date > lastDone[s.ex]) lastDone[s.ex] = s.date;
  const done = S.exercises.filter((e) => lastDone[e.id]).sort((a, b) => (lastDone[b.id] > lastDone[a.id] ? 1 : lastDone[b.id] < lastDone[a.id] ? -1 : a.name.localeCompare(b.name)));
  let exSection = '';
  if (done.length) {
    if (!done.some((e) => e.id === prog.ex)) {
      // Default to the most-trained weighted exercise (assisted ones go down as you improve, so skip those).
      const sessions = (e) => new Set(sets.filter((s) => s.ex === e.id).map((s) => s.date)).size;
      const pool = done.filter((e) => e.type === 'wr');
      prog.ex = ((pool.length ? pool : done).slice().sort((a, b) => sessions(b) - sessions(a))[0]).id;
    }
    const ex = exById(prog.ex), ms = metrics(ex), m = ms.find((x) => x.key === prog.exMetric) || ms[0];
    exSection = `<h2 class="sec" id="exProg">Exercise progress</h2>
      <div class="field"><select id="progEx" aria-label="Exercise">${done.map((e) => `<option value="${e.id}" ${e.id === ex.id ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select></div>
      <div class="chip-row">${ms.map((x) => `<button class="chip ${x === m ? 'on' : ''}" data-a="progExMetric" data-k="${x.key}">${esc(x.label)}</button>`).join('')}</div>
      ${lineChart(exPoints(ex, m, from), m)}
      <button class="btn block" style="margin-top:4px" data-a="progOpenEx" data-id="${ex.id}">Open ${esc(ex.name)} history ${icon('right', 17)}</button>`;
  }

  // Biggest gains: change in each exercise's main measure between its first and last day in the range.
  const gains = done.map((ex) => {
    const m = metrics(ex)[0], pts = exPoints(ex, m, from);
    if (pts.length < 2 || !pts[0].v) return null;
    const pct = ((pts[pts.length - 1].v - pts[0].v) / pts[0].v) * 100 * (lowerIsBetter(m) ? -1 : 1);
    return { ex, m, pts, pct };
  }).filter(Boolean).sort((a, b) => b.pct - a.pct);
  const gainsSection = gains.length ? `<h2 class="sec">Biggest gains</h2><div class="list">${gains.slice(0, 6).map((g) => {
    const first = g.pts[0].v, last = g.pts[g.pts.length - 1].v;
    return `<button class="item gain" data-a="progPick" data-id="${g.ex.id}"><span class="grow"><b>${esc(g.ex.name)}</b>
      <div class="sub">${esc(g.m.label)}: ${esc(g.m.fmt(first))} → ${esc(g.m.fmt(last))} · ${g.pts.length} sessions</div></span>
      ${sparkline(g.pts.map((p) => (lowerIsBetter(g.m) ? -1 : 1) * g.m.toAxis(p.v)))}<span class="pct ${g.pct > 0 ? 'up' : ''}">${g.pct >= 0 ? '+' : '−'}${Math.abs(Math.round(g.pct))}%</span></button>`;
  }).join('')}</div>` : '';

  const groups = muscleGroups(sets);
  const prList = prs.length ? `<h2 class="sec">Recent personal records</h2><div class="list">${prs.slice(0, 8).map(prRow).join('')}</div>
    ${prs.length > 8 ? `<button class="btn block" data-a="statOpen" data-k="prs">All ${prs.length} records ${icon('right', 17)}</button>` : ''}` : '';

  return {
    head,
    body: `${streakCard()}${rangeChips(prog.range, 'progRange')}
      <p class="range-note">${esc(fmtDate(from, { day: 'numeric', month: 'short', year: 'numeric' }))} – ${esc(dayLabel(end))}</p>
      ${tiles}${overTime}${exSection}${gainsSection}${groups}${prList}`,
    after: () => $('#progEx')?.addEventListener('change', (e) => { prog.ex = e.target.value; prog.exMetric = null; render(); }),
  };
};

// ----- Stat detail (tap a Progress tile) -----
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
function weekdayChart(dates) {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dates) counts[(parseIso(d).getDay() + 6) % 7]++;
  const total = Math.max(1, dates.length);
  return barChart(counts.map((v, i) => ({ label: WEEKDAYS[i].slice(0, 3), v, tip: `<b>${v} workout${v === 1 ? '' : 's'}</b><span>${WEEKDAYS[i]}s · ${Math.round((v / total) * 100)}%</span>` })),
    { label: 'Workouts by weekday', minTick: 1, h: 150, every: 1 });
}
function perBin(x, agg, fmt, toBar = (v) => v, opts = {}) {
  const vals = x.bins.map((b) => agg(x.sets.filter((s) => x.binOf(s.date) === b.key), b));
  const avg = vals.reduce((a, v) => a + v, 0) / Math.max(1, vals.length);
  return barChart(x.bins.map((b, i) => ({ label: b.label, v: toBar(vals[i]), tip: `<b>${esc(fmt(vals[i]))}</b><span>${esc(b.when)}</span>` })),
    { minTick: 1, ...opts, avg: toBar(avg), avgLabel: `avg ${fmt(avg)}` });
}
const miniStats = (items) => `<div class="stat-grid">${items.map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('')}</div>`;
function workoutRows(dates, extra = () => '') {
  return `<div class="list">${dates.map((d) => {
    const exs = exercisesOn(d), n = setsOn(d).length;
    return `<button class="item" data-a="gotoDay" data-d="${d}"><span class="grow"><b>${esc(fmtDate(d))}</b>
      <div class="sub">${esc(exs.map((e) => e.name).join(', '))}</div></span><span class="sub" style="text-align:right">${extra(d) || `${n} sets`}</span></button>`;
  }).join('')}</div>`;
}

VIEWS.stat = (c) => {
  const x = progCtx(), { sets, from, end } = x;
  const { st, now, delta } = statValues(c.k, x);
  const unit = x.monthly ? 'month' : 'week';
  const days = [...new Set(sets.map((s) => s.date))].sort().reverse();
  const daySets = (d) => sets.filter((s) => s.date === d);
  let body = '';

  if (c.k === 'workouts' || c.k === 'perweek') {
    // Week-level facts: weeks trained, best week, longest gap between workouts.
    const perWeek = new Map();
    for (const d of days) { const w = weekStart(d); perWeek.set(w, (perWeek.get(w) || 0) + 1); }
    let totalWeeks = 0;
    for (let w = weekStart(from); w <= end; w = addDays(w, 7)) totalWeeks++;
    const best = [...perWeek].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1))[0];
    const asc = days.slice().reverse();
    let gap = { n: 0 };
    for (let i = 1; i < asc.length; i++) { const g = daysBetween(asc[i - 1], asc[i]); if (g > gap.n) gap = { n: g, a: asc[i - 1], b: asc[i] }; }
    const sinceLast = days.length ? daysBetween(days[0], end) : null;
    body += miniStats([
      [`${perWeek.size}<small> / ${totalWeeks}</small>`, 'Weeks with a workout'],
      [best ? best[1] : 0, best ? `Best week · ${esc(shortDate(best[0]))}` : 'Best week'],
      [gap.n ? `${gap.n}<small> days</small>` : '—', gap.n ? `Longest gap · ${esc(shortDate(gap.a))} – ${esc(shortDate(gap.b))}` : 'Longest gap'],
      [sinceLast == null ? '—' : `${sinceLast}<small> days</small>`, 'Since last workout'],
    ]);
    body += `<h2 class="sec">Workouts per ${c.k === 'perweek' ? 'week' : unit}</h2>`;
    if (c.k === 'perweek' && x.monthly) {
      // Always weekly here, even for long ranges.
      const weeks = [];
      for (let w = weekStart(from); w <= end; w = addDays(w, 7)) weeks.push(w);
      const vals = weeks.map((w) => perWeek.get(w) || 0), avg = vals.reduce((a, v) => a + v, 0) / Math.max(1, vals.length);
      body += barChart(weeks.map((w, i) => ({ label: shortDate(w), v: vals[i], tip: `<b>${vals[i]} workout${vals[i] === 1 ? '' : 's'}</b><span>Week of ${esc(fmtDate(w, { day: 'numeric', month: 'short' }))}</span>` })),
        { minTick: 1, avg, avgLabel: `avg ${n1(avg)}` });
    } else {
      body += perBin(x, (ss) => countDays(ss), (v) => `${n1(v)} workout${v === 1 ? '' : 's'}`);
    }
    body += `<h2 class="sec">Which days you train</h2>${weekdayChart(days)}`;
    body += `<h2 class="sec">All workouts</h2>${workoutRows(days.slice(0, 60))}`;
  }

  if (c.k === 'sets') {
    const byEx = {};
    for (const s of sets) byEx[s.ex] = (byEx[s.ex] || 0) + 1;
    const top = Object.entries(byEx).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, v]) => ({ label: exById(id)?.name || '?', v }));
    body += `<h2 class="sec">Sets per ${unit}</h2>${perBin(x, (ss) => ss.length, (v) => `${n1(v)} sets`)}`;
    body += muscleGroups(sets, 'By muscle group');
    body += top.length ? `<h2 class="sec">Most-trained exercises</h2>${shareBars(top, (v) => `${v} sets`, sets.length)}` : '';
  }

  if (c.k === 'volume') {
    const byEx = {};
    for (const s of sets) { const v = volOf([s]); if (v) byEx[s.ex] = (byEx[s.ex] || 0) + v; }
    const top = Object.entries(byEx).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, v]) => ({ label: exById(id)?.name || '?', v }));
    const biggest = days.slice().sort((a, b) => volOf(daySets(b)) - volOf(daySets(a))).slice(0, 5);
    body += `<h2 class="sec">Volume per ${unit}</h2>${perBin(x, volOf, fmtVol, wOut, { minTick: 0 })}`;
    body += top.length ? `<h2 class="sec">Where your volume comes from</h2>${shareBars(top, fmtVol, volOf(sets))}` : '';
    body += biggest.length ? `<h2 class="sec">Biggest sessions</h2>${workoutRows(biggest, (d) => fmtVol(volOf(daySets(d))))}` : '';
    body += `<p class="footnote">Volume is weight × reps for weighted sets. Assisted exercises aren’t counted, since the weight there is help.</p>`;
  }

  if (c.k === 'spw') {
    const asc = days.slice().reverse();
    const m = { key: 'spw', label: 'Sets per workout', fmt: (v) => `${v} sets`, toAxis: (v) => v };
    const exPer = days.map((d) => new Set(daySets(d).map((s) => s.ex)).size);
    const avgEx = exPer.reduce((a, v) => a + v, 0) / Math.max(1, exPer.length);
    const biggest = days.slice().sort((a, b) => daySets(b).length - daySets(a).length).slice(0, 5);
    body += miniStats([
      [n1(avgEx), 'Exercises per workout'],
      [avgEx ? n1(now / avgEx) : 0, 'Sets per exercise'],
      [biggest.length ? daySets(biggest[0]).length : 0, biggest.length ? `Most sets · ${esc(shortDate(biggest[0]))}` : 'Most sets'],
      [days.length ? Math.min(...days.map((d) => daySets(d).length)) : 0, 'Fewest sets'],
    ]);
    body += `<h2 class="sec">Sets in each workout</h2>${lineChart(asc.map((d) => ({ date: d, v: daySets(d).length })), m,
      { foot: '' })}`;
    body += biggest.length ? `<h2 class="sec">Longest workouts</h2>${workoutRows(biggest)}` : '';
  }

  if (c.k === 'prs') {
    const byEx = {};
    for (const p of x.prs) (byEx[p.ex.id] = byEx[p.ex.id] || { ex: p.ex, n: 0, last: p.s.date }).n++;
    const ranked = Object.values(byEx).sort((a, b) => b.n - a.n);
    body += `<h2 class="sec">Records per ${unit}</h2>${perBin(x, (ss, b) => x.prs.filter((p) => x.binOf(p.s.date) === b.key).length, (v) => `${n1(v)} PR${v === 1 ? '' : 's'}`)}`;
    body += ranked.length ? `<h2 class="sec">By exercise</h2><div class="list">${ranked.map((r) => `<button class="item" data-a="progOpenEx" data-id="${r.ex.id}">
      <span class="grow"><b>${esc(r.ex.name)}</b><div class="sub">Latest ${esc(shortDate(r.last))}</div></span><span class="pct up">${r.n}</span></button>`).join('')}</div>` : '';
    body += x.prs.length ? `<h2 class="sec">Every record</h2><div class="list">${x.prs.map(prRow).join('')}</div>`
      : `<div class="empty"><div class="big">${icon('trophy', 28)}</div><h3>No records in this range</h3><p class="muted">Try a longer range.</p></div>`;
  }

  return {
    head: `${backBtn}<h1>${esc(st.label)}</h1>`,
    body: `${rangeChips(prog.range, 'progRange')}
      <div class="hero"><div class="hero-num">${esc(st.fmt(now))}</div>
        <div class="muted small">${esc(fmtDate(from, { day: 'numeric', month: 'short', year: 'numeric' }))} – ${esc(dayLabel(end))}</div>${delta}</div>
      ${body}`,
  };
};

// ----- Exercise library -----
VIEWS.lib = (c) => {
  c.q = c.q || ''; c.cat = c.cat || '';
  return {
    head: `<h1 class="title-lg">Exercises</h1>${iconBtn('cats', 'tag', 'Categories')}`,
    body: `${searchBox(c, `Search ${S.exercises.length} exercises`)}
      ${catChips(c.cat)}<div id="results">${exList(c.q, c.cat, 'openExLib')}</div>`,
    fab: `<button class="fab" data-a="newEx" aria-label="New exercise">${icon('plus', 26)}</button>`,
    after: () => bindSearch(c, 'openExLib'),
  };
};

// ----- Create / edit exercise -----
VIEWS.editEx = (c) => {
  const ex = c.id ? exById(c.id) : null;
  if (!c.f) c.f = ex ? { ...ex, inc: ex.inc != null ? num(wOut(ex.inc)) : '' } : { name: c.name || '', cat: c.cat || S.categories[0]?.id, type: 'wr', inc: '', notes: '' };
  const f = c.f;
  const used = ex ? S.sets.filter((s) => s.ex === ex.id).length : 0;
  return {
    head: `${backBtn}<h1>${ex ? 'Edit exercise' : 'New exercise'}</h1>`,
    body: `<div class="field"><label>Name</label><input id="e-name" value="${esc(f.name)}" placeholder="e.g. Incline Cable Fly" autocomplete="off"></div>
      <div class="field"><label>Category</label><select id="e-cat">${S.categories.map((k) => `<option value="${k.id}" ${f.cat === k.id ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select></div>
      <div class="field"><label>Type</label><select id="e-type" ${used ? 'disabled' : ''}>${Object.entries(TYPES).map(([k, l]) => `<option value="${k}" ${f.type === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        ${used ? '<div class="faint small" style="margin:6px 2px 0">The type can’t change once sets are logged.</div>' : ''}</div>
      <div id="incField" ${f.type === 'wr' ? '' : 'hidden'}>
        <div class="field"><label>Weight increment (${U()})</label><input id="e-inc" inputmode="decimal" value="${esc(f.inc)}" placeholder="Default: ${U() === 'kg' ? '2.5' : '5'}"></div>
        <label class="check field"><input type="checkbox" id="e-assisted" ${isAssisted({ ...f, type: 'wr' }) ? 'checked' : ''}>
          <span>Assisted machine<span class="muted small">The weight is help (e.g. assisted dips or chin-ups), so less weight counts as progress.</span></span></label>
      </div>
      <div class="field"><label>Notes</label><textarea id="e-notes" placeholder="Setup, cues, seat height…">${esc(f.notes)}</textarea></div>
      <button class="btn primary block" data-a="saveEx">Save</button>
      ${ex ? `<button class="btn danger block" style="margin-top:10px" data-a="delEx">${icon('trash', 18)} Delete exercise${used ? ` and its ${used} sets` : ''}</button>` : ''}`,
    after: () => {
      for (const [id, k] of [['e-name', 'name'], ['e-cat', 'cat'], ['e-type', 'type'], ['e-inc', 'inc'], ['e-notes', 'notes']]) {
        $(`#${id}`).addEventListener('input', (e) => { f[k] = e.target.value; if (k === 'type') $('#incField').hidden = f.type !== 'wr'; });
      }
      $('#e-assisted').addEventListener('change', (e) => { f.assisted = e.target.checked; });
      if (!ex) $('#e-name').focus();
    },
  };
};

// ----- Categories -----
VIEWS.cats = () => ({
  head: `${backBtn}<h1>Categories</h1>${iconBtn('addCat', 'plus', 'Add category')}`,
  body: `<div class="list">${S.categories.map((k) => {
    const n = S.exercises.filter((e) => e.cat === k.id).length;
    return `<button class="item" data-a="editCat" data-id="${k.id}"><span class="dot" style="background:${k.color};width:10px;height:10px"></span><span class="grow">${esc(k.name)}<div class="sub">${n} exercise${n === 1 ? '' : 's'}</div></span><span class="chev">${icon('edit', 17)}</span></button>`;
  }).join('')}</div><p class="hint">Tap a category to rename, recolour or delete it.</p>`,
});

// ----- Settings -----
VIEWS.settings = () => {
  const st = S.settings, dates = workoutDates();
  const opt = (a, k, v, l) => `<button class="chip ${st[k] === v ? 'on' : ''}" data-a="${a}" data-k="${k}" data-v="${v}">${l}</button>`;
  return {
    head: `<h1 class="title-lg">Settings</h1>`,
    after: () => $('#bw').addEventListener('change', (e) => saveBodyweight(e.target.value)),
    body: `<div class="stat-grid"><div class="stat"><b>${dates.length}</b><span>Workouts logged</span></div><div class="stat"><b>${S.sets.length}</b><span>Sets logged</span></div></div>
      <h2 class="sec">Units</h2><div class="card">
        <div class="set-row"><span>Weight</span><span class="row">${opt('set', 'unit', 'kg', 'kg')}${opt('set', 'unit', 'lbs', 'lbs')}</span></div>
        <div class="set-row"><span>Distance</span><span class="row">${opt('set', 'dist', 'km', 'km')}${opt('set', 'dist', 'mi', 'mi')}</span></div></div>
      <h2 class="sec">Body</h2><div class="card">
        <div class="set-row"><label for="bw">Bodyweight (${U()})</label>
          <input id="bw" class="bw-in" inputmode="decimal" placeholder="${num(wOut(DEFAULT_BW))}" value="${st.bw ? num(wOut(st.bw)) : ''}"></div>
        <p class="faint small" style="margin:6px 0 0">Used to estimate strength on assisted exercises (bodyweight − assistance).${st.bw ? '' : ` Until you set it, ${fmtW(DEFAULT_BW)} is used.`}</p></div>
      <h2 class="sec">Rest timer</h2><div class="card">
        <div class="set-row"><span>Default length</span><span class="row">
          <button class="chip" data-a="restLen" data-d="-15" aria-label="15 seconds shorter">${icon('minus', 16)}</button><b style="min-width:52px;text-align:center;font-variant-numeric:tabular-nums">${fmtTime(st.rest)}</b><button class="chip" data-a="restLen" data-d="15" aria-label="15 seconds longer">${icon('plus', 16)}</button></span></div>
        <div class="set-row"><span>Start after saving a set</span><span class="row">${opt('set', 'autoRest', true, 'On')}${opt('set', 'autoRest', false, 'Off')}</span></div></div>
      <h2 class="sec">Sync</h2>
      <div class="card">${syncStatus()}${sync.off ? '' : '<p class="faint small" style="margin:10px 0 0">Workouts sync through your server to every phone and computer that opens this app. Each device keeps its own copy, so logging works offline too.</p>'}</div>
      <h2 class="sec">Your data</h2>
      <div class="list">
        <button class="item" data-a="exportJson"><span class="lead">${icon('download', 18)}</span><span class="grow">Export backup<div class="sub">JSON file with everything</div></span></button>
        <button class="item" data-a="exportCsv"><span class="lead">${icon('download', 18)}</span><span class="grow">Export sets as CSV<div class="sub">Opens in Excel or Google Sheets</div></span></button>
        <button class="item" data-a="importJson"><span class="lead">${icon('upload', 18)}</span><span class="grow">Import backup<div class="sub">Replaces everything, on all synced devices</div></span></button>
        <button class="item" data-a="importCsv"><span class="lead">${icon('upload', 18)}</span><span class="grow">Import sets from CSV<div class="sub">FitNotes or Liftlog exports · several files at once · duplicates skipped</div></span></button>
      </div>
      <button class="btn danger block" data-a="reset">${icon('trash', 18)} Delete all data</button>
      <p class="faint small center" style="margin-top:28px">Liftlog · running on your homelab</p>`,
  };
};

// ---------- actions ----------
const A = {};
A.tab = (el) => tab(el.dataset.v);
A.back = back;
A.day = (el) => { logDate = addDays(logDate, +el.dataset.n); render(); };
A.addEx = () => go('pick', {});
A.pickEx = (el) => { stack.pop(); stack.push({ v: 'ex', id: el.dataset.id, date: logDate }); history.replaceState({ depth: stack.length }, ''); render(); };
A.openEx = (el) => go('ex', { id: el.dataset.id, date: logDate });
A.openExLib = (el) => go('ex', { id: el.dataset.id, date: logDate, tab: 'hist' });
A.chip = (el) => { const c = cur(); c.cat = el.dataset.id; render(); };
A.newEx = (el) => { const c = cur(); go('editEx', { name: el.dataset.name || '', cat: c.cat || '' }); };
A.editEx = (el) => go('editEx', { id: el.dataset.id });
A.exTab = (el) => { const c = cur(); c.tab = el.dataset.t; render(); };
A.metric = (el) => { cur().metric = el.dataset.k; render(); };
A.range = (el) => { cur().range = el.dataset.r; render(); };
A.gotoDay = (el) => { logDate = el.dataset.d; jumpTo([{ v: 'log' }]); };
A.progRange = (el) => { prog.range = el.dataset.r; render(); };
A.statOpen = (el) => go('stat', { k: el.dataset.k });
A.weekCell = (el) => toast(el.dataset.l);
A.progMetric = (el) => { prog.metric = el.dataset.k; render(); };
A.progExMetric = (el) => { prog.exMetric = el.dataset.k; render(); };
A.progPick = (el) => { prog.ex = el.dataset.id; prog.exMetric = null; render(); $('#exProg')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
A.progOpenEx = (el) => go('ex', { id: el.dataset.id, date: logDate, tab: 'hist' });

A.step = (el) => {
  const c = cur(), ex = exById(c.id), k = el.dataset.k, dir = +el.dataset.d;
  const inc = k === 'w' ? step(ex) : k === 'd' ? 0.1 : 1;
  const v = parseNum(c.form[k]);
  const next = Math.max(0, Math.round(((Number.isFinite(v) ? v : 0) + dir * inc) * 100) / 100);
  c.form[k] = String(next);
  $(`#f-${k}`).value = c.form[k];
};
A.clearForm = () => { const c = cur(); c.form = formFromSet(null); render(); };
A.selSet = (el) => {
  const c = cur(), ex = exById(c.id);
  if (c.sel === el.dataset.id) return A.cancelSel();
  const s = S.sets.find((x) => x.id === el.dataset.id);
  c.sel = s.id; c.form = { ...formFromSet(s, ex), c: s.c || '' };
  render();
};
A.cancelSel = () => { const c = cur(); c.sel = null; c.form = null; render(); };
A.saveSet = () => {
  const c = cur(), ex = exById(c.id), f = c.form;
  const w = parseNum(f.w), r = parseNum(f.r), d = parseNum(f.d);
  const t = (parseNum(f.m) || 0) * 60 + (parseNum(f.sec) || 0);
  const data = { c: (f.c || '').trim() };
  if (ex.type === 'wr') {
    if (!Number.isFinite(w) || w < 0) return toast('Enter a weight');
    if (!(r >= 1)) return toast('Enter at least 1 rep');
    Object.assign(data, { w: wIn(w), r: Math.round(r) });
  } else if (ex.type === 'r') {
    if (!(r >= 1)) return toast('Enter at least 1 rep');
    data.r = Math.round(r);
  } else if (ex.type === 't') {
    if (!(t > 0)) return toast('Enter a time');
    data.t = t;
  } else {
    if (!(d > 0) && !(t > 0)) return toast('Enter a distance or a time');
    Object.assign(data, { d: d > 0 ? dIn(d) : 0, t: t > 0 ? t : 0 });
  }
  if (c.sel) {
    Object.assign(S.sets.find((s) => s.id === c.sel), data, { u: now() });
    c.sel = null;
    toast('Set updated');
  } else {
    const s = { id: uid(), date: c.date, ex: ex.id, ts: now(), ...data, u: now() };
    S.sets.push(s);
    if (prIds(ex.id).has(s.id) && setsFor(ex.id).length > 1) toast('New personal record!', 'trophy');
    if (S.settings.autoRest) startTimer();
  }
  save();
  f.c = '';
  render();
};
A.delSet = () => {
  const c = cur();
  kill([c.sel]);
  c.sel = null; c.form = null;
  save(); render(); toast('Set deleted');
};

A.saveEx = () => {
  const c = cur(), f = c.f, name = (f.name || '').trim();
  if (!name) return toast('Give the exercise a name');
  if (S.exercises.some((e) => e.id !== c.id && e.name.toLowerCase() === name.toLowerCase())) return toast('An exercise with that name already exists');
  const inc = parseNum(f.inc);
  const data = { name, cat: f.cat, type: f.type, inc: inc > 0 ? wIn(inc) : null, notes: (f.notes || '').trim(),
    assisted: f.type === 'wr' ? (f.assisted ?? /assist/i.test(name)) : undefined };
  if (c.id) {
    Object.assign(exById(c.id), data, { u: now() });
    save(); back();
  } else {
    const ex = { id: freeId(`x:${slug(name)}`), ...data, u: now() };
    S.exercises.push(ex);
    save();
    // Coming from "Add exercise": jump straight into tracking it for the day.
    const prev = stack[stack.length - 2];
    const keep = stack.slice(0, prev?.v === 'pick' ? -2 : -1);
    jumpTo([...keep, { v: 'ex', id: ex.id, date: logDate, tab: 'track' }]);
  }
};
A.delEx = () => {
  const c = cur(), ex = exById(c.id), n = S.sets.filter((s) => s.ex === ex.id).length;
  if (!confirm(`Delete “${ex.name}”${n ? ` and its ${n} logged sets` : ''}? This can’t be undone.`)) return;
  kill([ex.id, ...S.sets.filter((s) => s.ex === ex.id).map((s) => s.id)]);
  save();
  jumpTo(stack.filter((s) => !(s.v === 'ex' && s.id === ex.id) && s.v !== 'editEx'));
};

A.cats = () => go('cats');
A.addCat = () => {
  const name = prompt('New category name')?.trim();
  if (!name) return;
  S.categories.push({ id: freeId(`c:${slug(name)}`), name, color: COLORS[S.categories.length % COLORS.length], u: now() });
  save(); render();
};
A.editCat = (el) => {
  const k = catById(el.dataset.id);
  const n = S.exercises.filter((e) => e.cat === k.id).length;
  sheet(`<h3>${esc(k.name)}</h3>
    <div class="field"><label>Name</label><input id="c-name" value="${esc(k.name)}"></div>
    <div class="field"><label>Colour</label><div class="chip-row">${COLORS.map((col) => `<button class="chip ${k.color === col ? 'on' : ''}" data-a="catColor" data-c="${col}" style="background:${col};width:34px;height:34px;padding:0;outline:${k.color === col ? '3px solid #fff' : 'none'}" aria-label="Colour ${col}"></button>`).join('')}</div></div>
    <div class="btn-row"><button class="btn primary" data-a="catSave" data-id="${k.id}">Save</button><button class="btn" data-a="closeSheet">Cancel</button></div>
    <button class="btn danger block" data-a="catDel" data-id="${k.id}" ${n ? 'disabled' : ''}>${n ? `Move its ${n} exercises first to delete` : 'Delete category'}</button>`);
  sheetState.color = k.color;
};
const sheetState = {};
A.catColor = (el) => {
  sheetState.color = el.dataset.c;
  document.querySelectorAll('[data-a=catColor]').forEach((b) => { b.style.outline = b === el ? '3px solid #fff' : 'none'; });
};
A.catSave = (el) => {
  const k = catById(el.dataset.id), name = $('#c-name').value.trim();
  if (name) k.name = name;
  k.color = sheetState.color;
  k.u = now();
  save(); closeSheet(); render();
};
A.catDel = (el) => { kill([el.dataset.id]); save(); closeSheet(); render(); };

A.calDay = (el) => {
  const d = el.dataset.d, c = cur();
  if (c.mode === 'copy') {
    if (!S.sets.some((s) => s.date === d)) return toast('No workout on that day');
    if (d === logDate) return toast('Pick a different day');
    copyDay(d, logDate);
    back();
    return;
  }
  logDate = d;
  tab('log');
};
A.month = (el) => {
  const c = cur(), [y, m] = c.month.split('-').map(Number), d = new Date(y, m - 1 + +el.dataset.n, 1);
  c.month = iso(d).slice(0, 7); render();
};
A.calToday = () => { const c = cur(); c.month = today().slice(0, 7); if (c.mode !== 'copy') logDate = today(); render(); };

function copyDay(from, to) {
  let ts = now();
  const copies = setsOn(from).map((s) => ({ ...s, id: uid(), date: to, ts: ts++, c: '', src: undefined, u: now() }));
  S.sets.push(...copies);
  save();
  toast(`Copied ${copies.length} sets from ${shortDate(from)}`);
}
// Pick which earlier workout to copy into the day being viewed.
function agoLabel(d) {
  const n = Math.round((parseIso(logDate) - parseIso(d)) / 864e5);
  return n === 1 ? (logDate === today() ? 'yesterday' : '1 day earlier') : n < 7 ? `${n} days ${logDate === today() ? 'ago' : 'earlier'}`
    : n < 60 ? `${Math.round(n / 7)} week${Math.round(n / 7) > 1 ? 's' : ''} ${logDate === today() ? 'ago' : 'earlier'}` : '';
}
function copyList(limit) {
  const dates = workoutDates().filter((d) => d < logDate).reverse();
  if (!dates.length) return sheet(`<h3>Copy a workout</h3><p class="muted">There are no workouts before ${esc(dayLabel(logDate).toLowerCase())} to copy.</p>
    <button class="btn block" data-a="closeSheet">OK</button>`);
  const items = dates.slice(0, limit).map((d) => {
    const exs = exercisesOn(d), n = setsOn(d).length;
    return `<button class="item" data-a="copyPick" data-d="${d}"><span class="grow"><b>${esc(fmtDate(d))}</b> <span class="sub">${esc(agoLabel(d))}</span>
      <div class="sub">${exs.map((e) => `<span class="dot" style="background:${catColor(e)};width:7px;height:7px"></span> ${esc(e.name)}`).join(' &nbsp;')}</div>
      <div class="sub">${exs.length} exercise${exs.length > 1 ? 's' : ''} · ${n} set${n > 1 ? 's' : ''}</div></span><span class="chev">${icon('copy', 18)}</span></button>`;
  }).join('');
  sheet(`<h3>Copy a workout to ${esc(dayLabel(logDate))}</h3>
    <div class="list copy-list">${items}${dates.length > limit ? `<button class="item" data-a="copyMore" data-n="${limit + 20}"><span class="grow center muted">Show older workouts</span></button>` : ''}</div>
    <div class="btn-row"><button class="btn" data-a="copyFrom">${icon('calendar', 18)} Pick from calendar</button><button class="btn" data-a="closeSheet">Cancel</button></div>`);
}
A.copyPrev = () => copyList(20);
A.copyMore = (el) => copyList(+el.dataset.n);
A.copyPick = (el) => { closeSheet(); copyDay(el.dataset.d, logDate); render(); };
A.copyFrom = () => { closeSheet(); go('cal', { mode: 'copy', month: logDate.slice(0, 7) }); };
A.dayMenu = () => {
  const has = S.sets.some((s) => s.date === logDate);
  sheet(`<h3>${esc(fmtDate(logDate))}</h3><div class="list">
    <button class="item" data-a="note"><span class="lead">${icon('note', 18)}</span><span class="grow">${S.notes[logDate] ? 'Edit' : 'Add'} workout note</span></button>
    <button class="item" data-a="copyPrev"><span class="lead">${icon('copy', 18)}</span><span class="grow">Copy a previous workout to this day</span></button>
    ${has ? `<button class="item danger" data-a="clearDay"><span class="lead">${icon('trash', 18)}</span><span class="grow">Delete this day’s workout</span></button>` : ''}
  </div>`);
};
A.goToday = () => { closeSheet(); logDate = today(); render(); };
A.note = () => {
  sheet(`<h3>Workout note · ${esc(shortDate(logDate))}</h3>
    <div class="field"><textarea id="n-text" placeholder="How did it go? Bodyweight, sleep, energy…">${esc(S.notes[logDate] || '')}</textarea></div>
    <div class="btn-row"><button class="btn primary" data-a="noteSave">Save</button><button class="btn" data-a="closeSheet">Cancel</button></div>`);
  $('#n-text').focus();
};
A.noteSave = () => {
  const t = $('#n-text').value.trim();
  if (t) S.notes[logDate] = t; else delete S.notes[logDate];
  S.noteU[logDate] = now();
  save(); closeSheet(); render();
};
A.clearDay = () => {
  const n = setsOn(logDate).length;
  if (!confirm(`Delete all ${n} sets logged on ${fmtDate(logDate)}? This can’t be undone.`)) return;
  kill(setsOn(logDate).map((s) => s.id));
  if (S.notes[logDate]) { delete S.notes[logDate]; S.noteU[logDate] = now(); }
  save(); closeSheet(); render();
};
A.closeSheet = () => closeSheet();

A.set = (el) => {
  const k = el.dataset.k, raw = el.dataset.v;
  S.settings = { ...S.settings, [k]: raw === 'true' ? true : raw === 'false' ? false : raw };
  S.settingsU = now();
  save(); render();
};
function saveBodyweight(raw) {
  const v = parseNum(raw);
  const bw = v > 0 ? wIn(v) : undefined;
  if (bw === S.settings.bw || (bw && S.settings.bw && Math.abs(bw - S.settings.bw) < 0.01)) return;
  S.settings = { ...S.settings, bw };
  S.settingsU = now();
  save(); toast(bw ? `Bodyweight set to ${fmtW(bw)}` : 'Bodyweight cleared');
}
A.restLen = (el) => {
  S.settings = { ...S.settings, rest: Math.min(600, Math.max(15, S.settings.rest + +el.dataset.d)) };
  S.settingsU = now();
  save(); render();
};

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
A.exportJson = () => download(`liftlog-backup-${today()}.json`, JSON.stringify(S, null, 1), 'application/json');
A.exportCsv = () => {
  const q = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? ''));
  const rows = [['Date', 'Exercise', 'Category', `Weight (${U()})`, 'Reps', `Distance (${DU()})`, 'Time', 'Comment']];
  for (const s of [...S.sets].sort(byTime)) {
    const ex = exById(s.ex);
    if (!ex) continue;
    rows.push([s.date, ex.name, catById(ex.cat)?.name || '', s.w != null ? num(wOut(s.w)) : '', s.r ?? '', s.d ? num(dOut(s.d)) : '', s.t ? fmtTime(s.t) : '', s.c || '']);
  }
  download(`liftlog-sets-${today()}.csv`, rows.map((r) => r.map(q).join(',')).join('\r\n'), 'text/csv');
};
A.importJson = () => $('#importFile').click();

// ----- CSV import (FitNotes exports, or Liftlog's own CSV) -----
function parseCsv(text) {
  const rows = [];
  let row = [], f = '', q = false;
  text = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(f); f = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(f); rows.push(row); row = []; f = '';
    } else f += ch;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}
const parseClock = (s) => {
  const p = String(s || '').trim().split(':').map(Number);
  return !p[0] && p.length === 1 ? 0 : p.some(Number.isNaN) ? 0 : p.reduce((a, v) => a * 60 + v, 0);
};
function readSetsCsv(text) {
  const [head, ...body] = parseCsv(text);
  if (!head) throw new Error('the file is empty');
  const h = head.map((x) => x.trim().toLowerCase());
  const col = (...names) => h.findIndex((x) => names.includes(x));
  const C = {
    date: col('date'), ex: col('exercise'), cat: col('category'), kg: col('weight (kg)'), lb: col('weight (lbs)'), reps: col('reps'),
    dist: col('distance', 'distance (km)', 'distance (mi)'), dunit: col('distance unit'), time: col('time'), note: col('notes', 'comment'), kind: col('kind'),
  };
  if (C.date < 0 || C.ex < 0) throw new Error('no Date and Exercise columns');
  const distHead = h[C.dist] || '';
  return body.map((r) => {
    const g = (k) => (C[k] >= 0 ? (r[C[k]] ?? '').trim() : '');
    const kg = parseNum(g('kg')), lb = parseNum(g('lb')), dist = parseNum(g('dist'));
    const unit = (g('dunit') || (distHead.includes('mi') ? 'mi' : 'km')).toLowerCase();
    const d = !(dist > 0) ? 0 : unit.startsWith('mi') ? dist * KM_MI : unit === 'm' ? dist / 1000 : dist;
    const w = Number.isFinite(kg) ? kg : Number.isFinite(lb) ? lb / KG_LB : NaN;
    const t = parseClock(g('time'));
    const kind = g('kind').toLowerCase();
    const type = ['wr', 'r', 't'].includes(kind) ? kind : kind ? (kind.includes('d') ? 'dt' : 'wr')
      : Number.isFinite(w) ? 'wr' : d ? 'dt' : t ? 't' : 'r';
    return { date: g('date'), ex: g('ex'), cat: g('cat'), type, w, r: parseNum(g('reps')), d, t, c: g('note') };
  }).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.date) && x.ex);
}
// Turn a CSV row into set fields for an exercise type, or null if it has nothing to log (e.g. 0 reps).
function rowToSet(r, type) {
  if (type === 'wr') return r.r >= 1 ? { w: Number.isFinite(r.w) ? r.w : 0, r: Math.round(r.r) } : null;
  if (type === 'r') return r.r >= 1 ? { r: Math.round(r.r) } : null;
  if (type === 't') return r.t > 0 ? { t: r.t } : null;
  return r.d > 0 || r.t > 0 ? { d: r.d || 0, t: r.t || 0 } : null;
}
const sameSet = (a, b) => ['w', 'r', 'd', 't'].every((k) => Math.abs((a[k] || 0) - (b[k] || 0)) < 0.01);

// Overlapping exports repeat whole days, so for each date keep one file's copy of that day (the most complete one,
// later file on a tie) rather than matching rows one by one: identical rows inside a day are real repeated sets.
function importSets(files) {
  const byDate = new Map();
  let rows = 0;
  for (const f of files) {
    rows += f.rows.length;
    const days = new Map();
    for (const r of f.rows) { if (!days.has(r.date)) days.set(r.date, []); days.get(r.date).push(r); }
    for (const [d, rs] of days) if (!byDate.has(d) || rs.length >= byDate.get(d).length) byDate.set(d, rs);
  }
  const exMap = new Map(S.exercises.map((e) => [e.name.toLowerCase(), e]));
  const r = { rows, days: byDate.size, added: 0, already: 0, dup: 0, empty: 0, newEx: [] };
  // Imported sets get ids from their date and position, so importing again (on this or another device)
  // updates the same records instead of adding copies. Earlier imported sets on those days that the
  // new import doesn't produce are removed.
  const earlier = new Map(S.sets.filter((s) => s.src === 'csv' && byDate.has(s.date)).map((s) => [s.id, s]));
  const keep = new Set();
  const t = now();
  for (const d of [...byDate.keys()].sort()) {
    const base = parseIso(d).getTime();
    const mine = S.sets.filter((s) => s.date === d && s.src !== 'csv'); // sets logged in Liftlog itself on that day
    byDate.get(d).forEach((row, i) => {
      let ex = exMap.get(row.ex.toLowerCase());
      if (!ex) {
        let cat = S.categories.find((k) => k.name.toLowerCase() === (row.cat || 'Other').toLowerCase());
        if (!cat) {
          cat = { id: freeId(`c:${slug(row.cat || 'Other')}`), name: row.cat || 'Other', color: COLORS[S.categories.length % COLORS.length], u: t };
          S.categories.push(cat);
        }
        ex = { id: freeId(`x:${slug(row.ex)}`), name: row.ex, cat: cat.id, type: row.type, inc: null, notes: '', u: t };
        S.exercises.push(ex); exMap.set(row.ex.toLowerCase(), ex); r.newEx.push(ex.name);
      } else if (ex.type !== row.type && !S.sets.some((s) => s.ex === ex.id)) { ex.type = row.type; ex.u = t; }
      const data = rowToSet(row, ex.type);
      if (!data) { r.empty++; return; }
      const twin = mine.findIndex((s) => s.ex === ex.id && sameSet(s, data));
      if (twin >= 0) { mine.splice(twin, 1); r.dup++; return; }
      const id = csvId(d, i);
      const rec = { id, date: d, ex: ex.id, ts: base + i, src: 'csv', c: row.c, ...data };
      keep.add(id);
      const old = earlier.get(id);
      if (!old) { S.sets.push({ ...rec, u: t }); r.added++; return; }
      const { u, ...oldRec } = old;
      if (JSON.stringify(oldRec) !== JSON.stringify(rec)) Object.assign(old, { w: undefined, r: undefined, d: undefined, t: undefined }, rec, { u: t });
      r.already++;
    });
  }
  kill([...earlier.keys()].filter((id) => !keep.has(id)));
  r.dup += rows - [...byDate.values()].reduce((a, rs) => a + rs.length, 0);
  return r;
}
A.importCsv = () => $('#csvFile').click();
$('#csvFile').addEventListener('change', async (e) => {
  const list = [...e.target.files].sort((a, b) => a.name.localeCompare(b.name));
  e.target.value = '';
  if (!list.length) return;
  const files = [];
  for (const f of list) {
    try { files.push({ name: f.name, rows: readSetsCsv(await f.text()) }); }
    catch (err) { return toast(`${f.name}: ${err.message}`); }
  }
  const rows = files.reduce((a, f) => a + f.rows.length, 0);
  const days = new Set(files.flatMap((f) => f.rows.map((x) => x.date))).size;
  if (!confirm(`Import ${rows} rows covering ${days} workouts from ${files.length} file${files.length > 1 ? 's' : ''}? Overlapping days are only imported once.`)) return;
  const res = importSets(files);
  save();
  const extra = [res.already && `${res.already} sets were already imported`, res.dup && `${res.dup} duplicates skipped`,
    res.empty && `${res.empty} empty sets (0 reps) skipped`, res.newEx.length && `${res.newEx.length} new exercises`].filter(Boolean);
  alert(`Imported ${res.added} new sets across ${res.days} workouts.${extra.length ? `\n\n${extra.join('\n')}` : ''}`);
  render();
});
$('#importFile').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!valid(data)) throw new Error('not a Liftlog backup');
    const n = new Set(data.sets.map((s) => s.date)).size;
    if (!confirm(`Replace all your data with this backup (${n} workouts, ${data.sets.length} sets)? This also replaces it on your other synced devices.`)) return;
    replaceAll(migrate(data));
    save(); toast('Backup imported'); render();
  } catch (err) {
    toast(`Import failed: ${err.message}`);
  }
});
A.reset = () => {
  if (!confirm('Delete ALL workouts, exercises and settings, on this device and every synced device? Export a backup first if you might want them back.')) return;
  if (!confirm('Really delete everything? This can’t be undone.')) return;
  replaceAll(seed());
  save(); logDate = today(); tab('log'); toast('All data deleted');
};

// ---------- rest timer ----------
let timer = null, beepCtx = null;
A.startRest = () => startTimer();
A.timerAdd = (el) => { if (!timer) return; timer.end += +el.dataset.d * 1000; timer.dur = Math.max(1000, timer.dur + +el.dataset.d * 1000); timer.done = false; renderTimer(); };
A.timerStop = () => { timer = null; renderTimer(); };
function startTimer() {
  try { beepCtx = beepCtx || new (window.AudioContext || window.webkitAudioContext)(); beepCtx.resume(); } catch { /* no audio */ }
  timer = { end: Date.now() + S.settings.rest * 1000, dur: S.settings.rest * 1000, done: false };
  renderTimer();
}
function beep() {
  if (!beepCtx) return;
  [0, 0.25, 0.5].forEach((t) => {
    const o = beepCtx.createOscillator(), g = beepCtx.createGain();
    o.frequency.value = 880; o.connect(g); g.connect(beepCtx.destination);
    g.gain.setValueAtTime(0.25, beepCtx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, beepCtx.currentTime + t + 0.18);
    o.start(beepCtx.currentTime + t); o.stop(beepCtx.currentTime + t + 0.2);
  });
}
function renderTimer() {
  const el = $('#timer');
  document.body.classList.toggle('has-timer', !!timer);
  if (!timer) { el.hidden = true; el.innerHTML = ''; return; }
  const left = timer.end - Date.now();
  if (left <= 0 && !timer.done) {
    timer.done = true; beep(); navigator.vibrate?.([200, 100, 200]);
    setTimeout(() => { if (timer?.done) { timer = null; renderTimer(); } }, 6000);
  }
  el.hidden = false;
  el.innerHTML = `<div class="bar ${timer.done ? 'done' : ''}"><div class="prog" style="width:${timer.done ? 100 : (1 - left / timer.dur) * 100}%"></div>
    <div class="t">${timer.done ? 'Rest over' : fmtTime(Math.ceil(left / 1000))}<small>${timer.done ? 'next set!' : 'rest'}</small></div>
    ${timer.done ? '' : '<button data-a="timerAdd" data-d="-15" aria-label="15 seconds less">−15</button><button data-a="timerAdd" data-d="15" aria-label="15 seconds more">+15</button>'}<button data-a="timerStop" aria-label="Stop timer">${icon('x', 18)}</button></div>`;
}
setInterval(() => { if (timer && !timer.done) renderTimer(); }, 250);

// ---------- sync with the server (optional) ----------
// Data is always saved on the device first; this sends it to the server, which merges it with what other
// devices sent and returns the result. Offline is fine: changes go up the next time the server answers.
const SYNC_URL = 'api/sync';
// `off` is set when there's no sync server at all (e.g. on a static host like GitHub Pages).
// The app then works on this device only and stops trying.
const sync = { ok: null, at: 0, err: '', busy: false, again: false, timer: 0, off: false };
function scheduleSync(delay = 1200) { if (sync.off) return; clearTimeout(sync.timer); sync.timer = setTimeout(doSync, delay); }
async function doSync() {
  if (sync.off) return;
  if (sync.busy) { sync.again = true; return; }
  sync.busy = true;
  try {
    const res = await fetch(SYNC_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(S), cache: 'no-store' });
    if ([404, 405, 501].includes(res.status)) { sync.off = true; return; }
    if (!res.ok) throw new Error(`server said ${res.status}`);
    const remote = await res.json();
    const before = JSON.stringify(S);
    S = LiftlogMerge.merge(S, remote); // keep anything changed here while the request was in flight
    if (JSON.stringify(S) !== before) { store(); renderSoon(); }
    Object.assign(sync, { ok: true, at: now(), err: '' });
  } catch (err) {
    Object.assign(sync, { ok: false, err: err.message });
  } finally {
    sync.busy = false;
    if (sync.again) { sync.again = false; scheduleSync(200); }
    const el = $('#syncStatus');
    if (el) el.outerHTML = syncStatus();
  }
}
function syncStatus() {
  if (sync.off) return `<div class="sync-row" id="syncStatus">${icon('check', 20, 'ok')}<span class="grow small">Saved on this device only. Use Export backup to move your data to another device.</span></div>`;
  const when = sync.at ? new Date(sync.at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '';
  const [ic, cls, text] = sync.ok === null ? ['sync', '', 'Connecting to your server…']
    : sync.ok ? ['check', 'ok', `Synced with your server · ${when}`]
      : ['alert', 'bad', `Can’t reach the server${when ? ` (last synced ${when})` : ''}. Changes are saved on this device and will sync when it’s back.`];
  return `<div class="sync-row" id="syncStatus">${icon(ic, 20, cls)}<span class="grow small">${esc(text)}</span><button class="chip" data-a="syncNow">Sync now</button></div>`;
}
A.syncNow = () => { sync.ok = sync.ok ?? null; scheduleSync(0); toast('Syncing…'); };
// Re-render after a sync brought changes, but not while someone is typing or a sheet is open.
let renderPending = false;
function renderSoon() {
  const a = document.activeElement;
  if (sheetEl.open || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) { renderPending = true; return; }
  renderPending = false; render();
}
document.addEventListener('focusout', () => setTimeout(() => { if (renderPending) renderSoon(); }, 150));
setInterval(() => { if (!document.hidden) scheduleSync(0); }, 30000);

// ---------- sheet & toast ----------
const sheetEl = $('#sheet');
function sheet(html) { sheetEl.innerHTML = `<div class="sheet-in">${html}</div>`; if (!sheetEl.open) sheetEl.showModal(); }
function closeSheet() { if (sheetEl.open) sheetEl.close(); if (renderPending) setTimeout(renderSoon, 0); }
sheetEl.addEventListener('click', (e) => { if (e.target === sheetEl) closeSheet(); });
function toast(msg, ic) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = Object.assign(document.createElement('div'), { className: 'toast', innerHTML: `${ic ? icon(ic, 18) : ''}<span>${esc(msg)}</span>` });
  document.body.append(t);
  setTimeout(() => t.remove(), 2500);
}

// ---------- events ----------
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const fn = A[el.dataset.a];
  if (fn) { e.preventDefault(); fn(el, e); }
});
// Enter in the track form saves the set.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.closest?.('main') && e.target.id?.startsWith('f-') && cur().v === 'ex') { e.preventDefault(); A.saveSet(); }
});
// Keep "Today" right if the app stays open past midnight.
document.addEventListener('visibilitychange', () => { if (!document.hidden) { renderSoon(); scheduleSync(0); } });
window.addEventListener('storage', (e) => { if (e.key === KEY) { S = load(); render(); } });

history.replaceState({ depth: 1 }, '');
save();
render();
