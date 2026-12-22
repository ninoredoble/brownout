// The three power plants: hydro under the dam, the solar field and the old diesel hall.
import { BoxGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, PlaneGeometry, Quaternion, ShaderMaterial, Vector3 } from 'three';
import { spot } from '../layout.ts';
import { tree, windows, type Site } from './build.ts';
import { Kit, NOWHERE, WINDOW } from './kit.ts';
import { uniforms } from './materials.ts';
import { blob, slab } from './shore.ts';

export function plants(site: Site, waterfallAt: readonly [number, number], material: MeshLambertMaterial) {
  const { kit, r, layout } = site;
  kit.place = NOWHERE;
  const group = new Group();

  // Talon Hydro.
  const [tx, tz] = spot(layout, 'talon');
  const hx = tx - 0.95;
  slab(kit, blob(tx - 0.4, tz + 0.1, 1.15, 0.75, r), 0.03, '#d8cdb8');
  kit.delay = 0.1;
  kit.block(hx, 0, tz, 0.9, 0.46, 0.55, '#f6efe0');
  kit.roof(hx, 0.455, tz, 1, 0.24, 0.66, '#0e8f9e');
  windows(site, hx, 0.02, tz, 0.9, 0.55, 0.4);
  for (let i = 0; i < 3; i++) kit.cyl(hx - 0.3 + i * 0.3, 0.06, tz - 0.42, 0.075, 0.075, 0.55, '#f2913d', 8, 0, 1.25);
  site.taken.push([hx, tz, 1]);

  // Araw Solar: a fenced field of panels that follow the sun.
  const [ax, az] = spot(layout, 'araw');
  slab(kit, blob(ax + 0.15, az, 1.75, 1.45, r, 20), 0.015, '#e2cf9a');
  site.taken.push([ax + 0.15, az, 1.7]);
  const spots: [number, number][] = [];
  for (let j = -2; j <= 2; j++)
    for (let i = -2; i <= 2; i++) {
      const px = ax + 0.15 + i * 0.56;
      const pz = az + j * 0.5;
      if (Math.hypot(px - ax, pz - az) < 0.3 || Math.abs(i) + Math.abs(j) > 3) continue;
      spots.push([px, pz]);
      kit.cyl(px, 0, pz, 0.025, 0.025, 0.24, '#7b7f8c', 5);
    }
  const pk = new Kit();
  pk.add(new BoxGeometry(0.48, 0.035, 0.34).toNonIndexed(), 0, 0, 0, '#e9eef6');
  pk.add(new BoxGeometry(0.45, 0.012, 0.31).toNonIndexed(), 0, 0.022, 0, '#2440a8');
  for (const lx of [-0.075, 0.075]) pk.add(new BoxGeometry(0.008, 0.008, 0.31).toNonIndexed(), lx, 0.03, 0, '#8fb4ff');
  pk.add(new BoxGeometry(0.45, 0.008, 0.008).toNonIndexed(), 0, 0.03, 0, '#8fb4ff');
  const panels = new InstancedMesh(pk.build(), material, spots.length);
  panels.castShadow = panels.receiveShadow = true;
  group.add(panels);
  kit.block(ax + 1.45, 0, az + 0.75, 0.4, 0.3, 0.34, '#fff4dc');
  kit.roof(ax + 1.45, 0.29, az + 0.75, 0.48, 0.16, 0.42, '#f2a31f');

  // Lolo Diesel: chunky hall, striped chimney, fat tanks.
  const [lx, lz] = spot(layout, 'lolo');
  slab(kit, blob(lx - 0.15, lz, 1.55, 1.25, r), 0.015, '#b9a893');
  site.taken.push([lx - 0.15, lz, 1.5]);
  const dx = lx - 0.55;
  const dz = lz - 0.28;
  kit.delay = 0.15;
  kit.block(dx, 0, dz, 0.98, 0.56, 0.66, '#b5523a', 0, 0.05);
  for (let i = 0; i < 3; i++) kit.roof(dx - 0.32 + i * 0.32, 0.555, dz, 0.68, 0.2, 0.32, '#7b3b34', Math.PI / 2);
  for (let i = 0; i < 4; i++) kit.box(dx - 0.33 + i * 0.22, 0.2, dz + 0.335, 0.11, 0.17, 0.012, '#3b4b66', WINDOW);
  const chimney: [number, number, number] = [dx - 0.34, 2.05, dz - 0.5];
  for (let i = 0; i < 6; i++) kit.cyl(chimney[0], i * 0.34, chimney[2], 0.13 - i * 0.006, 0.14 - i * 0.006, 0.34, i % 2 ? '#d8432f' : '#f4ead8', 10);
  for (const [ox, oz] of [[0.55, -0.3], [0.62, 0.22]]) {
    kit.cyl(lx + ox, 0, lz + oz + 0.3, 0.24, 0.24, 0.34, '#e0a12e', 12);
    kit.cyl(lx + ox, 0.34, lz + oz + 0.3, 0.1, 0.24, 0.07, '#f0bc52', 12);
  }
  kit.cyl(lx - 0.6, 0.1, lz + 0.48, 0.14, 0.14, 0.62, '#9aa3ad', 10, 0, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) tree(site, lx - 1.4 + i * 0.3, lz + 0.95 + (i % 2) * 0.15, 0.8);

  const fall = new Mesh(
    new PlaneGeometry(0.62, 1.02),
    new ShaderMaterial({
      uniforms: { uTime: uniforms.uTime, uNight: uniforms.uNight, uWater: uniforms.uWater },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime; uniform float uNight; uniform vec3 uWater; varying vec2 vUv;
        void main() {
          float x = vUv.x * 5.0;
          float n = floor(x);
          float strip = smoothstep(0.5, 0.15, abs(fract(x) - 0.5));
          float speed = 3.2 + fract(n * 0.618) * 1.6;
          float run = 0.5 + 0.5 * sin(vUv.y * (5.0 + n) + uTime * speed + n * 2.4);
          vec3 white = mix(vec3(0.92, 0.98, 1.0), vec3(0.3, 0.42, 0.75), uNight);
          vec3 c = mix(uWater, white, 0.35 + 0.65 * run * strip);
          float a = strip * (0.45 + 0.45 * run) * smoothstep(1.0, 0.86, vUv.y);
          // Churn where it lands.
          float foam = smoothstep(0.07, 0.0, vUv.y - 0.13 - 0.05 * sin(vUv.x * 23.0 + uTime * 5.0) - 0.03 * sin(vUv.x * 41.0 - uTime * 7.0));
          c = mix(c, white, foam);
          gl_FragColor = vec4(c, max(a, foam * 0.95));
          #include <colorspace_fragment>
        }`,
    }),
  );
  fall.position.set(waterfallAt[0], 0.51, waterfallAt[1]);
  group.add(fall);

  const m = new Matrix4();
  const q = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const one = new Vector3(1, 1, 1);
  const at = new Vector3();
  const face = new Vector3();
  let last = -1;
  return {
    group,
    chimney,
    /** Tilt the panels at the sun; lie nearly flat once it has set. */
    tilt(sun: Vector3, night: number) {
      face.copy(sun).lerp(up, 0.25 + 0.75 * night).normalize();
      if (Math.abs(face.x + face.y * 2 - last) < 0.002) return;
      last = face.x + face.y * 2;
      q.setFromUnitVectors(up, face);
      spots.forEach(([px, pz], i) => panels.setMatrixAt(i, m.compose(at.set(px, 0.27, pz), q, one)));
      panels.instanceMatrix.needsUpdate = true;
      panels.computeBoundingSphere();
    },
  };
}
