// Roads, the northern mountain, the dam and river, street lamps and all the trees.
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Vector2, Vector3 } from 'three';
import { PLACES } from '../city.ts';
import { spot, type Layout } from '../layout.ts';
import { local, palm, roadDistance, tree, type Site } from './build.ts';
import { LAMP, NOWHERE, WATER } from './kit.ts';
import { band, inside, offset, slab } from './shore.ts';

/** Two loops the jeepneys drive, in city coordinates. */
const LOOPS: [number, number][][] = [
  [[0.3, 1.2], [-1.6, 0.1], [-3.4, -1.1], [-4.9, -1.1], [-5.3, 0.6], [-5.6, 2.2], [-6.5, 3.9], [-5.2, 5.9], [-3.2, 6.3], [-1.1, 5.9], [1, 5.85], [2.1, 4.7], [1.2, 2.4]],
  [[0.9, -0.5], [2.2, -2.7], [3.6, -2.7], [5.4, -2.7], [6.2, -0.8], [5.9, 1.2], [5.9, 2.8], [7.3, 3.7], [7.9, 4.9], [6.4, 5.5], [3.9, 5.4], [2.3, 5.75], [1, 5.85], [1.7, 4.2], [1.3, 1.9]],
];

export function roadCurves(layout: Layout): CatmullRomCurve3[] {
  return LOOPS.map((loop) => new CatmullRomCurve3(loop.map(([x, z]) => new Vector3(x * layout.sx, 0, z * layout.sz)), true, 'catmullrom', 0.5));
}

export const roadLines = (curves: CatmullRomCurve3[]) => curves.map((c) => [...c.getSpacedPoints(140)].map((p) => new Vector2(p.x, p.z)));

function ribbon(line: Vector2[], w: number, y: number) {
  const side = (k: number) =>
    line.map((p, i) => {
      const t = line[Math.min(i + 1, line.length - 1)].clone().sub(line[Math.max(i - 1, 0)]).normalize();
      return new Vector2(p.x + t.y * k, p.y - t.x * k);
    });
  const [a, b] = [side(w / 2), side(-w / 2)];
  const g = band(a, b, y, y, false);
  // Make sure the ribbon faces up whichever way the line runs.
  const p = g.getAttribute('position') as BufferAttribute;
  for (let i = 0; i < p.count; i += 3) {
    const ux = p.getX(i + 1) - p.getX(i);
    const uz = p.getZ(i + 1) - p.getZ(i);
    const vx = p.getX(i + 2) - p.getX(i);
    const vz = p.getZ(i + 2) - p.getZ(i);
    if (uz * vx - ux * vz < 0) {
      const [x, z] = [p.getX(i + 1), p.getZ(i + 1)];
      p.setXYZ(i + 1, p.getX(i + 2), y, p.getZ(i + 2));
      p.setXYZ(i + 2, x, y, z);
    }
  }
  return g;
}

export function roads(site: Site) {
  const { kit, r } = site;
  kit.place = NOWHERE;
  site.roads.forEach((line, n) => {
    kit.add(ribbon(line, 0.36, 0.022 + n * 0.001), 0, 0, 0, '#f1e3c4');
    kit.add(ribbon(line, 0.25, 0.028 + n * 0.001), 0, 0, 0, '#7d7488');
    for (let i = 2; i < line.length - 1; i += 4) kit.add(ribbon([line[i], line[i + 1]], 0.025, 0.033), 0, 0, 0, '#fff2bf');
    for (let i = 5; i < line.length; i += 9) {
      const p = line[i];
      const t = line[(i + 1) % line.length].clone().sub(p).normalize();
      const x = p.x + t.y * 0.24;
      const z = p.y - t.x * 0.24;
      if (roadDistance(site.roads, x, z) < 0.18) continue;
      const near = PLACES.findIndex((pl) => {
        const [px, pz] = spot(site.layout, pl.id);
        return Math.hypot(px - x, pz - z) < 2.2;
      });
      kit.place = near < 0 ? NOWHERE : near;
      kit.delay = r.range(0.05, 0.9);
      kit.cyl(x, 0, z, 0.012, 0.018, 0.4, '#4d4560', 5);
      kit.ball(x, 0.42, z, 0.04, '#fff1b8', LAMP);
      site.glows.push({ x, y: 0.04, z, r: 0.45, place: kit.place, strength: 0.6 });
      kit.place = NOWHERE;
    }
  });
}

interface Peak { x: number; z: number; h: number; r: number }
const PEAKS: Peak[] = [
  { x: -3.3, z: -10.9, h: 2.5, r: 2.7 },
  { x: -0.2, z: -12.3, h: 3.5, r: 2.6 },
  { x: 2.9, z: -11.2, h: 2.7, r: 2.8 },
  { x: -5.1, z: -9.2, h: 1.1, r: 1.6 },
  { x: 4.6, z: -9.9, h: 1.2, r: 1.5 },
];
const RIVER: [number, number][] = [[-0.1, -9.25], [0.6, -8.7], [1.8, -8.5], [3.4, -8], [5.3, -8.3], [7.4, -7.6], [9.4, -7.7]];

export function mountain(site: Site, coast: Vector2[]) {
  const { kit, r, layout } = site;
  kit.place = NOWHERE;
  // Peaks keep their shape when the island is stretched; only their spacing changes.
  const k = layout.sz;
  const zShift = (-10.6 * k + 10.6);
  const height = (x: number, z: number) => {
    let h = 0;
    for (const p of PEAKS) {
      const d = Math.hypot(x - p.x * layout.sx, (z - (p.z + zShift)) * 1.1) / p.r;
      if (d < 1) h = Math.max(h, p.h * Math.pow(1 - d, 1.15));
    }
    // A notch for the reservoir behind the dam.
    const nx = (x + 0.15) / 1.55;
    const nz = (z - zShift + 10.45) / 0.8;
    const notch = nx * nx + nz * nz;
    if (notch < 1) h = Math.min(h, 0.7);
    if (z - zShift > -9.9 && Math.abs(x + 0.15) < 1.3) h = Math.min(h, 0.05);
    return h;
  };
  const step = 0.42;
  const noise = (i: number, j: number) => {
    const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
    return v - Math.floor(v) - 0.5;
  };
  const vert = (i: number, j: number): [number, number, number] => {
    const x = i * step + noise(i, j) * 0.2;
    const z = j * step + noise(j, i) * 0.2 + zShift;
    const h = height(x, z);
    return [x, h > 0.02 ? Math.max(0.02, h + noise(i + 7, j + 3) * 0.22) : -0.05, z];
  };
  const bands: Record<string, number[]> = {};
  for (let i = -20; i < 20; i++)
    for (let j = -36; j < -18; j++) {
      const q = [vert(i, j), vert(i + 1, j), vert(i, j + 1), vert(i + 1, j + 1)];
      for (const tri of [[q[0], q[2], q[1]], [q[1], q[2], q[3]]]) {
        const top = Math.max(...tri.map((v) => v[1]));
        if (top < 0.03 || !tri.every((v) => inside(coast, v[0], v[2]))) continue;
        const mid = (tri[0][1] + tri[1][1] + tri[2][1]) / 3 + noise(i, j) * 0.3;
        const colour = mid > 2.55 ? '#e9e2c4' : mid > 1.9 ? '#8fbf62' : mid > 1.15 ? '#3f9d55' : mid > 0.45 ? '#2f8a50' : '#4ca650';
        (bands[colour] ??= []).push(...tri.flat());
      }
    }
  for (const [colour, pos] of Object.entries(bands)) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    kit.add(g, 0, 0, 0, colour);
  }
  for (let n = 0, tries = 0; n < 150 && tries < 1400; tries++) {
    const x = r.range(-6.5, 6);
    const z = r.range(-13, -8.6) + zShift;
    const h = height(x, z);
    if (h < 0.06 || h > 2.1 || !inside(coast, x, z)) continue;
    n++;
    kit.cone(x, h - 0.1, z, r.range(0.11, 0.19), r.range(0.3, 0.52), r.pick(['#1f7a48', '#2a9052', '#17694a', '#3aa255']), 6, r() * 3);
  }

  // Reservoir, dam and the pool under the falls.
  const dz = -9.9 + zShift;
  slab(kit, [new Vector2(-1.65, dz - 1.1), new Vector2(1.35, dz - 1.1), new Vector2(1.35, dz), new Vector2(-1.65, dz)], 1.02, '#2fc0d8', WATER);
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const x = -1.65 + t * 3;
    const z = dz + Math.sin(t * Math.PI) * 0.22;
    const spill = Math.abs(i - 8) < 2;
    kit.block(x, 0, z, 0.25, spill ? 1 : 1.18, 0.24, i % 2 ? '#e6dccb' : '#dbcfbb', Math.cos(t * Math.PI) * -0.22);
    if (!spill) kit.block(x, 1.18, z, 0.26, 0.07, 0.28, '#f2913d', Math.cos(t * Math.PI) * -0.22, 0.015);
  }
  const river = RIVER.map(([x, z]) => new Vector2(x, z + zShift));
  const smooth = new CatmullRomCurve3(river.map((p) => new Vector3(p.x, 0, p.y))).getSpacedPoints(50).map((p) => new Vector2(p.x, p.z)).filter((p) => inside(coast, p.x, p.y));
  kit.add(ribbon(smooth, 0.52, 0.014), 0, 0, 0, '#f3dc9a');
  kit.add(ribbon(smooth, 0.34, 0.019), 0, 0, 0, '#35c3d9', WATER);
  slab(kit, Array.from({ length: 14 }, (_, i) => new Vector2(-0.05 + Math.cos((i / 14) * Math.PI * 2) * 0.6, dz + 0.62 + Math.sin((i / 14) * Math.PI * 2) * 0.34)), 0.024, '#5fd5e4', WATER);
  site.taken.push([0, dz, 2]);
  for (const p of smooth) site.taken.push([p.x, p.y, 0.3]);
  return { waterfallAt: [-0.05 + 0.2, dz + 0.34] as const, height };
}

export function scatter(site: Site, grass: Vector2[], height: (x: number, z: number) => number) {
  const { r } = site;
  const rim = offset(grass, -0.2);
  const zMax = 14.5 * site.layout.sz;
  let trees = 0;
  for (let tries = 0; trees < 330 && tries < 7000; tries++) {
    const x = r.range(-11, 11);
    const z = r.range(-zMax, 9.5 * site.layout.sz);
    if (!inside(rim, x, z) || height(x, z) > 0.02 || roadDistance(site.roads, x, z) < 0.32) continue;
    if (site.taken.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr)) continue;
    // Clumps, not a sprinkle.
    for (let i = 0; i < 1 + Math.floor(r() * 4) && trees < 330; i++) {
      const tx = x + r.range(-0.35, 0.35);
      const tz = z + r.range(-0.35, 0.35);
      if (!inside(rim, tx, tz) || roadDistance(site.roads, tx, tz) < 0.3) continue;
      trees++;
      tree(site, tx, tz, r.range(0.65, 1.15));
    }
  }
  // Palms and rocks along the beach.
  const beach = offset(grass, 0.28);
  for (let i = 0; i < beach.length; i += 5) {
    const p = beach[i];
    if (r() < 0.35) palm(site, p.x, p.y, r.range(0.7, 1));
    else if (r() < 0.2) site.kit.ball(p.x, -0.05, p.y, r.range(0.07, 0.16), '#c9b8a6', 0, 0.7, r() * 6);
  }
}

/** Rice paddies, the church, a basketball court and bangkas: the island between the neighbourhoods. */
export function countryside(site: Site, coast: Vector2[]) {
  const { kit, r, layout } = site;
  const at = (x: number, z: number): [number, number] => [x * layout.sx, z * layout.sz];
  kit.place = NOWHERE;

  const paddy = (cx: number, cz: number, cols: number, rows: number, turn: number) => {
    const [x, z] = at(cx, cz);
    const to = local(x, z, turn);
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const [px, pz] = to((i - (cols - 1) / 2) * 0.72, (j - (rows - 1) / 2) * 0.56);
        kit.box(px, 0, pz, 0.72, 0.035, 0.56, '#c9a35c', 0, turn);
        const water = r() < 0.3;
        kit.box(px, 0.004, pz, 0.62, 0.037, 0.46, water ? '#6fd0c4' : r.pick(['#b9da4a', '#a2d043', '#d3d858']), 0, turn);
        for (let k = -1; k <= 1; k++) {
          const [qx, qz] = local(px, pz, turn)(0, k * 0.13);
          kit.box(qx, 0.04, qz, 0.54, 0.02, 0.035, water ? '#3f9d55' : '#7cb832', 0, turn);
        }
      }
    site.taken.push([x, z, Math.max(cols * 0.72, rows * 0.56) * 0.55]);
  };
  paddy(-2.3, -4.9, 3, 2, 0.2);
  paddy(2.3, -5.9, 2, 2, -0.25);
  paddy(-3.5, 2.4, 3, 3, -0.15);
  paddy(8.1, 1.5, 2, 3, 0.1);
  paddy(-7.6, -2, 2, 2, 0.3);

  // Church with its bell tower.
  {
    const [x, z] = at(-2, -2.2);
    slab(kit, Array.from({ length: 18 }, (_, i) => new Vector2(x + Math.cos((i / 18) * Math.PI * 2) * 0.95, z + Math.sin((i / 18) * Math.PI * 2) * 0.7)), 0.015, '#f0d9a8');
    kit.block(x + 0.15, 0, z - 0.05, 0.85, 0.42, 0.42, '#fff1dc');
    kit.roof(x + 0.15, 0.415, z - 0.05, 0.93, 0.25, 0.52, '#d8552f');
    kit.block(x - 0.4, 0, z, 0.3, 0.85, 0.3, '#fff1dc');
    kit.cone(x - 0.4, 0.84, z, 0.24, 0.34, '#d8552f', 4, Math.PI / 4);
    kit.box(x - 0.4, 0.55, z + 0.153, 0.1, 0.16, 0.01, '#5b3b4a');
    for (let i = 0; i < 4; i++) kit.box(x - 0.1 + i * 0.18, 0.1, z + 0.163, 0.08, 0.18, 0.01, '#3f7fb0');
    site.taken.push([x, z, 1]);
  }
  // Half court.
  {
    const [x, z] = at(2.9, 3.1);
    kit.box(x, 0, z, 0.95, 0.025, 0.66, '#f4ecd8');
    kit.box(x, 0.004, z, 0.87, 0.025, 0.58, '#d9683f');
    kit.box(x - 0.27, 0.008, z, 0.32, 0.025, 0.26, '#2f8fb8');
    kit.cyl(x - 0.45, 0, z, 0.014, 0.014, 0.4, '#4d4560', 5);
    kit.box(x - 0.43, 0.34, z, 0.02, 0.14, 0.22, '#ffffff');
    kit.ball(x + 0.1, 0.07, z + 0.1, 0.045, '#ff8a1f');
    site.taken.push([x, z, 0.65]);
  }
  // Bangkas riding just off the beach, and a small pier at Baybay.
  const boat = (cx: number, cz: number, turn: number, hull: string) => {
    const [x, z] = at(cx, cz);
    if (inside(coast, x, z)) return;
    const to = local(x, z, turn);
    kit.block(x, -0.5, z, 0.75, 0.12, 0.2, hull, turn);
    for (const end of [-1, 1]) {
      const [px, pz] = to(end * 0.42, 0);
      kit.block(px, -0.45, pz, 0.16, 0.09, 0.09, '#fff4dc', turn);
      const [ax, az] = to(end * 0.2, 0);
      kit.box(ax, -0.37, az, 0.025, 0.02, 0.62, '#8a5a36', 0, turn);
      const [ox, oz] = to(0, end * 0.3);
      kit.box(ox, -0.47, oz, 0.62, 0.035, 0.035, '#e8c58a', 0, turn);
    }
    kit.cyl(x, -0.4, z, 0.012, 0.012, 0.42, '#8a5a36', 4);
  };
  boat(11.6, 1.2, 1.2, '#e8383d');
  boat(10.2, 8.1, -0.5, '#1667d9');
  boat(0.4, 10.2, 0.15, '#0f9d6e');
  boat(-11.2, 1.4, 1.5, '#f5a300');
  boat(-9.4, -6.6, 1.1, '#d93a8c');
  boat(9.6, -10.4, -0.7, '#e8383d');
  const [px, pz] = at(10, 5.2);
  for (let i = 0; i < 9; i++) {
    kit.box(px + i * 0.17, -0.2, pz, 0.15, 0.04, 0.42, i % 2 ? '#b98552' : '#a87543');
    if (i % 3 === 2) for (const side of [-0.18, 0.18]) kit.cyl(px + i * 0.17, -0.55, pz + side, 0.025, 0.025, 0.4, '#7a5236', 5);
  }
}
