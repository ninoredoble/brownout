// DC power flow. Closed lines split the city into islands; inside each one the plants share the
// load in proportion to what they can make, and the flows follow from the line reactances.
// Left out on purpose: voltage, reactive power, frequency and losses.
import { atHour, LINES, NODE_IDS, PLACES, PLANTS, type Line, type NodeId, type PlaceId } from './city.ts';

export interface Flows {
  /** MW on each line, positive from a to b. */
  flow: Record<string, number>;
  /** |flow| / rating. */
  loading: Record<string, number>;
  /** Share of its demand each place is getting, 0 to 1. */
  lit: Record<PlaceId, number>;
  want: Record<PlaceId, number>;
  got: Record<PlaceId, number>;
  gen: Record<string, number>;
  demand: number;
  served: number;
  capacity: number;
}

export interface GridInput {
  hour: number;
  open: ReadonlySet<string>;
  resting: ReadonlySet<PlaceId>;
  lines?: readonly Line[];
}

function solveLinear(A: number[][], b: number[]): number[] {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
    [A[i], A[p]] = [A[p], A[i]];
    [b[i], b[p]] = [b[p], b[i]];
    for (let j = i + 1; j < n; j++) {
      const f = A[j][i] / A[i][i];
      if (f === 0) continue;
      for (let k = i; k < n; k++) A[j][k] -= f * A[i][k];
      b[j] -= f * b[i];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let t = b[i];
    for (let j = i + 1; j < n; j++) t -= A[i][j] * x[j];
    x[i] = t / A[i][i];
  }
  return x;
}

export function solveGrid({ hour, open, resting, lines = LINES }: GridInput): Flows {
  const closed = lines.filter((l) => !open.has(l.id));
  const out: Flows = { flow: {}, loading: {}, lit: {} as never, want: {} as never, got: {} as never, gen: {}, demand: 0, served: 0, capacity: 0 };
  for (const l of lines) out.flow[l.id] = out.loading[l.id] = 0;

  const seen = new Set<NodeId>();
  for (const start of NODE_IDS) {
    if (seen.has(start)) continue;
    const nodes: NodeId[] = [];
    const stack = [start];
    seen.add(start);
    while (stack.length) {
      const n = stack.pop()!;
      nodes.push(n);
      for (const l of closed) {
        const m = l.a === n ? l.b : l.b === n ? l.a : null;
        if (m && !seen.has(m)) {
          seen.add(m);
          stack.push(m);
        }
      }
    }

    const plants = PLANTS.filter((p) => nodes.includes(p.id));
    const places = PLACES.filter((p) => nodes.includes(p.id));
    const cap = plants.reduce((s, p) => s + p.mw * atHour(p.day, hour), 0);
    const load = places.reduce((s, p) => s + (resting.has(p.id) ? 0 : p.mw * atHour(p.day, hour)), 0);
    const share = load > 0 ? Math.min(1, cap / load) : cap > 0 ? 1 : 0;
    const inj = new Map<NodeId, number>();
    for (const p of plants) {
      const g = cap > 0 ? (load * share * p.mw * atHour(p.day, hour)) / cap : 0;
      out.gen[p.id] = g;
      inj.set(p.id, g);
    }
    for (const p of places) {
      const want = p.mw * atHour(p.day, hour);
      const got = resting.has(p.id) ? 0 : want * share;
      out.want[p.id] = want;
      out.got[p.id] = got;
      out.lit[p.id] = resting.has(p.id) ? 0 : share;
      out.demand += want;
      out.served += got;
      inj.set(p.id, -got);
    }
    out.capacity += cap;

    const free = nodes.slice(1);
    if (!free.length || cap <= 0) continue;
    const at = new Map(free.map((n, i) => [n, i]));
    const A = free.map(() => new Array<number>(free.length).fill(0));
    const mine = closed.filter((l) => nodes.includes(l.a));
    for (const l of mine) {
      const y = 1 / l.x;
      const i = at.get(l.a);
      const j = at.get(l.b);
      if (i !== undefined) A[i][i] += y;
      if (j !== undefined) A[j][j] += y;
      if (i !== undefined && j !== undefined) {
        A[i][j] -= y;
        A[j][i] -= y;
      }
    }
    const theta = solveLinear(A, free.map((n) => inj.get(n)!));
    const angle = (n: NodeId) => (at.has(n) ? theta[at.get(n)!] : 0);
    for (const l of mine) {
      const f = (angle(l.a) - angle(l.b)) / l.x;
      out.flow[l.id] = f;
      out.loading[l.id] = Math.abs(f) / l.rating;
    }
  }
  return out;
}
