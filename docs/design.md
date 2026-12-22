# Brownout: design brief

**One line:** keep an island city lit from 3 pm to midnight. Overload a line and it burns out, the power finds another way round, and neighbourhoods go dark.

## Who it's for
Someone with two minutes and no background in power. They must understand it in five seconds without reading instructions, enjoy it, and leave having learned one true, surprising thing about power grids.

## The surprise
Doing nothing ends in a cascade from about 6 pm. Resting a neighbourhood saves the city but costs people light. Cutting ONE healthy line (Palengke to Videoke Row) before about 6 pm keeps every home lit, because electricity takes every path at once and that line was dragging too much through the Palengke. `test/day.test.ts` proves all three.

## Direction
- **Thesis:** the city itself is the interface. No dashboard, no panels, no charts. A full-bleed 3D island fills the window; its lights ARE the score.
- **World:** a painted wooden toy island seen from above at an angle (orthographic three.js diorama). Real sun, real shadows that swing and lengthen, windows that come on at dusk. When a place loses power, its windows go out house by house and it falls silent. That moment must hurt a little.
- **Colour is time.** The whole page is drenched in the hour: 3 pm clear aqua, 5:30 mango gold, 6:15 hot coral pink, 7 pm violet, 9 pm on deep blue (never black). Interface ink flips from dark to light as it gets dark, always at 4.5:1 or better.
- **Lettering:** jeepney route boards. Each neighbourhood's name is a small hand-painted-style signboard standing in the city: bright flat colour, a contrasting painted border, letters in Bungee (self-hosted, OFL). Each board has its own two-colour paint job. Everything else is Familjen Grotesk (self-hosted).
- **Lines tell the truth by sagging.** Real power lines sag as they heat. Each line is a cable between pylons: thickness follows its load, small beads of light travel in the direction of flow, and as `heat` rises it glows amber to white-hot AND droops. On burn-out: a spark burst, the cable falls, then hangs dead and dark.
- **Neighbourhood group chat** instead of an event log: short messages from residents, bottom left, at most three visible. It is where the humour lives.

## Banned
Dark dashboard look, neon on black, cream paper with serif type, glass panels, rows of stat cards, eyebrow labels above headings, monospace as decoration, emoji as icons, gradient text, a disclaimer at the top, any red cross on the hospital (use a green H), the words "simulation", "interactive study", "explore".

## Screens
1. **Opening.** The island at dusk with every light on, slowly turning a few degrees. Large word BROWNOUT on a big route board. One sentence: "Thirteen lines feed this whole city. Keep it lit till midnight." One button: "Start at 3 pm". Pressing it rewinds the sun back to 3 pm in about 1.5 s, the board flies off, play begins.
2. **Play.** The clock, big ("6:04 pm"), and "7,900 of 7,900 homes lit" (computed from the data) top centre. Pause and 2x at bottom right. Chat bottom left. Nothing else. One sim hour takes 10 s, and time eases to a quarter speed whenever a connected line's heat passes 0.35, so you can think.
   - Tap a neighbourhood's board to rest it or bring it back. The board shows what it uses now and why (`because`), on hover, focus or when its lines run hot. Resting folds the board flat and dims it.
   - Tap a line to cut it or close it. Pointer target is at least 44 px, at the line's midpoint; a knife-switch handle drawn there opens and closes. While a burnt-out line cools, the handle shows how long is left.
   - Hovering or focusing a line shows plain words: "Carrying 38 MW. Safe up to 34."
   - First time a line overheats, one hint attached to that line: "Too much is flowing through here. Rest a neighbourhood, or cut a line and send the power another way."
3. **Midnight.** The night sky, the city as you left it. Headline depends on the result: 3 stars "Nobody noticed. That's the job." / 2 "The city made it." / 1 "It was a long night." / 0 "Brownout." Then three plain facts: share of homes kept lit, hospital, lines burnt out. Buttons: "Play again" and, unless they found it, "Show me the trick". The trick replays from 5 pm at 3x with the line cut at 5:15 pm and one caption explaining why.
4. **Below the fold?** No. A small "How it works" button opens a full-height side sheet: how the flow is worked out, what is left out (voltage, frequency, losses), that the island and its numbers are invented, credits, link to the code and to ninoredoble.is-a.dev.

## Sound
Off by default. A toggle: soft transformer hum that thins as places go dark, a clunk for switches, a crack for burn-out. Synthesised with Web Audio.

## Quality floor
- Keyboard: every board and line handle is a real `<button>` with a spoken name and state, in a sensible order. Space pauses. A polite live region announces burn-outs and places going dark or coming back.
- Reduced motion: no camera drift, no rewind sweep, no shaking; lights still change.
- 390 px phones: the island is re-framed to fill portrait, boards shrink but stay readable (12 px or larger), nothing overlaps the clock or chat. Touch targets 44 px.
- 60 fps on a laptop, playable on a mid-range phone: instancing, one shadow map, device pixel ratio capped at 2, rendering stops when the tab is hidden.
- JavaScript under 250 KB compressed, three.js included and tree-shaken.
- If WebGL is missing, the boards and handles still work over a flat drawing of the island.
