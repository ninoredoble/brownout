// Title, clock and controls, the replay caption and midnight.
import type { Result } from '../day.ts';
import { el, ICONS, setAttr, setText } from './dom.ts';

export const TRICK_CAPTION = 'Electricity takes every path at once. Some of Videoke Row’s power was sneaking through the Palengke, on the same wire that feeds the market. Cut that side door and it comes the long way, where there is room.';

const HEADLINES = ['Brownout.', 'It was a long night.', 'The city made it.', 'Nobody noticed. That’s the job.'];

export interface ScreenActions {
  start(): void;
  again(): void;
  trick(): void;
  pause(): void;
  fast(): void;
  sound(): void;
  help(): void;
}

const button = (cls: string, label: string, onClick: () => void, html = '') => {
  const b = el('button', { class: cls, type: 'button' });
  if (html) {
    b.innerHTML = html;
    b.setAttribute('aria-label', label);
    b.title = label;
  } else b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
};

export function screens(act: ScreenActions) {
  const start = button('go', 'Start at 3 pm', act.start);
  const title = el(
    'section',
    { class: 'title' },
    el('h1', { class: 'marquee' }, el('span', {}, 'Brownout')),
    el('div', { class: 'title-foot' }, el('p', {}, 'Thirteen lines feed this whole city. Keep it lit till midnight.'), start),
  );

  const clock = el('p', { class: 'clock' });
  const homes = el('p', { class: 'homes' });
  const top = el('header', { class: 'top' }, clock, homes);
  const caption = el('p', { class: 'caption', hidden: '' }, TRICK_CAPTION);

  const pause = button('round', 'Pause', act.pause, ICONS.pause);
  const fast = button('round fast', '2× speed', act.fast, '<span>2×</span>');
  const sound = button('round', 'Sound', act.sound, ICONS.soundOff);
  const help = button('round', 'How it works', act.help, ICONS.help);
  const controls = el('nav', { class: 'controls', 'aria-label': 'Game controls' }, help, sound, fast, pause);

  const headline = el('h2', {});
  const stars = el('div', { class: 'stars', role: 'img' });
  const facts = el('p', { class: 'facts' });
  const again = button('go', 'Play again', act.again);
  const trick = button('go alt', 'Show me the trick', act.trick);
  const end = el('section', { class: 'end' }, el('div', { class: 'end-head' }, stars, headline, facts), el('div', { class: 'end-foot' }, again, trick));

  return {
    nodes: [title, top, caption, end, controls],
    start,
    again,
    caption,
    clock(text: string, lit: number, total: number) {
      setText(clock, text);
      const fmt = (n: number) => n.toLocaleString('en-US');
      setText(homes, `${fmt(lit)} of ${fmt(total)} homes lit`);
      homes.classList.toggle('low', lit < total);
    },
    state(paused: boolean, isFast: boolean, loud: boolean) {
      if (setIfChanged(pause, paused ? 'Resume' : 'Pause')) pause.innerHTML = paused ? ICONS.play : ICONS.pause;
      setAttr(fast, 'aria-pressed', String(isFast));
      if (setIfChanged(sound, loud ? 'Turn sound off' : 'Turn sound on')) sound.innerHTML = loud ? ICONS.soundOn : ICONS.soundOff;
    },
    result(r: Result, watched: boolean) {
      setText(headline, watched ? 'That’s the trick.' : HEADLINES[r.stars]);
      stars.setAttribute('aria-label', `${r.stars} of 3 stars`);
      stars.innerHTML = [0, 1, 2].map((i) => `<span class="${i < r.stars ? 'on' : ''}">${ICONS.star}</span>`).join('');
      const share = r.litShare >= 0.9999 ? 'Every home stayed lit all evening.' : `Homes stayed lit for ${Math.min(99, Math.round(r.litShare * 100))}% of the evening.`;
      const hospital = r.hospitalSafe ? 'The hospital never went dark.' : 'The hospital lost power.';
      const lines = r.trips === 0 ? 'No line burnt out.' : r.trips === 1 ? '1 line burnt out.' : `${r.trips} lines burnt out.`;
      facts.replaceChildren(...[share, hospital, lines].map((t) => el('span', {}, t)));
      trick.hidden = watched || r.stars === 3;
    },
  };
}

function setIfChanged(node: HTMLElement, label: string) {
  if (node.getAttribute('aria-label') === label) return false;
  node.setAttribute('aria-label', label);
  node.title = label;
  return true;
}
