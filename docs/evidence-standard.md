# The evidence standard

One set of labels for everything in Tomorrow Gazette's Infinite Frontier. Each journey keeps its own words on screen; this standard is what they mean when they meet on the Atlas of Everything. The labels live in `data/atlas.json`, and `npm test` checks that each one is documented here.

## Labels

| Label | Name | Use it when | Example |
|---|---|---|---|
| `observed` | Observed | Instruments or experiments have seen or measured it directly | The afterglow of the Big Bang; red blood cells |
| `model` | Model-dependent | It follows from observations through a well-tested theory or model, with its assumptions | The first 380,000 years; quarks inside a proton; where gold was made |
| `math` | Mathematics | It is true as mathematics and claims nothing about our world | The tesseract; the Mandelbrot set |
| `record` | Historical record | Historical sources document who did what, and when | Copernicus's book, 1543 |
| `spec` | Speculative or disputed | A serious idea that evidence has not settled: an untested theory, or a question scholars still dispute | String theory; how the pyramids were raised; when Zarathustra lived |
| `philosophy` | Philosophical | An argument or interpretation that evidence cannot settle, at least not yet | Descartes' *cogito*; whether time really flows |
| `tradition` | Belief and tradition | A documented religious, spiritual or cultural view, reported and not endorsed | The sky as a veil with holes in it |
| `art` | Artistic | A metaphor, a picture to think with, or an invented bridge | An eye read into a nebula; the Planck-scale foam |

Labels describe the claim, not the picture. A stage can draw a procedural shape and still be Observed, as long as it says the shape is procedural.

Never let one label borrow another's authority. Do not present belief as evidence, or evidence as belief, and do not dress speculation (string theory, extra dimensions, a branching fifth dimension) as established physics. A journey can hold all eight labels side by side; that is the point. They must not blur.

## How each journey's own labels map

| Journey | Its labels | Shared label |
|---|---|---|
| The Unfolding, Quantum Verse | Observed, Model-dependent, Artistic interpretation | `observed`, `model`, `art` |
| Higher Dimensions | Established physics, Mathematics, Speculative, Metaphor | `observed`, `math`, `spec`, `art` |
| Astronomy Through the Ages | Observed, Measured, Model, Myth | `observed`, `observed`, `model`, `tradition` |
| Engineering Through the Ages | Built, Recorded, Reconstructed, Legend, Measured | `observed`, `record`, `spec`, `tradition`, `observed` |
| Religion Through the Ages | Belief, History, Evidence, Debated, Counted | `tradition`, `record`, `observed`, `spec`, `observed` |
| Technology Through the Ages | Found, Recorded, Debated, Measured, Made with AI | `observed`, `record`, `spec`, `observed`, `record` |
| Psychedelic Mandelbrot | (mathematics throughout; colours are artistic choices) | `math` |
| The Elements, Human Body, Philosophy | No label per stage yet; sources on the page | (none; crossings carry the label) |

The mapping is `labelMap` on each journey in `data/atlas.json`. A new journey adds its own mapping, and the test fails until every label it uses is mapped.

## Crossings

A crossing joins a stop in one journey to a stop in another, and is the only text the Atlas adds. It follows four rules.

1. **No new facts.** A crossing only repeats what its two stops already say, and those stops carry the sources. `support` names the stop or stops that say it. To add a fact, add it to the journey first, with its source.
2. **The weakest claim sets the label.** If a crossing joins an observation to a model, it is `model`. A crossing that only points the way and claims nothing has the label `null` and no support.
3. **Short.** At most 220 characters, one or two sentences, so it can be read in passing.
4. **Only to stops that exist.** Stops are gathered from the journeys themselves (`npm run gather`), so a renamed stage breaks the test rather than the map.

## Journeys still being checked

A journey whose sources have not all been read is marked `"status": "checking"`. It appears on the map, faint and unlinked, and the test fails if the page links it. Crossings that touch it wait in `data/held-crossings.json`, which the page never loads, because a crossing repeats its stops' claims and would publish them; the test fails if one is left on the map. Quantum Verse and Higher Dimensions are here: their own science policies say their sources must be read before they go public. Once that is done, set `"status": "live"`, move their crossings back into `data/atlas.json`, and add their cards to the shelf.

## Where this came from

This merges the four-label scheme the journeys already use with a five-level scale proposed in planning (Established, Theoretical, Speculative, Philosophical, Belief and tradition). Established becomes Observed or Model-dependent, depending on whether the thing was seen or inferred. Theoretical is split between Model-dependent (well tested) and Speculative (not tested). `record`, `math` and `art` were added because the journeys need them. Speculative also covers questions scholars dispute (the Debated labels of Religion and Technology), since both mean the evidence has not settled it. Technology's last stage is labelled Made with AI on its page; that is a disclosure, so on the map it counts as `record`.
