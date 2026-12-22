# Brownout

**[Play it](https://ninoredoble.github.io/brownout/)**

![An island city at dusk with every window lit](public/og.jpg)

Thirteen lines feed one island city. Keep it lit from 3 pm to midnight.

Overload a line and it heats up, sags and burns out. The power finds another way round, which can overload the next one. You can rest a neighbourhood, or cut a line and send the power somewhere else. One evening has one perfect answer, and it isn't the obvious one.

## How it works

- `src/grid.ts` works out the flow on every line: a DC power flow, solved again at each step. Cut lines can split the city into islands, and each island shares whatever plants it still has.
- `src/day.ts` is the evening: heat, burn-outs, cooling and the score. It has no drawing code, so a whole game runs in a test.
- `src/city.ts` holds every plant, neighbourhood and line. I searched for line ratings that make the evening fail on its own and leave exactly one line worth cutting; `test/day.test.ts` keeps it that way.
- `src/scene/` draws the island with three.js, and `src/ui/` holds the signs, switches and chat as ordinary HTML buttons, so it works from a keyboard.

Left out: voltage, frequency, reactive power and losses. Isla Bombilya, its people and its numbers are invented, and nothing here describes a real grid.

## Run it

Needs Node 22.6 or newer.

```bash
npm install
npm run dev
npm test
npm run build
```

The design brief is in [`docs/design.md`](docs/design.md).

## Credits

Drawn with [three.js](https://threejs.org/). Lettering in Bungee by David Jonathan Ross and Familjen Grotesk by Familjen STHLM, both under the SIL Open Font License. Code is MIT.
