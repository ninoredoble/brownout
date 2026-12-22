// Isla Bombilya: an invented island. No place, line or figure here describes a real grid.

export type PlantId = 'talon' | 'araw' | 'lolo';
export type PlaceId = 'palengke' | 'ospital' | 'eskwela' | 'yelo' | 'videoke' | 'bahay' | 'subdivision' | 'baybay';
export type NodeId = PlantId | PlaceId;

/** 24 values, one per hour from midnight; read with smooth interpolation. */
type Day = readonly number[];

export interface Plant {
  id: PlantId;
  name: string;
  kind: 'hydro' | 'solar' | 'diesel';
  at: [x: number, z: number];
  mw: number;
  day: Day;
}

export interface Place {
  id: PlaceId;
  name: string;
  /** What is drawing the power, in plain words. */
  because: string;
  at: [x: number, z: number];
  homes: number;
  mw: number;
  day: Day;
}

export interface Line {
  id: string;
  a: NodeId;
  b: NodeId;
  /** Reactance: how much the line resists sharing the flow. */
  x: number;
  /** MW it can carry all day without heating up. */
  rating: number;
}

const flat = (v: number): Day => Array(24).fill(v);

export const PLANTS: Plant[] = [
  { id: 'talon', name: 'Talon Hydro', kind: 'hydro', at: [-1, -8], mw: 92, day: flat(1) },
  { id: 'araw', name: 'Araw Solar', kind: 'solar', at: [8, -4], mw: 58, day: [0, 0, 0, 0, 0, 0.02, 0.14, 0.36, 0.6, 0.8, 0.94, 1, 1, 0.96, 0.84, 0.64, 0.38, 0.12, 0, 0, 0, 0, 0, 0] },
  { id: 'lolo', name: 'Lolo Diesel', kind: 'diesel', at: [-8, 5], mw: 62, day: flat(1) },
];

export const PLACES: Place[] = [
  { id: 'palengke', name: 'Palengke', because: 'Fish stalls, freezers and bright bulbs', at: [0, 0], homes: 900, mw: 18, day: [0.3, 0.3, 0.4, 0.6, 0.85, 1, 1, 0.9, 0.8, 0.7, 0.65, 0.65, 0.65, 0.6, 0.6, 0.7, 0.8, 0.85, 0.7, 0.5, 0.4, 0.35, 0.3, 0.3] },
  { id: 'ospital', name: 'Ospital', because: 'Wards, theatres and machines that never stop', at: [-4.5, -2.5], homes: 300, mw: 11, day: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.85, 0.9, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.95, 0.9, 0.9, 0.85, 0.85, 0.8, 0.8] },
  { id: 'eskwela', name: 'Eskwela', because: 'Classroom fans until the last bell', at: [4, -4], homes: 500, mw: 13, day: [0.1, 0.1, 0.1, 0.1, 0.1, 0.2, 0.5, 0.85, 0.95, 1, 1, 0.95, 0.9, 1, 1, 0.95, 0.7, 0.4, 0.25, 0.2, 0.15, 0.1, 0.1, 0.1] },
  { id: 'yelo', name: 'Yelo', because: 'The ice plant, freezing tomorrow’s blocks', at: [-6, 0.8], homes: 400, mw: 17, day: [0.9, 0.9, 0.9, 0.8, 0.7, 0.6, 0.6, 0.6, 0.65, 0.7, 0.8, 0.9, 1, 1, 1, 0.95, 0.9, 0.85, 0.8, 0.8, 0.85, 0.9, 0.9, 0.9] },
  { id: 'videoke', name: 'Videoke Row', because: 'Every machine on the street, scoring 98', at: [1, 5.5], homes: 1100, mw: 25, day: [0.5, 0.25, 0.1, 0.1, 0.1, 0.15, 0.2, 0.2, 0.2, 0.2, 0.25, 0.3, 0.35, 0.35, 0.35, 0.35, 0.4, 0.55, 0.75, 0.92, 1, 1, 0.95, 0.75] },
  { id: 'bahay', name: 'Bahay Hills', because: 'Rice cookers, all at once', at: [4.5, 1], homes: 2400, mw: 30, day: [0.35, 0.3, 0.3, 0.35, 0.5, 0.65, 0.6, 0.45, 0.35, 0.35, 0.4, 0.5, 0.5, 0.45, 0.45, 0.5, 0.6, 0.8, 1, 1, 0.9, 0.75, 0.55, 0.45] },
  { id: 'subdivision', name: 'Subdivision', because: 'Air-conditioners on full', at: [-3, 5.5], homes: 1600, mw: 34, day: [0.8, 0.75, 0.7, 0.65, 0.55, 0.45, 0.4, 0.4, 0.45, 0.5, 0.6, 0.7, 0.75, 0.8, 0.8, 0.75, 0.7, 0.7, 0.8, 0.95, 1, 1, 1, 0.9] },
  { id: 'baybay', name: 'Baybay', because: 'Beach grills, string lights and hotel rooms', at: [7, 4.5], homes: 700, mw: 19, day: [0.5, 0.45, 0.4, 0.4, 0.4, 0.45, 0.5, 0.55, 0.55, 0.6, 0.6, 0.65, 0.65, 0.6, 0.6, 0.6, 0.65, 0.8, 0.95, 1, 1, 0.95, 0.8, 0.6] },
];

export const LINES: Line[] = [
  { id: 'talon-ospital', a: 'talon', b: 'ospital', x: 0.06, rating: 28 },
  { id: 'talon-palengke', a: 'talon', b: 'palengke', x: 0.03, rating: 34 },
  { id: 'talon-eskwela', a: 'talon', b: 'eskwela', x: 0.03, rating: 52 },
  { id: 'araw-eskwela', a: 'araw', b: 'eskwela', x: 0.06, rating: 54 },
  { id: 'eskwela-bahay', a: 'eskwela', b: 'bahay', x: 0.03, rating: 44 },
  { id: 'ospital-yelo', a: 'ospital', b: 'yelo', x: 0.03, rating: 36 },
  { id: 'lolo-yelo', a: 'lolo', b: 'yelo', x: 0.03, rating: 30 },
  { id: 'lolo-subdivision', a: 'lolo', b: 'subdivision', x: 0.03, rating: 52 },
  { id: 'subdivision-videoke', a: 'subdivision', b: 'videoke', x: 0.04, rating: 56 },
  { id: 'palengke-videoke', a: 'palengke', b: 'videoke', x: 0.05, rating: 24 },
  { id: 'palengke-bahay', a: 'palengke', b: 'bahay', x: 0.05, rating: 50 },
  { id: 'bahay-baybay', a: 'bahay', b: 'baybay', x: 0.06, rating: 52 },
  { id: 'videoke-baybay', a: 'videoke', b: 'baybay', x: 0.04, rating: 40 },
];

export const NODE_IDS: NodeId[] = [...PLANTS.map((p) => p.id), ...PLACES.map((p) => p.id)];

export function atHour(day: Day, hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  const i = Math.floor(h);
  const f = h - i;
  const s = f * f * (3 - 2 * f);
  return day[i] * (1 - s) + day[(i + 1) % 24] * s;
}
