import { el, ICONS } from './dom.ts';

const HTML = `
<h2>How it works</h2>
<p>Electricity does not pick a route. It takes <em>every</em> path between a power plant and the people using it, all at once, and splits itself so the easier paths carry more.</p>
<p>That is why one thin line can end up overloaded while a fat one nearby has room to spare, and why removing a healthy line can sometimes save the city.</p>
<h3>What the island computes</h3>
<p>Every instant, the flow on all thirteen lines is solved from what each neighbourhood is using. The three plants share the load according to how much each can make. A line pushed past its limit heats up, sags, and eventually switches itself off. The power then has to find another way, which can overload the next one.</p>
<h3>What is left out</h3>
<p>Voltage, frequency, reactive power and losses. Real grids also have protection schemes and people in control rooms who do far more than flick thirteen switches.</p>
<h3>What is real</h3>
<p>The idea, not the place. Isla Bombilya, its neighbourhoods, plants, residents and numbers are all invented.</p>
<h3>Credits</h3>
<p>Made by Niño Redoble. Drawn with three.js. Lettering in Bungee by David Jonathan Ross and Familjen Grotesk by Familjen STHLM, both under the SIL Open Font License.</p>
<p><a href="https://github.com/ninoredoble/brownout">Read the code</a></p>
<p><a href="https://ninoredoble.is-a.dev">More of my work</a></p>`;

export function sheet(onClose: () => void) {
  const close = el('button', { class: 'round sheet-close', type: 'button', 'aria-label': 'Close' });
  close.innerHTML = ICONS.close;
  const body = el('div', { class: 'sheet-body' });
  body.innerHTML = HTML;
  const root = el('dialog', { class: 'sheet', 'aria-label': 'How it works' }, close, body);
  close.addEventListener('click', () => root.close());
  // A click on the backdrop lands on the dialog itself.
  root.addEventListener('click', (e) => e.target === root && root.close());
  root.addEventListener('close', onClose);
  return root;
}
