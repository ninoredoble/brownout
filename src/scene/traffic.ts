// Jeepneys doing their loops.
import { Group, Mesh, MeshLambertMaterial, type CatmullRomCurve3, Vector3 } from 'three';
import { Kit, LAMP, NOWHERE } from './kit.ts';

const PAINT: [body: string, trim: string, roof: string][] = [
  ['#e8383d', '#ffd23f', '#fff4dc'],
  ['#1667d9', '#ff8a2a', '#fff4dc'],
  ['#0f9d6e', '#ffe36b', '#e9eef6'],
  ['#f5a300', '#7a2fbf', '#fff4dc'],
  ['#d93a8c', '#35d0c0', '#fff4dc'],
];

function jeepney([body, trim, roof]: (typeof PAINT)[number], material: MeshLambertMaterial) {
  const k = new Kit();
  k.place = NOWHERE;
  k.delay = 0.1;
  // Nose points along +z.
  k.block(0, 0.06, -0.05, 0.2, 0.15, 0.36, body, 0, 0.02);
  k.block(0, 0.21, -0.07, 0.215, 0.035, 0.36, roof, 0, 0.012);
  k.block(0, 0.06, 0.18, 0.17, 0.09, 0.12, body, 0, 0.025);
  k.box(0, 0.095, -0.05, 0.205, 0.03, 0.362, trim);
  k.box(0, 0.14, -0.05, 0.206, 0.045, 0.3, '#27405e');
  k.box(0, 0.15, 0.132, 0.17, 0.055, 0.006, '#8fd4ea');
  k.box(0, 0.245, -0.07, 0.12, 0.02, 0.2, trim);
  for (const x of [-0.1, 0.1]) for (const z of [-0.16, 0.16]) k.cyl(x - 0.025, 0.05, z, 0.048, 0.048, 0.05, '#2a2430', 8, 0, 0, -Math.PI / 2);
  for (const x of [-0.055, 0.055]) k.ball(x, 0.11, 0.242, 0.022, '#fff6c8', LAMP);
  const mesh = new Mesh(k.build(), material);
  mesh.castShadow = true;
  mesh.scale.setScalar(1.15);
  return mesh;
}

export function traffic(curves: CatmullRomCurve3[], material: MeshLambertMaterial) {
  const group = new Group();
  const cars = PAINT.map((paint, i) => {
    const mesh = jeepney(paint, material);
    group.add(mesh);
    return { mesh, curve: curves[i % curves.length], t: (i * 0.37 + 0.08) % 1, speed: 0.55 + (i % 3) * 0.08 };
  });
  const p = new Vector3();
  const d = new Vector3();
  return {
    group,
    update(dt: number) {
      for (const c of cars) {
        c.t = (c.t + (dt * c.speed) / c.curve.getLength()) % 1;
        c.curve.getPointAt(c.t, p);
        c.curve.getTangentAt(c.t, d);
        // Keep to the right-hand side of the road.
        c.mesh.position.set(p.x - d.z * 0.06, 0.02, p.z + d.x * 0.06);
        c.mesh.rotation.y = Math.atan2(d.x, d.z);
      }
    },
  };
}
