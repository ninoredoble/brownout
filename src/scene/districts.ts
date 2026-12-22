// The eight neighbourhoods. Each has its own shapes and roof paint so it reads without a name.
import { BoxGeometry, type BufferGeometry } from 'three';
import { PLACES, type PlaceId } from '../city.ts';
import { spot } from '../layout.ts';
import { bulbs, clearOfRoad, house, palm, tree, windows, type Site } from './build.ts';
import { BULB, STRIP } from './kit.ts';
import { band, blob, offset, slab } from './shore.ts';

type Spot = [x: number, z: number];

/** One strip of a market awning. */
let stripeGeo: BufferGeometry | undefined;
const stripe = () => (stripeGeo ??= new BoxGeometry(0.072, 0.025, 0.3).toNonIndexed());

/** Jittered grid around a centre, skipping roads, the pylon and anything already reserved. */
function plots(site: Site, cx: number, cz: number, rx: number, rz: number, step: number, keep: (x: number, z: number) => boolean = () => true): Spot[] {
  const out: Spot[] = [];
  for (let i = -Math.ceil(rx / step); i <= Math.ceil(rx / step); i++)
    for (let j = -Math.ceil(rz / step); j <= Math.ceil(rz / step); j++) {
      const x = cx + i * step + (j % 2 ? step * 0.22 : 0) + site.r.range(-0.04, 0.04);
      const z = cz + j * step + site.r.range(-0.04, 0.04);
      if (((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 > 1.05) continue;
      if (clearOfRoad(site, x, z) < 0.27 || Math.hypot(x - cx, z - cz) < 0.34 || !keep(x, z)) continue;
      out.push([x, z]);
    }
  return out;
}

function pad(site: Site, x: number, z: number, rx: number, rz: number, colour: string, y = 0.012) {
  slab(site.kit, blob(x, z, rx, rz, site.r, 22), y, colour);
  site.taken.push([x, z, Math.max(rx, rz) * 0.96 * site.kit.zoom.s]);
}

function palengke(s: Site, x: number, z: number) {
  const { kit, r } = s;
  pad(s, x, z, 1.75, 1.6, '#eab876');
  // The market hall.
  const hx = x - 0.62;
  const hz = z - 0.72;
  house(s, hx, hz, { w: 1.05, d: 0.55, h: 0.36, wall: '#ffd45c', roof: '#e8542f', type: 'hip', pitch: 0.7 });
  kit.block(hx, 0.56, hz, 0.45, 0.12, 0.18, '#ffd45c');
  kit.roof(hx, 0.68, hz, 0.55, 0.12, 0.28, '#e8542f');
  const awnings = [['#e8383d', '#fff6e0'], ['#139a6c', '#fff6e0'], ['#f5821f', '#fff6e0'], ['#2b72d6', '#ffe36b']];
  let n = 0;
  for (const [px, pz] of plots(s, x, z, 1.6, 1.45, 0.43, (a, b) => Math.hypot(a - hx, b - hz) > 0.75)) {
    if (Math.hypot(px - x, pz - z) > 1.05) {
      house(s, px, pz, { w: r.range(0.3, 0.38), d: 0.3, h: r.range(0.3, 0.52), wall: r.pick(['#ffdc7a', '#ffb45c', '#fff0cf', '#f59a6a']), roof: r.pick(['#d8432f', '#ef7b2e', '#b83a3a']), type: r() < 0.5 ? 'flat' : 'gable' });
      continue;
    }
    const [c1, c2] = awnings[n++ % awnings.length];
    kit.delay = r.range(0.05, 0.9);
    kit.block(px, 0, pz + 0.02, 0.3, 0.09, 0.18, '#a5683d');
    for (let i = 0; i < 6; i++) kit.ball(px - 0.11 + i * 0.044, 0.115, pz + 0.06, 0.03, r.pick(['#ff5a36', '#8fd13f', '#ffc420', '#c43d7a']));
    for (const side of [-1, 1]) kit.cyl(px + side * 0.14, 0, pz - 0.09, 0.011, 0.011, 0.3, '#7a5236', 4);
    for (let i = 0; i < 5; i++) kit.add(stripe(), px - 0.144 + i * 0.072, 0.29, pz + 0.01, i % 2 ? c2 : c1, 0, 0, 0.42);
    kit.ball(px, 0.22, pz + 0.04, 0.028, '#ffe9a8', BULB);
  }
  s.glows.push({ x, y: 0.03, z, r: 2, place: kit.place, strength: 0.5 });
}

function ospital(s: Site, x: number, z: number) {
  const { kit, r } = s;
  pad(s, x, z, 1.75, 1.5, '#e6efe4');
  const block = (bx: number, bz: number, w: number, d: number, h: number, cross: boolean) => {
    kit.delay = r.range(0.03, 0.5);
    kit.block(bx, 0, bz, w, h, d, '#fbfdf7');
    kit.block(bx, h, bz, w + 0.05, 0.05, d + 0.05, '#cfe6da', 0, 0.015);
    kit.box(bx, h * 0.5 - 0.01, bz + d / 2 + 0.002, w, 0.03, 0.008, '#35b98a');
    windows(s, bx, 0.03, bz, w, d, h);
    if (cross) {
      // A green H, readable from above.
      for (const side of [-1, 1]) kit.box(bx + side * 0.15, h + 0.05, bz, 0.09, 0.02, 0.4, '#0f9d63');
      kit.box(bx, h + 0.05, bz, 0.22, 0.02, 0.09, '#0f9d63');
    } else kit.block(bx - 0.05, h + 0.05, bz, 0.2, 0.09, 0.16, '#b9ccc6');
  };
  block(x - 0.65, z - 0.55, 0.82, 0.6, 0.9, true);
  block(x + 0.34, z - 0.72, 0.75, 0.45, 0.62, false);
  block(x - 0.85, z + 0.3, 0.45, 0.55, 0.52, false);
  // Ambulance at the door.
  kit.delay = 0.1;
  kit.block(x - 0.2, 0.05, z + 0.02, 0.3, 0.15, 0.17, '#ffffff');
  kit.box(x - 0.2, 0.11, z + 0.107, 0.3, 0.03, 0.006, '#0f9d63');
  kit.box(x - 0.2, 0.2, z + 0.02, 0.07, 0.035, 0.09, '#39c7e8', BULB);
  for (const [px, pz] of plots(s, x, z, 1.65, 1.42, 0.44, (a, b) => b > z + 0.18 || a > x + 0.55 ? !(a < x - 0.4 && b < z + 0.7) : false)) {
    if (r() < 0.16) tree(s, px, pz, 0.85);
    else house(s, px, pz, { w: 0.32, d: 0.3, h: r.range(0.24, 0.34), wall: r.pick(['#ffffff', '#e8fbf1', '#fdf3d8']), roof: r.pick(['#7fd3ba', '#a8e0cd', '#5fbfa6']), type: 'hip' });
  }
  s.glows.push({ x, y: 0.03, z, r: 2, place: kit.place, strength: 0.45 });
}

function eskwela(s: Site, x: number, z: number) {
  const { kit, r } = s;
  pad(s, x, z, 1.75, 1.55, '#e3c48a');
  slab(kit, blob(x, z, 0.72, 0.55, r, 18), 0.02, '#d9a866');
  const room = (bx: number, bz: number, w: number, d: number) => house(s, bx, bz, { w, d, h: 0.3, wall: '#ffd23f', roof: '#1f7a55', pitch: 0.6 });
  room(x - 0.45, z - 0.88, 0.85, 0.36);
  room(x + 0.52, z - 0.88, 0.85, 0.36);
  room(x - 1.12, z + 0.02, 0.36, 1.05);
  room(x + 1.12, z + 0.02, 0.36, 1.05);
  // Flagpole in the yard, and children's benches.
  const fx = x + 0.38;
  const fz = z + 0.1;
  kit.cyl(fx, 0, fz, 0.02, 0.028, 1.15, '#f4f4f4', 6);
  kit.ball(fx, 1.17, fz, 0.035, '#ffc420');
  kit.box(fx + 0.17, 0.99, fz, 0.3, 0.09, 0.012, '#1d4ed8');
  kit.box(fx + 0.17, 0.9, fz, 0.3, 0.09, 0.012, '#e11d48');
  kit.box(fx + 0.06, 0.9, fz, 0.08, 0.18, 0.016, '#ffffff');
  for (const [px, pz] of plots(s, x, z, 1.65, 1.45, 0.42, (a, b) => b > z + 0.6 || Math.abs(a - x) > 1.42)) {
    if (r() < 0.2) tree(s, px, pz, 0.95);
    else house(s, px, pz, { w: 0.33, d: 0.3, h: r.range(0.22, 0.32), wall: r.pick(['#fff3c4', '#ffe58a', '#ffd9a0']), roof: r.pick(['#2c8c5f', '#3aa66c', '#c9542f']) });
  }
  s.glows.push({ x, y: 0.03, z, r: 2, place: kit.place, strength: 0.4 });
}

function yelo(s: Site, x: number, z: number) {
  const { kit, r } = s;
  pad(s, x, z, 1.7, 1.55, '#cfe6ee');
  const px = x - 0.42;
  const pz = z - 0.62;
  kit.delay = 0.2;
  kit.block(px, 0, pz, 1.25, 0.56, 0.72, '#bfeaf7');
  for (let i = 0; i < 6; i++) kit.roof(px - 0.52 + i * 0.208, 0.555, pz, 0.74, 0.11, 0.208, i % 2 ? '#6fc3e6' : '#9bdcf2', Math.PI / 2);
  windows(s, px, 0.02, pz, 1.25, 0.72, 0.42);
  for (const [tx, tz] of [[px + 0.9, pz - 0.05], [px + 0.9, pz + 0.38]]) {
    kit.cyl(tx, 0, tz, 0.17, 0.17, 0.62, '#eefaff', 12);
    kit.ball(tx, 0.62, tz, 0.17, '#5cb8e0', 0, 0.5);
    kit.cyl(tx, 0.3, tz, 0.176, 0.176, 0.06, '#2f8fc4', 12);
  }
  // Stacked blocks of ice.
  const ice = ['#e4fbff', '#c3f0fc', '#a9e6fa'];
  for (const [bx, bz] of [[x + 0.55, z + 0.02], [x - 0.95, z + 0.1]]) {
    for (let layer = 0; layer < 3; layer++)
      for (let i = 0; i < 3 - layer; i++)
        for (let j = 0; j < 2; j++) kit.block(bx + (i - (2 - layer) / 2) * 0.17, layer * 0.13, bz + j * 0.17, 0.15, 0.125, 0.15, r.pick(ice), r.range(-0.08, 0.08), 0.022);
  }
  for (const [hx, hz] of plots(s, x, z, 1.6, 1.45, 0.43, (a, b) => b > z + 0.3 || a < x - 1.15)) {
    house(s, hx, hz, { w: 0.33, d: 0.3, h: r.range(0.23, 0.35), wall: r.pick(['#f5fbff', '#dff3ff', '#ffeccc']), roof: r.pick(['#4aa8dc', '#7cc6ea', '#3d86c6']) });
  }
  s.glows.push({ x, y: 0.03, z, r: 2, place: kit.place, strength: 0.45 });
}

function videoke(s: Site, x: number, z: number) {
  const { kit, r } = s;
  pad(s, x, z + 0.15, 1.85, 1.4, '#c9a2c9');
  const street = z + 0.3 * 1;
  const walls = ['#ff7ab8', '#a97bff', '#22d3c5', '#ffc02e', '#ff7a63', '#5f93ff'];
  const strips = ['#ff2e93', '#35f0d0', '#ffe13a', '#8f6bff', '#ff7a2e'];
  // Two tight rows that face each other across the street.
  for (const [dz, depth, rows] of [[-0.42, 0.34, 0], [0.42, 0.34, 1], [-0.88, 0.32, 2], [0.86, 0.3, 3]] as const) {
    for (let px = x - 1.45; px < x + 1.5; ) {
      const w = r.range(0.24, 0.38);
      const cx = px + w / 2;
      px += w + 0.04;
      const cz = street + dz;
      if (Math.hypot(cx - x, cz - z) < 0.34 || clearOfRoad(s, cx, cz) < 0.23) continue;
      if (rows > 1 && Math.abs(cx - x) > 1.15) continue;
      const h = rows === 1 || rows === 3 ? r.range(0.24, 0.34) : r.range(0.42, 0.68);
      house(s, cx, cz, { w, d: depth, h, wall: r.pick(walls), roof: r.pick(['#c23fb4', '#ff4f9a', '#7a4fe0']), type: 'flat' });
      if (rows < 2) {
        const face = cz + (rows === 0 ? depth / 2 + 0.02 : -depth / 2 - 0.02);
        kit.box(cx, h - 0.08, face, w * 0.9, 0.075, 0.035, r.pick(strips), STRIP);
        if (r() < 0.55) kit.box(cx + w * 0.3, h + 0.05, cz, 0.06, 0.28, 0.18, r.pick(strips), STRIP);
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    const px = x - 1.15 + i * 0.75;
    bulbs(s, [px, street - 0.24], [px + 0.25, street + 0.24], 0.5, strips, 6);
  }
  s.glows.push({ x: x - 0.6, y: 0.03, z: street, r: 1.3, place: kit.place, strength: 0.75 }, { x: x + 0.6, y: 0.03, z: street, r: 1.3, place: kit.place, strength: 0.75 });
}

function bahay(s: Site, x: number, z: number) {
  const { kit, r } = s;
  pad(s, x, z, 1.8, 1.65, '#c6d977');
  // Terraces climbing away from the road.
  const hill: [number, number, number, number][] = [[0.42, -0.42, 1.28, 1.05], [0.62, -0.62, 0.92, 0.74], [0.8, -0.78, 0.55, 0.45]];
  const rise = 0.2;
  hill.forEach(([dx, dz, rx, rz], i) => {
    const ring = blob(x + dx, z + dz, rx, rz, r, 16);
    kit.add(band(ring, offset(ring, 0.03), (i + 1) * rise, 0), 0, 0, 0, '#a9824f');
    slab(kit, ring, (i + 1) * rise, ['#b8d466', '#c4dc6c', '#d2e478'][i]);
  });
  const height = (px: number, pz: number) => {
    for (let i = hill.length - 1; i >= 0; i--) {
      const [dx, dz, rx, rz] = hill[i];
      const d = ((px - x - dx) / rx) ** 2 + ((pz - z - dz) / rz) ** 2;
      if (d < 0.68) return (i + 1) * rise;
      if (d < 1.18) return -1;
    }
    return 0;
  };
  const roofs = ['#d2572b', '#b9431f', '#0f8b8d', '#17a398', '#e06a33'];
  for (const [px, pz] of plots(s, x, z, 1.72, 1.55, 0.37, (a, b) => height(a, b) >= 0)) {
    const h = r.range(0.19, 0.28);
    house(s, px, pz, { w: r.range(0.26, 0.32), d: 0.25, h, y: height(px, pz), wall: r.pick(['#fff1d0', '#ffd9a8', '#f7e6c4', '#cfeee0']), roof: r.pick(roofs), ry: r.range(-0.25, 0.25), pitch: 0.65 });
    if (r() < 0.12) tree(s, px + 0.18, pz - 0.1, 0.6, height(px, pz));
  }
  s.glows.push({ x, y: 0.03, z, r: 2.1, place: kit.place, strength: 0.5 });
}

function subdivision(s: Site, x: number, z: number) {
  const { kit } = s;
  pad(s, x, z, 1.85, 1.55, '#a8d67a');
  for (let j = -3; j <= 2; j++) {
    const pz = z + j * 0.47 + 0.22;
    if (j % 2 === 0) kit.box(x, 0.01, pz + 0.23, 2.9 - Math.abs(j) * 0.35, 0.008, 0.11, '#e9e2d2');
    for (let i = -4; i <= 4; i++) {
      const px = x + i * 0.38;
      if (((px - x) / 1.72) ** 2 + ((pz - z) / 1.45) ** 2 > 1.05) continue;
      if (clearOfRoad(s, px, pz) < 0.26 || Math.hypot(px - x, pz - z) < 0.34) continue;
      house(s, px, pz, { w: 0.29, d: 0.25, h: 0.26, wall: '#fff7e6', roof: '#3f5fa8', type: 'hip', pitch: 0.6 });
      // Air-conditioner box on the side wall.
      kit.box(px + 0.16, 0.1, pz + 0.05, 0.045, 0.07, 0.09, '#d8dee8');
      kit.box(px + 0.185, 0.12, pz + 0.05, 0.006, 0.035, 0.06, '#5d6b80');
      kit.box(px, 0, pz + 0.19, 0.3, 0.045, 0.02, '#ffffff');
    }
  }
  s.glows.push({ x, y: 0.03, z, r: 2.1, place: kit.place, strength: 0.42 });
}

function baybay(s: Site, x: number, z: number) {
  const { kit, r } = s;
  pad(s, x + 0.1, z + 0.1, 1.75, 1.55, '#f7dc9c');
  house(s, x - 0.55, z - 0.62, { w: 0.85, d: 0.42, h: 0.74, wall: '#ff8a70', roof: '#fff0d8', type: 'flat' });
  for (const [px, pz] of plots(s, x, z, 1.55, 1.35, 0.5, (a, b) => Math.hypot(a - x + 0.55, b - z + 0.62) > 0.55 && b < z + 0.75)) {
    house(s, px, pz, { w: 0.38, d: 0.33, h: 0.24, wall: r.pick(['#8fe0d6', '#ffc1a1', '#ffe39a', '#ffffff']), roof: r.pick(['#d9a23c', '#c98c2e', '#e6b451']), type: 'hip', pitch: 0.85, ry: r.range(-0.3, 0.3) });
  }
  for (let i = 0; i < 8; i++) {
    const a = -0.5 + (i / 7) * 3.3;
    palm(s, x + Math.cos(a) * r.range(1.5, 1.75), z + Math.sin(a) * r.range(1.25, 1.5), r.range(0.8, 1.05));
  }
  for (let i = 0; i < 4; i++) {
    const px = x - 0.85 + i * 0.52;
    const pz = z + 1.05 - Math.abs(i - 1.5) * 0.1;
    kit.cyl(px, 0, pz, 0.009, 0.009, 0.24, '#f4efe4', 4);
    kit.cone(px, 0.2, pz, 0.15, 0.09, ['#e8383d', '#2b72d6', '#f5821f', '#139a6c'][i], 8);
  }
  const lights = ['#ffd45c', '#ff7a59', '#ffe9a8'];
  bulbs(s, [x - 0.95, z + 0.72], [x, z + 0.86], 0.42, lights);
  bulbs(s, [x, z + 0.86], [x + 0.95, z + 0.6], 0.42, lights);
  s.glows.push({ x: x + 0.1, y: 0.03, z: z + 0.3, r: 2, place: kit.place, strength: 0.55 });
}

const BUILDERS: Record<PlaceId, (s: Site, x: number, z: number) => void> = { palengke, ospital, eskwela, yelo, videoke, bahay, subdivision, baybay };

const SIZE: Record<PlaceId, number> = { palengke: 1.24, ospital: 1.2, eskwela: 1.2, yelo: 1.2, videoke: 1.16, bahay: 1.18, subdivision: 1.12, baybay: 1.2 };

export function districts(site: Site) {
  PLACES.forEach((p, i) => {
    const [x, z] = spot(site.layout, p.id);
    site.kit.place = i;
    const s = SIZE[p.id];
    site.kit.zoom = { x, z, s };
    const before = site.glows.length;
    BUILDERS[p.id](site, x, z);
    for (const g of site.glows.slice(before)) Object.assign(g, { x: x + (g.x - x) * s, z: z + (g.z - z) * s, r: g.r * s });
    site.kit.zoom = { x: 0, z: 0, s: 1 };
  });
}

