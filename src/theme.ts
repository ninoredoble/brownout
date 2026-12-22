// Every colour that changes with the hour comes from this one table.
import { Color } from 'three';

export interface Mood {
  sky: Color;
  sea: Color;
  shallow: Color;
  foam: Color;
  sun: Color;
  sunPower: number;
  /** Compass angle and height of the sun (or moon), in degrees. */
  sunTurn: number;
  sunHeight: number;
  fill: Color;
  bounce: Color;
  fillPower: number;
  /** 0 is broad daylight, 1 is full night. */
  night: number;
}

type Key = [
  hour: number, sky: string, sea: string, shallow: string, foam: string,
  sun: string, sunPower: number, sunTurn: number, sunHeight: number,
  fill: string, bounce: string, fillPower: number, night: number,
];

// Azimuth is measured from the viewer's side: negative is west.
const KEYS: Key[] = [
  [15.0, '#aef0ee', '#22bfd0', '#7fe6dc', '#ffffff', '#fff0d0', 2.5, -55, 50, '#cdefff', '#d9b77a', 1.45, 0],
  [16.4, '#d6f2cf', '#27b7c2', '#86e0cf', '#fffdf2', '#ffe4ac', 2.6, -66, 40, '#cfeaf5', '#d9ad6c', 1.35, 0],
  [17.5, '#ffd466', '#eba23c', '#ffd07a', '#fff4cf', '#ffc061', 2.7, -76, 25, '#ffe2b0', '#c98a4e', 1.25, 0.08],
  [18.25, '#ff8f86', '#c94c6e', '#e2788a', '#ffd9cf', '#ff7c46', 1.6, -84, 14, '#c398d6', '#6e4472', 0.95, 0.55],
  [19.1, '#4e3d84', '#2d2866', '#413a82', '#a493d4', '#ff7a50', 0.7, -94, 13, '#8fa0ff', '#4a3f86', 1.42, 0.9],
  [21.0, '#24376f', '#15285e', '#263f79', '#6a86c2', '#8fb0ff', 0.55, 38, 48, '#6f90ee', '#222b5c', 0.98, 1],
  [24.0, '#1c2d60', '#112150', '#203870', '#5c78b4', '#8fb0ff', 0.5, 62, 52, '#698ae8', '#20285a', 0.95, 1],
];

const mix = (a: string, b: string, t: number, out: Color) => out.set(a).lerp(scratch.set(b), t);
const scratch = new Color();

export function newMood(): Mood {
  return {
    sky: new Color(), sea: new Color(), shallow: new Color(), foam: new Color(), sun: new Color(), sunPower: 0,
    sunTurn: 0, sunHeight: 0, fill: new Color(), bounce: new Color(), fillPower: 0, night: 0,
  };
}

export function moodAt(hour: number, m: Mood): Mood {
  let i = 0;
  while (i < KEYS.length - 2 && hour >= KEYS[i + 1][0]) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = Math.max(0, Math.min(1, (hour - a[0]) / (b[0] - a[0])));
  const n = (j: number) => (a[j] as number) + ((b[j] as number) - (a[j] as number)) * t;
  mix(a[1], b[1], t, m.sky);
  mix(a[2], b[2], t, m.sea);
  mix(a[3], b[3], t, m.shallow);
  mix(a[4], b[4], t, m.foam);
  mix(a[5], b[5], t, m.sun);
  m.sunPower = n(6);
  m.sunTurn = n(7);
  m.sunHeight = n(8);
  mix(a[9], b[9], t, m.fill);
  mix(a[10], b[10], t, m.bounce);
  m.fillPower = n(11);
  m.night = n(12);
  return m;
}

const DARK = new Color('#03071a');
const LIGHT = new Color('#fffffd');
const lum = (c: Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** Page colours for text that sits straight on the sky. */
export function pageColours(m: Mood): { sky: string; ink: string } {
  const l = lum(m.sky);
  const dark = contrast(l, lum(DARK)) >= contrast(l, lum(LIGHT));
  return {
    sky: `#${m.sky.getHexString()}`,
    ink: `#${(dark ? DARK : LIGHT).getHexString()}`,
  };
}

/** How much of the sunset is still lying on the water. */
export const emberAt = (hour: number) => Math.max(0, 1 - Math.abs(hour - 19.05) / (hour < 19.05 ? 0.9 : 1.1));

// Fresh water keeps a little more blue than the sea, or at golden hour the reservoir reads as sand.
const WATER: [number, string][] = [[15, '#2fc0d8'], [16.4, '#35bcc8'], [17.5, '#58b9a6'], [18.25, '#8b6fa8'], [19.1, '#434a92'], [21, '#22407c'], [24, '#1c3470']];

export function waterAt(hour: number, out: Color): Color {
  let i = 0;
  while (i < WATER.length - 2 && hour >= WATER[i + 1][0]) i++;
  const [from, a] = WATER[i];
  const [to, b] = WATER[i + 1];
  return mix(a, b, Math.max(0, Math.min(1, (hour - from) / (to - from))), out);
}
