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
import { pipBlock, fmtStats, facts, factItems, planetView, yearHeading, unlockLabel } from './detail.js';
import { outcomePanel, rollUp, decider } from './outcome.js';
import { helpPages } from './help.js';
import { openAlbum } from './album.js';
import { albumEntry, surveyorSnapshot } from '../album.js';
import { surveyorCard, handoverCard, crewLine, crewMemorial } from './surveyor.js';
import { statusStrip, statsBlock } from './status.js';
import { crewSurveyor, classOf } from '../surveyor.js';
import { generateDay } from '../generator.js';
import { codexGoals } from '../codex.js';
import { groupRegister, incidentNo, killers } from '../register.js';
import { rareBadge, rareTitle } from './rare.js';
import { shareCardBlob } from '../sharecard.js';
import { mountSolarMap } from './solar.js';
import { pollShares } from './poll.js';
import { cardRow } from './cards.js';
import { trackTicks } from './diary.js';
import { entryMood } from './mood.js';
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
// turnable: false for a planet inside a button (the card row's), where a drag would fight the tap.
function planetCanvas(planet, label, { revealed = false, turnable = true } = {}) {
  const c = h('canvas', { class: 'planet', role: 'img', 'aria-label': label });
  const un = mountPlanet(c, planet, { revealed, turnable });
  unmounts.push(un);
  c.reveal = un.reveal;
  c.turnTo = un.turnTo;
  return c;
}
// The status strip shows on the pick screen only (renderStats): the diary has its day counter, the reveal its stat boxes.
function resetScreen() { unmounts.forEach(u => u()); unmounts = []; pickStatus = null; screenKeys = null; inDiary = false; clearUnlockToasts(); clear(screen); clear(statsEl); statsEl.hidden = true; }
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
  renderPickCards(view);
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

// The brochure under the card row: name, PIP, stats and Live here, then every fact. Always
// open: the planet's information is never behind a tap.
function brochureBody(p, i) {
  return [
    h('div', { class: 'top' },
      h('div', { class: 'head' },
        p.rare ? rareBadge() : null,
        h('div', { class: 'label' }, h('span', {}, `${ROMAN[i]} · ${p.name}`)),
        pipBlock(p.pip),
        h('div', { class: 'statsline' }, fmtStats(p.stats))),
      h('button', { type: 'button', class: 'gold live', onclick: () => doPick(i) }, 'Live here')),
    facts(factItems(p, { twist: false })),
  ];
}

// List view: the four cards in a row, and the chosen planet's brochure under them. Map view:
// the solar map, and the brochure under it (beside it, on wide screens).
function renderPickCards(view) {
  const planets = current.planets;
  const brochure = h('section', { class: 'planet-card brochure-card panel', 'aria-live': 'polite' });
  let map = null;
  const show = (i, { focus = false } = {}) => {
    row.select(i);
    if (map) map.select(i);
    clear(brochure).append(...brochureBody(planets[i], i));
    if (focus) brochure.querySelector('button.live').focus({ preventScroll: true });
  };
  const row = cardRow(planets, {
    selected: 0,
    canvas: (p, i) => planetCanvas(p, `Planet ${ROMAN[i]}: ${p.name}`, { turnable: false }),
    onSelect: i => { play('select'); show(i); },
  });
  // Map view leaves the card row out: the map's planets are what you tap (the row still keeps
  // the selection for the keys).
  const side = h('div', { class: 'pick-cards' }, view === 'map' ? null : row.el, brochure);
  if (view === 'map') {
    const box = h('div', { class: 'solar-box' });
    screen.append(h('div', { class: 'pick-map' }, box, side));
    map = mountSolarMap(box, planets, {
      mount: (canvas, planet) => mountPlanet(canvas, planet),
      seed: current.seedKey,
      moving: () => fx && !reducedMotion,
      onSelect: i => { play('select'); show(i); },
    });
    unmounts.push(map.destroy);
  } else screen.append(h('div', { class: 'pick-list' }, side));
  show(0);
  // 1–4 and the arrows choose a planet and focus its Live here, so Enter picks it.
  screenKeys = e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: 3, ArrowUp: 3 }[e.key];
    if (step && ownsKeys(e.target) && !e.target.closest('.pcard, .live')) return;
    const i = step ? (row.selected + step) % 4 : slotForKey(e);
    if (i == null) return;
    e.preventDefault();
    if (i !== row.selected) play('select');
    show(i, { focus: true });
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
  // The stage: the planet beside a day counter, the year track, and only the entry being read,
  // in a text box (Prev goes back to earlier ones). The planet reacts to it (js/ui/mood.js).
  const back = h('button', { type: 'button', class: 'back' }, '\u25C0\uFE0E Prev');
  const next = h('button', { type: 'button', class: 'gold next' }, 'Next \u25B6\uFE0E'); // ▶ is in the pixel font (▸ isn't); FE0E stops iOS drawing it as an emoji
  const skip = h('button', { type: 'button', class: 'skip', 'aria-label': 'Skip to the end' }, 'Skip \u25B6\u25B6\uFE0E');
  const canvas = planetCanvas(p, `Planet ${ROMAN[i]}: ${p.name}`);
  const hint = h('div', { class: 'sub hint', 'aria-hidden': 'true' }, matchMedia('(pointer: coarse)').matches ? 'TAP TO READ ON' : 'CLICK OR PRESS SPACE TO READ ON');
  const dayNum = h('div', { class: 'day-big' });
  const track = h('div', { class: 'year-track', 'aria-hidden': 'true' }, h('span', { class: 'yt-end' }, 'DAY 365'));
  const tag = h('span', { class: 'tb-tag' });
  const textEl = h('div', { class: 'tb-text' });
  const more = h('span', { class: 'tb-more', 'aria-hidden': 'true' }, '\u25BC\uFE0E');
  // the year's entries, unseen, size the box to its longest entry: it never grows as you read
  const ghosts = log.map(e => h('div', { class: 'tb-text tb-ghost', 'aria-hidden': 'true' }, e.text));
  const textbox = h('div', { class: 'textbox', 'aria-live': 'polite' }, tag, h('div', { class: 'tb-cell' }, ...ghosts, textEl), more);
  const planetBox = h('div', { class: 'stage-planet' }, canvas, h('div', { class: 'stage-sparks', 'aria-hidden': 'true' }));
  const panel = h('div', { class: 'journey stage panel' },
    h('div', { class: 'stage-head' },
      h('div', {}, h('div', { class: 'name' }, `${ROMAN[i]} · ${p.name}`), h('div', { class: 'sub' }, 'YOUR YEAR'), hint), skip),
    modifierBanner(current),
    track,
    h('div', { class: 'stage-body' },
      h('div', { class: 'stage-left' }, planetBox,
        h('div', { class: 'daybox', 'aria-hidden': 'true' }, h('div', { class: 'lbl' }, 'DAY'), dayNum, h('div', { class: 'lbl' }, 'OF 365'))),
      h('div', { class: 'stage-right' }, textbox, h('div', { class: 'actions' }, back, next))));
  screen.append(panel);
  const pane = textbox;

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
    tag.textContent = `DAY ${e.day} \u00b7 ENTRY ${n + 1}`;
    textbox.className = `textbox ${e.tone}`;
    dayNum.textContent = String(e.day);
    // ticks for the entries read so far only: the track never shows how far there is to go
    track.querySelectorAll('.tick').forEach(t => t.remove());
    for (const t of trackTicks(log, seen)) {
      const tick = h('i', { class: 'tick' });
      tick.style.left = `${t.pct}%`;
      track.append(tick);
    }
    // ▼ over the day on show (going back, an earlier one)
    const here = h('i', { class: 'tick here' }); here.style.left = `${trackTicks([e], 1)[0].pct}%`; track.append(here);
    // the planet reacts to this entry, and turns a little further through the year
    panel.dataset.mood = entryMood(e) || '';
    panel.classList.remove('react'); void panel.offsetWidth; panel.classList.add('react');
    if (canvas.turnTo) canvas.turnTo((e.day / 365) * Math.PI * 2, 0);
    syncButtons();
    pane.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (!fresh) { textEl.textContent = e.text; more.hidden = false; return; }
    more.hidden = true;
    busy = true;
    await typeInto(textEl, e.text, { cps: 55 });
    busy = false;
    if (at === n) more.hidden = false;
  };
  // Past the last entry: the reveal, animated (the verdict pops, its line types out, the sound
  // plays), with the unlock toasts.
  const finish = () => {
    if (done) return;
    done = true;
    skipAll();
    // After this press is through: the typewriter finishes everything on a Space/Enter keydown,
    // which would cut the verdict's line short as it starts.
    setTimeout(() => { if (!panel.isConnected) return; renderReveal(true, newLore, newIncident, newRare, newTraits, bestBefore); scrollPageTop(); });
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
}

// ── reveal ─────────────────────────────────────────────────────────────────
// animate: straight from the diary (the verdict pops, the stats count up, the sound plays);
// false when coming back to it (a reload, a mode switch). bestBefore: the best run before this
// pick, so endless's count starts where the diary left it.
function renderReveal(animate, newLore = [], newIncident = null, newRare = null, newTraits = [], bestBefore = endlessBest(store)) {
  resetScreen(); header();
  const picked = current.picked;
  const pickedPlanet = current.planets[picked];
  const fate = pickedPlanet.fate;
  const daily = current.mode === 'daily';

  // The outcome: stamp and verdict, why, SHARE (daily) or Next planets (endless) beside the
  // countdown, and the stats as four boxes that count up from before this pick.
  const why = [explainSummary(pickedPlanet), traitLine(pickedPlanet), luckLine(pickedPlanet)].filter(Boolean);
  const line = h('div', { class: 'o-line' });
  const actions = daily
    ? [h('button', { type: 'button', class: 'gold o-share', onclick: share, 'aria-label': 'Share result' }, 'Share'), countdownEl('NEXT PLANETS')]
    : [h('button', { type: 'button', class: 'gold o-share', onclick: () => { withDebugMod(nextEndlessRound(current, store)); renderPick(); scrollPageTop(); } }, 'Next planets \u25B6\uFE0E'), countdownEl('RUN ENDS IN')];
  const now = statsData();
  const before = animate ? statsData({ hideCurrent: true, bestBefore }) : now;
  const out = outcomePanel({
    survived: fate.survived, dayLine: `DAY ${fate.day} \u00b7 ${pickedPlanet.name.toUpperCase()}`, why, line,
    modifier: modifierBanner(current), actions,
    stats: before.nums.map(([v, l]) => [v, l.toUpperCase()]), pips: statsPips(now),
    extra: daily ? [] : [handover(current)].filter(Boolean),
  });
  if (animate) out.el.classList.add('pop');
  unmounts.push(rollUp(out.boxes, before.nums.map(n => n[0]), now.nums.map(n => n[0]),
    { animate: animate && fx && !reducedMotion, tick: () => play('blip'), flash: daily ? [2, 3] : [3] }));

  // The four cards: how each year went, and the crew poll (daily) as a bar on each.
  let shown = picked;
  const row = cardRow(current.planets, {
    selected: picked, reveal: { picked },
    canvas: (p, i) => planetCanvas(p, `Planet ${ROMAN[i]}: ${p.name}`, { revealed: true, turnable: false }),
    onSelect: i => show(i),
  });
  if (daily) {
    row.setPoll('loading');
    pollShares({ yourSlot: picked, load: pollLoader(current.seedKey) })
      .then(r => row.setPoll(r))
      .catch(e => { console.warn('poll: not loaded', e); row.setPoll('lost'); });
  }
  const panel = h('section', { class: 'panel reveal-detail', 'aria-live': 'polite' });
  // the phone's folds stay as you left them when you choose another card
  const folds = { year: false, planet: false };
  const show = (i, typing = false) => {
    shown = i;
    row.select(i);
    detailUnmounts.forEach(u => u()); detailUnmounts = [];
    clear(panel).append(...revealDetail(current.planets[i], i, { typing, folds }));
  };
  let detailUnmounts = [];
  unmounts.push(() => detailUnmounts.forEach(u => u()));
  // phone and desktop lay a planet out differently: switching across 720px lays it out again
  const relay = () => show(shown);
  narrow.addEventListener('change', relay);
  unmounts.push(() => narrow.removeEventListener('change', relay));

  // Anything this pick unlocked, as toasts. Codex: one however many unlocked (a first play can
  // open five); the Codex stars the new entries, so the titles are there one tap away.
  const chips = [];
  const titles = newLore.map(id => CONTENT.codex.find(e => e.id === id)).filter(Boolean);
  if (titles.length) chips.push(h('button', { type: 'button', class: 'chip', onclick: () => openCodex(titles.map(e => e.id)), title: titles.map(e => e.title).join(' · ') },
    unlockLabel('codex', titles.map(e => e.title))));
  const incident = newIncident && killers().find(k => k.id === newIncident);
  if (newRare) chips.push(h('button', { type: 'button', class: 'chip rare-chip', onclick: () => showAlbum('planets') }, unlockLabel('rare')));
  if (incident) chips.push(h('button', { type: 'button', class: 'chip incident-chip', onclick: () => openRegister(undefined, newIncident) }, unlockLabel('incident', incidentNo(incident.num))));
  // A random trait shown for the first time: the toast takes you to the Surveyor block (in THE PLANET, on phones).
  for (const id of newTraits) chips.push(h('button', { type: 'button', class: 'chip trait-learned', onclick: () => {
    folds.planet = true; show(picked); panel.querySelector('.surveyor')?.scrollIntoView({ block: 'center' });
  } }, unlockLabel('trait', traitName(id))));
  if (chips.length) {
    setTimeout(() => play('codex'), animate ? 900 : 250);
    unlockToasts(chips);
  }

  screen.append(h('div', { class: 'reveal' }, out.el, row.el, panel));
  show(picked, animate);
  if (animate) {
    play(fate.survived ? 'survive' : 'death');
    typeInto(line, fate.line, { cps: 45 });
  } else line.textContent = fate.line;
}

// One planet under the reveal's cards. Phones: how its year ended (the last entry and the fact
// that decided it), then THE YEAR and THE PLANET folded. Wider: its facts on the left and its
// year on the right, in a box of its own that scrolls.
function revealDetail(p, i, { typing = false, folds }) {
  const isPick = i === current.picked;
  const v = planetView(p, { isPick, label: `${ROMAN[i]} \u00b7 ${p.name}`, traitName: roundTraitName(current) });
  const head = [
    v.rare ? rareBadge() : null,
    h('div', { class: 'name' }, v.label),
    v.rare ? rareTitle(v.rare) : null,
    h('h3', { class: `log-head ${v.survived ? 'alive' : 'dead'}` }, yearHeading(isPick, v.survived)),
  ];
  // Your own pick shows who played it.
  const sv = isPick && surveyorSnapshot(current);
  let surveyor = [];
  if (sv) {
    const c = surveyorCard(sv, { className: 'block' });
    unmounts.push(c.unmount);
    surveyor = [h('h3', { class: 'sv-head' }, 'SURVEYOR'), c.el];
  }
  const year = h('ol', { class: 'log' }, v.log.map(e => logItem(e)));
  const factsPart = [
    pipBlock(v.pip),
    v.stats && fmtStats(v.stats) ? h('div', { class: 'statsline' }, fmtStats(v.stats)) : null,
    v.luck ? h('div', { class: 'why-sum small' }, v.luck) : null,
    facts(v.facts),
    ...surveyor,
  ];
  if (narrow.matches) {
    const last = v.log[v.log.length - 1];
    const d = decider(p, isPick, { traitName: roundTraitName(current) });
    const ending = h('div', { class: 'ending' },
      last ? h('ol', { class: 'log' }, logItem(last)) : null,
      d ? h('div', { class: 'decider' }, h('span', { class: `why why-${d.kind}` }, d.chip), h('div', { class: 'dtext' }, d.text)) : null);
    const yearFold = fold('THE YEAR', `${v.log.length} ${v.log.length === 1 ? 'ENTRY' : 'ENTRIES'}`, { open: folds.year }, year);
    const planetFold = fold('THE PLANET', `${v.facts.length} ${v.facts.length === 1 ? 'FACT' : 'FACTS'}`, { open: folds.planet }, ...factsPart);
    yearFold.addEventListener('toggle', () => { folds.year = yearFold.open; });
    planetFold.addEventListener('toggle', () => { folds.planet = planetFold.open; });
    return [...head.filter(Boolean), ending, h('div', { class: 'reveal-folds' }, yearFold, planetFold)];
  }
  const brochure = v.brochure ? h('div', { class: 'brochure' }) : null;
  if (brochure) {
    const text = `BRIGHTWELL SAYS: ${v.brochure}`;
    if (typing) typeInto(brochure, text, { cps: 90 }); else brochure.textContent = text;
  }
  return [...head.filter(Boolean), h('div', { class: 'reveal-cols' },
    h('div', { class: 'rc-facts' }, factsPart[0], brochure, ...factsPart.slice(1)),
    h('div', { class: 'rc-year' }, h('h3', { class: 'year-count' }, `THE YEAR \u00b7 ${v.log.length} ${v.log.length === 1 ? 'ENTRY' : 'ENTRIES'}`), h('div', { class: 'year-scroll' }, year)))];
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
// The numbers and pips for either mode; hideCurrent leaves today's pick out (the reveal counts
// up from those).
function statsData({ hideCurrent = false, bestBefore = endlessBest(store) } = {}) {
  if (current.mode === 'endless') {
    const st = endlessStats(current, hideCurrent ? bestBefore : endlessBest(store), { hideCurrent });
    return { label: 'Your endless run', nums: [[st.played, 'played'], [st.survived, 'survived'], [`${st.rate}%`, 'survival'], [st.best, 'best run']],
      pips: st.strip, pipsLabel: 'Last 14 rounds', none: 'not played' };
  }
  const history = store.history();
  if (hideCurrent) delete history[today];
  const st = computeStats(history, today);
  return { label: 'Your stats', nums: [[st.played, 'played'], [`${st.rate}%`, 'survived'], [st.streak, 'streak'], [st.best, 'best']],
    pips: st.strip, pipsLabel: 'Last 14 days', none: 'not played' };
}
// The 14 pips alone, for the reveal's stat boxes.
const statsPips = d => statsBlock(d).querySelector('.strip');
function renderStats() {
  clear(statsEl);
  statsEl.hidden = false;
  const s = statusStrip({ ...(pickStatus || {}), stats: statsBlock(statsData()) });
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
