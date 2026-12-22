// One evening as the page plays it: pacing, slow motion, the replay and the debug jumps.
import { LINES, PLACES, type PlaceId } from './city.ts';
import { END, newDay, shownLit, START, step, toggleLine, togglePlace, type DayEvent, type DayState } from './day.ts';

/** Real seconds per hour on the island. */
export const SECONDS_PER_HOUR = 10;
const STEP = 0.02;
/** The hour the player is assumed to act in debug links. */
const DEBUG_ACT = 17;
export const TRICK_LINE = 'palengke-videoke';
const TRICK_CUT = 17.25;

export interface Game {
  day: DayState;
  /** Sim hours waiting to be stepped. */
  owed: number;
  pace: number;
  fast: boolean;
  trick: boolean;
}

export const newGame = (): Game => ({ day: newDay(), owed: 0, pace: 1, fast: false, trick: false });

export const hotLine = (day: DayState) => LINES.some((l) => !day.open.has(l.id) && day.heat[l.id] > 0.35);

export function advance(game: Game, seconds: number): DayEvent[] {
  const { day } = game;
  const events: DayEvent[] = [];
  const target = game.trick ? 3 : (hotLine(day) ? 0.25 : 1) * (game.fast ? 2 : 1);
  game.pace += (target - game.pace) * Math.min(1, seconds * 5);
  game.owed += (seconds * game.pace) / SECONDS_PER_HOUR;
  while (game.owed >= STEP && day.hour < END) {
    game.owed -= STEP;
    if (game.trick && day.hour >= TRICK_CUT && !day.open.has(TRICK_LINE)) toggleLine(day, TRICK_LINE);
    events.push(...step(day, STEP));
  }
  return events;
}

export function trickGame(): Game {
  const game = newGame();
  game.trick = true;
  while (game.day.hour < 17 - 1e-9) step(game.day, STEP);
  return game;
}

/** Run straight from 3 pm to `hour`, applying any switches at 5 pm. */
export function jump(hour: number, cut: string[], rest: string[]): { game: Game; events: DayEvent[] } {
  const game = newGame();
  const { day } = game;
  const events: DayEvent[] = [];
  let acted = false;
  const act = () => {
    acted = true;
    for (const id of cut) if (LINES.some((l) => l.id === id)) toggleLine(day, id);
    for (const id of rest) if (PLACES.some((p) => p.id === id)) togglePlace(day, id as PlaceId);
  };
  const to = Math.max(START, Math.min(END, hour));
  while (day.hour < to - 1e-9) {
    if (!acted && day.hour >= DEBUG_ACT - 1e-9) act();
    events.push(...step(day, Math.min(STEP, to - day.hour)));
  }
  if (!acted && to >= DEBUG_ACT) {
    act();
    events.push(...step(day, 1e-6));
  }
  return { game, events };
}

export const homesTotal = PLACES.reduce((s, p) => s + p.homes, 0);
export const homesLit = (day: DayState) => Math.round(PLACES.reduce((s, p) => s + p.homes * shownLit(day.flows.lit[p.id]), 0));

export function clockText(hour: number) {
  const minutes = Math.floor(hour * 60 + 1e-6);
  const h = Math.floor(minutes / 60) % 24;
  return `${h % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
