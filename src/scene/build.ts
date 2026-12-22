// Shared bits for putting buildings on the island.
import { Vector2 } from 'three';
import type { Layout } from '../layout.ts';
import { BULB, Kit, NOWHERE, WINDOW } from './kit.ts';
import type { Rng } from './rng.ts';

export interface Glow {
  x: number;
  y: number;
  z: number;
  r: number;
  place: number;
  strength: number;
}

export interface Site {
  kit: Kit;
  r: Rng;
  layout: Layout;
  roads: Vector2[][];
  glows: Glow[];
  /** Round areas that trees must keep out of. */
  taken: [x: number, z: number, radius: number][];
}

export function roadDistance(roads: Vector2[][], x: number, z: number) {
  let best = Infinity;
  for (const road of roads)
    for (let i = 1; i < road.length; i++) {
      const a = road[i - 1];
      const b = road[i];
      const dx = b.x - a.x;
      const dz = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.y - dz * t));
    }
  return best;
}

/** Distance to the nearest road once a zoomed neighbourhood has been grown. */
export function clearOfRoad(site: Site, x: number, z: number) {
  const { x: ox, z: oz, s } = site.kit.zoom;
  return roadDistance(site.roads, ox + (x - ox) * s, oz + (z - oz) * s) / s;
}

export interface House {
  w: number;
  d: number;
  h: number;
  wall: string;
  roof: string;
  type?: 'gable' | 'hip' | 'flat';
  ry?: number;
  y?: number;
  windows?: boolean;
  pitch?: number;
}

/** Turns a point local to a turned building into island coordinates. */
export function local(x: number, z: number, ry: number) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return (lx: number, lz: number): [number, number] => [x + lx * c + lz * s, z - lx * s + lz * c];
}

export function windows(site: Site, x: number, y: number, z: number, w: number, d: number, h: number, ry = 0) {
  const { kit, r } = site;
  const at = local(x, z, ry);
  const base = kit.delay;
  const rows = Math.max(1, Math.min(3, Math.floor(h / 0.19)));
  const faces: [span: number, place: (u: number) => [number, number], turn: number][] = [
    [w, (u) => at(u, d / 2 + 0.006), ry],
    [d, (u) => at(w / 2 + 0.006, u), ry + Math.PI / 2],
  ];
  for (const [span, place, turn] of faces) {
    const n = Math.max(1, Math.floor(span / 0.17));
    for (let row = 0; row < rows; row++)
      for (let i = 0; i < n; i++) {
        const [px, pz] = place(((i + 0.5) / n - 0.5) * span * 0.86);
        kit.delay = Math.min(0.99, Math.max(0.01, base + r.range(-0.03, 0.03)));
        kit.box(px, y + (row + 0.5) * (h / rows) - 0.07, pz, 0.102, 0.132, 0.012, '#2f5f7a', WINDOW, turn);
      }
  }
  kit.delay = base;
}

export function house(site: Site, x: number, z: number, o: House) {
  const { kit, r } = site;
  const { w, d, h, wall, roof, type = 'gable', ry = 0, y = 0, pitch = 0.55 } = o;
  kit.delay = r.range(0.03, 0.95);
  kit.block(x, y, z, w, h, d, wall, ry);
  if (type === 'flat') {
    kit.block(x, y + h, z, w + 0.04, 0.05, d + 0.04, roof, ry, 0.015);
  } else {
    const turn = d > w;
    const [long, short] = turn ? [d, w] : [w, d];
    kit.roof(x, y + h - 0.005, z, long + 0.09, short * pitch, short + 0.1, roof, turn ? ry + Math.PI / 2 : ry, type === 'hip' ? short * 0.35 : 0);
  }
  if (o.windows !== false) windows(site, x, y, z, w, d, h, ry);
}

export function tree(site: Site, x: number, z: number, s = 1, y = 0) {
  const { kit, r } = site;
  const keep = kit.place;
  kit.place = NOWHERE;
  const leaf = r.pick(['#2f9e4f', '#43b05a', '#1f8a55', '#5cbc4a', '#7cc63f']);
  kit.cyl(x, y, z, 0.025 * s, 0.04 * s, 0.17 * s, '#8a5a36', 5);
  kit.ball(x, y + 0.27 * s, z, 0.17 * s, leaf, 0, 1.05, r() * 6);
  kit.ball(x + 0.07 * s, y + 0.36 * s, z - 0.03 * s, 0.11 * s, leaf, 0, 1, r() * 6);
  kit.place = keep;
}

export function palm(site: Site, x: number, z: number, s = 1) {
  const { kit, r } = site;
  const keep = kit.place;
  kit.place = NOWHERE;
  const lean = r.range(-0.22, 0.22);
  for (let i = 0; i < 4; i++) kit.cyl(x + lean * i * i * 0.035 * s, i * 0.16 * s, z, 0.022 * s, 0.032 * s, 0.17 * s, i % 2 ? '#a87b48' : '#946a3c', 5, 0, 0, -lean * i * 0.3);
  const tx = x + lean * 0.36 * s;
  const top = 0.66 * s;
  const spin = r() * 6;
  for (let i = 0; i < 6; i++) {
    const a = spin + (i / 6) * Math.PI * 2;
    kit.ball(tx + Math.cos(a) * 0.14 * s, top - 0.035 * s, z + Math.sin(a) * 0.14 * s, 0.17 * s, i % 2 ? '#2fa85a' : '#57bd48', 0, 0.16, -a);
  }
  kit.ball(tx, top, z, 0.055 * s, '#8a5a2a');
  kit.place = keep;
}

/** A sagging row of little coloured bulbs between two posts. */
export function bulbs(site: Site, a: [number, number], b: [number, number], y: number, colours: string[], n = 9) {
  const { kit, r } = site;
  for (const [x, z] of [a, b]) kit.cyl(x, 0, z, 0.012, 0.018, y + 0.02, '#6b4a35', 4);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    kit.delay = r.range(0.05, 0.9);
    kit.ball(a[0] + (b[0] - a[0]) * t, y - Math.sin(t * Math.PI) * 0.09, a[1] + (b[1] - a[1]) * t, 0.042, colours[i % colours.length], BULB);
  }
}
