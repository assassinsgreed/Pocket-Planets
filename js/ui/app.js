// Pocket Planets UI: pick → your fate → browse all four → stats & share.
import { h, clear, fold, scrollPageTop } from './dom.js';
import { typeInto, setTypewriter, setTypeSound, skipAll } from './typewriter.js';
import { play, setSound } from '../audio.js';
import { startDaily, startEndless, nextEndlessRound, commitPick } from '../game.js';
import { createStore } from '../storage.js';
import { computeStats } from '../stats.js';
import { shareText, ROMAN } from '../share.js';
import { localDateKey, dayNumber, msUntilLocalMidnight, addDays } from '../date.js';
import { mountPlanet, setMotion } from '../render/views.js';
import { startStarfield } from '../render/starfield.js';
import { CONTENT } from '../content/index.js';
import { slotForKey, isAdvanceKey, ownsKeys, isTyping } from './keys.js';
import { explainChips, explainSummary, luckLine } from './explain.js';
import { helpPages } from './help.js';
import { openAlbum } from './album.js';
import { albumEntry } from '../album.js';
import { generateDay } from '../generator.js';
import { codexGoals } from '../codex.js';
import { groupRegister, incidentNo, killers } from '../register.js';
import { sparkles, rareBadge, rareTitle } from './rare.js';
import { shareCardBlob } from '../sharecard.js';
import { mountSolarMap } from './solar.js';
import { pollPanel } from './poll.js';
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
  if (debugMod || debugRareId || debugAbstractId) round.planets = generateDay(round.seedKey, CONTENT, opts);
  return round;
};
let daily = withDebugMod(startDaily(today, store));
let current = daily;           // the round on screen (daily or endless)
let endlessRun = null;
let sessionNewLore = new Set();
let unmounts = [];
// The screen on show handles single keys through this (set by each screen, cleared on change).
let screenKeys = null;
// True while the diary is being read: a new day never interrupts it.
let inDiary = false;
const narrow = matchMedia('(max-width: 720px)');

// ── effects toggle ─────────────────────────────────────────────────────────
function applyFx() {
  document.body.classList.toggle('fx', fx);
  setMotion(fx);
  setTypewriter(fx);
  const b = $('#btn-fx');
  b.textContent = `FX: ${fx ? 'On' : 'Off'}`;
  b.setAttribute('aria-pressed', String(fx));
  applySound();
}
$('#btn-fx').addEventListener('click', () => { fx = !fx; store.setSetting('fx', fx); applyFx(); });

// ── sound toggle: its own mute, but FX off silences everything too ─────────
let soundOn = store.getSetting('sound', true);
// 12×12 pixel icons, drawn as crisp rects: two beamed notes, and the same notes struck through.
const px = rects => rects.map(([x, y, w, hh]) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}"/>`).join('');
const NOTES = px([[4, 1, 7, 2], [4, 3, 1, 6], [10, 3, 1, 5], [1, 8, 4, 2], [2, 10, 2, 1], [7, 7, 4, 2], [8, 9, 2, 1]]);
const STRIKE = px([[0, 0, 2, 1], [1, 1, 2, 1], [2, 2, 2, 1], [3, 3, 2, 1], [4, 4, 2, 1], [5, 5, 2, 1], [6, 6, 2, 1], [7, 7, 2, 1], [8, 8, 2, 1], [9, 9, 2, 1], [10, 10, 2, 1], [11, 11, 1, 1]]);
const icon = muted => `<svg viewBox="0 0 12 12" width="18" height="18" shape-rendering="crispEdges" aria-hidden="true">`
  + `<g fill="currentColor"${muted ? ' opacity="0.45"' : ''}>${NOTES}</g>${muted ? `<g fill="var(--bad)">${STRIKE}</g>` : ''}</svg>`;
function applySound() {
  const on = fx && soundOn;
  setSound(on);
  const b = $('#btn-sound');
  b.innerHTML = icon(!on);
  b.setAttribute('aria-pressed', String(soundOn));
  b.classList.toggle('off-by-fx', !fx);
  b.title = !fx ? 'Sound is off while FX is off' : soundOn ? 'Sound: on' : 'Sound: muted';
  b.setAttribute('aria-label', b.title);
}
$('#btn-sound').addEventListener('click', () => {
  if (!fx) { toast('Turn FX on to hear sound.'); return; }
  soundOn = !soundOn; store.setSetting('sound', soundOn); applySound();
});

// ── helpers ────────────────────────────────────────────────────────────────
// revealed: draw secret story features in full (only once the year is over).
function planetCanvas(planet, label, { revealed = false } = {}) {
  const c = h('canvas', { class: 'planet', role: 'img', 'aria-label': label });
  const un = mountPlanet(c, planet, { revealed, turnable: true });
  unmounts.push(un);
  c.reveal = un.reveal;
  return c;
}
function resetScreen() { unmounts.forEach(u => u()); unmounts = []; screenKeys = null; inDiary = false; clearUnlockToasts(); clear(screen); }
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
// Each stat stays on one line; the line breaks between them.
function fmtStats(p) {
  const s = p.stats;
  const parts = [`${s.tempC} °C`, `${s.gravity} g`, `DAY ${s.dayHours == null ? 'NEVER ENDS' : s.dayHours + ' H'}`];
  return parts.flatMap((t, i) => [i ? ' · ' : null, h('span', { class: 'nowrap' }, t)]).filter(Boolean);
}
const KIND = { world: 'WORLD', sky: 'SKY', quirk: 'QUIRK', life: 'LIFE', twist: 'TWIST', found: 'FOUND', clue: 'SIGN' };
const DANGER = { harsh: 'dangerous', lethal: 'deadly' };
const stars = p => `${'★'.repeat(p.pip.stars)}${'☆'.repeat(5 - p.pip.stars)}`;
const pipText = p => `PIP ${stars(p)} "${p.pip.comment}"`;
// Before landing, the twist and the hidden quirks stay secret: they come out in the diary.
// Afterwards, a hidden quirk is listed as something you found. A dangerous fact is coloured
// like the diary's warnings (harsh) or its deaths (lethal); chips say what each fact did.
const facts = (p, { twist = true, chips = new Map() } = {}) => h('ul', { class: 'facts' },
  p.lines.filter(l => twist || (l.kind !== 'twist' && !l.hidden)).map(l => {
    const kind = l.hidden ? 'found' : l.kind;
    const danger = DANGER[l.danger] ? `danger-${l.danger}` : '';
    return h('li', { class: `${kind} ${danger}`.trim() }, h('span', { class: 'kind' }, KIND[kind] || kind.toUpperCase()),
      h('span', { class: 'ft' }, l.text,
        DANGER[l.danger] ? h('span', { class: 'sr' }, ` (${DANGER[l.danger]})`) : null,
        ...(chips.get(l.id) || []).map(c => h('span', { class: `why why-${c.kind}` }, c.text))));
  }));
// A round's daily modifier: the same on all four planets, or none.
const modifierOf = round => (round.planets[0] && round.planets[0].modifier) || null;
function modifierBanner(round) {
  const m = modifierOf(round);
  if (!m) return null;
  // One strip: the title as a tag, the text under it.
  return h('div', { class: 'modifier', role: 'note' },
    h('span', { class: 'mt' }, h('span', { class: 'sr' }, round.mode === 'daily' ? 'Today: ' : 'This round: '), m.title),
    ' ', h('span', { class: 'mx' }, m.text));
}
const logItem = (e, text = e.text) => h('li', { class: e.tone },
  h('span', { class: 'day' }, `DAY ${e.day}`), h('span', { class: 'text' }, text));
function logList(log) { return h('ol', { class: 'log' }, log.map(e => logItem(e))); }

// Endless: the run so far, at the top of the intro and result cards.
const runBanner = () => current.mode === 'endless'
  ? h('div', { class: 'mode-banner' }, `RUN: SURVIVED ${current.tally.survived} OF ${current.tally.played}`) : null;

function header() {
  const dl = $('#dayline');
  if (current.mode === 'daily') dl.textContent = `DAY #${dayNumber(today)} · BRIGHTWELL INTERSTELLAR`;
  else dl.textContent = `ENDLESS · ROUND ${current.round + 1}`;
  $('#btn-endless').textContent = current.mode === 'daily' ? 'Endless' : 'Daily';
}

// ── pick screen ────────────────────────────────────────────────────────────
function renderPick() {
  resetScreen(); header();
  const view = store.getSetting('pickView', 'map') === 'list' ? 'list' : 'map';
  const setView = v => { if (v !== view) { store.setSetting('pickView', v); renderPick(); } };
  // One full-width briefing bar: the endless run as a tab on its top edge, the intro and the
  // modifier on the left, the Map/List toggle on the right (under them on a phone).
  const banner = modifierBanner(current);
  screen.append(h('section', { class: `intro-card panel${current.mode === 'endless' ? ' has-run' : ''}` },
    current.mode === 'endless'
      ? h('div', { class: 'run-tab' }, h('span', { class: 'run-word' }, 'RUN · '), `SURVIVED ${current.tally.survived} OF ${current.tally.played}`) : null,
    h('div', { class: 'brief' },
      h('p', { class: 'intro' },
        h('b', {}, 'Brightwell Interstellar thanks you for your service!'), ' Pick a planet. Survive a year. Tell us if it\'s livable.'),
      banner),
    h('div', { class: 'view-toggle', role: 'group', 'aria-label': 'View' },
      ...[['map', 'Map'], ['list', 'List']].map(([v, label]) =>
        h('button', { type: 'button', 'aria-pressed': String(view === v), onclick: () => setView(v) }, label)))));
  if (banner) {
    // The alert sounds once a day, not on every visit to a pick screen (or every endless round).
    // Only marked heard if it played: on a fresh load, audio can't start before the first tap.
    if (store.getSetting('modifierHeard', null) !== today && play('modifier')) store.setSetting('modifierHeard', today);
  }
  if (view === 'map') renderPickMap(); else renderPickList();
  renderStats();
}

// The card's contents: picture, name, PIP, stats, Live here, and the facts.
function cardBody(p, i, onfocus) {
  return [
    h('div', { class: 'top' },
      p.rare ? h('div', { class: 'rare-wrap' }, planetCanvas(p, `Planet ${ROMAN[i]}: ${p.name}, a rare world`), sparkles()) : planetCanvas(p, `Planet ${ROMAN[i]}: ${p.name}`),
      h('div', { class: 'head' },
        p.rare ? rareBadge() : null,
        h('div', { class: 'label' }, h('span', {}, `${ROMAN[i]} · ${p.name}`)),
        h('div', { class: 'pip' },
          h('div', { class: 'stars', 'aria-label': `PIP rating ${p.pip.stars} of 5` }, stars(p)),
          h('div', {}, `PIP: "${p.pip.comment}"`)),
        h('div', { class: 'statsline' }, fmtStats(p)),
        h('button', { type: 'button', class: 'gold', onclick: () => doPick(i), onfocus }, 'Live here'))),
    facts(p, { twist: false }),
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
  const { newLore, newIncident, newRare, fresh } = commitPick(current, i, store);
  // Counted once, in the background: the diary never waits on the network.
  if (current.mode === 'daily' && fresh && !isLocal) sendPick(current.seedKey, i);
  // Into the album it goes (once: a reload that re-picks finds it already there).
  try { store.addToAlbum(albumEntry(current, today)); } catch (e) { console.warn('album: not saved', e); }
  newLore.forEach(id => sessionNewLore.add(id));
  renderJourney(newLore, newIncident, newRare);
}

// ── your year, one diary entry at a time ───────────────────────────────────
// The diary is a single page you leaf through with Back and Next. Past the last entry
// comes the verdict, with the whole year listed underneath as a summary.
function renderJourney(newLore, newIncident = null, newRare = null) {
  resetScreen(); header();
  inDiary = true;
  const i = current.picked;
  const p = current.planets[i];
  const { log, survived } = p.fate;
  const page = h('ol', { class: 'log diary-page', 'aria-live': 'polite' });
  const count = h('div', { class: 'diary-count' });
  const pane = h('div', { class: 'diary-pane' }, count, page);
  const back = h('button', { type: 'button', class: 'back' }, '◀︎ Prev');
  const next = h('button', { type: 'button', class: 'gold next' }, 'Next ▶︎'); // ▶ is in the pixel font (▸ isn't); FE0E stops iOS drawing it as an emoji
  const skip = h('button', { type: 'button', class: 'skip', 'aria-label': 'Skip to the end' }, 'Skip', h('span', { class: 'wide' }, ' to the end'));
  const verdict = h('div', { class: 'verdict' });
  const summary = h('div', { class: 'diary-summary' });
  const canvas = planetCanvas(p, `Planet ${ROMAN[i]}: ${p.name}`);
  const hint = h('div', { class: 'sub hint', 'aria-hidden': 'true' }, matchMedia('(pointer: coarse)').matches ? 'TAP THE DIARY TO READ ON' : 'CLICK OR PRESS SPACE TO READ ON');
  const panel = h('div', { class: 'journey panel' },
    h('div', { class: 'journey-head' },
      canvas,
      h('div', {}, h('div', { class: 'name' }, `${ROMAN[i]} · ${p.name}`), h('div', { class: 'sub' }, 'YOUR YEAR ON THE PLANET'), hint)),
    pane, verdict, summary,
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
    next.textContent = atEnd() ? 'The end ▶︎' : 'Next ▶︎';
    count.textContent = `ENTRY ${at + 1} OF ${log.length}`;
  };
  const show = async n => {
    at = n;
    const e = log[n];
    const fresh = n >= seen;
    seen = Math.max(seen, n + 1);
    const li = logItem(e, fresh ? '' : e.text);
    clear(page).append(li);
    syncButtons();
    pane.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (!fresh) return;
    busy = true;
    await typeInto(li.querySelector('.text'), e.text, { cps: 55 });
    busy = false;
  };
  // Past the last entry: the verdict, and the year in full beneath it.
  const finish = () => {
    if (done) return;
    done = true;
    inDiary = false;
    canvas.reveal();
    pane.remove(); back.remove(); skip.remove(); hint.remove();
    verdict.className = `verdict ${survived ? 'alive' : 'dead'}`;
    verdict.append(h('div', { class: 'big' }, survived ? 'YOU SURVIVED' : 'YOU DIED'));
    summary.append(h('h3', { class: `log-head ${survived ? 'alive' : 'dead'}` }, 'YOUR YEAR'), logList(log));
    play(survived ? 'survive' : 'death');
    next.textContent = 'See all four planets →';
    verdict.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    renderStats();
  };
  const forward = () => { if (atEnd()) finish(); else show(at + 1); };
  const backward = () => { if (at > 0) show(at - 1); };
  const onward = () => { renderReveal(false, newLore, newIncident, newRare); scrollPageTop(); };
  next.onclick = () => {
    if (pressBusy) { pressBusy = false; return; }
    if (done) onward(); else if (!busy) forward();
  };
  back.onclick = () => {
    if (pressBusy) { pressBusy = false; return; }
    if (!busy) backward();
  };
  // A tap anywhere on the diary reads on (but not once it's over: leaving takes the button).
  panel.addEventListener('click', e => {
    if (e.target.closest('button, a') || done) return;
    if (pressBusy) { pressBusy = false; return; }
    if (String(getSelection?.() || '')) return;   // selecting text, not tapping
    if (!busy) forward();
  });
  // Space, Enter or → anywhere reads on; ← goes back. On a focused button Space/Enter press it instead.
  screenKeys = e => {
    const fwd = isAdvanceKey(e) && !ownsKeys(e.target);
    const arrow = !done && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (!fwd && !arrow) return;
    e.preventDefault();
    if (busy) { if (arrow) skipAll(); return; }   // this press finishes the typing (the typewriter hears Space/Enter itself)
    if (e.key === 'ArrowLeft') backward();
    else if (done) onward(); else forward();
  };
  skip.onclick = () => {
    seen = log.length;
    finish();
    next.focus();
  };
  show(0);
  next.focus();
  // Today's play is already saved; leave it out until the verdict, so the stats don't spoil it.
  renderStats({ hideToday: true });
}

// ── reveal ─────────────────────────────────────────────────────────────────
function renderReveal(animate, newLore = [], newIncident = null, newRare = null) {
  resetScreen(); header();
  const picked = current.picked;
  const fate = current.planets[picked].fate;

  const big = h('div', { class: 'big' }, fate.survived ? 'YOU SURVIVED' : 'YOU DIED');
  const line = h('div', { class: 'line' });
  // Why it went that way: what killed or saved you, and whether luck came into it.
  const pickedPlanet = current.planets[picked];
  const why = [explainSummary(pickedPlanet), luckLine(pickedPlanet)].filter(Boolean);
  const whyEl = why.length ? h('div', { class: 'why-sum' }, ...why.map(t => h('div', {}, t))) : null;
  // Endless has no poll beside it, so the verdict spreads across the card: the run and the
  // verdict on the left, why in the middle (Next sits to the right).
  const verdict = current.mode === 'daily'
    ? h('div', { class: `verdict ${fate.survived ? 'alive' : 'dead'}` }, big, line, whyEl)
    : h('div', { class: `verdict ${fate.survived ? 'alive' : 'dead'}` },
      h('div', { class: 'v-head' }, runBanner(), big), h('div', { class: 'v-body' }, line, whyEl, modifierBanner(current)));

  const tabs = h('div', { class: 'tabs', role: 'tablist' });
  const panel = h('div', { class: 'panel', role: 'tabpanel' });
  let shown = picked;
  const tabButtons = current.planets.map((p, i) => h('button', {
    type: 'button', role: 'tab', 'aria-selected': String(i === shown),
    onclick: () => show(i),
  }, ROMAN[i], h('span', { class: 'mark' },
    i === picked ? h('span', { class: 'px px-star', title: 'Your pick', 'aria-label': 'your pick' }) : null,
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

  // Switching between Daily and Endless is the header's job; only the next step lives here.
  const chips = [];
  const titles = newLore.map(id => CONTENT.codex.find(e => e.id === id)).filter(Boolean);
  if (titles.length) {
    // One chip however many unlocked: a first play can open five, which would push the actions down.
    // The Codex stars the new entries, so the titles are there one tap away.
    const label = titles.length === 1 ? `NEW CODEX: ${titles[0].title}` : `${titles.length} NEW CODEX ENTRIES`;
    chips.push(h('button', { type: 'button', class: 'chip', onclick: () => openCodex(titles.map(e => e.id)), title: titles.map(e => e.title).join(' · ') }, label));
  }
  const incident = newIncident && killers().find(k => k.id === newIncident);
  if (newRare) chips.push(h('button', { type: 'button', class: 'chip rare-chip', onclick: () => showAlbum('planets') },
    `RARE FOUND: ${rareCount().found}/${rareCount().total}`));
  if (incident) chips.push(h('button', { type: 'button', class: 'chip incident-chip', onclick: () => openRegister(undefined, newIncident) }, `NEW INCIDENT: ${incidentNo(incident.num)}`));
  if (chips.length) {
    setTimeout(() => play('codex'), 250);
    unlockToasts(chips);
  }
  const results = h('div', { class: 'reveal-main' }, tabs, panel);
  if (current.mode === 'daily') {
    // Daily: one card, the verdict beside the crew poll (which carries Share and the countdown),
    // so the planets below get the full width. On a phone the poll stacks under the verdict.
    const poll = pollPanel({
      yourSlot: picked, names: current.planets.map(p => p.name), load: pollLoader(current.seedKey),
      actions: [h('button', { type: 'button', class: 'gold', onclick: share }, 'Share result'), countdownEl()],
      card: false,
    });
    screen.append(h('section', { class: 'result-card panel' }, verdict, h('aside', { class: 'reveal-side' }, poll)),
      modifierBanner(current) || '', results);
  } else {
    const after = h('div', { class: 'after' },
      h('button', { type: 'button', class: 'gold', onclick: () => { withDebugMod(nextEndlessRound(current, store)); renderPick(); scrollPageTop(); } }, 'Next planets →'));
    // Endless: the round's modifier sits in the card, under why.
    screen.append(h('section', { class: 'result-card solo panel' }, verdict, after), results);
  }

  show(picked, animate);
  if (animate) typeInto(line, fate.line, { cps: 45 }); else line.textContent = fate.line;
  renderStats();
}

function detail(p, i, typing) {
  const isPick = i === current.picked;
  const brochure = h('div', { class: 'brochure' });
  const heading = isPick ? 'YOUR YEAR' : p.fate.survived ? 'IF YOU HAD PICKED THIS: YOU LIVE' : 'IF YOU HAD PICKED THIS: YOU DIE';
  const el = h('div', { class: 'detail' },
    h('div', {}, planetCanvas(p, `Planet ${ROMAN[i]}: ${p.name}`, { revealed: true })),
    h('div', {},
      p.rare ? rareBadge() : null,
      h('div', { class: 'name' }, `${ROMAN[i]} · ${p.name}`, isPick ? h('span', { class: 'yours-badge' }, 'YOUR PICK') : null),
      p.rare ? rareTitle(p.rare) : null,
      h('div', { class: 'pip' }, pipText(p)),
      brochure,
      h('div', { class: 'statsline' }, fmtStats(p)),
      !isPick && luckLine(p, false) ? h('div', { class: 'why-sum small' }, luckLine(p, false)) : null,
      facts(p, { chips: explainChips(p, isPick) }),
      h('h3', { class: `log-head ${p.fate.survived ? 'alive' : 'dead'}` }, heading),
      logList(p.fate.log)));
  if (typing) typeInto(brochure, `BRIGHTWELL SAYS: ${p.brochure}`, { cps: 90 });
  else brochure.textContent = `BRIGHTWELL SAYS: ${p.brochure}`;
  return el;
}

function countdownEl() {
  const el = h('span', { class: 'countdown' });
  // The first tick runs before the element is on the page; later ones stop once it's gone.
  let first = true;
  const tick = () => {
    if (!first && !el.isConnected) return;
    first = false;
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
  const planet = daily.planets[rec.slot];
  const modifier = (planet.modifier && planet.modifier.title) || null;
  // Nothing that says which planet you picked: everyone gets the same four.
  const text = shareText({ dayNo: dayNumber(today), survived: rec.survived, deathDay: rec.deathDay, streak: st.streak, rate: st.rate,
    url: location.origin + location.pathname, modifier });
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
function renderStats({ hideToday = false } = {}) {
  clear(statsEl);
  if (current.mode === 'endless') { statsEl.hidden = true; return; }
  statsEl.hidden = false;
  const history = store.history();
  if (hideToday) delete history[today];
  const st = computeStats(history, today);
  const num = (v, label) => h('div', { class: 'num' }, h('b', {}, String(v)), h('span', {}, label));
  statsEl.append(
    h('div', { class: 'nums' }, num(st.played, 'played'), num(`${st.rate}%`, 'survived'), num(st.streak, 'streak'), num(st.best, 'best')),
    h('div', { class: 'strip', 'aria-label': 'Last 14 days' }, ...st.strip.map(x => h('i', { class: x === true ? 'w' : x === false ? 'l' : '', title: x === true ? 'survived' : x === false ? 'died' : 'not played' }))));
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
  openAlbum(modal, store.album(), groupRegister(record), { tab, highlight, rares: rareCount(), codex: () => codexView(fresh) });
const openRegister = (record, highlight) => showAlbum('incidents', { record, highlight });
const openCodex = (fresh = []) => showAlbum('codex', { fresh });
$('#btn-codex').addEventListener('click', () => openCodex());
$('#btn-album').addEventListener('click', () => showAlbum('planets'));

// ── how to play: paged, shown on the first visit and from Help ─────────────
// The install button appears once the browser offers to install the app.
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
function openHelp(page = 0, { first = false } = {}) {
  const pages = helpPages();
  let at = Math.max(0, Math.min(pages.length - 1, page));
  clear(modal);
  const title = h('h2', {});
  const body = h('div', { class: 'help-page' });
  const prev = h('button', { type: 'button', onclick: () => go(at - 1) }, '◀ Prev');
  const next = h('button', { type: 'button', class: 'gold', onclick: () => (at === pages.length - 1 ? modal.close() : go(at + 1)) });
  const dots = h('div', { class: 'help-dots', role: 'tablist', 'aria-label': 'Help pages' },
    ...pages.map((pg, i) => h('button', { type: 'button', role: 'tab', 'aria-label': pg.title, onclick: () => go(i) })));
  const install = h('button', { type: 'button', class: 'install', hidden: true, onclick: async () => {
    const p = installPrompt; installPrompt = null; install.hidden = true;
    try { await p.prompt(); } catch { /* dismissed or unsupported */ }
  } }, 'Install app');
  const panel = h('div', { class: 'panel welcome help' }, title, body,
    h('div', { class: 'help-nav' }, prev, dots, next), h('div', { class: 'actions help-extra' }, install,
      h('button', { type: 'button', class: 'linkish', onclick: () => modal.close() }, first ? 'Skip' : 'Close')));
  const go = i => {
    at = Math.max(0, Math.min(pages.length - 1, i));
    title.textContent = pages[at].title;
    clear(body).append(...pages[at].body);
    body.scrollTop = 0; panel.scrollTop = 0;
    prev.disabled = at === 0;
    next.textContent = at < pages.length - 1 ? 'Next ▶︎' : first ? 'Sign the contract' : 'Done';
    [...dots.children].forEach((d, j) => d.setAttribute('aria-selected', String(j === at)));
    install.hidden = !(installPrompt && at === pages.length - 1);
  };
  panel.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' && !e.target.closest('input, textarea')) { go(at + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft' && !e.target.closest('input, textarea')) { go(at - 1); e.preventDefault(); }
  });
  modal.append(panel);
  go(at);
  modal.addEventListener('close', () => store.setSetting('welcomed', true), { once: true });
  modal.showModal();
  next.focus();
}
$('#btn-help').addEventListener('click', () => openHelp(0));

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
$('#btn-endless').addEventListener('click', () => (current.mode === 'daily' ? goEndless() : goDaily()));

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
