# Tomorrow Gazette's Infinite Frontier

The public home page of Honey Badger Labs: journeys through the cosmos, reality, life, mind and what we build, joined on one map, **the Atlas of Everything**. The Gazette's archive and its Journey Through Tomorrow sit beside them: the Gazette keeps people curious about what is happening, and the Frontier lets them explore why it matters.

Published with GitHub Pages from `main` at **https://honey-badger-labs.github.io/**.

## The Atlas of Everything

A transit map. The six territories (Cosmos, Reality, Life, Mind, Creation, Beyond) are columns, each journey is a line, each stage a stop, and a **crossing** joins a stop in one journey to a stop in another. Pick a stop to open its journey at that stage; pick a crossing to read why the two meet.

| File | What |
|---|---|
| `data/atlas.json` | Labels, territories, journeys and crossings. Written by hand. |
| `data/stops.json` | Every journey's stages, gathered from the journeys' own repositories by `npm run gather`. Do not edit by hand. |
| `atlas.js` | Draws the map. No dependencies. |
| `docs/evidence-standard.md` | The shared evidence labels, how each journey's own labels map to them, and the rules for crossings. |

Crossings add no new facts: each one only repeats what its two stops already say, and those stops carry the sources. Journeys whose sources are still being checked (Quantum Verse, Higher Dimensions) show on the map faint and unlinked until they open; their crossings wait in `data/held-crossings.json`.

## Working on it

- No build step and no dependencies; the page works from any static host.
- `npm run gather` with the journeys checked out next to this repository (`../the-unfolding`, `../astronomy`, ...) refreshes `data/stops.json`.
- `npm test` checks the Atlas: labels, journeys, stops, crossings, and that nothing still being checked is linked. With the journeys checked out alongside, it also checks `data/stops.json` is current.
- `npm run serve` and open http://localhost:8000/ (the map needs a server; `file://` cannot load its data).

Nothing here holds secrets or credentials; every live link points at an already-public project site.
