import '@fontsource/bungee/latin-400.css';
import '@fontsource/familjen-grotesk/latin-400.css';
import '@fontsource/familjen-grotesk/latin-600.css';
import './style.css';
import { LINES, PLACES, type PlaceId } from './city.ts';
import { END, result, START, toggleLine, togglePlace, type DayEvent } from './day.ts';
import { advance, clockText, homesLit, homesTotal, jump, newGame, trickGame, type Game } from './game.ts';
import { solveGrid } from './grid.ts';
import { layoutFor, type Layout } from './layout.ts';
import { createWorld } from './scene/world.ts';
import { chat } from './ui/chat.ts';
import { setText } from './ui/dom.ts';
import { flatView } from './ui/fallback.ts';
import { nameOf, overlay } from './ui/overlay.ts';
import { screens } from './ui/screens.ts';
import { sheet } from './ui/sheet.ts';
import { sound } from './ui/sound.ts';
import type { Insets, View } from './view.ts';

type Mode = 'title' | 'rewind' | 'play' | 'trick' | 'end';

const TITLE_HOUR = 19.05;
const REWIND_SECONDS = 1.5;

const app = document.querySelector<HTMLElement>('#app')!;
const ui = document.querySelector<HTMLElement>('#ui')!;
const live = document.querySelector<HTMLElement>('#live')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const params = new URLSearchParams(location.search);
const frozen = params.get('freeze') === '1';

let game: Game = newGame();
let mode: Mode = 'title';
let paused = frozen;
let loud = false;
let rewound = 0;
let ambient = frozen ? 12 : 0;
let snap = true;
let warned = false;

const audio = sound();
const messages = chat();
const boards = overlay({ place: onPlace, line: onLine });
let resumeAfterSheet = false;
const help = sheet(() => (paused = resumeAfterSheet));
const page = screens({
  start() {
    reset();
    setMode('rewind');
    rewound = calm.matches ? REWIND_SECONDS : 0;
  },
  again() {
    reset();
    setMode('play');
    messages.say('start', true);
    document.querySelector<HTMLElement>('.board')?.focus({ preventScroll: true });
  },
  trick() {
    reset();
    game = trickGame();
    snap = true;
    setMode('trick');
  },
  pause: () => (paused = !paused),
  fast: () => (game.fast = !game.fast),
  sound() {
    loud = !loud;
    audio.set(loud);
  },
  help() {
    resumeAfterSheet = paused;
    paused = true;
    help.showModal();
  },
});
ui.append(page.nodes[0], page.nodes[1], boards.root, page.nodes[2], page.nodes[3], messages.root, page.nodes[4], help);

function reset() {
  game = newGame();
  paused = frozen;
  warned = false;
  messages.clear();
  boards.reset();
}

function setMode(next: Mode) {
  mode = next;
  app.dataset.mode = next;
  page.caption.hidden = next !== 'trick';
  if (next === 'end') {
    page.result(result(game.day), game.trick);
    requestAnimationFrame(() => page.again.focus({ preventScroll: true }));
  }
  view.frameTo(insets(), snap || calm.matches);
}

function announce(text: string) {
  setText(live, text);
}

const nameOfLine = (id: string) => {
  const l = LINES.find((x) => x.id === id)!;
  return `${nameOf(l.a)} to ${nameOf(l.b)}`;
};

/** Turn what happened on the grid into chatter, sound and an announcement. */
function report(events: DayEvent[], quiet = false) {
  if (!events.length) return;
  const said: string[] = [];
  const names = (type: 'dark' | 'back') =>
    events.flatMap((e) => (e.type === type ? [PLACES.find((p) => p.id === e.place)!.name] : []));
  for (const e of events)
    if (e.type === 'trip') {
      said.push(`The line ${nameOfLine(e.line)} burnt out.`);
      messages.say('trip');
      if (!quiet) {
        view.burst(e.line);
        if (!calm.matches) view.jolt();
        audio.crack();
      }
    }
  const dark = events.flatMap((e) => (e.type === 'dark' && !game.day.resting.has(e.place) ? [e.place] : []));
  // The hospital is always the news that matters most.
  dark.sort((a, b) => Number(b === 'ospital') - Number(a === 'ospital'));
  for (const p of dark.slice(0, 2).reverse()) messages.say({ dark: p });
  if (dark.length) said.push(`${names('dark').join(', ')} went dark.`);
  const back = events.filter((e) => e.type === 'back' && !game.day.resting.has(e.place));
  if (back.length) {
    messages.say('back');
    said.push(`Power is back in ${names('back').join(', ')}.`);
  }
  if (said.length && !quiet) announce(said.join(' '));
}

function onPlace(id: PlaceId) {
  if (mode !== 'play') return;
  const before = { ...game.day.flows.lit };
  togglePlace(game.day, id);
  const resting = game.day.resting.has(id);
  boards.acted();
  audio.clunk();
  messages.say(resting ? 'rest' : 'wake', true);
  announce(`${PLACES.find((p) => p.id === id)!.name} is ${resting ? 'resting' : 'back on'}.`);
  refresh(before);
}

function onLine(id: string) {
  if (mode !== 'play') return;
  const before = { ...game.day.flows.lit };
  if (!toggleLine(game.day, id)) {
    announce(`Line ${nameOfLine(id)} is still too hot to close.`);
    return;
  }
  const open = game.day.open.has(id);
  boards.acted();
  audio.clunk();
  messages.say(open ? 'cut' : 'close', true);
  announce(`Line ${nameOfLine(id)} is ${open ? 'cut' : 'closed'}.`);
  refresh(before);
}

/** Show a switch taking effect at once, even while paused. */
function refresh(before: Record<PlaceId, number>) {
  const { day } = game;
  const hour = day.hour;
  const fresh = (day.flows = solveGrid({ hour, open: day.open, resting: day.resting }));
  const events: DayEvent[] = PLACES.flatMap((p) => {
    const was = before[p.id] < 0.5;
    const is = fresh.lit[p.id] < 0.5;
    return was === is ? [] : [{ type: is ? ('dark' as const) : ('back' as const), hour, place: p.id }];
  });
  report(events);
}

// ---- view and layout ----

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
let layout: Layout = layoutFor(innerWidth, innerHeight);
let view: View = makeView();

function makeView(): View {
  try {
    return createWorld(canvas, layout);
  } catch (error) {
    console.warn('Drawing a flat island instead.', error);
    return flatView(canvas, layout);
  }
}

function insets(): Insets {
  const h = innerHeight;
  const tall = layout.name === 'tall';
  const small = h < 700;
  if (mode === 'title') return tall ? { top: h * 0.22, bottom: h * 0.25, left: 4, right: 4 } : { top: small ? 100 : 148, bottom: small ? 70 : 92, left: 20, right: 20 };
  if (mode === 'end') return tall ? { top: h * 0.33, bottom: h * 0.2, left: 4, right: 4 } : { top: small ? 190 : 235, bottom: small ? 80 : 100, left: 20, right: 20 };
  // Short phones (browser bars showing) let the chat float over the south shore instead.
  if (tall) return small ? { top: 88, bottom: mode === 'trick' ? 170 : 84, left: 4, right: 4 } : { top: 112, bottom: mode === 'trick' ? 215 : 185, left: 4, right: 4 };
  if (h < 520 && mode === 'play') return { top: 8, bottom: 8, left: 150, right: 20 };
  return { top: small ? 80 : 104, bottom: mode === 'trick' ? 112 : 22, left: mode === 'trick' ? 20 : 190, right: 20 };
}

function resize() {
  const next = layoutFor(innerWidth, innerHeight);
  if (next.name !== layout.name) {
    view.dispose();
    layout = next;
    view = makeView();
  }
  app.dataset.layout = layout.name;
  app.toggleAttribute('data-short', innerHeight < 600);
  view.resize(innerWidth, innerHeight);
  view.frameTo(insets(), true);
  snap = true;
}
addEventListener('resize', resize);

// ---- keyboard ----

addEventListener('keydown', (e) => {
  if (help.open) return;
  if (e.code !== 'Space' || (mode !== 'play' && mode !== 'trick')) return;
  // Space still presses a button you have tabbed to; otherwise it pauses.
  const focused = document.activeElement;
  if (focused instanceof HTMLButtonElement && focused.matches(':focus-visible')) return;
  e.preventDefault();
  if (!e.repeat) paused = !paused;
});
addEventListener('keyup', (e) => {
  const focused = document.activeElement;
  if (e.code === 'Space' && focused instanceof HTMLButtonElement && !focused.matches(':focus-visible') && mode === 'play') e.preventDefault();
});

// ---- the loop ----

let last = 0;
let ink = '';
let seenHot = false;

function frame(now: number) {
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
  last = now;
  if (!frozen && !calm.matches) ambient += dt;

  let hour = game.day.hour;
  if (mode === 'title') hour = TITLE_HOUR;
  if (mode === 'rewind') {
    rewound += dt;
    const t = Math.min(1, rewound / REWIND_SECONDS);
    hour = TITLE_HOUR + (START - TITLE_HOUR) * (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
    if (t >= 1) {
      setMode('play');
      messages.say('start', true);
      hour = START;
    }
  }
  if ((mode === 'play' || mode === 'trick') && !paused) {
    report(advance(game, dt));
    hour = game.day.hour;
    const over = LINES.some((l) => !game.day.open.has(l.id) && game.day.heat[l.id] > 0.2);
    if (over && !seenHot && !warned) {
      messages.say('warm');
      warned = true;
    }
    if (!over && seenHot) warned = false;
    seenHot = over;
    if (game.day.hour >= END) setMode('end');
  }

  const { day } = game;
  view.setTurn(mode === 'title' && !calm.matches && !frozen ? Math.sin(now / 3800) * 3.5 : 0);
  const colours = view.frame({
    dt: paused && (mode === 'play' || mode === 'trick') ? 0 : dt,
    time: ambient,
    hour,
    lit: day.flows.lit,
    lines: LINES.map((l) => ({ open: day.open.has(l.id), burnt: day.burnt[l.id] !== undefined, heat: day.heat[l.id], loading: day.flows.loading[l.id], flow: day.flows.flow[l.id] })),
    diesel: day.flows.gen.lolo ?? 0,
    allLit: mode === 'title',
    still: frozen || calm.matches,
    snap,
  });
  snap = false;

  if (colours.ink + colours.sky !== ink) {
    ink = colours.ink + colours.sky;
    app.style.setProperty('--ink', colours.ink);
    app.style.setProperty('--sky', colours.sky);
  }
  if (mode === 'play' || mode === 'trick') boards.update(view, layout, day, mode === 'trick', innerWidth);
  else if (mode === 'title') boards.update(view, layout, day, true, innerWidth);
  page.clock(clockText(mode === 'rewind' ? hour : day.hour), homesLit(day), homesTotal);
  page.state(paused, game.fast, loud);
  messages.tick(dt, !paused && !frozen);
  app.toggleAttribute('data-night', hour > 18.3);
  audio.level(homesLit(day) / homesTotal);
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  last = 0;
  if (document.hidden) audio.set(false);
  else audio.set(loud);
});

// ---- start, or jump straight somewhere for screenshots ----

function boot() {
  resize();
  const at = Number(params.get('at'));
  const end = params.get('screen') === 'end';
  if (params.has('at') || end) {
    const list = (key: string) => params.get(key)?.split(',') ?? [];
    const jumped = jump(end ? END : at, list('cut'), list('rest'));
    game = jumped.game;
    snap = true;
    setMode(end ? 'end' : 'play');
    // A greeting for the afternoon only makes sense in the afternoon.
    if (game.day.hour < 16) messages.say('start');
    report(jumped.events, true);
    messages.flush();
  } else setMode('title');
  app.classList.add('ready');
  requestAnimationFrame(frame);
}

// Boards are sized by their lettering, so wait for it.
void Promise.race([document.fonts.load('16px Bungee'), new Promise((r) => setTimeout(r, 1200))]).then(boot);

Object.assign(window, { brownout: { state: () => ({ mode, paused, hour: game.day.hour, open: [...game.day.open], resting: [...game.day.resting] }), stats: () => view.stats() } });
