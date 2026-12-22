// The island's coastline, the water around it, and the sea it sits in.
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, ShapeUtils, Vector2, Vector3 } from 'three';
import type { Layout } from '../layout.ts';
import type { Mood } from '../theme.ts';
import { Kit } from './kit.ts';
import { uniforms } from './materials.ts';
import type { Rng } from './rng.ts';

const COAST: [number, number][] = [
  [-1.5, -14.2], [2.5, -13.6], [5.2, -11.4], [6.2, -9.2], [9.4, -7.6], [11, -4.4], [10, -1.2], [9.4, 1.4],
  [10.8, 3.8], [10.2, 6.4], [7.4, 7.4], [4.4, 7.6], [2.2, 8.9], [-1, 8.2], [-3.6, 8.3], [-6.8, 9],
  [-9.6, 7.8], [-10.7, 5], [-9.4, 2.6], [-9.8, -0.4], [-8.4, -3.2], [-7, -4.4], [-7.4, -7.2], [-6.6, -10.2], [-4.6, -12.6],
];

export const SEA_Y = -0.5;

export function coastline(layout: Layout, n = 220): Vector2[] {
  const curve = new CatmullRomCurve3(COAST.map(([x, z]) => new Vector3(x * layout.sx, 0, z * layout.sz)), true, 'catmullrom', 0.6);
  return curve.getSpacedPoints(n).slice(0, n).map((p) => new Vector2(p.x, p.z));
}

/** Push a closed outline outwards (positive) or inwards along its normals. */
export function offset(pts: Vector2[], d: number | ((i: number) => number)): Vector2[] {
  const n = pts.length;
  return pts.map((p, i) => {
    const t = pts[(i + 1) % n].clone().sub(pts[(i - 1 + n) % n]).normalize();
    const k = typeof d === 'number' ? d : d(i);
    return new Vector2(p.x + t.y * k, p.y - t.x * k);
  });
}

export function inside(pts: Vector2[], x: number, z: number) {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i];
    const b = pts[j];
    if (a.y > z !== b.y > z && x < ((b.x - a.x) * (z - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

/** Flat painted polygon. */
export function slab(kit: Kit, pts: Vector2[], y: number, colour: string, kind = 0) {
  const faces = ShapeUtils.triangulateShape(pts, []);
  const pos: number[] = [];
  for (const [a, b, c] of faces) {
    const [p, r, s] = [pts[a], pts[b], pts[c]];
    const up = (r.y - p.y) * (s.x - p.x) - (r.x - p.x) * (s.y - p.y) > 0;
    for (const v of up ? [p, r, s] : [p, s, r]) pos.push(v.x, y, v.y);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  kit.add(g, 0, 0, 0, colour, kind);
}

/** Band between two outlines with the same number of points. */
export function band(a: Vector2[], b: Vector2[], ya: number, yb: number, closed = true): BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const n = a.length;
  let run = 0;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n;
    const step = a[i].distanceTo(a[j]);
    const quad: [Vector2, number, number, number][] = [
      [a[i], ya, run, 0], [a[j], ya, run + step, 0], [b[i], yb, run, 1],
      [a[j], ya, run + step, 0], [b[j], yb, run + step, 1], [b[i], yb, run, 1],
    ];
    for (const [p, y, u, v] of quad) {
      pos.push(p.x, y, p.y);
      uv.push(u, v);
    }
    run += step;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  return g;
}

/** A wobbly round patch. */
export function blob(x: number, z: number, rx: number, rz: number, r: Rng, n = 16): Vector2[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = r.range(0.86, 1.1);
    return new Vector2(x + Math.cos(a) * rx * k, z + Math.sin(a) * rz * k);
  });
}

export function ground(kit: Kit, coast: Vector2[], r: Rng) {
  const wob = (i: number) => -0.72 - 0.22 * Math.sin(i * 0.21) - 0.12 * Math.sin(i * 0.57);
  const grass = offset(coast, wob);
  slab(kit, coast, -0.08, '#f6d58e');
  kit.add(band(coast, offset(coast, 0.12), -0.08, -0.3), 0, 0, 0, '#e8b96c');
  kit.add(band(offset(coast, 0.12), offset(coast, 0.05), -0.3, -0.8), 0, 0, 0, '#c98a52');
  slab(kit, grass, 0, '#78c455');
  kit.add(band(grass, offset(grass, 0.1), 0, -0.09), 0, 0, 0, '#5ba844');
  // Fields and meadows so the grass is never one flat colour.
  const tones = ['#8bd05c', '#66b54e', '#9dd662', '#6fbd57', '#b4d65e'];
  let n = 0;
  for (let tries = 0; n < 46 && tries < 600; tries++) {
    const x = r.range(-10, 10);
    const z = r.range(-13, 8.5) * (coast[0] ? 1 : 1);
    const zz = z * (Math.max(...coast.map((p) => p.y)) / 9);
    const patch = blob(x, zz, r.range(0.4, 1.3), r.range(0.35, 1), r, 11);
    if (patch.every((p) => inside(grass, p.x, p.y))) slab(kit, patch, 0.002 + n++ * 0.0001, r.pick(tones));
  }
  return grass;
}

const seaShader = /* glsl */ `
  uniform vec3 uSea; uniform vec3 uSky; uniform vec3 uFoam; uniform float uTime; uniform float uNight; uniform vec2 uRes; uniform float uEmber;
  varying vec3 vAt;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
  }
  void main() {
    float up = gl_FragCoord.y / uRes.y;
    vec3 c = mix(uSea, uSky, smoothstep(0.6, 0.98, up));
    float swell = noise(vAt.xz * 0.22 + vec2(uTime * 0.03, uTime * 0.02));
    c = mix(c, uSea * 0.86, smoothstep(0.45, 0.8, swell) * 0.5 * (1.0 - smoothstep(0.6, 0.95, up)));
    // The last of the sunset, lying in a band across the far water.
    float ripple = noise(vec2(vAt.x * 0.3 + uTime * 0.05, vAt.z * 2.6));
    float band = exp(-pow((up - 0.7) / 0.15, 2.0));
    float core = exp(-pow((up - 0.71) / 0.055, 2.0));
    c = mix(c, vec3(0.83, 0.1, 0.17), band * uEmber * (0.45 + 0.4 * ripple));
    c = mix(c, vec3(1.0, 0.36, 0.05), core * uEmber * smoothstep(0.3, 0.75, ripple));
    // Little brush-stroke waves, one per cell, that come and go.
    vec2 q = vec2(vAt.x + uTime * 0.12, vAt.z) * vec2(0.55, 1.35);
    vec2 cell = floor(q), f = fract(q) - 0.5;
    float h = hash(cell);
    f.x += (hash(cell + 3.1) - 0.5) * 0.3;
    float len = 0.12 + 0.18 * hash(cell + 7.7);
    float bow = f.y + 0.9 * f.x * f.x;
    float dash = smoothstep(0.07, 0.025, abs(bow)) * smoothstep(len, len * 0.5, abs(f.x));
    float life = max(0.0, sin(uTime * 0.6 + h * 40.0));
    c = mix(c, uFoam, dash * life * step(0.5, h) * mix(0.75, 0.35, uNight));
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

const worldVertex = /* glsl */ `
  varying vec3 vAt; varying vec2 vUv;
  void main() {
    vUv = uv; vAt = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }`;

export function water(coast: Vector2[]) {
  const u = {
    uSea: { value: new Color() }, uSky: { value: new Color() }, uFoam: { value: new Color() }, uShallow: { value: new Color() },
    uRes: { value: new Vector2(1, 1) }, uEmber: { value: 0 }, uTime: uniforms.uTime, uNight: uniforms.uNight,
  };
  const group = new Group();
  const sea = new Mesh(new PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new ShaderMaterial({ uniforms: u, vertexShader: worldVertex, fragmentShader: seaShader }));
  sea.position.y = SEA_Y;
  const shallows = new Mesh(
    band(offset(coast, -0.2), offset(coast, (i) => 1.35 + 0.35 * Math.sin(i * 0.17) + 0.2 * Math.sin(i * 0.43)), SEA_Y + 0.02, SEA_Y + 0.02),
    new ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: DoubleSide, vertexShader: worldVertex,
      fragmentShader: /* glsl */ `
        uniform vec3 uShallow; varying vec2 vUv;
        void main() {
          float a = vUv.y < 0.6 ? 0.95 : 0.45;
          gl_FragColor = vec4(uShallow, a);
          #include <colorspace_fragment>
        }`,
    }),
  );
  const foam = new Mesh(
    band(offset(coast, 0), offset(coast, 0.75), SEA_Y + 0.04, SEA_Y + 0.04),
    new ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: DoubleSide, vertexShader: worldVertex,
      fragmentShader: /* glsl */ `
        uniform vec3 uFoam; uniform float uTime; varying vec2 vUv;
        void main() {
          float wash = 0.5 + 0.5 * sin(uTime * 1.1 + vUv.x * 0.9);
          float edge = smoothstep(0.34 + wash * 0.1, 0.26 + wash * 0.1, vUv.y);
          float ring = smoothstep(0.07, 0.02, abs(vUv.y - 0.58 - 0.3 * wash)) * smoothstep(-0.2, 0.7, sin(vUv.x * 2.3 + uTime * 0.4) + sin(vUv.x * 0.7)) * (1.0 - wash * 0.6);
          gl_FragColor = vec4(uFoam, max(edge, ring) * 0.92);
          #include <colorspace_fragment>
        }`,
    }),
  );
  group.add(sea, shallows, foam);
  return {
    group,
    paint(m: Mood, ember: number, w: number, h: number) {
      u.uEmber.value = ember;
      u.uSea.value.copy(m.sea);
      u.uSky.value.copy(m.sky);
      u.uFoam.value.copy(m.foam);
      u.uShallow.value.copy(m.shallow);
      u.uRes.value.set(w, h);
    },
  };
}
