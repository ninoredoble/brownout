// The signboards and knife switches that stand over the island.
import { LINES, PLACES, PLANTS, type NodeId, type PlaceId } from '../city.ts';
import type { DayState } from '../day.ts';
import { handleAt, type Layout } from '../layout.ts';
import type { View } from '../view.ts';
import { el, ICONS, setAttr, setText } from './dom.ts';

export const nameOf = (id: NodeId) => (PLACES.find((p) => p.id === id) ?? PLANTS.find((p) => p.id === id))!.name;
const HINT = 'Too hot. Rest a neighbourhood, or cut a line to send the power another way.';
const BOARD_HEIGHT: Partial<Record<NodeId, number>> = { talon: 0.2, araw: 0.3, lolo: 0.2 };
const NORTH_TO_SOUTH: PlaceId[] = ['ospital', 'eskwela', 'palengke', 'yelo', 'bahay', 'baybay', 'videoke', 'subdivision'];

const order = (id: NodeId) => (PLANTS.find((p) => p.id === id) ?? PLACES.find((p) => p.id === id))!.at[1];

export interface OverlayActions {
  place(id: PlaceId): void;
  line(id: string): void;
}

export function overlay(actions: OverlayActions) {
  const root = el('div', { class: 'overlay' });

  const plants = PLANTS.map((p) => {
    const tag = el('div', { class: `plant plant-${p.id}` }, el('span', { class: 'plant-name' }, p.name), el('span', { class: 'plant-mw' }));
    const pin = el('div', { class: 'pin' }, tag);
    root.append(pin);
    return { p, pin, mw: tag.lastElementChild! };
  });

  const boards = NORTH_TO_SOUTH.map((id) => {
    const p = PLACES.find((x) => x.id === id)!;
    const button = el('button', { class: `board board-${id}`, type: 'button', 'data-place': id }, el('span', {}, p.name));
    const uses = el('strong');
    const note = el('span');
    const detail = el('div', { class: 'detail', 'aria-hidden': 'true' }, uses, note);
    const pin = el('div', { class: 'pin pin-board' }, button, detail);
    button.addEventListener('click', () => actions.place(id));
    root.append(pin);
    return { p, pin, button, detail, uses, note };
  });

  // Switches in reading order: top of the island first.
  const ordered = [...LINES].sort((a, b) => order(a.a) + order(a.b) - order(b.a) - order(b.b));
  const switches = ordered.map((l) => {
    const knob = el('span', { class: 'knob' });
    const wait = el('span', { class: 'wait' });
    const button = el('button', { class: 'switch', type: 'button', 'data-line': l.id }, knob, wait);
    const tip = el('div', { class: 'tip', 'aria-hidden': 'true' });
    const pin = el('div', { class: 'pin pin-switch' }, button, tip);
    button.addEventListener('click', () => actions.line(l.id));
    root.append(pin);
    return { l, pin, button, knob, wait, tip, state: '' };
  });

  const hint = el('div', { class: 'hint', hidden: '' }, el('p', {}, HINT));
  const leader = el('div', { class: 'leader', hidden: '' });
  root.append(leader, hint);
  let hintLine = '';
  let hintUsed = false;
  /** Where the hint sits relative to its switch. */
  let offset: [number, number] | null = null;

  /** Where each switch sits along its line: as near its usual spot as it can be without hiding under a sign. */
  let slots: Record<string, number> = {};
  let slotKey = '';

  function findSlots(view: View, layout: Layout, width: number) {
    const [n, s] = [view.node('talon', 0), view.node('baybay', 0)];
    const key = [n.x, n.y, s.x, s.y, width].map(Math.round).join();
    if (key === slotKey) return;
    slotKey = key;
    const signs = [...boards.map((b) => b.button), ...plants.map((p) => p.pin.firstElementChild!), ...document.querySelectorAll('.controls button')].map((e) => e.getBoundingClientRect()).filter((o) => o.width > 0);
    const taken: { x: number; y: number }[] = [];
    slots = {};
    for (const { l } of switches) {
      const usual = handleAt(layout, l);
      let best = usual;
      let least = Infinity;
      for (let t = 0.14; t <= 0.861; t += 0.03) {
        const at = view.line(l.id, t);
        let cost = Math.abs(t - usual) * 6;
        for (const o of signs) {
          const gap = Math.hypot(Math.max(o.left - at.x, 0, at.x - o.right), Math.max(o.top - at.y, 0, at.y - o.bottom));
          cost += Math.max(0, 15 - gap) * 2;
        }
        for (const o of taken) cost += Math.max(0, 32 - Math.hypot(o.x - at.x, o.y - at.y)) * 2;
        if (cost < least) [best, least] = [t, cost];
      }
      slots[l.id] = best;
      taken.push(view.line(l.id, best));
    }
  }

  const obstacles = () =>
    [
      ...boards.map((b) => b.button),
      ...switches.flatMap((s) => (s.wait.textContent ? [s.knob, s.wait] : [s.knob])),
      ...plants.map((p) => p.pin.firstElementChild!),
      ...document.querySelectorAll('.top p, .chat, .controls'),
    ].map((n) => n.getBoundingClientRect());

  /** The closest place to the switch where the hint covers nothing. */
  function clearSpot(at: { x: number; y: number }, taken: DOMRect[]): [number, number] {
    const { offsetWidth: w, offsetHeight: h } = hint;
    const cover = (x: number, y: number) =>
      taken.reduce((sum, o) => sum + Math.max(0, Math.min(x + w, o.right + 5) - Math.max(x, o.left - 5)) * Math.max(0, Math.min(y + h, o.bottom + 5) - Math.max(y, o.top - 5)), 0) +
      crossings(x, y, taken) * 400;
    // The leader should not run over a sign or a switch either.
    const crossings = (x: number, y: number, rects: DOMRect[]) => {
      const tx = Math.max(x, Math.min(x + w, at.x));
      const ty = Math.max(y, Math.min(y + h, at.y));
      const length = Math.hypot(tx - at.x, ty - at.y);
      let n = 0;
      for (let d = 30; d < length; d += 8) {
        const [px, py] = [at.x + ((tx - at.x) * d) / length, at.y + ((ty - at.y) * d) / length];
        if (rects.some((o) => px > o.left && px < o.right && py > o.top && py < o.bottom)) n++;
      }
      return n;
    };
    const fits = (x: number, y: number) => x >= 8 && y >= 8 && x + w <= innerWidth - 8 && y + h <= innerHeight - 8;
    if (offset && fits(at.x + offset[0], at.y + offset[1]) && !cover(at.x + offset[0], at.y + offset[1])) return offset;
    let best: [number, number] = [-w / 2, -h - 40];
    let least = Infinity;
    for (let reach = 34; reach < 720; reach += 14)
      for (let k = 0; k < 32; k++) {
        const a = (k / 32) * Math.PI * 2;
        const x = at.x + Math.cos(a) * (reach + w / 2) - w / 2;
        const y = at.y + Math.sin(a) * (reach + h / 2) - h / 2;
        if (!fits(x, y)) continue;
        const c = cover(x, y);
        if (c === 0) return [x - at.x, y - at.y];
        if (c < least) [best, least] = [[x - at.x, y - at.y], c];
      }
    return best;
  }

  function showHint(at: { x: number; y: number }, banner: boolean) {
    hint.hidden = false;
    hint.classList.toggle('banner', banner);
    leader.hidden = banner;
    if (banner) {
      // Directly above the chat; the ring on the switch does the pointing.
      const chatTop = document.querySelector('.chat')!.getBoundingClientRect().top;
      place(hint, 10, chatTop - hint.offsetHeight - 8);
      return;
    }
    offset = clearSpot(at, obstacles());
    const [x, y] = [at.x + offset[0], at.y + offset[1]];
    place(hint, x, y);
    const to = [Math.max(x + 8, Math.min(x + hint.offsetWidth - 8, at.x)), Math.max(y + 8, Math.min(y + hint.offsetHeight - 8, at.y))];
    const [dx, dy] = [to[0] - at.x, to[1] - at.y];
    const length = Math.hypot(dx, dy);
    leader.style.width = `${Math.max(0, length - 22)}px`;
    leader.style.transform = `translate(${at.x}px, ${at.y - 1.5}px) rotate(${Math.atan2(dy, dx)}rad) translateX(22px)`;
  }

  function hideHint() {
    hintLine = '';
    offset = null;
    hint.hidden = leader.hidden = true;
  }

  const place = (node: HTMLElement, x: number, y: number) => {
    node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  };

  return {
    root,
    reset() {
      hideHint();
      hintUsed = false;
    },
    /** The player did something, so the hint has served its purpose. */
    acted() {
      if (hintLine) {
        hintUsed = true;
        hideHint();
      }
    },
    update(view: View, layout: Layout, day: DayState, locked: boolean, width: number) {
      for (const { p, pin, mw } of plants) {
        const at = view.node(p.id, BOARD_HEIGHT[p.id]!);
        const [dx, dy] = layout.boards[p.id] ?? [0, 0];
        place(pin, at.x + dx, at.y + dy);
        const making = Math.round(day.flows.gen[p.id] ?? 0);
        setText(mw, making > 0 ? `${making} MW` : 'resting');
      }

      for (const b of boards) {
        const at = view.node(b.p.id, 1.15, 1.05);
        const [dx, dy] = layout.boards[b.p.id] ?? [0, 0];
        place(b.pin, at.x + dx, at.y + dy);
        const lit = day.flows.lit[b.p.id];
        const resting = day.resting.has(b.p.id);
        const uses = Math.round(day.flows.got[b.p.id]);
        const want = Math.round(day.flows.want[b.p.id]);
        const state = resting ? 'resting' : lit < 0.5 ? 'dark' : lit < 0.995 ? 'dim' : 'lit';
        const hot = LINES.some((l) => (l.a === b.p.id || l.b === b.p.id) && !day.open.has(l.id) && day.heat[l.id] > 0.35);
        setAttr(b.pin, 'data-state', state);
        b.pin.classList.toggle('is-hot', hot);
        setText(b.uses, resting ? `Resting. Would use ${want} MW` : state === 'dark' ? 'No power' : `Using ${uses} MW`);
        setText(b.note, resting ? 'Tap to bring it back' : state === 'dark' ? `Needs ${want} MW` : b.p.because);
        const words = { resting: 'resting', dark: 'without power', dim: 'short of power', lit: 'lit' }[state];
        setAttr(b.button, 'aria-label', `${b.p.name}, ${words}, ${resting ? `would use ${want}` : `using ${uses}`} megawatts. ${b.p.because}. ${resting ? 'Bring it back' : 'Rest it'}.`);
        setAttr(b.button, 'aria-pressed', String(resting));
        b.button.disabled = locked;
      }

      findSlots(view, layout, width);
      for (const s of switches) {
        const { l } = s;
        const at = view.line(l.id, slots[l.id]);
        place(s.pin, at.x, at.y);
        const open = day.open.has(l.id);
        const left = Math.max(0, Math.ceil(((day.burnt[l.id] ?? 0) - day.hour) * 60 - 1e-6));
        const burnt = open && day.burnt[l.id] !== undefined;
        const mw = Math.round(Math.abs(day.flows.flow[l.id]));
        const state = burnt ? (left > 0 ? 'cooling' : 'cooled') : open ? 'open' : day.flows.loading[l.id] > 1 ? 'over' : 'closed';
        setAttr(s.pin, 'data-state', state);
        if (s.state !== (open ? 'o' : 'c')) {
          s.state = open ? 'o' : 'c';
          s.knob.innerHTML = open ? ICONS.switchOpen : ICONS.switchClosed;
        }
        setText(s.wait, state === 'cooling' ? `${left}m` : '');
        const words =
          state === 'cooling' ? `Burnt out. Cooling, ${left}m left.`
          : state === 'cooled' ? 'Burnt out, now cool. Tap to close.'
          : open ? 'Switched off. Tap to close.'
          : `Carrying ${mw} MW. Safe up to ${l.rating}.`;
        setText(s.tip, words);
        setAttr(s.button, 'aria-label', `Line ${nameOf(l.a)} to ${nameOf(l.b)}. ${words.replace(/ Tap to close\./, '')} ${open ? 'Close it' : 'Cut it'}.`);
        setAttr(s.button, 'aria-pressed', String(open));
        setAttr(s.button, 'aria-disabled', String(state === 'cooling'));
        s.button.disabled = locked;
        s.pin.classList.toggle('flip', at.x > width - 130);
        s.pin.classList.toggle('flip-left', at.x < 130);
        if (!locked && !hintUsed && !hintLine && state === 'over' && day.heat[l.id] > 0.12) hintLine = l.id;
        s.pin.classList.toggle('is-hinted', hintLine === l.id);
      }

      // Placed last, once every board and switch is where it belongs.
      const hinted = switches.find((s) => s.l.id === hintLine);
      if (!hinted || locked) hint.hidden = leader.hidden = true;
      else if (day.open.has(hintLine)) {
        hintUsed = true;
        hideHint();
      } else if (day.heat[hintLine] === 0 && day.flows.loading[hintLine] <= 1) hideHint();
      else showHint(view.line(hintLine, slots[hintLine]), layout.name === 'tall');
    },
  };
}
