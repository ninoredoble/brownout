export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

/** Only touch the DOM when the words actually change. */
export function setText(node: Element, text: string) {
  if (node.textContent !== text) node.textContent = text;
}

export function setAttr(node: Element, name: string, value: string) {
  if (node.getAttribute(name) !== value) node.setAttribute(name, value);
}

const svg = (body: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const line = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';

export const ICONS = {
  pause: svg('<path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z" fill="currentColor"/>'),
  play: svg('<path d="M7 4.5 20 12 7 19.5z" fill="currentColor"/>'),
  soundOn: svg(`<path d="M4 9.5h3.5L13 5v14l-5.500-4.500H4z" fill="currentColor"/><path d="M16.500 8.500a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12" ${line}/>`),
  soundOff: svg(`<path d="M4 9.5h3.5L13 5v14l-5.500-4.500H4z" fill="currentColor"/><path d="m16.500 9.500 5 5m0-5-5 5" ${line}/>`),
  help: svg(`<path d="M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .5-1.500 1.200-1.500 2.300v.3" ${line}/><circle cx="12" cy="19" r="1.600" fill="currentColor"/>`),
  close: svg(`<path d="M6 6l12 12M18 6 6 18" ${line}/>`),
  star: svg('<path d="m12 2.500 2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.9z" fill="currentColor"/>'),
  switchClosed: svg(`<path d="M3 17h18" ${line}/><path d="M6.500 13.500h11" ${line}/><path d="M12 13.500V8" ${line}/><circle cx="6.500" cy="14" r="2.400" fill="currentColor"/><circle cx="17.500" cy="14" r="2.400" fill="currentColor"/>`),
  switchOpen: svg(`<path d="M3 18.500h18" ${line}/><path d="m7 14 8.500-8.500" ${line}/><circle cx="6.500" cy="14.500" r="2.400" fill="currentColor"/><circle cx="17.500" cy="14.500" r="2.400" fill="currentColor"/>`),
};
