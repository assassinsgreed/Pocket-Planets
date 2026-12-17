// Pocket Planets UI: pick → confirm → your fate → browse all four → stats & share.
import { h, clear } from './dom.js';
import { typeInto, setTypewriter } from './typewriter.js';
import { startDaily, startEndless, nextEndlessRound, commitPick } from '../game.js';
import { createStore } from '../storage.js';
import { computeStats } from '../stats.js';
import { shareText, ROMAN } from '../share.js';
import { localDateKey, dayNumber, msUntilLocalMidnight } from '../date.js';
import { mountPlanet, setMotion } from '../render/views.js';
import { startStarfield } from '../render/starfield.js';
import { CONTENT } from '../content/index.js';

const $ = sel => document.querySelector(sel);
const screen = $('#screen');
const statsEl = $('#stats');
const modal = $('#modal');
const store = createStore();

// Debug overrides only work on a local dev server, never on the live site.
const params = new URLSearchParams(location.search);
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
const today = isLocal && /^\d{4}-\d\d-\d\d$/.test(params.get('date') || '') ? params.get('date') : localDateKey();

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let fx = store.getSetting('fx', !reducedMotion);
let daily = startDaily(today, store);
let current = daily;           // the round on screen (daily or endless)
let endlessRun = null;
let sessionNewLore = new Set();
let unmounts = [];

// ── effects toggle ─────────────────────────────────────────────────────────
function applyFx() {
  document.body.classList.toggle('fx', fx);
  setMotion(fx);
  setTypewriter(fx);
  const b = $('#btn-fx');
  b.textContent = `FX: ${fx ? 'On' : 'Off'}`;
  b.setAttribute('aria-pressed', String(fx));
}
$('#btn-fx').addEventListener('click', () => { fx = !fx; store.setSetting('fx', fx); applyFx(); });

// ── helpers ────────────────────────────────────────────────────────────────
function planetCanvas(planet, label) {
  const c = h('canvas', { class: 'planet', role: 'img', 'aria-label': label });
  unmounts.push(mountPlanet(c, planet));
  return c;
}
function resetScreen() { unmounts.forEach(u => u()); unmounts = []; clear(screen); }
function toast(text) {
  const t = h('div', { class: 'toast panel', role: 'status' }, text);
  document.body.append(t);
  setTimeout(() => t.remove(), 2200);
}
function fmtStats(p) {
  const s = p.stats;
  return `${s.tempC} °C · ${s.gravity} g · DAY ${s.dayHours == null ? 'NEVER ENDS' : s.dayHours + ' H'}`;
}
const KIND = { world: 'WORLD', sky: 'SKY', quirk: 'QUIRK', life: 'LIFE', twist: 'TWIST' };

function header() {
  const dl = $('#dayline');
  if (current.mode === 'daily') dl.textContent = `DAY #${dayNumber(today)} · BRIGHTWELL INTERSTELLAR`;
  else dl.textContent = `ENDLESS · ROUND ${current.round + 1}`;
  $('#btn-endless').textContent = current.mode === 'daily' ? 'Endless' : 'Daily';
}

// ── pick screen ────────────────────────────────────────────────────────────
function renderPick() {
  resetScreen(); header();
  if (current.mode === 'endless') screen.append(h('div', { class: 'mode-banner' }, `RUN: SURVIVED ${current.tally.survived} OF ${current.tally.played}`));
  screen.append(h('p', { class: 'intro' },
    h('b', {}, 'Brightwell Interstellar thanks you for volunteering!'), ' Choose your new home. Survive a year.'));
  const grid = h('div', { class: 'grid', role: 'group', 'aria-label': 'Choose a planet' });
  let cursor = 0;
  const cards = current.planets.map((p, i) => {
    const card = h('div', { class: 'planet-card panel' },
      planetCanvas(p, `Planet ${ROMAN[i]}`),
      h('div', { class: 'label' }, ROMAN[i]),
      h('button', { type: 'button', class: 'gold', onclick: () => confirmPick(i), onfocus: () => setCursor(i) }, 'Live here'));
    card.addEventListener('mouseenter', () => setCursor(i));
    card.addEventListener('click', e => { if (e.target.tagName !== 'BUTTON') confirmPick(i); });
    return card;
  });
  const setCursor = i => { cursor = i; cards.forEach((c, j) => c.classList.toggle('cursor', i === j)); };
  setCursor(0);
  grid.append(...cards);
  screen.append(grid);
  grid.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { setCursor((cursor + 1) % 4); cards[cursor].querySelector('button').focus(); e.preventDefault(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { setCursor((cursor + 3) % 4); cards[cursor].querySelector('button').focus(); e.preventDefault(); }
  });
  renderStats();
}

function confirmPick(i) {
  clear(modal);
  const yes = h('button', { type: 'button', class: 'gold', onclick: () => { modal.close(); doPick(i); } }, 'Yes, commit');
  modal.append(h('div', { class: 'panel' },
    h('h2', {}, `Commit to a year on planet ${ROMAN[i]}?`),
    h('p', {}, 'Brightwell contracts are binding. There are no refunds after landing.'),
    h('div', { class: 'actions' }, h('button', { type: 'button', onclick: () => modal.close() }, 'Not yet'), yes)));
  modal.showModal();
  yes.focus();
}

function doPick(i) {
  const { newLore } = commitPick(current, i, store);
  newLore.forEach(id => sessionNewLore.add(id));
  renderReveal(true, newLore);
}

// ── reveal ─────────────────────────────────────────────────────────────────
function renderReveal(animate, newLore = []) {
  resetScreen(); header();
  const picked = current.picked;
  const fate = current.planets[picked].fate;
  if (current.mode === 'endless') screen.append(h('div', { class: 'mode-banner' }, `RUN: SURVIVED ${current.tally.survived} OF ${current.tally.played}`));

  const big = h('div', { class: 'big' }, fate.survived ? 'YOU SURVIVED' : 'YOU DIED');
  const line = h('div', { class: 'line' });
  screen.append(h('div', { class: `verdict ${fate.survived ? 'alive' : 'dead'}` }, big, line));

  const tabs = h('div', { class: 'tabs', role: 'tablist' });
  const panel = h('div', { class: 'panel', role: 'tabpanel' });
  let shown = picked;
  const tabButtons = current.planets.map((p, i) => h('button', {
    type: 'button', role: 'tab', 'aria-selected': String(i === shown),
    onclick: () => show(i),
  }, ROMAN[i], i === picked ? h('span', { class: 'mark' }, '★') : null, h('span', { class: 'mark' }, p.fate.survived ? '✓' : '✗')));
  tabs.append(...tabButtons);

  const show = (i, typing = false) => {
    shown = i;
    tabButtons.forEach((b, j) => b.setAttribute('aria-selected', String(i === j)));
    unmounts.forEach(u => u()); unmounts = [];
    clear(panel).append(detail(current.planets[i], i, typing));
  };
  screen.append(tabs, panel);

  const after = h('div', { class: 'after' });
  if (current.mode === 'daily') {
    after.append(h('button', { type: 'button', class: 'gold', onclick: share }, 'Share result'),
      h('button', { type: 'button', onclick: () => goEndless() }, 'Play endless →'),
      countdownEl());
  } else {
    after.append(h('button', { type: 'button', class: 'gold', onclick: () => { nextEndlessRound(current); renderPick(); } }, 'Next planets →'),
      h('button', { type: 'button', onclick: () => goDaily() }, 'Back to daily'));
  }
  if (newLore.length) {
    const titles = newLore.map(id => CONTENT.codex.find(e => e.id === id)).filter(Boolean);
    after.prepend(h('div', { class: 'newlore' }, ...titles.map(e => h('button', { type: 'button', class: 'chip', onclick: openCodex }, `NEW CODEX: ${e.title}`))));
  }
  screen.append(after);

  show(picked, animate);
  if (animate) typeInto(line, fate.line, { cps: 45 }); else line.textContent = fate.line;
  renderStats();
}

function detail(p, i, typing) {
  const isPick = i === current.picked;
  const brochure = h('div', { class: 'brochure' });
  const items = p.lines.map(l => h('li', { class: l.kind }, h('span', { class: 'kind' }, KIND[l.kind]), l.text));
  const fateText = isPick ? p.fate.line : `If you had picked this: ${p.fate.line}`;
  const fate = h('div', { class: `fate ${p.fate.survived ? 'alive' : 'dead'}` }, (p.fate.survived ? '✓ ' : '✗ ') + fateText);
  const el = h('div', { class: 'detail' },
    h('div', {}, planetCanvas(p, `Planet ${ROMAN[i]}: ${p.name}`)),
    h('div', {},
      h('div', { class: 'name' }, `${ROMAN[i]} · ${p.name}`, isPick ? h('span', { class: 'yours-badge' }, 'YOUR PICK') : null),
      h('div', { class: 'pip' }, `PIP rating ${'★'.repeat(p.pip.stars)}${'☆'.repeat(5 - p.pip.stars)}: "${p.pip.comment}"`),
      brochure,
      h('div', { class: 'statsline' }, fmtStats(p)),
      h('ul', {}, items),
      fate));
  if (typing) typeInto(brochure, `BRIGHTWELL SAYS: ${p.brochure}`, { cps: 90 });
  else brochure.textContent = `BRIGHTWELL SAYS: ${p.brochure}`;
  return el;
}

function countdownEl() {
  const el = h('span', { class: 'countdown' });
  const tick = () => {
    if (!el.isConnected) return;
    const ms = msUntilLocalMidnight();
    if (localDateKey() !== today) { clear(el).append(h('button', { type: 'button', onclick: () => location.reload() }, 'New planets are ready')); return; }
    const s = Math.floor(ms / 1000);
    el.textContent = `NEXT PLANETS IN ${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    setTimeout(tick, 1000);
  };
  tick();
  return el;
}

async function share() {
  const rec = store.history()[today];
  if (!rec) return;
  const st = computeStats(store.history(), today);
  const text = shareText({ dayNo: dayNumber(today), slot: rec.slot, survived: rec.survived, deathDay: rec.deathDay, streak: st.streak, rate: st.rate, url: location.origin + location.pathname });
  try { await navigator.clipboard.writeText(text); toast('Copied! Paste it to your friends.'); }
  catch {
    clear(modal).append(h('div', { class: 'panel' }, h('h2', {}, 'Copy your result'),
      h('textarea', { rows: 5, style: 'width:100%;font:inherit', readonly: true }, text),
      h('div', { class: 'actions' }, h('button', { type: 'button', onclick: () => modal.close() }, 'Done'))));
    modal.showModal();
  }
}

// ── stats ──────────────────────────────────────────────────────────────────
function renderStats() {
  clear(statsEl);
  if (current.mode === 'endless') { statsEl.hidden = true; return; }
  statsEl.hidden = false;
  const st = computeStats(store.history(), today);
  const num = (v, label) => h('div', { class: 'num' }, h('b', {}, String(v)), h('span', {}, label));
  statsEl.append(
    h('div', { class: 'nums' }, num(st.played, 'played'), num(`${st.rate}%`, 'survived'), num(st.streak, 'streak'), num(st.best, 'best')),
    h('div', { class: 'strip', 'aria-label': 'Last 14 days' }, ...st.strip.map(x => h('i', { class: x === true ? 'w' : x === false ? 'l' : '', title: x === true ? 'survived' : x === false ? 'died' : 'not played' }))));
}

// ── codex ──────────────────────────────────────────────────────────────────
function openCodex() {
  const have = new Set(store.codex());
  clear(modal);
  const body = h('div', { class: 'panel' }, h('h2', {}, `CODEX · ${have.size}/${CONTENT.codex.length}`),
    h('p', {}, 'Lore you have uncovered on the planets you have seen. Entries unlock in order.'));
  for (const t of CONTENT.threads) {
    const entries = CONTENT.codex.filter(e => e.thread === t.id).sort((a, b) => a.order - b.order);
    const got = entries.filter(e => have.has(e.id)).length;
    const sec = h('div', { class: 'codex-thread' }, h('h3', {}, h('span', {}, got ? t.title : '???'), h('span', {}, `${got}/${entries.length}`)));
    for (const e of entries) {
      if (have.has(e.id)) sec.append(h('div', { class: `codex-entry${sessionNewLore.has(e.id) ? ' new' : ''}` }, h('div', { class: 't' }, (sessionNewLore.has(e.id) ? '★ ' : '') + e.title), e.text));
      else sec.append(h('div', { class: 'codex-entry locked' }, h('div', { class: 't' }, '???'), '▒▒▒▒ ▒▒▒ ▒▒▒▒▒▒ ▒▒'));
    }
    body.append(sec);
  }
  body.append(h('div', { class: 'actions' }, h('button', { type: 'button', onclick: () => modal.close() }, 'Close')));
  modal.append(body);
  modal.showModal();
}
$('#btn-codex').addEventListener('click', openCodex);

// ── modes ──────────────────────────────────────────────────────────────────
function goEndless() {
  const id = Array.from(crypto.getRandomValues(new Uint32Array(2)), n => n.toString(36)).join('');
  endlessRun = startEndless(id, store);
  current = endlessRun;
  renderPick();
  scrollTo({ top: 0 });
}
function goDaily() {
  current = daily;
  if (daily.picked != null) renderReveal(false); else renderPick();
  scrollTo({ top: 0 });
}
$('#btn-endless').addEventListener('click', () => (current.mode === 'daily' ? goEndless() : goDaily()));

// ── boot ───────────────────────────────────────────────────────────────────
startStarfield($('#stars'), { motion: () => fx });
applyFx();
if (isLocal && /^[0-3]$/.test(params.get('debugPick') || '') && daily.picked == null) doPick(+params.get('debugPick'));
else if (daily.picked != null) renderReveal(false);
else renderPick();
if (isLocal && params.get('debugCodex')) openCodex();
if (isLocal && params.get('debugEndless')) { goEndless(); if (/^[0-3]$/.test(params.get('debugEndless'))) doPick(+params.get('debugEndless')); }
