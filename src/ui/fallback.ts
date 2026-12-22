// No WebGL: a flat drawing of the island, with the same boards and switches on top.
import { LINES, NODE_IDS, PLACES, type NodeId } from '../city.ts';
import { spot, type Layout } from '../layout.ts';
import type { Insets, Point, View } from '../view.ts';
import { moodAt, newMood, pageColours } from '../theme.ts';

export function flatView(canvas: HTMLCanvasElement, layout: Layout): View {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'flat');
  svg.setAttribute('aria-hidden', 'true');
  canvas.before(svg);
  canvas.hidden = true;

  const make = (tag: string, attrs: Record<string, string>) => {
    const n = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    svg.append(n);
    return n;
  };
  const coast = make('ellipse', { fill: '#78c455', stroke: '#f6d58e', 'stroke-width': '16' });
  const wires = LINES.map(() => make('line', { 'stroke-linecap': 'round' }));
  const dots = NODE_IDS.map(() => make('circle', { stroke: '#35243f', 'stroke-width': '3' }));

  let w = 1;
  let h = 1;
  let insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  const scale = () => Math.min((w - insets.left - insets.right) / (20 * layout.sx), (h - insets.top - insets.bottom) / (19 * layout.sz));
  const project = (x: number, z: number): Point => {
    const k = scale();
    return { x: (insets.left + w - insets.right) / 2 + x * k, y: (insets.top + h - insets.bottom) / 2 + (z + 1.25 * layout.sz) * k };
  };
  const node = (id: NodeId) => project(...spot(layout, id));
  const along = (id: string, t: number) => {
    const l = LINES.find((x) => x.id === id)!;
    const [a, b] = [node(l.a), node(l.b)];
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };
  const mood = newMood();

  return {
    resize(nw, nh) {
      w = nw;
      h = nh;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    },
    frameTo(next) {
      insets = next;
    },
    setTurn() {},
    node: (id) => node(id),
    line: along,
    burst() {},
    jolt() {},
    frame(f) {
      moodAt(f.hour, mood);
      const c = project(0, -1.25 * layout.sz);
      const k = scale();
      for (const [name, value] of Object.entries({ cx: c.x, cy: c.y, rx: 10.5 * layout.sx * k, ry: 9.3 * layout.sz * k })) coast.setAttribute(name, String(value));
      LINES.forEach((l, i) => {
        const [a, b] = [node(l.a), node(l.b)];
        const v = f.lines[i];
        const colour = v.open ? '#8f8a9c' : v.loading > 1 || v.heat > 0.1 ? '#ff8c00' : '#35243f';
        for (const [name, value] of Object.entries({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: colour, 'stroke-width': v.open ? 2 : 2 + v.loading * 4, 'stroke-dasharray': v.open ? '6 8' : 'none' })) wires[i].setAttribute(name, String(value));
      });
      NODE_IDS.forEach((id, i) => {
        const p = node(id);
        const place = PLACES.find((x) => x.id === id);
        const lit = place ? f.lit[place.id] : 1;
        for (const [name, value] of Object.entries({ cx: p.x, cy: p.y, r: place ? Math.max(14, k * 1.1) : 12, fill: !place ? '#fff4dc' : lit >= 0.5 ? '#ffd45c' : '#3b4468' })) dots[i].setAttribute(name, String(value));
      });
      canvas.parentElement!.style.background = `#${mood.sea.getHexString()}`;
      return pageColours(mood);
    },
    stats: () => ({ calls: 0, triangles: 0 }),
    dispose() {
      svg.remove();
    },
  };
}
