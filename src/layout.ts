// Where things sit on screen. Wide and tall windows get the same city, spread differently.
import type { Line, NodeId, PlaceId } from './city.ts';
import { PLACES, PLANTS } from './city.ts';

export type Offsets<K extends string> = Partial<Record<K, [dx: number, dy: number]>>;

export interface Layout {
  name: 'wide' | 'tall';
  /** Stretch applied to city coordinates. */
  sx: number;
  sz: number;
  azimuth: number;
  elevation: number;
  /** Nudges in pixels from a board's natural spot. */
  boards: Offsets<PlaceId | 'talon' | 'araw' | 'lolo'>;
  /** Where along each line its switch sits, 0 at a, 1 at b. */
  handles: Record<string, number>;
}

const WIDE: Layout = {
  name: 'wide',
  sx: 1,
  sz: 1,
  azimuth: 14,
  elevation: 43,
  boards: { baybay: [10, -8], yelo: [-40, -8], talon: [-54, -34], araw: [0, 36], lolo: [-4, 6] },
  handles: { 'eskwela-bahay': 0.36, 'talon-palengke': 0.44, 'talon-ospital': 0.55, 'bahay-baybay': 0.4 },
};

const TALL: Layout = {
  name: 'tall',
  sx: 0.86,
  sz: 1.5,
  azimuth: 6,
  elevation: 58,
  boards: { videoke: [12, -2], subdivision: [-46, -4], yelo: [-6, 28], bahay: [24, -2], eskwela: [8, 5], baybay: [6, 14], lolo: [-4, 14], talon: [56, -18] },
  handles: {},
};

export const layoutFor = (w: number, h: number): Layout => (w / h < 0.8 ? TALL : WIDE);

const BASE = Object.fromEntries([...PLANTS, ...PLACES].map((n) => [n.id, n.at])) as Record<NodeId, [number, number]>;

export function spot(layout: Layout, id: NodeId): [x: number, z: number] {
  const [x, z] = BASE[id];
  return [x * layout.sx, z * layout.sz];
}

export const handleAt = (layout: Layout, l: Line): number => layout.handles[l.id] ?? 0.5;
