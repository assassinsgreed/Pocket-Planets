// Pocket Planets UI: pick → your fate → browse all four → stats & share.
import { h, clear, fold, scrollPageTop, closeX } from './dom.js';
import { typeInto, setTypewriter, setTypeSound, skipAll } from './typewriter.js';
import { play, setSound } from '../audio.js';
import { startDaily, startEndless, nextEndlessRound, commitPick, endlessBest } from '../game.js';
import { createStore } from '../storage.js';
import { computeStats, endlessStats } from '../stats.js';
import { shareText, ROMAN } from '../share.js';
import { localDateKey, dayNumber, msUntilLocalMidnight, addDays } from '../date.js';
import { mountPlanet, setMotion } from '../render/views.js';
import { startStarfield } from '../render/starfield.js';
import { CONTENT } from '../content/index.js';
import { slotForKey, isAdvanceKey, ownsKeys, isTyping } from './keys.js';
import { explainSummary, luckLine, traitLine, traitName } from './explain.js';
import { pipBlock, fmtStats, facts, factItems, planetView, planetDetail, pickFlag, unlockLabel } from './detail.js';
import { helpPages } from './help.js';
import { openAlbum } from './album.js';
import { albumEntry, surveyorSnapshot } from '../album.js';
import { surveyorCard, handoverCard, crewLine, crewMemorial } from './surveyor.js';
import { statusStrip, statsBlock } from './status.js';
import { crewSurveyor, classOf } from '../surveyor.js';
import { generateDay } from '../generator.js';
import { codexGoals } from '../codex.js';
import { groupRegister, incidentNo, killers } from '../register.js';
import { sparkles, rareBadge } from './rare.js';
import { shareCardBlob } from '../sharecard.js';
import { mountSolarMap } from './solar.js';
import { pollPanel } from './poll.js';
import { optionsPanel, iconSvg, PLANET_RING, LEDGER, QUESTION, SLIDERS } from './shell.js';
import { sendPick, fetchPoll } from '../poll.js';

const $ = sel => document.querySelector(sel);
const screen = $('#screen');
const statsEl = $('#stats');
const modal = $('#modal');
// The dialog has no padding, so a click landing on the dialog itself (not its
// panel) is a click on the backdrop: dismiss it, like Esc does. The press must
// start there too, so a text selection dragged out of the panel doesn't close it.
let pressedBackdrop = false;
modal.addEventListener('pointerdown', e => { pressedBackdrop = e.target === modal; });
modal.addEventListener('click', e => { if (pressedBackdrop && e.target === modal) modal.close(); });
const store = createStore();

// Debug overrides only work on a local dev server, never on the live site.
const params = new URLSearchParams(location.search);
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
const dateOverride = isLocal && /^\d{4}-\d\d-\d\d$/.test(params.get('date') || '') ? params.get('date') : null;
const today = dateOverride || localDateKey();
// On a local dev server, content dated after today (surveyors, wonders, anything still behind a
// `*From` date) is switched on so it can be tested before it ships. The live site never does this.
if (isLocal) for (const k of Object.keys(CONTENT)) if (/From$/.test(k) && typeof CONTENT[k] === 'string' && CONTENT[k] > today) CONTENT[k] = today;

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let fx = store.getSetting('fx', !reducedMotion);
// ?debugModifier=<id> (local only) gives today's rounds that modifier; =none gives them none.
const debugMod = isLocal ? params.get('debugModifier') : null;
// The crew poll never talks to Firestore from a local dev server: it shows made-up counts,
// or with ?debugPoll=fail|loading, the lost-connection and loading states.
const debugPoll = isLocal ? params.get('debugPoll') : null;
const pollLoader = day => () => {
  if (!isLocal) return fetchPoll(day);
  if (debugPoll === 'fail') return Promise.reject(new Error('debugPoll=fail'));
  if (debugPoll === 'loading') return new Promise(() => {});
  return new Promise(r => setTimeout(() => r([491, 144, 362, 207]), 400));
};
// ?debugRare=<id> (or 1 for the first) puts that rare world in slot I of every round;
// ?debugAbstract=<world id> (or 1 for the first) does the same for an abstract world.
const debugRareId = isLocal && params.get('debugRare') ? (CONTENT.rares.find(r => r.id === params.get('debugRare')) || CONTENT.rares[0]).id : null;
const abstractWorlds = CONTENT.worlds.filter(w => (w.tags || []).includes('abstract'));
const debugAbstractId = isLocal && params.get('debugAbstract') ? (abstractWorlds.find(w => w.id === params.get('debugAbstract')) || abstractWorlds[0]).id : null;
const withDebugMod = round => {
  const opts = {};
  if (debugMod) opts.modifier = debugMod === 'none' ? null : debugMod;
  if (debugRareId) opts.rare = { id: debugRareId, slot: 0 };
  else if (debugAbstractId) opts.abstract = { id: debugAbstractId, slot: 0 };
  // The round's surveyor plays the regenerated planets too.
  if (round.surveyor) opts.surveyor = round.surveyor;
  if (debugMod || debugRareId || debugAbstractId) round.planets = generateDay(round.seedKey, CONTENT, opts);
  return round;
};
let daily = withDebugMod(startDaily(today, store));
let pickStatus = null;         // the pick screen's part of the status strip: { who, modifier }
let current = daily;           // the round on screen (daily or endless)
let endlessRun = null;
let sessionNewLore = new Set();
let unmounts = [];
// The screen on show handles single keys through this (set by each screen, cleared on change).
let screenKeys = null;
// True while the diary is being read: a new day never interrupts it.
let inDiary = false;
const narrow = matchMedia('(max-width: 720px)');

// ── effects and sound (set in the OPTIONS panel): sound has its own mute, but FX off silences everything too
function applyFx() {
  document.body.classList.toggle('fx', fx);
  setMotion(fx);
  setTypewriter(fx);
  applySound();
}
let soundOn = store.getSetting('sound', true);
function applySound() { setSound(fx && soundOn); }

// ── the frame: header menu (desktop), thumb bar (phones), the OPTIONS panel ──
const thumbIcons = { '#tb-planets': PLANET_RING, '#tb-records': LEDGER, '#tb-help': QUESTION, '#tb-options': SLIDERS };
for (const [sel, shape] of Object.entries(thumbIcons)) $(sel).querySelector('.ic').innerHTML = iconSvg(shape, 20);
// Which thumb button is lit: Records or Help while their dialog is open, Options while its panel is, else Planets.
function syncThumb() {
  const lit = optionsOpen ? '#tb-options' : modal.open ? modalKind : '#tb-planets';
  for (const sel of Object.keys(thumbIcons)) $(sel).setAttribute('aria-pressed', String(sel === lit));
}
let modalKind = null;
modal.addEventListener('close', () => { modalKind = null; syncThumb(); });
let optionsOpen = false;
function closeOptions() {
  if (!optionsOpen) return;
  optionsOpen = false;
  clear($('#options-slot'));
  $('#btn-options').setAttribute('aria-expanded', 'false');
  $('#tb-options').setAttribute('aria-expanded', 'false');
  syncThumb();
}
function openOptions() {
  optionsOpen = true;
  const draw = () => clear($('#options-slot')).append(optionsPanel({
    fx, sound: soundOn, canInstall: !!installPrompt || (isLocal && params.has('debugInstall')),
    onFx: on => { fx = on; store.setSetting('fx', fx); applyFx(); draw(); },
    onSound: on => { if (on && !fx) { toast('Turn FX on to hear sound.'); return; } soundOn = on; store.setSetting('sound', soundOn); applySound(); draw(); },
    onInstall: async () => { const p = installPrompt; installPrompt = null; closeOptions(); if (p) { try { await p.prompt(); } catch { /* dismissed */ } } },
  }));
  draw();
  $('#btn-options').setAttribute('aria-expanded', 'true');
  $('#tb-options').setAttribute('aria-expanded', 'true');
  syncThumb();
}
const toggleOptions = () => (optionsOpen ? closeOptions() : openOptions());
$('#btn-options').addEventListener('click', toggleOptions);
$('#tb-options').addEventListener('click', toggleOptions);
// A press outside the panel (and not on a button that opens it) closes it, as Esc does.
document.addEventListener('pointerdown', e => {
  if (optionsOpen && !e.target.closest('.options-panel, #btn-options, #tb-options')) closeOptions();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && optionsOpen) closeOptions(); });
// Planets: back to today's screen, whatever is open over it.
$('#tb-planets').addEventListener('click', () => { closeOptions(); if (modal.open) modal.close(); scrollPageTop(); });

// ── helpers ────────────────────────────────────────────────────────────────
// revealed: draw secret story features in full (only once the year is over).
function planetCanvas(planet, label, { revealed = false } = {}) {
  const c = h('canvas', { class: 'planet', role: 'img', 'aria-label': label });
  const un = mountPlanet(c, planet, { revealed, turnable: true });
  unmounts.push(un);
  c.reveal = un.reveal;
  return c;
}
function resetScreen() { unmounts.forEach(u => u()); unmounts = []; pickStatus = null; screenKeys = null; inDiary = false; clearUnlockToasts(); clear(screen); }
// Keys reach the screen only with no dialog open and nobody typing.
document.addEventListener('keydown', e => {
  if (modal.open || e.defaultPrevented || isTyping(e.target) || !screenKeys) return;
  screenKeys(e);
});
function toast(text) {
  const t = h('div', { class: 'toast panel', role: 'status' }, text);
  document.body.append(t);
  setTimeout(() => t.remove(), 2200);
}
// New codex / rare / incident unlocks: a stack of tappable toasts that leaves after 5 s.
// A tap opens the matching dialog and clears the stack; a new screen clears it too.
let unlockStack = null;
function clearUnlockToasts() {
  if (!unlockStack) return;
  clearTimeout(unlockStack.timer);
  unlockStack.el.remove();
  unlockStack = null;
}
function unlockToasts(buttons) {
  clearUnlockToasts();
  buttons.forEach(b => {
    b.classList.add('toast-chip');
    b.addEventListener('click', clearUnlockToasts);
  });
  const el = h('div', { class: 'toast-stack', role: 'status' }, ...buttons);
  document.body.append(el);
  unlockStack = { el, timer: setTimeout(clearUnlockToasts, 5000) };
}
// A round's modifier: the same on all four planets, or none.
const modifierOf = round => (round.planets[0] && round.planets[0].modifier) || null;
// One strip, always inside the screen's top card (the diary, the result card; the pick screen's strip has its own tag):
// the title as a tag, the text under it.
function modifierBanner(round) {
  const m = modifierOf(round);
  if (!m) return null;
  return h('div', { class: 'modifier', role: 'note' },
    h('span', { class: 'mt' }, h('span', { class: 'sr' }, 'Modifier: '), m.title),
    ' ', h('span', { class: 'mx' }, m.text));
}
// label: an optional lead-in for the day tag, e.g. the diary's "ENTRY 1: DAY 1".
const logItem = (e, text = e.text, label = '') => h('li', { class: e.tone },
  h('span', { class: 'day' }, `${label}DAY ${e.day}`), h('span', { class: 'text' }, text));

// The header: which day or endless round this is, and the Daily | Endless toggle showing the mode.
function header() {
  const daily = current.mode === 'daily';
  $('#dayline').textContent = daily ? `DAY #${dayNumber(today)}` : `ENDLESS ROUND ${current.round + 1}`;
  $('#btn-daily').setAttribute('aria-pressed', String(daily));
  $('#btn-endless').setAttribute('aria-pressed', String(!daily));
}

// ── pick screen ────────────────────────────────────────────────────────────
function renderPick() {
  resetScreen(); header();
  const view = store.getSetting('pickView', 'map') === 'list' ? 'list' : 'map';
  const setView = v => { if (v !== view) { store.setSetting('pickView', v); renderPick(); } };
  // The status strip (renderStats, below) carries the surveyor, the modifier and the stats;
  // Map | List sits in a small bar on the map's top edge.
  pickStatus = { who: surveyorWho(current), modifier: modifierOf(current) };
  screen.append(h('div', { class: 'view-bar view-toggle', role: 'group', 'aria-label': 'View' },
    ...[['map', 'Map'], ['list', 'List']].map(([v, label]) =>
      h('button', { type: 'button', 'aria-pressed': String(view === v), onclick: () => setView(v) }, label))));
  if (pickStatus.modifier) {
    // The alert sounds once per round (keyed by its seed), not on every visit to its pick screen.
    // Only marked heard if it played: on a fresh load, audio can't start before the first tap.
    if (store.getSetting('modifierHeard', null) !== current.seedKey && play('modifier')) store.setSetting('modifierHeard', current.seedKey);
  }
  if (view === 'map') renderPickMap(); else renderPickList();
  renderStats();
}

// Who is going down this round, for the status strip: the snapshot, the portrait turning while
// motion is on, and in endless where this surveyor is in the run and how many years they've lived.
function surveyorWho(round) {
  const v = surveyorSnapshot(round);
  if (!v) return null;
  const sub = round.mode === 'endless' && round.crew ? crewLine(round.crew.n, round.crew.survived) : null;
  return { v, sub, motion: () => fx && !reducedMotion };
}
// What a trait is called on this round's chips: endless hides traits not yet learned.
function roundTraitName(round) {
  const known = round.mode === 'endless' && round.surveyor && round.crew ? new Set([round.surveyor.traits[0], ...round.crew.known]) : null;
  return id => (!known || known.has(id) ? traitName(id) : null);
}

// The card's contents: picture, name, PIP, stats, Live here, and the facts.
function cardBody(p, i, onfocus) {
  return [
    h('div', { class: 'top' },
      p.rare ? h('div', { class: 'rare-wrap' }, planetCanvas(p, `Planet ${ROMAN[i]}: ${p.name}, a rare world`), sparkles()) : planetCanvas(p, `Planet ${ROMAN[i]}: ${p.name}`),
      h('div', { class: 'head' },
        p.rare ? rareBadge() : null,
        h('div', { class: 'label' }, h('span', {}, `${ROMAN[i]} · ${p.name}`)),
        pipBlock(p.pip),
        h('div', { class: 'statsline' }, fmtStats(p.stats)),
        h('button', { type: 'button', class: 'gold', onclick: () => doPick(i), onfocus }, 'Live here'))),
    facts(factItems(p, { twist: false })),
  ];
}

// The map: the planets circle a sun; choosing one shows its card in the panel.
function renderPickMap() {
  const box = h('div', { class: 'solar-box' });
  screen.append(box);
  const map = mountSolarMap(box, current.planets, {
    details: i => h('div', { class: 'details' }, ...cardBody(current.planets[i], i)),
    mount: (canvas, planet) => mountPlanet(canvas, planet),
    seed: current.seedKey,
    moving: () => fx && !reducedMotion,
  });
  unmounts.push(map.destroy);
  // 1–4 and the arrows choose a planet and focus its Live here, so Enter picks it. Esc closes the sheet.
  screenKeys = e => {
    if (e.key === 'Escape') { map.closeSheet(); return; }
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: 3, ArrowUp: 3 }[e.key];
    const i = step ? ((map.selected ?? (step === 1 ? 3 : 0)) + step) % 4 : slotForKey(e);
    if (i == null) return;
    e.preventDefault();
    if (i !== map.selected) play('select');
    map.select(i, { focus: true });
  };
}

function renderPickList() {
  const grid = h('div', { class: 'grid', role: 'group', 'aria-label': 'Choose a planet' });
  let cursor = 0;
  const cards = current.planets.map((p, i) => {
    const card = h('div', { class: 'planet-card panel', 'aria-label': `Planet ${ROMAN[i]}` }, ...cardBody(p, i, () => setCursor(i)));
    // Mouse only: on touch screens a tap would move the cursor before the button's click.
    card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') setCursor(i); });
    return card;
  });
  // On phones the cards are a swiping carousel; the I–IV tabs show where you are and jump.
  const dots = h('div', { class: 'dots', role: 'tablist', 'aria-label': 'Planets' });
  const dotButtons = cards.map((_, i) => h('button', { type: 'button', role: 'tab', 'aria-label': `Planet ${ROMAN[i]}`, onclick: () => { setCursor(i); scrollToCard(i); } }, ROMAN[i]));
  dots.append(...dotButtons);
  const setCursor = i => {
    cursor = i;
    cards.forEach((c, j) => c.classList.toggle('cursor', i === j));
    dotButtons.forEach((b, j) => b.setAttribute('aria-selected', String(i === j)));
  };
  const carousel = () => narrow.matches && grid.scrollWidth > grid.clientWidth + 4;
  const scrollToCard = i => {
    if (!carousel()) return;
    const c = cards[i];
    grid.scrollTo({ left: c.offsetLeft - (grid.clientWidth - c.offsetWidth) / 2, behavior: fx && !reducedMotion ? 'smooth' : 'auto' });
  };
  // Follow the swipe: the card nearest the middle is the one you're on.
  let raf = 0;
  grid.addEventListener('scroll', () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const mid = grid.scrollLeft + grid.clientWidth / 2;
      let best = 0;
      cards.forEach((c, j) => { if (Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) < Math.abs(cards[best].offsetLeft + cards[best].offsetWidth / 2 - mid)) best = j; });
      if (best !== cursor) setCursor(best);
    });
  }, { passive: true });
  const focusCard = i => { if (i !== cursor) play('select'); setCursor(i); cards[i].querySelector('button').focus({ preventScroll: true }); scrollToCard(i); };
  setCursor(0);
  grid.append(...cards);
  screen.append(dots, grid);
  grid.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { focusCard((cursor + 1) % 4); e.preventDefault(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { focusCard((cursor + 3) % 4); e.preventDefault(); }
  });
  // 1–4 jump to a planet and focus its button, so Enter picks it.
  screenKeys = e => {
    const i = slotForKey(e);
    if (i == null) return;
    e.preventDefault();
    focusCard(i);
    (carousel() ? grid : cards[i]).scrollIntoView({ block: 'nearest' });
  };
}

function doPick(i) {
  play('land');
  // The best run before this pick, for the diary's stats (which mustn't give the result away).
  const bestBefore = endlessBest(store);
  const { newLore, newIncident, newRare, fresh, newTraits } = commitPick(current, i, store);
  // Counted once, in the background: the diary never waits on the network.
  if (current.mode === 'daily' && fresh && !isLocal) sendPick(current.seedKey, i);
  // Into the album it goes (once: a reload that re-picks finds it already there).
  try { store.addToAlbum(albumEntry(current, today)); } catch (e) { console.warn('album: not saved', e); }
  newLore.forEach(id => sessionNewLore.add(id));
  renderJourney(newLore, newIncident, newRare, bestBefore, newTraits);
}

// ── your year, one diary entry at a time ───────────────────────────────────
// The diary is a single page you leaf through with Back and Next. Past the last entry (or on
// Skip) it goes straight to the reveal, which says how the year went.
function renderJourney(newLore, newIncident = null, newRare = null, bestBefore = endlessBest(store), newTraits = []) {
  resetScreen(); header();
  inDiary = true;
  const i = current.picked;
  const p = current.planets[i];
  const { log } = p.fate;
  const page = h('ol', { class: 'log diary-page', 'aria-live': 'polite' });
  const pane = h('div', { class: 'diary-pane' }, page);
  const back = h('button', { type: 'button', class: 'back' }, '\u25C0\uFE0E Prev');
  const next = h('button', { type: 'button', class: 'gold next' }, 'Next \u25B6\uFE0E'); // ▶ is in the pixel font (▸ isn't); FE0E stops iOS drawing it as an emoji
  const skip = h('button', { type: 'button', class: 'skip', 'aria-label': 'Skip to the end' }, 'Skip', h('span', { class: 'wide' }, ' to the end'));
  const canvas = planetCanvas(p, `Planet ${ROMAN[i]}: ${p.name}`);
  const hint = h('div', { class: 'sub hint', 'aria-hidden': 'true' }, matchMedia('(pointer: coarse)').matches ? 'TAP THE DIARY TO READ ON' : 'CLICK OR PRESS SPACE TO READ ON');
  const panel = h('div', { class: 'journey panel' },
    h('div', { class: 'journey-head' },
      canvas,
      h('div', {}, h('div', { class: 'name' }, `${ROMAN[i]} · ${p.name}`), h('div', { class: 'sub' }, 'YOUR YEAR ON THE PLANET'), hint)),
    modifierBanner(current),
    pane,
    h('div', { class: 'actions' }, back, skip, next));
  screen.append(panel);

  // at: the entry on the page. seen: how many entries have been read (only those type out).
  let at = -1, seen = 0, busy = false, pressBusy = false, done = false;
  // The press that finishes the typing (the typewriter skips on any press) shouldn't also
  // turn the page. Our listeners run before the window's, so they see it still typing.
  panel.addEventListener('pointerdown', () => { pressBusy = busy; });
  [back, next].forEach(b => b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') pressBusy = busy; }));
  const atEnd = () => at === log.length - 1;
  const syncButtons = () => {
    back.disabled = at <= 0;
    next.textContent = atEnd() ? 'The end \u25B6\uFE0E' : 'Next \u25B6\uFE0E';
  };
  const show = async n => {
    at = n;
    const e = log[n];
    const fresh = n >= seen;
    seen = Math.max(seen, n + 1);
    // no total in the label: a short diary would give away a lost year
    const li = logItem(e, fresh ? '' : e.text, `ENTRY ${n + 1}: `);
    clear(page).append(li);
    syncButtons();
    pane.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (!fresh) return;
    busy = true;
    await typeInto(li.querySelector('.text'), e.text, { cps: 55 });
    busy = false;
  };
  // Past the last entry: the reveal, animated (the verdict pops, its line types out, the sound
  // plays), with the unlock toasts.
  const finish = () => {
    if (done) return;
    done = true;
    skipAll();
    // After this press is through: the typewriter finishes everything on a Space/Enter keydown,
    // which would cut the verdict's line short as it starts.
    setTimeout(() => { if (!panel.isConnected) return; renderReveal(true, newLore, newIncident, newRare, newTraits); scrollPageTop(); });
  };
  const forward = () => { if (atEnd()) finish(); else show(at + 1); };
  const backward = () => { if (at > 0) show(at - 1); };
  next.onclick = () => {
    if (pressBusy) { pressBusy = false; return; }
    if (!busy) forward();
  };
  back.onclick = () => {
    if (pressBusy) { pressBusy = false; return; }
    if (!busy) backward();
  };
  // A tap anywhere on the diary reads on.
  panel.addEventListener('click', e => {
    if (e.target.closest('button, a') || done) return;
    if (pressBusy) { pressBusy = false; return; }
    if (String(getSelection?.() || '')) return;   // selecting text, not tapping
    if (!busy) forward();
  });
  // Space, Enter or → anywhere reads on; ← goes back. On a focused button Space/Enter press it instead.
  screenKeys = e => {
    const fwd = isAdvanceKey(e) && !ownsKeys(e.target);
    const arrow = (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (!fwd && !arrow) return;
    e.preventDefault();
    if (busy) { if (arrow) skipAll(); return; }   // this press finishes the typing (the typewriter hears Space/Enter itself)
    if (e.key === 'ArrowLeft') backward(); else forward();
  };
  skip.onclick = finish;
  show(0);
  next.focus();
  // This pick is already saved; the stats leave it out until the reveal, so they don't spoil it.
  renderStats({ hideCurrent: true, bestBefore });
}

// ── reveal ─────────────────────────────────────────────────────────────────
// animate: straight from the diary (the verdict pops, its line types out, the sound plays);
// false when coming back to it (a reload, a mode switch).
function renderReveal(animate, newLore = [], newIncident = null, newRare = null, newTraits = []) {
  resetScreen(); header();
  const picked = current.picked;
  const pickedPlanet = current.planets[picked];
  const fate = pickedPlanet.fate;

  // The result card, one layout in both modes: the verdict (and why, and the round's modifier)
  // | a side column. Daily's side is the crew poll, with Share and the countdown to new planets;
  // endless's is Next planets and the countdown to the run's end. On a phone they stack.
  const big = h('div', { class: 'big' }, fate.survived ? 'YOU SURVIVED' : 'YOU DIED');
  // How the year ended (hidden on phones to save space: the diary already tells it).
  const line = h('div', { class: 'line' });
  // Why it went that way: what killed or saved you, and whether luck came into it.
  const why = [explainSummary(pickedPlanet), traitLine(pickedPlanet), luckLine(pickedPlanet)].filter(Boolean);
  const whyEl = why.length ? h('div', { class: 'why-sum' }, ...why.map(t => h('div', {}, t))) : null;
  const verdict = h('div', { class: `verdict ${fate.survived ? 'alive' : 'dead'}${animate ? ' pop' : ''}` }, big, line, whyEl, modifierBanner(current));
  const side = current.mode === 'daily'
    ? pollPanel({
      yourSlot: picked, names: current.planets.map(p => p.name), load: pollLoader(current.seedKey),
      actions: [countdownEl('NEXT PLANETS IN'), h('button', { type: 'button', class: 'gold', onclick: share, 'aria-label': 'Share result' }, 'Share')],
      card: false,
    })
    : h('div', { class: 'side-actions' },
      handover(current),
      h('button', { type: 'button', class: 'gold', onclick: () => { withDebugMod(nextEndlessRound(current, store)); renderPick(); scrollPageTop(); } }, 'Next planets \u25B6\uFE0E'),
      countdownEl('RUN ENDS IN'));

  const tabs = h('div', { class: 'tabs', role: 'tablist' });
  const panel = h('div', { class: 'panel', role: 'tabpanel' });
  let shown = picked;
  const tabButtons = current.planets.map((p, i) => h('button', {
    type: 'button', role: 'tab', 'aria-selected': String(i === shown),
    onclick: () => show(i),
  }, ROMAN[i], h('span', { class: 'mark' },
    i === picked ? pickFlag() : null,
    p.fate.survived
      ? h('span', { class: 'px px-check', title: 'Survived', 'aria-label': 'survived' })
      : h('span', { class: 'px px-skull', title: 'Died', 'aria-label': 'died' }))));
  tabs.append(...tabButtons);

  const show = (i, typing = false) => {
    shown = i;
    tabButtons.forEach((b, j) => b.setAttribute('aria-selected', String(i === j)));
    unmounts.forEach(u => u()); unmounts = [];
    clear(panel).append(detail(current.planets[i], i, typing));
  };

  // Anything this pick unlocked, as toasts. Codex: one however many unlocked (a first play can
  // open five); the Codex stars the new entries, so the titles are there one tap away.
  const chips = [];
  const titles = newLore.map(id => CONTENT.codex.find(e => e.id === id)).filter(Boolean);
  if (titles.length) chips.push(h('button', { type: 'button', class: 'chip', onclick: () => openCodex(titles.map(e => e.id)), title: titles.map(e => e.title).join(' · ') },
    unlockLabel('codex', titles.map(e => e.title))));
  const incident = newIncident && killers().find(k => k.id === newIncident);
  if (newRare) chips.push(h('button', { type: 'button', class: 'chip rare-chip', onclick: () => showAlbum('planets') }, unlockLabel('rare')));
  if (incident) chips.push(h('button', { type: 'button', class: 'chip incident-chip', onclick: () => openRegister(undefined, newIncident) }, unlockLabel('incident', incidentNo(incident.num))));
  // A random trait shown for the first time: the toast takes you to the Surveyor block.
  for (const id of newTraits) chips.push(h('button', { type: 'button', class: 'chip trait-learned', onclick: () => { show(picked); panel.querySelector('.surveyor')?.scrollIntoView({ block: 'center' }); } },
    unlockLabel('trait', traitName(id))));
  if (chips.length) {
    setTimeout(() => play('codex'), animate ? 900 : 250);
    unlockToasts(chips);
  }

  screen.append(h('section', { class: 'result-card panel' }, verdict, h('aside', { class: 'reveal-side' }, side)),
    h('div', { class: 'reveal-main' }, tabs, panel));

  show(picked, animate);
  if (animate) {
    play(fate.survived ? 'survive' : 'death');
    typeInto(line, fate.line, { cps: 45 });
  } else line.textContent = fate.line;
  renderStats();
}

// One planet on the reveal, as the Records show it too (js/ui/detail.js).
function detail(p, i, typing) {
  // Phones hide the brochure on the reveal (css), so don't type it out with its tick sound.
  if (globalThis.matchMedia?.('(max-width: 720px)').matches) typing = false;
  const isPick = i === current.picked;
  let extra = [];
  // Your own pick shows who played it.
  const v = isPick && surveyorSnapshot(current);
  if (v) {
    const c = surveyorCard(v, { className: 'block' });
    unmounts.push(c.unmount);
    extra = [h('h3', { class: 'sv-head' }, 'SURVEYOR'), c.el];
  }
  return planetDetail(planetView(p, { isPick, label: `${ROMAN[i]} · ${p.name}`, traitName: roundTraitName(current) }), {
    canvas: () => planetCanvas(p, `Planet ${ROMAN[i]}: ${p.name}`, { revealed: true }),
    extra,
    writeBrochure: typing ? (el, t) => typeInto(el, t, { cps: 90 }) : undefined,
  });
}

// After an endless death: the fallen surveyor listed as missing, and who Brightwell sends next.
function handover(run) {
  if (!run.crew || !run.crew.lost || !run.surveyor) return null;
  const next = crewSurveyor(run.runId, run.crew.n + 1);
  const cls = s => (classOf(s) || {}).name || s.classId;
  const c = handoverCard({ name: run.surveyor.name }, { ...next, className: cls(next) });
  unmounts.push(c.unmount);
  return c.el;
}

// A countdown to local midnight: new daily planets, or the end of today's endless run.
function countdownEl(label) {
  const el = h('span', { class: 'countdown' });
  // The first tick runs before the element is on the page; later ones stop once it's gone.
  let first = true;
  const tick = () => {
    if (!first && !el.isConnected) return;
    first = false;
    const ms = msUntilLocalMidnight();
    if (localDateKey() !== today) { clear(el).append(h('button', { type: 'button', onclick: () => location.reload() }, 'New planets are ready')); return; }
    const s = Math.floor(ms / 1000);
    const time = `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    // Label over time, so the countdown sits beside its button on a phone.
    if (!el.firstChild) el.append(h('span', { class: 'cd-label' }, label), ' ', h('span', { class: 'cd-time' }));
    el.querySelector('.cd-time').textContent = time;
    setTimeout(tick, 1000);
  };
  tick();
  return el;
}

async function share() {
  const rec = store.history()[today];
  if (!rec) return;
  const st = computeStats(store.history(), today);
  const planet = daily.planets[rec.slot];
  const modifier = (planet.modifier && planet.modifier.title) || null;
  // Nothing that says which planet you picked: everyone gets the same four.
  const text = shareText({ dayNo: dayNumber(today), survived: rec.survived, deathDay: rec.deathDay, streak: st.streak, rate: st.rate,
    url: location.origin + location.pathname, modifier, as: rec.as ? (CONTENT.surveyors.classes.find(c => c.id === rec.as) || {}).name : null });
  const card = { dayNo: dayNumber(today), survived: rec.survived, deathDay: rec.deathDay, streak: st.streak, modifier, site: location.host };
  let blob = null;
  try { blob = await shareCardBlob(card); } catch (e) { console.warn('share card failed', e); }
  // Phones get the system share sheet, with the card as a picture when they take files.
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    const file = blob && new File([blob], `pocket-planets-${dayNumber(today)}.png`, { type: 'image/png' });
    const data = file && navigator.canShare && navigator.canShare({ files: [file] }) ? { files: [file], text } : { text };
    try { await navigator.share(data); return; }
    catch (e) { if (e.name === 'AbortError') return; } // cancelled; anything else falls back below
  }
  // Desktops copy the text and show the card, with a button to save it.
  let copied = false;
  try { await navigator.clipboard.writeText(text); copied = true; } catch { /* shown to copy by hand */ }
  clear(modal);
  const url = blob && URL.createObjectURL(blob);
  const done = h('button', { type: 'button', class: 'gold', onclick: () => modal.close() }, 'Done');
  modal.append(h('div', { class: 'panel share' }, h('h2', {}, 'Share your result'),
    copied ? h('p', {}, 'Copied! Paste it to your friends.') : h('textarea', { rows: 5, readonly: true, 'aria-label': 'Your result' }, text),
    url ? h('img', { class: 'card', src: url, alt: `Share card: ${rec.survived ? 'survived 365 days' : `died on day ${rec.deathDay}`}` }) : null,
    h('div', { class: 'actions' },
      url ? h('a', { class: 'btn', href: url, download: `pocket-planets-${dayNumber(today)}.png` }, 'Save image') : null, done)));
  modal.addEventListener('close', () => url && setTimeout(() => URL.revokeObjectURL(url), 1000), { once: true });
  modal.showModal();
  done.focus();
}

// ── stats ──────────────────────────────────────────────────────────────────
// One bar for both modes. Daily: played, survived %, streak, best streak, the last 14 days.
// Endless: this run's rounds, survived, survived %, the best run, its last 14 rounds.
// During the diary the pick being read is left out (hideCurrent), so nothing gives it away.
function renderStats({ hideCurrent = false, bestBefore = endlessBest(store) } = {}) {
  clear(statsEl);
  let stats;
  if (current.mode === 'endless') {
    const st = endlessStats(current, hideCurrent ? bestBefore : endlessBest(store), { hideCurrent });
    stats = statsBlock({ label: 'Your endless run', nums: [[st.played, 'played'], [st.survived, 'survived'], [`${st.rate}%`, 'survival'], [st.best, 'best run']],
      pips: st.strip, pipsLabel: 'Last 14 rounds', none: 'not played' });
  } else {
    const history = store.history();
    if (hideCurrent) delete history[today];
    const st = computeStats(history, today);
    stats = statsBlock({ label: 'Your stats', nums: [[st.played, 'played'], [`${st.rate}%`, 'survived'], [st.streak, 'streak'], [st.best, 'best']],
      pips: st.strip, pipsLabel: 'Last 14 days', none: 'not played' });
  }
  const s = statusStrip({ ...(pickStatus || {}), stats });
  unmounts.push(s.unmount);
  statsEl.append(s.el);
}

// ── codex: a tab of the album ─────────────────────────────────────────────
// Each story is folded shut; opened from an unlock toast (`fresh`: the new entries' ids), the
// stories holding them open and the first one scrolls into view.
function codexView(fresh = []) {
  const have = new Set(store.codex());
  const goals = codexGoals(CONTENT, have);
  const out = [h('h2', {}, `CODEX · ${have.size}/${CONTENT.codex.length}`),
    h('p', {}, 'Lore you have uncovered on the planets you picked. Entries unlock in order; each story hints at where its next one turns up.')];
  for (const t of CONTENT.threads) {
    const entries = CONTENT.codex.filter(e => e.thread === t.id).sort((a, b) => a.order - b.order);
    const got = entries.filter(e => have.has(e.id)).length;
    const hot = entries.some(e => fresh.includes(e.id));
    const sec = fold(got ? t.title : '???', `${got}/${entries.length}`, { open: hot, mark: entries.some(e => sessionNewLore.has(e.id)) });
    const goal = goals.find(g => g.thread === t.id);
    for (const e of entries) {
      if (have.has(e.id)) sec.append(h('div', { class: `codex-entry${sessionNewLore.has(e.id) ? ' new' : ''}` }, h('div', { class: 't' }, (sessionNewLore.has(e.id) ? '★ ' : '') + e.title), e.text));
      else if (goal && goal.next === e.id && goal.hint) sec.append(h('div', { class: 'codex-entry locked goal' }, h('div', { class: 't' }, 'NEXT ENTRY'), goal.hint));
      else sec.append(h('div', { class: 'codex-entry locked' }, h('div', { class: 't' }, '???'), '▒▒▒▒ ▒▒▒ ▒▒▒▒▒▒ ▒▒'));
    }
    out.push(sec);
  }
  return out;
}
// The album, on its Planets, Incident Register or Codex tab.
const rareCount = () => ({ found: CONTENT.rares.filter(r => store.rares()[r.id]).length, total: CONTENT.rares.length });
const showAlbum = (tab, { record = store.register(), highlight = null, fresh = [] } = {}) =>
  openAlbum(modal, store.album(), groupRegister(record), { tab, highlight, total: store.planetsPlayed(), rares: rareCount(), codex: () => codexView(fresh), crew: () => [crewMemorial(store.crew())] });
const openRegister = (record, highlight) => showAlbum('incidents', { record, highlight });
const openCodex = (fresh = []) => showAlbum('codex', { fresh });
const openRecords = () => { closeOptions(); showAlbum('planets'); modalKind = '#tb-records'; syncThumb(); };
$('#btn-records').addEventListener('click', openRecords);
$('#tb-records').addEventListener('click', openRecords);

// ── how to play: paged, shown on the first visit and from Help ─────────────
// Install app sits in the OPTIONS panel, offered only while the browser offers to install the
// game (never once it's installed, nor where the browser can't). ?debugInstall=1 shows it anyway.
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
addEventListener('appinstalled', () => { installPrompt = null; });
function openHelp(page = 0, { first = false } = {}) {
  closeOptions();
  modalKind = '#tb-help';
  const pages = helpPages({ credits: ($('footer .credits') || {}).textContent || '', version: ($('header .ver') || {}).textContent || '' });
  let at = Math.max(0, Math.min(pages.length - 1, page));
  clear(modal);
  const title = h('h2', {});
  const body = h('div', { class: 'help-page' });
  const prev = h('button', { type: 'button', onclick: () => go(at - 1) }, '\u25C0\uFE0E Prev');
  const next = h('button', { type: 'button', class: 'gold', onclick: () => (at === pages.length - 1 ? modal.close() : go(at + 1)) });
  const dots = h('div', { class: 'help-dots', role: 'tablist', 'aria-label': 'Help pages' },
    ...pages.map((pg, i) => h('button', { type: 'button', role: 'tab', 'aria-label': pg.title, onclick: () => go(i) })));
  // Every page is the same size (only the page text scrolls), so Prev, the dots and Next
  // stay at the same spot as you click through. The title and the ✕ are pinned at the top,
  // like the Records'. Closing it (✕, Esc, the backdrop or the last page's button) counts as welcomed.
  const panel = h('div', { class: 'panel welcome help' }, h('div', { class: 'modal-head' }, title, closeX(modal)), body,
    h('div', { class: 'help-nav' }, prev, dots, next));
  const go = i => {
    at = Math.max(0, Math.min(pages.length - 1, i));
    title.textContent = pages[at].title;
    clear(body).append(...pages[at].body);
    body.scrollTop = 0;
    prev.disabled = at === 0;
    next.textContent = at < pages.length - 1 ? 'Next \u25B6\uFE0E' : first ? 'Sign the contract' : 'Done';
    [...dots.children].forEach((d, j) => d.setAttribute('aria-selected', String(j === at)));
  };
  panel.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' && !e.target.closest('input, textarea')) { go(at + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft' && !e.target.closest('input, textarea')) { go(at - 1); e.preventDefault(); }
  });
  modal.append(panel);
  go(at);
  modal.addEventListener('close', () => store.setSetting('welcomed', true), { once: true });
  modal.showModal();
  syncThumb();
  next.focus();
}
$('#btn-help').addEventListener('click', () => openHelp(0));
$('#tb-help').addEventListener('click', () => openHelp(0));

// ── modes ──────────────────────────────────────────────────────────────────
function goEndless() {
  // Seeded by the date, so everyone playing endless today gets the same sequence.
  // Today's run is saved as it goes, so this picks up where it was left (even after a reload).
  endlessRun = withDebugMod(startEndless(today, store));
  current = endlessRun;
  store.setSetting('mode', 'endless');
  if (current.picked != null) renderReveal(false); else renderPick();
  scrollPageTop();
}
function goDaily() {
  current = daily;
  store.setSetting('mode', 'daily');
  if (daily.picked != null) renderReveal(false); else renderPick();
  scrollPageTop();
}
// The header's Daily | Endless toggle: pressing the mode already on show does nothing.
$('#btn-daily').addEventListener('click', () => { if (current.mode !== 'daily') goDaily(); });
$('#btn-endless').addEventListener('click', () => { if (current.mode !== 'endless') goEndless(); });

// Menu blips on every button press (the pick has its own landing sound).
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('button, a.btn');
  if (b && !b.closest('.planet-card')) play('select');
});
setTypeSound(() => play('blip'));

// ── boot ───────────────────────────────────────────────────────────────────
startStarfield($('#stars'), { motion: () => fx });
applyFx();
if (isLocal && /^[0-3]$/.test(params.get('debugPick') || '') && daily.picked == null) doPick(+params.get('debugPick'));
else if (store.getSetting('mode', 'daily') === 'endless' && store.endless()?.runId === today && !(isLocal && params.has('debugEndless'))) goEndless();
else if (daily.picked != null) renderReveal(false);
else renderPick();
if (isLocal && params.get('debugAlbum')) {
  // An empty album gets a dozen past days' planets, so there's something to look at.
  if (!store.album().length) for (let d = 12; d >= 1; d--) {
    const key = addDays(today, -d);
    const round = { mode: d % 3 ? 'daily' : 'endless', round: d % 5, planets: generateDay(key), picked: d % 4 };
    store.addToAlbum(albumEntry(round, key));
  }
  showAlbum('planets');
} else if (isLocal && params.get('debugRegister')) {
  // An empty register is shown with the deaths of a dozen past days (never saved), so there's something to look at.
  let record = store.register();
  if (!Object.keys(record).length) {
    record = {};
    for (let d = 12; d >= 1; d--) {
      const key = addDays(today, -d);
      const p = generateDay(key).find(q => !q.fate.survived);
      if (!p) continue;
      const had = record[p.fate.causeId];
      if (had) { had.count++; continue; }
      record[p.fate.causeId] = { text: p.fate.line.replace(/^Day \d+: /, ''), name: p.name, date: key, day: p.fate.day, mode: 'daily', count: 1, seq: 13 - d };
    }
  }
  openRegister(record);
} else if (isLocal && params.get('debugCodex')) openCodex();
else if (isLocal && params.get('debugShare') && daily.picked != null) share();
else if (isLocal && (params.has('debugPick') || params.has('debugEndless'))) { /* dev shortcuts skip the welcome */ }
else if (isLocal && params.get('debugWelcome')) openHelp(+params.get('debugWelcome') - 1 || 0, { first: true });
else if (!store.getSetting('welcomed', false)) openHelp(0, { first: true });
if (isLocal && params.get('debugEndless')) { goEndless(); if (/^[0-3]$/.test(params.get('debugEndless'))) doPick(+params.get('debugEndless')); }

// ── a new day ──────────────────────────────────────────────────────────────
// A tab left open past midnight (an installed app resumed in the morning) would keep
// yesterday's planets: it reloads into the new day when you come back to it, or, on a pick
// screen, as soon as the day turns. Never mid-diary or with a dialog open: the reveal's
// countdown offers the new planets, and closing the dialog checks again.
function checkNewDay({ returning = false } = {}) {
  if (dateOverride || localDateKey() === today || inDiary || modal.open) return;
  if (returning || current.picked == null) location.reload();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkNewDay({ returning: true }); });
addEventListener('pageshow', e => { if (e.persisted) checkNewDay({ returning: true }); });
modal.addEventListener('close', () => checkNewDay());
setInterval(() => { if (!document.hidden) checkNewDay(); }, 30000);

// ── install: the service worker caches the game for offline play ──────────
// Not on a local dev server (stale caches get in the way), unless asked for with ?sw=1.
if ('serviceWorker' in navigator && (!isLocal || params.has('sw'))) {
  const register = () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('Service worker not installed', e));
  if (document.readyState === 'complete') register(); else addEventListener('load', register, { once: true });
}
