// Thirteen lines on poles. Thickness follows the load, sag follows the heat.
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, OctahedronGeometry, ShaderMaterial, Vector3 } from 'three';
import { LINES, NODE_IDS } from '../city.ts';
import { spot } from '../layout.ts';
import type { Site } from './build.ts';
import { NOWHERE } from './kit.ts';

const TOP = 1.95;
const SAG = 0.13;
const N = LINES.length;
const BEADS = 12;

export interface LineView {
  open: boolean;
  burnt: boolean;
  heat: number;
  loading: number;
  flow: number;
}

interface Path {
  posts: Vector3[];
  sag: number;
  fall: number;
  phase: number;
  length: number;
}

export function cables(site: Site) {
  const { kit, layout } = site;
  kit.place = NOWHERE;
  const vec = (id: (typeof NODE_IDS)[number]) => {
    const [x, z] = spot(layout, id);
    return new Vector3(x, TOP, z);
  };

  const pole = (x: number, z: number, big: boolean) => {
    kit.cyl(x, 0, z, big ? 0.035 : 0.025, big ? 0.075 : 0.05, TOP, big ? '#f4ede0' : '#d8cfc0', 6);
    kit.box(x, TOP - 0.12, z, big ? 0.3 : 0.2, 0.04, 0.05, '#e8542f', 0, big ? 0.78 : 0);
    kit.ball(x, TOP + 0.01, z, big ? 0.065 : 0.04, '#e8542f');
    kit.box(x, 0, z, 0.19, 0.07, 0.19, '#8d8494');
  };
  for (const id of NODE_IDS) pole(vec(id).x, vec(id).z, true);

  const paths: Path[] = LINES.map((l, i) => {
    const a = vec(l.a);
    const b = vec(l.b);
    const length = a.distanceTo(b);
    const spans = Math.max(2, Math.round(length / 1.7));
    const posts = Array.from({ length: spans + 1 }, (_, k) => a.clone().lerp(b, k / spans));
    for (const p of posts.slice(1, -1)) pole(p.x, p.z, false);
    return { posts, sag: SAG, fall: 0, phase: i * 0.17, length };
  });

  const pos: number[] = [];
  const off: number[] = [];
  const info: number[] = [];
  const SEG = 14;
  const SIDES = 5;
  paths.forEach((path, line) => {
    for (let s = 0; s < path.posts.length - 1; s++) {
      const a = path.posts[s];
      const b = path.posts[s + 1];
      const dir = b.clone().sub(a).normalize();
      const side = new Vector3(-dir.z, 0, dir.x);
      const ring = (u: number, k: number) => {
        const t = (k / SIDES) * Math.PI * 2;
        const p = a.clone().lerp(b, u);
        pos.push(p.x, p.y, p.z);
        off.push(side.x * Math.cos(t), Math.sin(t), side.z * Math.cos(t));
        info.push(line, u);
      };
      for (let g = 0; g < SEG; g++)
        for (let k = 0; k < SIDES; k++) {
          const [u0, u1] = [g / SEG, (g + 1) / SEG];
          ring(u0, k); ring(u1, k); ring(u0, k + 1);
          ring(u0, k + 1); ring(u1, k); ring(u1, k + 1);
        }
    }
  });
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('aOff', new BufferAttribute(new Float32Array(off), 3));
  geo.setAttribute('aInfo', new BufferAttribute(new Float32Array(info), 2));

  const shared = {
    uSag: { value: new Float32Array(N) },
    uRad: { value: new Float32Array(N) },
    uColor: { value: LINES.map(() => new Color()) },
    uGlow: { value: new Float32Array(N) },
  };
  const edgeColour = { value: new Color() };
  const shader = (pass: 'wire' | 'edge' | 'halo') => {
    const halo = pass === 'halo';
    return new ShaderMaterial({
      uniforms: { ...shared, uEdge: edgeColour },
      transparent: halo,
      depthWrite: !halo,
      ...(halo && { blending: AdditiveBlending }),
      ...(pass === 'edge' && { side: BackSide }),
      vertexShader: /* glsl */ `
        attribute vec3 aOff; attribute vec2 aInfo;
        uniform float uSag[${N}]; uniform float uRad[${N}]; uniform float uGlow[${N}]; uniform vec3 uColor[${N}];
        varying vec3 vColor; varying float vShade; varying float vGlow;
        void main() {
          int i = int(aInfo.x + 0.5);
          vec3 p = position;
          p.y = max(p.y - 4.0 * aInfo.y * (1.0 - aInfo.y) * uSag[i], 0.07);
          p += aOff * ${pass === 'halo' ? '(uRad[i] * 3.4)' : pass === 'edge' ? '(uRad[i] + 0.028)' : 'uRad[i]'};
          vColor = uColor[i]; vGlow = uGlow[i];
          vShade = 0.82 + 0.3 * aOff.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vColor; varying float vShade; varying float vGlow; uniform vec3 uEdge;
        void main() {
          gl_FragColor = ${pass === 'halo' ? 'vec4(1.0, 0.42, 0.05, vGlow * 0.55)' : pass === 'edge' ? 'vec4(uEdge, 1.0)' : 'vec4(vColor * mix(vShade, 1.25, vGlow), 1.0)'};
          #include <colorspace_fragment>
        }`,
    });
  };
  const wire = new Mesh(geo, shader('wire'));
  const edge = new Mesh(geo, shader('edge'));
  const halo = new Mesh(geo, shader('halo'));
  wire.frustumCulled = edge.frustumCulled = halo.frustumCulled = false;

  const beads = new InstancedMesh(new OctahedronGeometry(1, 1), new MeshBasicMaterial({ toneMapped: false }), N * BEADS);
  beads.frustumCulled = false;
  const group = new Group();
  group.add(edge, wire, halo, beads);

  const at = new Vector3();
  function pointOn(i: number, t: number, out: Vector3) {
    const { posts, sag } = paths[i];
    const spans = posts.length - 1;
    const s = Math.min(spans - 1, Math.floor(t * spans));
    const u = t * spans - s;
    out.copy(posts[s]).lerp(posts[s + 1], u);
    out.y = Math.max(out.y - 4 * u * (1 - u) * sag, 0.07);
    return out;
  }

  const day = new Color('#35243f');
  const dusk = new Color('#776879');
  const amber = new Color('#ff8c00');
  const white = new Color('#fff4cc');
  const deadDay = new Color('#8f8a9c');
  const deadNight = new Color('#56618c');
  const bead = new Color();
  const m = new Matrix4();

  return {
    group,
    pointOn(id: string, t: number) {
      return pointOn(LINES.findIndex((l) => l.id === id), t, new Vector3());
    },
    update(dt: number, views: LineView[], night: number, time: number, still: boolean) {
      edgeColour.value.set('#fff6dc').lerp(bead.set('#141c42'), night);
      views.forEach((v, i) => {
        const path = paths[i];
        const heat = v.open ? 0 : v.heat;
        const hot = Math.max(heat, !v.open && v.loading > 1 ? 0.25 : 0);
        const target = v.burnt ? 2.6 : v.open ? 0.3 : SAG + heat * 0.85;
        // A burnt-out line drops under its own weight and bounces once or twice.
        if (v.burnt && !still && dt > 0) {
          path.fall += (target - path.sag) * 90 * dt;
          path.fall *= Math.exp(-7 * dt);
          path.sag += path.fall * dt;
        } else {
          path.fall = 0;
          path.sag = still || dt === 0 ? target : path.sag + (target - path.sag) * Math.min(1, dt * 6);
        }
        shared.uSag.value[i] = path.sag;
        shared.uRad.value[i] = v.open ? 0.02 : 0.03 + Math.min(1.3, v.loading) * 0.028;
        const c = shared.uColor.value[i];
        if (v.open) c.copy(deadDay).lerp(deadNight, night);
        else {
          c.copy(day).lerp(dusk, night);
          if (hot > 0) c.lerp(amber, Math.min(1, hot * 2.6)).lerp(white, Math.max(0, hot - 0.55) * 2.2);
        }
        const flicker = still ? 1 : 0.85 + 0.15 * Math.sin(time * 14 + i);
        shared.uGlow.value[i] = hot * flicker;

        const power = Math.abs(v.flow);
        const count = v.open || power < 0.5 ? 0 : Math.min(BEADS, Math.max(1, Math.round((path.length / 1.5) * (0.6 + v.loading))));
        if (!still) path.phase = (path.phase + (dt * Math.sign(v.flow) * (0.35 + v.loading * 1.7)) / path.length + 1) % 1;
        bead.set(night > 0.5 ? '#e8cf8c' : '#ffe14d').lerp(white, hot);
        for (let k = 0; k < BEADS; k++) {
          const size = k < count ? 0.062 + Math.min(1.3, v.loading) * 0.045 : 0;
          if (size) pointOn(i, (path.phase + k / count) % 1, at);
          m.makeScale(size, size, size).setPosition(at.x, at.y, at.z);
          beads.setMatrixAt(i * BEADS + k, m);
          beads.setColorAt(i * BEADS + k, bead);
        }
      });
      beads.instanceMatrix.needsUpdate = true;
      if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
    },
  };
}
