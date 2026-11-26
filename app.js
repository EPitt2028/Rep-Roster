'use strict';

/* ------------------------------------------------------------------
   Rep Roster — fixed four-day plan. Everything is stored on this
   device only (localStorage). No accounts, no server.
   ------------------------------------------------------------------ */

// ---------- The sessions (fixed on purpose) ----------

const KNEE_TUCKS = {
  name: 'Seated knee tucks',
  sets: '4 × 15',
  note: 'Sets 1–2: both knees to chest. Sets 3–4: alternate one leg at a time.',
  log: { id: 'knee-tucks', type: 'reps' }
};

const SESSIONS = {
  lower: {
    title: 'Lower day',
    subtitle: 'Glutes & legs',
    blocks: [
      { id: 'warmup', label: 'Warm-up', items: [
        { name: 'Dynamic hip opener & mobility routine' }
      ]},
      { id: 'b1', label: 'Block 1', items: [
        { name: 'Hip thrusts', sets: '4 × 10', log: { id: 'hip-thrust', type: 'weight' } }
      ]},
      { id: 'b2', label: 'Block 2', items: [
        { name: 'Romanian deadlifts', sets: '3 × 10', log: { id: 'romanian-deadlift', type: 'weight' } }
      ]},
      { id: 'b3', label: 'Block 3', choices: [
        { key: 'bss', label: 'Split squats', items: [
          { name: 'Bulgarian split squats', sets: '3 × 12', log: { id: 'bulgarian-split-squat', type: 'weight' } }
        ]},
        { key: 'stepup', label: 'Step-ups', items: [
          { name: 'Cable step-ups', sets: '3 × 12', log: { id: 'cable-step-up', type: 'weight' } }
        ]}
      ]},
      { id: 'b4', label: 'Block 4', choices: [
        { key: 'kickback', label: 'Kickbacks', items: [
          { name: 'Cable kickbacks', sets: '3 × 15', log: { id: 'cable-kickback', type: 'weight' } }
        ]},
        { key: 'abduction', label: 'Abduction', items: [
          { name: 'Hip abduction machine', sets: '3 × 15', log: { id: 'hip-abduction', type: 'weight' } }
        ]}
      ]},
      { id: 'core', label: 'Core', items: [KNEE_TUCKS] },
      { id: 'cardio', label: 'Cardio', items: [
        { name: 'Treadmill walk', sets: '10–15 min', note: 'Flat or incline.' }
      ]},
      { id: 'cooldown', label: 'Cool-down', items: [
        { name: 'Static lower-body & glute stretch' }
      ]}
    ]
  },

  upper: {
    title: 'Upper day',
    subtitle: 'Back & arms',
    blocks: [
      { id: 'warmup', label: 'Warm-up', items: [
        { name: 'Band warm-up for arms & back' },
        { name: 'Assisted pull-ups', sets: '2 × 10', note: 'Wide grip and close grip.' }
      ]},
      { id: 'b1', label: 'Block 1', items: [
        { name: 'Wide-grip lat pulldowns', sets: '4 × 10', log: { id: 'lat-pulldown', type: 'weight' } }
      ]},
      { id: 'b2', label: 'Block 2', items: [
        { name: 'Seated cable rows', sets: '3 × 12', log: { id: 'seated-cable-row', type: 'weight' } }
      ]},
      { id: 'b3', label: 'Block 3', items: [
        { name: 'Straight-arm pulldowns', sets: '3 × 12', log: { id: 'straight-arm-pulldown', type: 'weight' } }
      ]},
      { id: 'b4', label: 'Block 4', items: [
        { name: 'Face pulls', sets: '3 × 15', log: { id: 'face-pull', type: 'weight' } }
      ]},
      { id: 'b5', label: 'Block 5', items: [
        { name: 'Lateral raises', sets: '3 × 10', log: { id: 'lateral-raise', type: 'weight' } }
      ]},
      { id: 'b6', label: 'Block 6 · Superset', note: 'Do these back to back.', items: [
        { name: 'Dumbbell bicep curls', sets: '2–3 × 12–15', log: { id: 'dumbbell-curl', type: 'weight' } },
        { name: 'Cable tricep extensions', sets: '2–3 × 12–15', log: { id: 'cable-tricep-extension', type: 'weight' } }
      ]},
      { id: 'core', label: 'Core', items: [KNEE_TUCKS] },
      { id: 'cardio', label: 'Cardio', items: [
        { name: 'Incline walk or stair stepper', sets: '20 min' }
      ]},
      { id: 'cooldown', label: 'Cool-down', items: [
        { name: 'Static upper-body stretch' }
      ]}
    ]
  },

  rest: {
    title: 'Rest day',
    subtitle: 'Recover & move',
    mode: {
      label: 'Today’s rest day',
      options: [
        { key: 'A', label: 'Mobility only' },
        { key: 'B', label: '+ Core & cardio' }
      ]
    },
    blocks: [
      { id: 'mobility', label: 'Mobility', items: [
        { name: 'Stretching and hip mobility routine' }
      ]},
      { id: 'core', label: 'Optional core', when: 'B', items: [KNEE_TUCKS] },
      { id: 'cardio', label: 'Optional cardio', when: 'B', items: [
        { name: 'Incline walk or stair stepper', sets: '20 min' }
      ]}
    ]
  }
};

// ---------- Storage (this device only) ----------

const KEY_DAY = 'repRoster.day.v1';   // today's ticks + toggles, reset each day
const KEY_LOGS = 'repRoster.logs.v1'; // weight/reps history, kept forever
const HISTORY_SHOWN = 3;

function todayStr() {
  const d = new Date();
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    toast('Couldn’t save on this device.');
    return false;
  }
}

// Today's state. If the stored date isn't today, start fresh:
// all Done boxes clear, every toggle goes back to its default,
// and every session goes back to its usual block order.
function getDay() {
  let day = readJSON(KEY_DAY, null);
  if (!day || day.date !== todayStr()) {
    day = { date: todayStr(), done: {}, toggles: {}, order: {} };
    writeJSON(KEY_DAY, day);
  }
  if (!day.order) day.order = {};
  return day;
}

// Block order for a session today (block ids). Falls back to the usual order.
function getOrder(sessionKey, blocks) {
  const ids = blocks.map(b => b.id);
  const saved = (getDay().order[sessionKey] || []).filter(id => ids.includes(id));
  ids.forEach(id => { if (!saved.includes(id)) saved.push(id); });
  return saved;
}

function setOrder(sessionKey, ids) {
  const day = getDay();
  day.order[sessionKey] = ids;
  writeJSON(KEY_DAY, day);
}

function clearOrder(sessionKey) {
  const day = getDay();
  delete day.order[sessionKey];
  writeJSON(KEY_DAY, day);
}

function setDone(sessionKey, blockId, value) {
  const day = getDay();
  const k = sessionKey + ':' + blockId;
  if (value) day.done[k] = true; else delete day.done[k];
  writeJSON(KEY_DAY, day);
}

function isDone(sessionKey, blockId) {
  return !!getDay().done[sessionKey + ':' + blockId];
}

function getToggle(toggleId, defaultKey) {
  return getDay().toggles[toggleId] || defaultKey;
}

function setToggle(toggleId, value) {
  const day = getDay();
  day.toggles[toggleId] = value;
  writeJSON(KEY_DAY, day);
}

function getLogs(exerciseId) {
  const all = readJSON(KEY_LOGS, {});
  return Array.isArray(all[exerciseId]) ? all[exerciseId] : [];
}

function addLog(exerciseId, entry) {
  const all = readJSON(KEY_LOGS, {});
  if (!Array.isArray(all[exerciseId])) all[exerciseId] = [];
  all[exerciseId].push(entry);
  return writeJSON(KEY_LOGS, all);
}

// Entries are identified by their "at" timestamp (set when first saved).
function updateLog(exerciseId, at, changes) {
  const all = readJSON(KEY_LOGS, {});
  const list = Array.isArray(all[exerciseId]) ? all[exerciseId] : [];
  const entry = list.find(e => e.at === at);
  if (!entry) return false;
  Object.assign(entry, changes);
  return writeJSON(KEY_LOGS, all);
}

function deleteLog(exerciseId, at) {
  const all = readJSON(KEY_LOGS, {});
  const list = Array.isArray(all[exerciseId]) ? all[exerciseId] : [];
  all[exerciseId] = list.filter(e => e.at !== at);
  return writeJSON(KEY_LOGS, all);
}

// ---------- Small DOM helper (no innerHTML, so nothing is ever parsed as code) ----------

function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => t.classList.remove('show'), 2200);
}

// ---------- Segmented toggle (used for swaps and the rest-day mode) ----------

function segmented(name, options, current, onChange) {
  return h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': name },
    options.map(opt => h('button', {
      type: 'button',
      role: 'radio',
      'aria-checked': String(opt.key === current),
      class: opt.key === current ? 'seg on' : 'seg',
      onclick: () => { if (opt.key !== current) onChange(opt.key); }
    }, opt.label))
  );
}

// ---------- Exercise item (+ optional logger) ----------

function renderItem(item, rerender) {
  const wrap = h('div', { class: 'item' },
    h('div', { class: 'item-head' },
      h('span', { class: 'item-name' }, item.name),
      item.sets ? h('span', { class: 'pill' }, item.sets) : null
    ),
    item.note ? h('p', { class: 'note' }, item.note) : null
  );

  if (!item.log) return wrap;

  const { id, type } = item.log;
  const history = getLogs(id).slice(-HISTORY_SHOWN).reverse();
  const entryText = (e) => type === 'weight' ? `${e.weight} lb × ${e.reps}` : `${e.reps} reps`;

  // One saved entry: shows the values plus an Edit button that opens
  // an inline form to change or delete it.
  const historyRow = (e) => {
    const li = h('li');
    const showRow = () => {
      li.className = '';
      li.replaceChildren(
        h('span', { class: 'h-date' }, formatDate(e.date)),
        h('span', { class: 'h-val' }, entryText(e)),
        h('button', {
          type: 'button', class: 'edit-btn',
          'aria-label': `Edit ${item.name} entry from ${formatDate(e.date)}`,
          onclick: showEdit
        }, 'Edit')
      );
    };
    const showEdit = () => {
      const f = logFields(type, e);
      li.className = 'editing';
      li.replaceChildren(h('form', { class: 'log-form', onsubmit: (ev) => {
          ev.preventDefault();
          const values = f.read();
          if (values && updateLog(id, e.at, values)) { toast('Entry updated.'); rerender(); }
        }},
        h('p', { class: 'edit-title' }, 'Edit entry from ' + formatDate(e.date)),
        f.fields,
        h('div', { class: 'form-actions' },
          h('button', { type: 'submit', class: 'btn primary' }, 'Save'),
          h('button', { type: 'button', class: 'btn', onclick: showRow }, 'Cancel')
        ),
        h('button', { type: 'button', class: 'btn danger', onclick: () => {
          if (confirm(`Delete ${entryText(e)} from ${formatDate(e.date)}? This can’t be undone.`) && deleteLog(id, e.at)) {
            toast('Entry deleted.'); rerender();
          }
        }}, 'Delete entry')
      ));
      f.first.focus();
    };
    showRow();
    return li;
  };

  const histList = history.length
    ? h('ol', { class: 'history', 'aria-label': 'Last entries for ' + item.name }, history.map(historyRow))
    : h('p', { class: 'history-empty' }, 'No entries yet.');

  // New-entry form, hidden until "Log this" is tapped
  const f = logFields(type, null);
  const form = h('form', { class: 'log-form', hidden: true, onsubmit: (ev) => {
      ev.preventDefault();
      const values = f.read();
      if (!values) return;
      if (addLog(id, Object.assign({ date: todayStr(), at: Date.now() }, values))) {
        toast('Logged.');
        rerender();
      }
    }},
    f.fields,
    h('div', { class: 'form-actions' },
      h('button', { type: 'submit', class: 'btn primary' }, 'Save'),
      h('button', { type: 'button', class: 'btn', onclick: () => {
        form.hidden = true; logBtn.hidden = false;
      }}, 'Cancel')
    )
  );

  const logBtn = h('button', { type: 'button', class: 'btn log-btn', onclick: () => {
    form.hidden = false; logBtn.hidden = true;
    f.first.focus();
  }}, 'Log this');

  wrap.append(h('div', { class: 'log' }, logBtn, form, histList));
  return wrap;
}

// Weight/reps inputs shared by the "Log this" form and the edit form.
// read() checks the values and returns { weight?, reps }, or null if invalid.
function logFields(type, entry) {
  const weightInput = type === 'weight'
    ? h('input', { type: 'number', inputmode: 'decimal', step: 'any', min: '0', placeholder: '0',
        'aria-label': 'Weight in pounds', required: true, value: entry ? entry.weight : null })
    : null;
  const repsInput = h('input', { type: 'number', inputmode: 'numeric', step: '1', min: '1', placeholder: '0',
    'aria-label': 'Reps', required: true, value: entry ? entry.reps : null });

  return {
    first: weightInput || repsInput,
    fields: [
      weightInput ? h('label', { class: 'field' }, h('span', null, 'Weight (lb)'), weightInput) : null,
      h('label', { class: 'field' }, h('span', null, 'Reps'), repsInput)
    ],
    read() {
      const reps = Number(repsInput.value);
      if (repsInput.value === '' || !Number.isInteger(reps) || reps <= 0) {
        toast('Enter reps as a whole number.'); repsInput.focus(); return null;
      }
      if (!weightInput) return { reps };
      const weight = Number(weightInput.value);
      if (weightInput.value === '' || !Number.isFinite(weight) || weight < 0) {
        toast('Enter a weight in lb.'); weightInput.focus(); return null;
      }
      return { weight, reps };
    }
  };
}

// ---------- Block card ----------

// pos = { first, last, move(dir) } for the up/down arrows
function renderBlock(sessionKey, block, pos) {
  const card = h('section', { class: 'block', 'data-block': block.id });

  const rerender = () => card.replaceWith(renderBlock(sessionKey, block, pos));

  const done = isDone(sessionKey, block.id);
  if (done) card.classList.add('done');

  const checkbox = h('input', { type: 'checkbox', checked: done, onchange: (ev) => {
    setDone(sessionKey, block.id, ev.target.checked);
    card.classList.toggle('done', ev.target.checked);
  }});

  card.append(h('header', { class: 'block-head' },
    h('h2', { class: 'block-label' }, block.label),
    h('div', { class: 'move' },
      h('button', { type: 'button', class: 'move-btn move-up', disabled: pos.first,
        'aria-label': 'Move ' + block.label + ' up', onclick: () => pos.move(-1) }, '▲'),
      h('button', { type: 'button', class: 'move-btn move-down', disabled: pos.last,
        'aria-label': 'Move ' + block.label + ' down', onclick: () => pos.move(1) }, '▼')
    ),
    h('label', { class: 'done-box' }, checkbox, h('span', null, 'Done'))
  ));

  if (block.note) card.append(h('p', { class: 'note' }, block.note));

  let items = block.items;
  if (block.choices) {
    const toggleId = sessionKey + ':' + block.id;
    const current = getToggle(toggleId, block.choices[0].key);
    const choice = block.choices.find(c => c.key === current) || block.choices[0];
    card.append(segmented(block.label + ' exercise', block.choices, choice.key, (key) => {
      setToggle(toggleId, key);
      rerender();
    }));
    items = choice.items;
  }

  items.forEach(item => card.append(renderItem(item, rerender)));
  return card;
}

// ---------- Progress (weight over time) ----------

const KEY_PROGRESS = 'repRoster.progress.v1'; // which exercises are picked on the chart
// Three at a time: these three colours were checked as clearly different from
// each other (including for colour-blind viewers) on the app's dark background;
// no fourth colour passed that check.
const MAX_SERIES = 3;

// Fixed series styles. Colour + marker shape together, so lines never rely on
// colour alone. A picked exercise keeps its slot until un-picked, so adding or
// removing another exercise never repaints the ones already on the chart.
const SERIES_STYLES = [
  { color: '#3987e5', shape: 'circle' },
  { color: '#d95926', shape: 'square' },
  { color: '#199e70', shape: 'triangle' }
];

// Every exercise that logs a weight, in session order (swap options included).
function weightedExercises() {
  const out = [];
  const seen = new Set();
  for (const day of ['lower', 'upper']) {
    for (const b of SESSIONS[day].blocks) {
      const groups = b.choices ? b.choices.map(c => c.items) : [b.items];
      for (const items of groups) for (const it of items) {
        if (it.log && it.log.type === 'weight' && !seen.has(it.log.id)) {
          seen.add(it.log.id);
          out.push({ id: it.log.id, name: it.name, day });
        }
      }
    }
  }
  return out;
}

function dayNumber(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
}

// One point per day: the heaviest set logged that day.
function dailyBest(exerciseId) {
  const byDate = {};
  for (const e of getLogs(exerciseId)) {
    if (typeof e.weight !== 'number' || !e.date) continue;
    const cur = byDate[e.date];
    if (!cur || e.weight > cur.weight || (e.weight === cur.weight && e.reps > cur.reps)) byDate[e.date] = e;
  }
  return Object.values(byDate)
    .map(e => ({ date: e.date, t: dayNumber(e.date), weight: e.weight, reps: e.reps }))
    .sort((a, b) => a.t - b.t);
}

// Picked exercises as [{ id, slot }]. First visit: the most recently logged exercise.
function getPicked() {
  // Only exercises that still have a logged weight can stay picked.
  const valid = new Set(weightedExercises().filter(x => dailyBest(x.id).length).map(x => x.id));
  const stored = readJSON(KEY_PROGRESS, null);
  if (stored && Array.isArray(stored.picked)) {
    return stored.picked.filter(p => valid.has(p.id) && p.slot >= 0 && p.slot < MAX_SERIES);
  }
  let latest = null;
  for (const x of weightedExercises()) {
    for (const e of getLogs(x.id)) {
      if (typeof e.weight === 'number' && (!latest || e.at > latest.at)) latest = { id: x.id, at: e.at };
    }
  }
  return latest ? [{ id: latest.id, slot: 0 }] : [];
}

function togglePicked(id) {
  let picked = getPicked();
  if (picked.some(p => p.id === id)) {
    picked = picked.filter(p => p.id !== id);
  } else {
    if (picked.length >= MAX_SERIES) { toast(`Pick up to ${MAX_SERIES} at a time.`); return; }
    const used = new Set(picked.map(p => p.slot));
    let slot = 0;
    while (used.has(slot)) slot++;
    picked.push({ id, slot });
  }
  writeJSON(KEY_PROGRESS, { picked });
  render();
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function s(tag, attrs, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v !== null && v !== undefined) el.setAttribute(k, v);
  for (const c of children.flat()) if (c) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}

// Marker shape centred on (x, y). size ≈ 9px across.
function marker(shape, x, y, color, ring) {
  const common = { fill: color, stroke: ring, 'stroke-width': 2 };
  if (shape === 'square') return s('rect', Object.assign({ x: x - 4.5, y: y - 4.5, width: 9, height: 9, rx: 1.5 }, common));
  if (shape === 'triangle') return s('path', Object.assign({ d: `M${x},${y - 5.5} L${x + 5.5},${y + 4.5} L${x - 5.5},${y + 4.5} Z`, 'stroke-linejoin': 'round' }, common));
  if (shape === 'diamond') return s('path', Object.assign({ d: `M${x},${y - 6} L${x + 6},${y} L${x},${y + 6} L${x - 6},${y} Z`, 'stroke-linejoin': 'round' }, common));
  return s('circle', Object.assign({ cx: x, cy: y, r: 4.5 }, common));
}

// Small line-and-marker key, used in the legend, readout and chips.
function seriesKey(style) {
  return s('svg', { class: 'key', width: 28, height: 14, viewBox: '0 0 28 14', 'aria-hidden': 'true' },
    s('line', { x1: 1, y1: 7, x2: 27, y2: 7, stroke: style.color, 'stroke-width': 2, 'stroke-linecap': 'round' }),
    marker(style.shape, 14, 7, style.color, 'none'));
}

function niceStep(range, target) {
  const raw = range / target;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow;
}

const fmtShortDate = (t, withYear) => new Date(t * 86400000).toLocaleDateString(undefined,
  withYear ? { month: 'short', year: '2-digit', timeZone: 'UTC' } : { month: 'short', day: 'numeric', timeZone: 'UTC' });

// Draws the line chart into `box` at its real pixel width, so text stays true size.
function drawChart(box, readout, series) {
  const W = Math.max(280, Math.round(box.clientWidth));
  const H = 260;
  const m = { top: 14, right: 18, bottom: 34, left: 48 };
  const iw = W - m.left - m.right, ih = H - m.top - m.bottom;

  const all = series.flatMap(sr => sr.points);
  let tMin = Math.min(...all.map(p => p.t)), tMax = Math.max(...all.map(p => p.t));
  if (tMax - tMin < 6) { const mid = (tMin + tMax) / 2; tMin = mid - 3; tMax = mid + 3; }
  const tPad = (tMax - tMin) * 0.04;
  tMin -= tPad; tMax += tPad;

  let wMin = Math.min(...all.map(p => p.weight)), wMax = Math.max(...all.map(p => p.weight));
  if (wMax - wMin < 10) { wMin -= 5; wMax += 5; }
  const step = niceStep(wMax - wMin, 4);
  const yMin = Math.max(0, Math.floor(wMin / step) * step);
  const yMax = Math.ceil(wMax / step) * step;

  const x = t => m.left + (t - tMin) / (tMax - tMin) * iw;
  const y = w => m.top + (1 - (w - yMin) / (yMax - yMin)) * ih;

  const svg = s('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, class: 'chart-svg', role: 'img',
    'aria-label': 'Line chart of weight in pounds over time for ' + series.map(sr => sr.name).join(', ') });

  // Grid + y ticks
  const yTicks = s('g', { class: 'y-ticks' });
  for (let v = yMin; v <= yMax + step / 1000; v += step) {
    const yy = y(v);
    yTicks.append(
      s('line', { x1: m.left, x2: W - m.right, y1: yy, y2: yy, class: v === yMin ? 'axis' : 'grid' }),
      s('text', { x: m.left - 8, y: yy, 'text-anchor': 'end', 'dominant-baseline': 'middle', class: 'tick' },
        Number.isInteger(step) ? String(v) : v.toFixed(1))
    );
  }
  svg.append(yTicks);

  // X ticks: up to 4 evenly spaced dates
  const span = tMax - tMin;
  const withYear = span > 330;
  const nX = Math.min(4, Math.max(2, Math.floor(iw / 75)));
  const xTicks = s('g', { class: 'x-ticks' });
  for (let i = 0; i < nX; i++) {
    const t = Math.round(tMin + tPad + (span - 2 * tPad) * (i / (nX - 1)));
    const xx = Math.min(W - m.right - 22, Math.max(m.left + 22, x(t)));
    xTicks.append(s('text', { x: xx, y: H - 10, 'text-anchor': 'middle', class: 'tick' }, fmtShortDate(t, withYear)));
  }
  svg.append(xTicks);

  // Lines + markers
  const ring = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim() || '#20232b';
  for (const sr of series) {
    if (sr.points.length > 1) {
      svg.append(s('path', { d: sr.points.map((p, i) => (i ? 'L' : 'M') + x(p.t).toFixed(1) + ',' + y(p.weight).toFixed(1)).join(' '),
        fill: 'none', stroke: sr.style.color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    }
  }
  for (const sr of series) {
    const g = s('g');
    sr.points.forEach(p => g.append(marker(sr.style.shape, x(p.t), y(p.weight), sr.style.color, ring)));
    svg.append(g);
  }

  // Crosshair + tap/drag readout (snaps to the nearest logged date)
  const dates = [...new Set(all.map(p => p.t))].sort((a, b) => a - b);
  const cross = s('line', { y1: m.top, y2: m.top + ih, class: 'crosshair', visibility: 'hidden' });
  const focusDots = s('g');
  svg.append(cross, focusDots);

  const defaultReadout = () => readout.replaceChildren(h('span', { class: 'readout-hint' }, 'Tap or drag on the chart to see values.'));
  let idx = -1;
  const show = (i) => {
    idx = Math.max(0, Math.min(dates.length - 1, i));
    const t = dates[idx];
    cross.setAttribute('x1', x(t)); cross.setAttribute('x2', x(t));
    cross.setAttribute('visibility', 'visible');
    focusDots.replaceChildren();
    const rows = [];
    for (const sr of series) {
      const p = sr.points.find(pt => pt.t === t);
      if (!p) continue;
      const mk = marker(sr.style.shape, x(t), y(p.weight), sr.style.color, ring);
      mk.setAttribute('transform', `translate(${x(t)},${y(p.weight)}) scale(1.5) translate(${-x(t)},${-y(p.weight)})`);
      focusDots.append(mk);
      rows.push(h('div', { class: 'readout-row' }, seriesKey(sr.style),
        h('strong', null, `${p.weight} lb × ${p.reps}`), h('span', { class: 'readout-name' }, sr.name)));
    }
    readout.replaceChildren(h('div', { class: 'readout-date' }, formatDate(sr0date(t))), ...rows);
  };
  const sr0date = t => new Date(t * 86400000).toISOString().slice(0, 10);
  const nearest = (clientX) => {
    const r = svg.getBoundingClientRect();
    const px = clientX - r.left;
    let best = 0;
    dates.forEach((t, i) => { if (Math.abs(x(t) - px) < Math.abs(x(dates[best]) - px)) best = i; });
    return best;
  };

  const hit = s('rect', { x: m.left - 10, y: 0, width: iw + 20, height: H, fill: 'transparent', class: 'hit' });
  // preventDefault keeps a tap from focusing the chart (the focus ring is for keyboard use).
  hit.addEventListener('pointerdown', ev => { ev.preventDefault(); show(nearest(ev.clientX)); });
  hit.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse' || ev.buttons) show(nearest(ev.clientX)); });
  svg.append(hit);

  svg.setAttribute('tabindex', '0');
  svg.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowRight') { show(idx < 0 ? 0 : idx + 1); ev.preventDefault(); }
    if (ev.key === 'ArrowLeft') { show(idx < 0 ? dates.length - 1 : idx - 1); ev.preventDefault(); }
  });

  // Start on the latest date so the newest numbers are visible straight away.
  box.replaceChildren(svg);
  if (dates.length) show(dates.length - 1); else defaultReadout();
}

function renderProgress() {
  const exercises = weightedExercises();
  const picked = getPicked();
  const hasAny = exercises.some(x => dailyBest(x.id).length);

  const main = h('main', { class: 'session progress' },
    h('header', { class: 'session-head' },
      h('a', { class: 'back', href: '#', 'aria-label': 'Back to day picker' }, '‹ Days'),
      h('h1', null, 'Progress')
    )
  );

  if (!hasAny) {
    main.append(h('div', { class: 'block empty' },
      h('p', null, 'No weights logged yet.'),
      h('p', { class: 'note' }, 'Tap “Log this” on a Lower or Upper day exercise and your weights will show up here.')));
    return main;
  }

  // Picker: only exercises that have at least one logged weight
  const pickedMap = new Map(picked.map(p => [p.id, p.slot]));
  const logged = exercises.filter(x => dailyBest(x.id).length);
  const chip = (x) => {
    const slot = pickedMap.get(x.id);
    const on = slot !== undefined;
    return h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on),
        onclick: () => togglePicked(x.id) },
      on ? seriesKey(SERIES_STYLES[slot]) : null,
      h('span', null, x.name));
  };
  const group = (day, label) => {
    const list = logged.filter(x => x.day === day);
    return list.length ? [h('p', { class: 'picker-day' }, label), h('div', { class: 'chips' }, list.map(chip))] : [];
  };
  main.append(h('section', { class: 'picker', 'aria-label': 'Choose exercises' },
    h('p', { class: 'mode-label' }, `Exercises · pick up to ${MAX_SERIES}`),
    group('lower', 'Lower'),
    group('upper', 'Upper'),
    logged.length < exercises.length
      ? h('p', { class: 'picker-hint' }, 'Other exercises appear here once you log a weight for them.')
      : null
  ));

  // Series in slot order (so legend order is stable)
  const series = picked
    .map(p => ({ id: p.id, name: exercises.find(x => x.id === p.id).name, style: SERIES_STYLES[p.slot], slot: p.slot, points: dailyBest(p.id) }))
    .filter(sr => sr.points.length)
    .sort((a, b) => a.slot - b.slot);

  if (!series.length) {
    main.append(h('div', { class: 'block empty' }, h('p', null, 'Pick an exercise above to see its chart.')));
    return main;
  }

  const card = h('section', { class: 'block chart-card' });
  card.append(h('h2', { class: 'chart-title' }, series.length === 1 ? series[0].name : 'Weight over time'));
  card.append(h('p', { class: 'note' }, 'Heaviest set each day, in pounds.'));

  if (series.length > 1) {
    card.append(h('ul', { class: 'legend', 'aria-label': 'Legend' },
      series.map(sr => h('li', null, seriesKey(sr.style), h('span', null, sr.name)))));
  }

  const readout = h('div', { class: 'readout', 'aria-live': 'polite' });
  const box = h('div', { class: 'chart-box' });
  card.append(readout, box);

  // Table view (same numbers, no chart needed)
  card.append(h('details', { class: 'table-view' },
    h('summary', null, 'Show as table'),
    series.map(sr => h('div', { class: 'table-block' },
      h('p', { class: 'table-name' }, seriesKey(sr.style), h('span', null, sr.name)),
      h('table', null,
        h('thead', null, h('tr', null, h('th', null, 'Date'), h('th', null, 'Weight'), h('th', null, 'Reps'))),
        h('tbody', null, sr.points.slice().reverse().map(p =>
          h('tr', null, h('td', null, formatDate(p.date)), h('td', null, p.weight + ' lb'), h('td', null, p.reps))))
      )))
  ));

  main.append(card);

  main._afterMount = () => {
    drawChart(box, readout, series);
    let lastW = box.clientWidth;
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => {
        if (Math.abs(box.clientWidth - lastW) > 4 && box.isConnected) { lastW = box.clientWidth; drawChart(box, readout, series); }
      }).observe(box);
    }
  };
  return main;
}

// ---------- Views ----------

function renderHome() {
  const btn = (key, cls) => h('a', { class: 'day-btn ' + cls, href: '#' + key },
    h('span', { class: 'day-title' }, SESSIONS[key].title.replace(' day', '')),
    h('span', { class: 'day-sub' }, SESSIONS[key].subtitle)
  );
  return h('main', { class: 'home' },
    h('header', { class: 'home-head' },
      h('h1', null, 'Rep Roster'),
      h('p', { class: 'today' }, new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }))
    ),
    h('p', { class: 'prompt' }, 'What’s today?'),
    h('nav', { class: 'day-buttons' },
      btn('lower', 'lower'),
      btn('upper', 'upper'),
      btn('rest', 'rest'),
      h('a', { class: 'day-btn progress-btn', href: '#progress' },
        h('span', { class: 'day-title' }, 'Progress'),
        h('span', { class: 'day-sub' }, 'Weight over time'))
    )
  );
}

function renderSession(key) {
  const s = SESSIONS[key];
  const main = h('main', { class: 'session ' + key },
    h('header', { class: 'session-head' },
      h('a', { class: 'back', href: '#', 'aria-label': 'Back to day picker' }, '‹ Days'),
      h('h1', null, s.title)
    )
  );

  let mode = null;
  if (s.mode) {
    const toggleId = key + ':mode';
    mode = getToggle(toggleId, s.mode.options[0].key);
    main.append(h('div', { class: 'mode' },
      h('p', { class: 'mode-label' }, s.mode.label),
      segmented(s.mode.label, s.mode.options, mode, (val) => {
        setToggle(toggleId, val);
        render();
      })
    ));
  }

  const fullOrder = getOrder(key, s.blocks);
  const visible = fullOrder
    .map(id => s.blocks.find(b => b.id === id))
    .filter(b => !b.when || b.when === mode);

  const reordered = fullOrder.join() !== s.blocks.map(b => b.id).join();
  if (reordered) {
    main.append(h('div', { class: 'order-note' },
      h('span', null, 'Order changed for today.'),
      h('button', { type: 'button', class: 'link-btn', onclick: () => {
        clearOrder(key); render(); toast('Back to the usual order.');
      }}, 'Reset order')
    ));
  }

  visible.forEach((b, i) => main.append(renderBlock(key, b, {
    first: i === 0,
    last: i === visible.length - 1,
    move: (dir) => moveBlock(key, b.id, dir, visible.map(v => v.id))
  })));

  return main;
}

// Swap a block with its visible neighbour, save for today, and keep it in view.
function moveBlock(sessionKey, blockId, dir, visibleIds) {
  const s = SESSIONS[sessionKey];
  const order = getOrder(sessionKey, s.blocks);
  const neighbour = visibleIds[visibleIds.indexOf(blockId) + dir];
  if (!neighbour) return;
  const a = order.indexOf(blockId), b = order.indexOf(neighbour);
  [order[a], order[b]] = [order[b], order[a]];
  setOrder(sessionKey, order);
  render();

  const card = document.querySelector(`[data-block="${blockId}"]`);
  if (!card) return;
  card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  card.classList.add('moved');
  setTimeout(() => card.classList.remove('moved'), 600);
  const same = card.querySelector(dir < 0 ? '.move-up' : '.move-down');
  const other = card.querySelector(dir < 0 ? '.move-down' : '.move-up');
  (same && !same.disabled ? same : other).focus({ preventScroll: true });
}

let renderedDate = null;

function render() {
  const key = location.hash.slice(1);
  const view = key === 'progress' ? renderProgress() : SESSIONS[key] ? renderSession(key) : renderHome();
  document.getElementById('app').replaceChildren(view);
  if (view._afterMount) view._afterMount();
  renderedDate = todayStr();
}

window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

// If the app was left open past midnight, reset when it comes back.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && renderedDate !== todayStr()) render();
});

render();

// ---------- Offline + keep data ----------

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // When a new version has been downloaded, reload once so it shows straight away.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloaded) { reloaded = true; location.reload(); }
  });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(() => {});
}
