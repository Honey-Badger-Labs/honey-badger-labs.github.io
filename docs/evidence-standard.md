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
| The Elements, Human Body, Philosophy | No label per stage yet | (none) |

The mapping is `labelMap` on each journey in `data/atlas.json`. A new journey adds its own mapping, and the test fails until every label it uses is mapped.

Each label has a `rank`, from Observed (7) down to Artistic (0), used only to say which claim is weakest: Observed 7; Historical record and Mathematics 6; Model-dependent 5; Philosophical 3; Speculative or disputed 2; Belief and tradition 1; Artistic 0.

### Journeys without stage labels

The Elements, Human Body and Philosophy do not yet label their stages. The map does not pretend otherwise: their stops show "No evidence label on this stage yet", and the intro promises labels only where a journey has them. Each claim a crossing takes from one of these stages carries its own label in the crossing, chosen by this standard and checked in review. The lasting fix is in the journeys themselves: a label on each stage, mapped here like the others.

### How a journey cites its sources

`npm run gather` records, for each journey, whether it cites sources **stage** by stage (The Unfolding, Quantum Verse, Higher Dimensions, Psychedelic Mandelbrot), lists them on its **page** (The Elements, Human Body), or cites **none** yet (Astronomy, Philosophy, Religion, Engineering, Technology). A stop's panel says which.

## Crossings

A crossing joins a stop in one journey to a stop in another, and is the only text the Atlas adds. Naming the two stops is not evidence: the stops may say many things. So every crossing breaks its text into **claims**, and each claim says exactly where it comes from.

```json
{ "says": "The gaps are likely carved by forming planets.",
  "stop": "unfolding:star-ignites",
  "quote": "likely carved by forming planets",
  "sources": ["unfolding:eso-hl-tau"],
  "label": "model",
  "why": "An inference the source reports, not something seen; weaker than the stage's own label." }
```

1. **No new facts.** Every word of the text belongs to a claim (`says`); nothing is added between them. Each claim rests on one of the crossing's two stops and quotes it word for word (`quote`, a phrase or a list of phrases), or quotes what that stop's journey records about a source it cites (`supports` in the journey's sources). To add a fact, add it to the journey first, with its source.
2. **Every claim on the map has a source.** `sources` names the sources behind the claim as `journey:source`, taken from the journey's own list. A source from the same journey must be one its stage cites, unless the journey lists its sources only on its page. A source may come from another journey that cites it for the same fact (the Event Horizon Telescope image is cited by The Unfolding and told by Astronomy). A claim with no source keeps its crossing off the map.
3. **The weakest claim sets the label.** A claim takes its stage's label; it may be weaker (with a `why`), never stronger. The crossing's label is never stronger than its weakest claim. A crossing that only points the way and claims nothing has the label `null` and no claims.
4. **Short.** At most 220 characters, one or two sentences, so it can be read in passing.
5. **Only to stops that exist.** Stops are gathered from the journeys themselves, so a renamed stage breaks the test rather than the map.

`npm test` checks every rule mechanically: the quotes are found in the gathered words of each stage (`data/evidence.json`), the sources exist, the labels are in order. What a test cannot check is whether a claim says what its quote says, and whether the source says what the journey records it says. Those are checked by review, independently of whoever wrote the crossing, and recorded in `docs/reviews/`.

The panel for a crossing lists its sources, each with the journey that cites it.

## Journeys and their status

| Status | On the map | Linked | Its crossings |
|---|---|---|---|
| `upcoming` | Named under its territory ("Next: …"), not drawn | No | Held |
| `checking` | Drawn faint | No | Held |
| `live` | Drawn | Yes | On the map, if every claim has a source |

A journey moves `upcoming` → `checking` → `live`. Adding one is a data change, not a redesign: an entry in `data/atlas.json` with its territory, status, reader and label mapping, and its ink in `atlas.js`. Religion, Engineering and Technology are `upcoming`: built, but citing no sources yet. Quantum Verse and Higher Dimensions are `checking`: they cite sources, but their own science policies say those sources must be read before they go public.

**Readers.** Each journey names the reader that gathers it (`reader` and `options` in `data/atlas.json`; the readers are in `tools/readers.mjs`): `atlas-json` for journeys with a stage file and a source file, `ages` for the Through the Ages engine, and one each for the Mandelbrot sets, the Elements, the Human Body and Philosophy. A new journey on an existing engine needs no code. A reader must return stops with unique ids, titles, addresses, their words and the sources they cite, and fails loudly otherwise.

## Held crossings

`data/held-crossings.json` keeps crossings that are written and checked but not yet on the map, with the reasons each waits (`held`): `unsourced`, `checking` or `upcoming`. They follow every other rule. The page never loads the file, because a crossing on the page would publish its claims. The test fails when a reason no longer applies, so a crossing is moved back as soon as it can be.

## Uncharted territory

A territory with no journey on the map says so ("Uncharted") and states its purpose (`purpose` in `data/atlas.json`), so a blank is a choice, not a gap. Creation is uncharted on purpose: its journeys come when they meet this standard.

## Where this came from

This merges the four-label scheme the journeys already use with a five-level scale proposed in planning (Established, Theoretical, Speculative, Philosophical, Belief and tradition). Established becomes Observed or Model-dependent, depending on whether the thing was seen or inferred. Theoretical is split between Model-dependent (well tested) and Speculative (not tested). `record`, `math` and `art` were added because the journeys need them. Speculative also covers questions scholars dispute (the Debated labels of Religion and Technology), since both mean the evidence has not settled it. Technology's last stage is labelled Made with AI on its page; that is a disclosure, so on the map it counts as `record`.
