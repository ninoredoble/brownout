// One hot evening, 3 pm to midnight. Pure state in, state out, so the whole game runs in a test.
import { LINES, PLACES, type Line, type PlaceId } from './city.ts';
import { solveGrid, type Flows } from './grid.ts';

export const START = 15;
export const END = 24;
/** Hours a burnt-out line needs before it can be switched back on. */
export const COOL_DOWN = 0.75;
/** At 20% over its rating a line lasts about half an hour. */
const HEAT_RATE = 10;
const COOL_RATE = 2.5;

export type DayEvent =
  | { type: 'trip'; hour: number; line: string }
  | { type: 'dark'; hour: number; place: PlaceId }
  | { type: 'back'; hour: number; place: PlaceId };

export interface DayState {
  hour: number;
  open: Set<string>;
  resting: Set<PlaceId>;
  /** 0 is cool, 1 burns out. */
  heat: Record<string, number>;
  /** Hour each burnt-out line may be closed again. */
  burnt: Record<string, number>;
  homeHours: number;
  homeHoursLit: number;
  darkHours: Record<PlaceId, number>;
  trips: number;
  flows: Flows;
}

export function newDay(lines: readonly Line[] = LINES): DayState {
  const open = new Set<string>();
  const resting = new Set<PlaceId>();
  return {
    hour: START,
    open,
    resting,
    heat: Object.fromEntries(lines.map((l) => [l.id, 0])),
    burnt: {},
    homeHours: 0,
    homeHoursLit: 0,
    darkHours: Object.fromEntries(PLACES.map((p) => [p.id, 0])) as Record<PlaceId, number>,
    trips: 0,
    flows: solveGrid({ hour: START, open, resting, lines }),
  };
}

/** Under half of what it needs, a place counts as dark everywhere: windows, count and score. */
export const shownLit = (share: number) => (share < 0.5 ? 0 : share);
const isDark = (lit: number) => shownLit(lit) === 0;

/** Advance by dt hours (keep it at 0.05 or less). Mutates the state and returns what happened. */
export function step(s: DayState, dt: number, lines: readonly Line[] = LINES): DayEvent[] {
  const events: DayEvent[] = [];
  if (s.hour >= END) return events;
  const before = s.flows;
  s.hour = Math.min(END, s.hour + dt);
  s.flows = solveGrid({ hour: s.hour, open: s.open, resting: s.resting, lines });
  let worst: string | null = null;
  for (const l of lines) {
    const over = s.flows.loading[l.id] - 1;
    s.heat[l.id] = Math.max(0, Math.min(1, s.heat[l.id] + (over > 0 ? over * HEAT_RATE : -COOL_RATE) * dt));
    if (s.heat[l.id] >= 1 && !s.open.has(l.id) && (!worst || s.flows.loading[l.id] > s.flows.loading[worst])) worst = l.id;
  }
  // One line at a time, so a cascade plays out where you can see it.
  if (worst) {
    s.open.add(worst);
    s.burnt[worst] = s.hour + COOL_DOWN;
    s.trips++;
    s.flows = solveGrid({ hour: s.hour, open: s.open, resting: s.resting, lines });
    events.push({ type: 'trip', hour: s.hour, line: worst });
  }
  for (const p of PLACES) {
    const lit = s.flows.lit[p.id];
    s.homeHours += p.homes * dt;
    s.homeHoursLit += p.homes * shownLit(lit) * dt;
    if (isDark(lit)) s.darkHours[p.id] += dt;
    if (isDark(lit) !== isDark(before.lit[p.id])) events.push({ type: isDark(lit) ? 'dark' : 'back', hour: s.hour, place: p.id });
  }
  return events;
}

/** Switch a line. Returns false if it is still too hot to close. */
export function toggleLine(s: DayState, id: string): boolean {
  if (s.open.has(id)) {
    if ((s.burnt[id] ?? 0) > s.hour) return false;
    s.open.delete(id);
    delete s.burnt[id];
  } else s.open.add(id);
  return true;
}

export function togglePlace(s: DayState, id: PlaceId): void {
  if (!s.resting.delete(id)) s.resting.add(id);
}

export interface Result {
  litShare: number;
  hospitalSafe: boolean;
  trips: number;
  stars: 0 | 1 | 2 | 3;
}

export function result(s: DayState): Result {
  const litShare = s.homeHours ? s.homeHoursLit / s.homeHours : 1;
  const hospitalSafe = s.darkHours.ospital === 0;
  const stars = (Number(litShare >= 0.99) + Number(hospitalSafe) + Number(s.trips === 0)) as Result['stars'];
  return { litShare, hospitalSafe, trips: s.trips, stars };
}
