import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LINES, PLACES, PLANTS } from '../src/city.ts';
import { END, newDay, result, step, toggleLine, togglePlace, type DayEvent, type DayState } from '../src/day.ts';
import { solveGrid } from '../src/grid.ts';

const none = { open: new Set<string>(), resting: new Set<never>() };

function play(at?: number, act?: (s: DayState) => void, dt = 0.02) {
  const s = newDay();
  const events: DayEvent[] = [];
  let done = false;
  while (s.hour < END) {
    if (act && !done && s.hour >= at!) {
      act(s);
      done = true;
    }
    events.push(...step(s, dt));
  }
  return { s, events, r: result(s) };
}

test('power into every place matches what it uses', () => {
  for (const hour of [6, 12, 18.3, 23]) {
    const f = solveGrid({ hour, ...none });
    for (const p of PLACES) {
      const net = LINES.reduce((sum, l) => sum + (l.b === p.id ? f.flow[l.id] : l.a === p.id ? -f.flow[l.id] : 0), 0);
      assert.ok(Math.abs(net - f.got[p.id]) < 1e-6, `${p.id} at ${hour}`);
    }
    assert.ok(Math.abs(PLANTS.reduce((sum, p) => sum + f.gen[p.id], 0) - f.served) < 1e-6);
  }
});

test('a place cut off from every plant goes dark, and only that place', () => {
  const open = new Set(LINES.filter((l) => l.a === 'baybay' || l.b === 'baybay').map((l) => l.id));
  const f = solveGrid({ hour: 12, open, resting: new Set() });
  assert.equal(f.lit.baybay, 0);
  assert.ok(PLACES.filter((p) => p.id !== 'baybay').every((p) => f.lit[p.id] === 1));
});

test('doing nothing ends in a cascade that reaches the hospital', () => {
  const { r, events } = play();
  const first = events.find((e) => e.type === 'trip')!;
  assert.ok(first.hour > 17.5 && first.hour < 19, `first trip at ${first.hour}`);
  assert.ok(r.trips >= 3);
  assert.equal(r.hospitalSafe, false);
  assert.ok(r.litShare < 0.85);
});

test('resting one neighbourhood saves the city, at a cost', () => {
  const { r } = play(17.5, (s) => togglePlace(s, 'videoke'));
  assert.equal(r.trips, 0);
  assert.equal(r.hospitalSafe, true);
  assert.equal(r.stars, 2);
});

test('exactly one line, cut before the evening peak, keeps everyone lit', () => {
  const wins = LINES.filter((l) => play(17, (s) => toggleLine(s, l.id)).r.stars === 3).map((l) => l.id);
  assert.deepEqual(wins, ['palengke-videoke']);
});

test('after the winning cut, no line comes close to burning out', () => {
  const s = newDay();
  let cut = false;
  let hottest = 0;
  while (s.hour < END) {
    if (!cut && s.hour >= 17) cut = toggleLine(s, 'palengke-videoke');
    step(s, 0.02);
    if (cut) hottest = Math.max(hottest, ...LINES.map((l) => s.heat[l.id]));
  }
  assert.ok(hottest < 0.1, `hottest ${hottest}`);
});

test('the outcome does not depend on the frame rate', () => {
  assert.equal(play(undefined, undefined, 0.01).r.trips, play(undefined, undefined, 0.05).r.trips);
});

test('a burnt-out line has to cool before it can be closed', () => {
  const s = newDay();
  while (s.trips === 0) step(s, 0.02);
  const id = Object.keys(s.burnt)[0];
  assert.equal(toggleLine(s, id), false);
  const until = s.burnt[id];
  while (s.hour < until) step(s, 0.02);
  assert.equal(toggleLine(s, id), true);
});
