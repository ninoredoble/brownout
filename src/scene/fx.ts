// Sparks, diesel smoke and rice-cooker steam.
import { Color, Group, IcosahedronGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, MeshLambertMaterial, Quaternion, Vector3 } from 'three';

interface Bit {
  at: Vector3;
  v: Vector3;
  age: number;
  life: number;
  size: number;
  grow: number;
  drag: number;
  fall: number;
  colour: Color;
}

function pool(mesh: InstancedMesh) {
  const bits: Bit[] = [];
  let next = 0;
  const m = new Matrix4();
  const q = new Quaternion();
  const s = new Vector3();
  mesh.frustumCulled = false;
  const hide = new Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < mesh.count; i++) {
    mesh.setMatrixAt(i, hide);
    mesh.setColorAt(i, new Color('#fff'));
  }
  return {
    emit(bit: Omit<Bit, 'age'>) {
      bits[next] = { ...bit, age: 0 };
      next = (next + 1) % mesh.count;
    },
    update(dt: number) {
      bits.forEach((b, i) => {
        b.age += dt;
        b.v.multiplyScalar(Math.exp(-b.drag * dt));
        b.v.y -= b.fall * dt;
        b.at.addScaledVector(b.v, dt);
        const t = b.age / b.life;
        const size = t >= 1 ? 0 : b.size * (1 + b.grow * t) * Math.min(1, (1 - t) * 2.5);
        mesh.setMatrixAt(i, m.compose(b.at, q, s.setScalar(size)));
        mesh.setColorAt(i, b.colour);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}

export function fx() {
  const geo = new IcosahedronGeometry(1, 0);
  const sparks = new InstancedMesh(geo, new MeshBasicMaterial({ toneMapped: false }), 90);
  const puffs = new InstancedMesh(geo, new MeshLambertMaterial({ transparent: true, opacity: 0.72, flatShading: true, depthWrite: false }), 60);
  const group = new Group();
  group.add(sparks, puffs);
  const spark = pool(sparks);
  const puff = pool(puffs);
  const r = (a: number) => (Math.random() - 0.5) * a;

  return {
    group,
    burst(at: Vector3) {
      for (let i = 0; i < 44; i++)
        spark.emit({ at: at.clone(), v: new Vector3(r(3.4), Math.random() * 2.8, r(3.4)), life: 0.5 + Math.random() * 0.8, size: 0.04 + Math.random() * 0.06, grow: 0, drag: 1.2, fall: 6, colour: new Color(['#fff6c2', '#ffb31a', '#ffffff'][i % 3]) });
      spark.emit({ at: at.clone(), v: new Vector3(), life: 0.22, size: 0.3, grow: 2, drag: 0, fall: 0, colour: new Color('#fffbe0') });
    },
    smoke(x: number, y: number, z: number) {
      puff.emit({ at: new Vector3(x + r(0.05), y, z), v: new Vector3(0.18 + r(0.1), 0.45, r(0.1)), life: 2.6, size: 0.09, grow: 2.4, drag: 0.15, fall: 0, colour: new Color('#8a8290') });
    },
    steam(x: number, y: number, z: number) {
      puff.emit({ at: new Vector3(x, y, z), v: new Vector3(r(0.08), 0.32, r(0.08)), life: 1.5, size: 0.045, grow: 1.8, drag: 0.3, fall: 0, colour: new Color('#ffffff') });
    },
    update(dt: number) {
      spark.update(dt);
      puff.update(dt);
    },
  };
}
