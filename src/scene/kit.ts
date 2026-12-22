// Collects many little painted blocks into one mesh.
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler, IcosahedronGeometry, Matrix4, Quaternion, Vector3 } from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

/** How a surface behaves after dark. */
export const PLAIN = 0;
export const WINDOW = 1;
export const STRIP = 2;
export const BULB = 3;
export const LAMP = 4;
export const WATER = 5;

/** Index for things that belong to no neighbourhood and are always powered. */
export const NOWHERE = 8;

const cache = new Map<string, BufferGeometry>();
const cached = (key: string, make: () => BufferGeometry) => {
  let g = cache.get(key);
  if (!g) {
    g = make();
    if (g.index) g = g.toNonIndexed();
    cache.set(key, g);
  }
  return g;
};

const hull = (pts: number[][]) => new ConvexGeometry(pts.map((p) => new Vector3(p[0], p[1], p[2])));
const q = (n: number) => Math.round(n * 200) / 200;

export class Kit {
  private pos: number[] = [];
  private col: number[] = [];
  private meta: number[] = [];
  /** Centre, owner and kind of every light, for the soft glow around it. */
  readonly lights: { x: number; y: number; z: number; place: number; delay: number; kind: number; colour: string }[] = [];
  private tint = new Color();
  private m = new Matrix4();
  private v = new Vector3();
  private quat = new Quaternion();
  private euler = new Euler();
  private one = new Vector3(1, 1, 1);
  private at = new Vector3();

  /** Everything added is grown about this point, so a whole neighbourhood can be sized at once. */
  zoom = { x: 0, z: 0, s: 1 };

  /** Which neighbourhood the next pieces belong to, and when in the fade they switch. */
  place = NOWHERE;
  delay = 0;

  add(g: BufferGeometry, x: number, y: number, z: number, colour: string, kind = PLAIN, ry = 0, rx = 0, rz = 0, scale?: [number, number, number]) {
    this.quat.setFromEuler(this.euler.set(rx, ry, rz, 'YXZ'));
    this.m.compose(this.at.set(x, y, z), this.quat, scale ? this.one.set(...scale) : this.one.set(1, 1, 1));
    this.tint.set(colour);
    const p = g.getAttribute('position');
    const { x: ox, z: oz, s } = this.zoom;
    if (kind !== PLAIN && kind !== WATER)
      this.lights.push({ x: ox + (x - ox) * s, y: y * s, z: oz + (z - oz) * s, place: this.place, delay: this.delay, kind, colour });
    for (let i = 0; i < p.count; i++) {
      this.v.fromBufferAttribute(p, i).applyMatrix4(this.m);
      if (s !== 1) this.v.set(ox + (this.v.x - ox) * s, this.v.y > 0 ? this.v.y * s : this.v.y, oz + (this.v.z - oz) * s);
      this.pos.push(this.v.x, this.v.y, this.v.z);
      this.col.push(this.tint.r, this.tint.g, this.tint.b);
      this.meta.push(this.place, this.delay, kind);
    }
  }

  /** A box standing on y. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, colour: string, kind = PLAIN, ry = 0) {
    this.add(cached('box', () => new BoxGeometry(1, 1, 1)), x, y + h / 2, z, colour, kind, ry, 0, 0, [w, h, d]);
  }

  /** A box with shaved edges, like a wooden toy block. */
  block(x: number, y: number, z: number, w: number, h: number, d: number, colour: string, ry = 0, c = 0.035) {
    [w, h, d] = [q(w), q(h), q(d)];
    const g = cached(`blk${w},${h},${d},${c}`, () => {
      const pts: number[][] = [];
      for (const sx of [-1, 1])
        for (const sy of [-1, 1])
          for (const sz of [-1, 1]) {
            const [a, b, e] = [(sx * w) / 2, (sy * h) / 2, (sz * d) / 2];
            pts.push([a - sx * c, b, e - sz * c], [a, b - sy * c, e - sz * c], [a - sx * c, b - sy * c, e]);
          }
      return hull(pts);
    });
    this.add(g, x, y + h / 2, z, colour, PLAIN, ry);
  }

  /** Roof with the ridge along x. `inset` pulls the ridge ends in, turning a gable into a hip. */
  roof(x: number, y: number, z: number, w: number, h: number, d: number, colour: string, ry = 0, inset = 0) {
    [w, h, d, inset] = [q(w), q(h), q(d), q(inset)];
    const g = cached(`roof${w},${h},${d},${inset}`, () =>
      hull([
        [-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, d / 2], [w / 2, 0, d / 2],
        [-w / 2 + inset, h, 0], [w / 2 - inset, h, 0],
      ]));
    this.add(g, x, y, z, colour, PLAIN, ry);
  }

  cyl(x: number, y: number, z: number, rTop: number, rBot: number, h: number, colour: string, seg = 10, kind = PLAIN, rx = 0, rz = 0) {
    const g = cached(`cyl${q(rTop)},${q(rBot)},${seg}`, () => new CylinderGeometry(rTop, rBot, 1, seg));
    this.add(g, x, y + h / 2, z, colour, kind, 0, rx, rz, [1, h, 1]);
  }

  cone(x: number, y: number, z: number, r: number, h: number, colour: string, seg = 7, ry = 0) {
    const g = cached(`cone${seg}`, () => new ConeGeometry(1, 1, seg));
    this.add(g, x, y + h / 2, z, colour, PLAIN, ry, 0, 0, [r, h, r]);
  }

  ball(x: number, y: number, z: number, r: number, colour: string, kind = PLAIN, squash = 1, ry = 0) {
    const g = cached('ball', () => new IcosahedronGeometry(1, 0));
    this.add(g, x, y, z, colour, kind, ry, 0, 0, [r, r * squash, r]);
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('aMeta', new BufferAttribute(new Float32Array(this.meta), 3));
    g.computeVertexNormals();
    return g;
  }
}
