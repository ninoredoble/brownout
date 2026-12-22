// The neighbourhood group chat.
import { CHAT, DARK, type Message } from '../copy.ts';
import type { PlaceId } from '../city.ts';
import { el } from './dom.ts';

export type Topic = keyof typeof CHAT | { dark: PlaceId };

export function chat() {
  const root = el('ol', { class: 'chat', 'aria-label': 'Neighbourhood group chat' });
  const turn = new Map<string, number>();
  let queue: Message[] = [];
  let wait = 0;
  const ages = new Map<Element, number>();

  const pick = (topic: Topic): Message => {
    const key = typeof topic === 'string' ? topic : topic.dark;
    const list: readonly Message[] = typeof topic === 'string' ? CHAT[topic] : DARK[topic.dark];
    const n = turn.get(key) ?? 0;
    turn.set(key, n + 1);
    return list[n % list.length];
  };

  const show = ([who, text]: Message) => {
    const tone = [...who].reduce((s, c) => s + c.charCodeAt(0), 0) % 5;
    root.append(el('li', { class: `msg tone-${tone}` }, el('b', {}, who), ` ${text}`));
    while (root.children.length > 3) root.firstElementChild!.remove();
    wait = 1.3;
  };

  return {
    root,
    clear() {
      root.replaceChildren();
      queue = [];
      wait = 0;
      turn.clear();
    },
    /** `now` skips the queue for things the player just did. */
    say(topic: Topic, now = false) {
      const message = pick(topic);
      if (now) show(message);
      else {
        queue.push(message);
        // In a cascade, keep only the freshest news.
        if (queue.length > 3) queue.shift();
      }
    },
    flush() {
      for (const m of queue.splice(0)) show(m);
    },
    /** `ageing` is off while paused, so nothing vanishes before it can be read. */
    tick(seconds: number, ageing: boolean) {
      for (const node of [...root.children]) {
        const age = (ages.get(node) ?? 0) + (ageing ? seconds : 0);
        ages.set(node, age);
        node.classList.toggle('gone', age > 8);
        if (age > 8.6) node.remove();
      }
      wait -= seconds;
      if (wait <= 0 && queue.length) show(queue.shift()!);
    },
  };
}
