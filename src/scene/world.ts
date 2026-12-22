// Puts the island together and keeps it in step with the hour and the grid.
import {
  ACESFilmicToneMapping, BufferAttribute, BufferGeometry, DirectionalLight, HemisphereLight, Mesh, OrthographicCamera,
  PCFShadowMap, Scene, Vector3, WebGLRenderer,
} from 'three';
import { PLACES, type PlaceId } from '../city.ts';
import { shownLit } from '../day.ts';
import { spot, type Layout } from '../layout.ts';
import { emberAt, moodAt, newMood, pageColours, waterAt } from '../theme.ts';
import type { Frame, Insets, Point, View } from '../view.ts';
import type { Glow, Site } from './build.ts';
import { cables } from './cables.ts';
import { districts } from './districts.ts';
import { fx } from './fx.ts';
import { Kit } from './kit.ts';
import { countryside, mountain, roadCurves, roadLines, roads, scatter } from './landscape.ts';
import { glowMaterial, halos, townMaterial, uniforms } from './materials.ts';
import { plants } from './plants.ts';
import { rng } from './rng.ts';
import { coastline, ground, water } from './shore.ts';
import { traffic } from './traffic.ts';

function glowMesh(glows: Glow[]) {
  const pos: number[] = [];
  const uv: number[] = [];
  const meta: number[] = [];
  for (const g of glows)
    for (const [u, v] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) {
      pos.push(g.x + (u - 0.5) * 2 * g.r, g.y + 0.02, g.z + (v - 0.5) * 2 * g.r);
      uv.push(u, v);
      meta.push(g.place, 0, g.strength);
    }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  geo.setAttribute('aMeta', new BufferAttribute(new Float32Array(meta), 3));
  return new Mesh(geo, glowMaterial());
}

export function createWorld(canvas: HTMLCanvasElement, layout: Layout): View {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, -100, 200);
  const sun = new DirectionalLight();
  const hemi = new HemisphereLight();
  const reach = 16 * Math.max(layout.sx, layout.sz);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 80 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 2.5;
  sun.target.position.set(0, 0, -2);
  scene.add(sun, sun.target, hemi);

  const r = rng(20);
  const kit = new Kit();
  const curves = roadCurves(layout);
  const site: Site = { kit, r, layout, roads: roadLines(curves), glows: [], taken: [] };
  const coast = coastline(layout);
  const material = townMaterial();

  const grass = ground(kit, coast, rng(7));
  const hills = mountain(site, coast);
  roads(site);
  districts(site);
  countryside(site, coast);
  const power = plants(site, hills.waterfallAt, material);
  const lines = cables(site);
  scatter(site, grass, hills.height);

  const town = new Mesh(kit.build(), material);
  town.castShadow = town.receiveShadow = true;
  const sea = water(coast);
  const cars = traffic(curves, material);
  const effects = fx();
  scene.add(sea.group, town, glowMesh(site.glows), halos(kit.lights), power.group, lines.group, cars.group, effects.group);

  // Points the camera has to keep in shot.
  const corners: Vector3[] = [];
  for (let i = 0; i < coast.length; i += 4) corners.push(new Vector3(coast[i].x * 0.95, 0, coast[i].y * 0.97));
  corners.push(new Vector3(-0.2 * layout.sx, 3.3, -12.3 - 10.6 * (layout.sz - 1)));

  const mood = newMood();
  const shown = new Float32Array(PLACES.length).fill(1);
  const insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  const goal: Insets = { ...insets };
  const size = { w: 1, h: 1 };
  const dir = new Vector3();
  const right = new Vector3();
  const up = new Vector3();
  const centre = new Vector3();
  const v = new Vector3();
  let turn = 0;
  let shake = 0;
  let time = 0;
  let puffIn = 0;
  let steamIn = 0;

  function frameCamera() {
    const a = ((layout.azimuth + turn) * Math.PI) / 180;
    const e = (layout.elevation * Math.PI) / 180;
    dir.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    right.set(Math.cos(a), 0, -Math.sin(a));
    up.crossVectors(dir, right);
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const p of corners) {
      const x = p.dot(right);
      const y = p.dot(up);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    const { w, h } = size;
    const scale = Math.max((x1 - x0) / (w - insets.left - insets.right), (y1 - y0) / (h - insets.top - insets.bottom));
    const dx = (insets.left - insets.right) / 2;
    const dy = (insets.top - insets.bottom) / 2;
    centre.set(0, 0, 0).addScaledVector(right, (x0 + x1) / 2 - dx * scale).addScaledVector(up, (y0 + y1) / 2 + dy * scale);
    camera.left = (-w * scale) / 2;
    camera.right = (w * scale) / 2;
    camera.top = (h * scale) / 2;
    camera.bottom = (-h * scale) / 2;
    camera.position.copy(centre).addScaledVector(dir, 40);
    if (shake > 0.001) camera.position.addScaledVector(right, Math.sin(time * 71) * shake * 0.18).addScaledVector(up, Math.cos(time * 53) * shake * 0.14);
    camera.up.set(0, 1, 0);
    camera.lookAt(v.copy(camera.position).addScaledVector(dir, -1));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function project(p: Vector3): Point {
    v.copy(p).project(camera);
    return { x: ((v.x + 1) / 2) * size.w, y: ((1 - v.y) / 2) * size.h };
  }

  return {
    resize(w, h) {
      size.w = w;
      size.h = h;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      frameCamera();
    },
    frameTo(next, snap) {
      Object.assign(goal, next);
      if (snap) Object.assign(insets, next);
    },
    setTurn(deg) {
      turn = deg;
    },
    node(id, height, back = 0) {
      const [x, z] = spot(layout, id);
      return project(v.set(x, height, z - back).clone());
    },
    line(id, t) {
      return project(lines.pointOn(id, t));
    },
    burst(id) {
      effects.burst(lines.pointOn(id, 0.5));
    },
    jolt() {
      shake = 1;
    },
    frame(f: Frame) {
      const dt = f.dt;
      time = f.time;
      shake *= Math.exp(-6 * dt);
      for (const k of ['top', 'right', 'bottom', 'left'] as const) insets[k] += (goal[k] - insets[k]) * Math.min(1, dt * 3.2);
      frameCamera();

      moodAt(f.hour, mood);
      uniforms.uNight.value = mood.night;
      uniforms.uTime.value = f.time;
      uniforms.uAll.value = f.allLit ? 1 : 0;
      waterAt(f.hour, uniforms.uWater.value);
      // House by house: the share of windows lit walks towards the share of power.
      PLACES.forEach((p, i) => {
        const want = shownLit(f.lit[p.id as PlaceId]);
        const d = want - shown[i];
        shown[i] = f.snap ? want : shown[i] + Math.sign(d) * Math.min(Math.abs(d), dt / 0.85);
        uniforms.uPower.value[i] = shown[i];
      });

      const a = (mood.sunTurn * Math.PI) / 180;
      const e = (mood.sunHeight * Math.PI) / 180;
      v.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
      sun.position.copy(sun.target.position).addScaledVector(v, 40);
      power.tilt(v.clone(), mood.night);
      sun.color.copy(mood.sun);
      sun.intensity = mood.sunPower;
      hemi.color.copy(mood.fill);
      hemi.groundColor.copy(mood.bounce);
      hemi.intensity = mood.fillPower;
      sea.paint(mood, emberAt(f.hour), renderer.domElement.width, renderer.domElement.height);

      lines.update(dt, f.lines, mood.night, f.time, f.still);
      if (!f.still) {
        cars.update(dt);
        puffIn -= dt;
        steamIn -= dt;
        if (puffIn <= 0 && f.diesel > 1) {
          puffIn = 1.1 - Math.min(0.85, f.diesel / 60);
          effects.smoke(...power.chimney);
        }
        if (steamIn <= 0 && f.hour > 17.4 && f.hour < 19.2 && f.lit.bahay > 0.5) {
          steamIn = 0.14;
          const [x, z] = spot(layout, 'bahay');
          effects.steam(x + (Math.random() - 0.5) * 2.4, 0.65, z + (Math.random() - 0.5) * 2);
        }
      } else if (f.snap) cars.update(0);
      effects.update(dt);
      renderer.render(scene, camera);
      return pageColours(mood);
    },
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
    dispose() {
      scene.traverse((o) => {
        if (o instanceof Mesh) o.geometry.dispose();
      });
      renderer.dispose();
    },
  };
}
