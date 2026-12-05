# Crossing audit, 5 December 2026

Every crossing in pull request #5 checked against the stages it joins and the sources those stages cite. Written by Claude; **independent review by Grok requested** (below). Nothing here is final until that review and Jakes's approval.

## Method, and what it could not do

1. Each crossing was split into claims. For each claim I found the words in the stage that say it (now the `quote` in `data/atlas.json` or `data/held-crossings.json`), and the sources that stage cites (`sources`). `npm test` now checks every quote word for word against the stage text gathered from the journey's repository (`data/evidence.json`, with the commit it was read from).
2. Where a crossing said more than its stages, or more strongly, I cut it back to what they say, or lowered its label.
3. Where a claim's journey cites no source for it, the crossing came off the map (held as `unsourced`).

**Limit.** I could not open the source documents themselves: this session's network blocks the publishers' sites. So "sourced" here means *the journey cites a source, and records what it supports*; it does not yet mean I read that source. That is the main thing the independent review should check (list below).

## Findings

**P1 — fixed in this branch**

- **P1-1. Endpoint ids were not evidence.** A crossing named its two stops and nothing more, so nobody could tell which words rested on which stage, or on which source. Now every claim quotes its stage and names its sources, and the test fails on a quote the stage does not contain, a source no journey lists, or a source the stage does not cite.
- **P1-2. Half the map rested on journeys that cite no sources.** Astronomy, Philosophy, Religion, Engineering and Technology cite none; the oxygen figure in The Elements and Human Body is not covered by either journey's source list. 30 of the 33 crossings on the map relied on at least one claim its journey does not source: 26 are now held, each with its reasons, and 4 were cut back to their sourced claims. 6 remain on the map (5 crossings and one route to the Gazette), every claim sourced.
- **P1-3. Crossings said more than their stages.** Corrected: Göbekli Tepe's pillars are "up to" five metres, not five-metre; Lovelace's notes held what is "often called" the first published program; Luther's 1517 is the Theses, not the copying; hydrogen's "three quarters of ordinary matter" and the 1964 "hiss" were dropped from the map (unsourced); the hydrogen atom as "the first element" was dropped (no stage says it).
- **P1-4. Labels stronger than the weakest claim.** Corrected: NIF → fusion (Observed → Model-dependent: The Unfolding's stage is Model); Copernicus (Historical record → Model, the Astronomy stage's label); Newton → Enlightenment (Historical record → Philosophical: its second sentence is an interpretation); Einstein, 1919 (Observed → Model); HL Tauri (Observed → Model, for the planets the source says "likely" carved the gaps); Archimedes (Historical record → Belief and tradition, the stage's own label; see P2-3). The test now refuses any claim stronger than its stage's label, and any crossing stronger than its weakest claim.
- **P1-5. The page promised that "every stage says how we know what it shows".** The Elements, Human Body and Philosophy label no stage. The intro now promises labels only where a journey has them; those stops say "No evidence label on this stage yet"; every stop says whether its journey cites sources by stage, on its page, or not yet.

**P2 — in the journeys, reported to their owners**

- **P2-1. Philosophy:** the post-war era text still said physicists "measured" fractal patterns in Pollock's drips, though the figure note says the analysis is disputed. Fixed in Philosophy pull request #1 (second commit).
- **P2-2. The Elements:** each origin's description is shared by every element from that origin, so carbon's card says ageing red giants make it by the s-process, a neutron-capture process that builds heavy elements, not carbon. Carbon does come from those stars, but by fusing helium. Not changed here; the crossing quotes only the origin's name. Suggest per-element wording for the light elements.
- **P2-3. Engineering:** the Archimedes stage is labelled Legend but states a proof (the law of the lever). It mixes a documented result with legends; it should label them apart.
- **P2-4. Human Body and The Elements** give the body's make-up (oxygen 65%) with no source in their lists.
- **P2-5. Astronomy, Philosophy, Religion, Engineering, Technology** cite no sources at all. Adding them, stage by stage, is what returns most crossings to the map.

**P3 — engineering foundations (fixed)**

- Gathering: readers are named per journey in `data/atlas.json`, so a new journey on an existing engine is a data change; every reader's output is validated (unique ids, titles, addresses, known sources); a missing checkout keeps the last gathered data with a warning, and `--strict` makes it an error; each journey's commit is recorded.
- Statuses `upcoming` → `checking` → `live`. Religion, Engineering and Technology are `upcoming`: named under their territory, not drawn or linked, crossings held. Creation is uncharted on purpose, and says what it is for.
- Tests: 26, up from 9: provenance (with five mutation checks run by hand: an added sentence, a wrong quote, a missing source, an inflated label and a source the stage does not cite are each caught), held-crossing reasons, gather on made-up journeys (`tests/fixtures`), missing repositories, links (anchors, local files, allowed hosts, nothing private or unfinished), accessibility (one h1, skip link, heading order, named map and regions, keyboard handlers), colour contrast (WCAG 4.5:1; The Elements' ink failed at 3.2:1 and was darkened), and a browser test that drives the map from the keyboard when Playwright is installed. A GitHub workflow runs them on every push.

## Every crossing

"Was" and "now" say where the crossing sat before and after this review. Claims and quotes are in the data files.

### The 18 crossings of the original pull request

| # | Crossing | Was | Now | Verdict |
|---|---|---|---|---|
| 1 | `unfolding:primordial-energy` → `astronomy:cmb` | map | map | text corrected; label observed → model |
| 2 | `unfolding:primordial-energy` → `elements:h` | map | map | text corrected |
| 3 | `unfolding:supermassive-black-hole` → `astronomy:blackhole` | map | map | text corrected |
| 4 | `unfolding:star-ignites` → `astronomy:exoplanet` | map | map | text corrected; label observed → model |
| 5 | `unfolding:red-giant` → `elements:c` | map | map | text corrected |
| 6 | `elements:o` → `body:body` | map | held: unsourced | supported as written; 2 of 2 claims unsourced |
| 7 | `philosophy:renaissance` → `astronomy:copernicus` | map | held: unsourced | label record → model; 3 of 3 claims unsourced |
| 8 | `astronomy:newton` → `philosophy:enlightenment` | map | held: unsourced | label record → philosophy; 2 of 2 claims unsourced |
| 9 | `body:brain` → `philosophy:scientific` | map | held: unsourced | supported as written; 1 of 2 claims unsourced |
| 10 | `philosophy:postwar` → `mandelbrot:mandelbrot` | map | held: unsourced | text corrected; 2 of 2 claims unsourced |
| 11 | `philosophy:network` → `tomorrow:journey` | map | map | supported as written |
| 12 | `quantum:atom` → `elements:h` | held | held: checking | text corrected |
| 13 | `quantum:nucleus` → `elements:au` | held | held: checking, unsourced | supported as written; 1 of 2 claims unsourced |
| 14 | `quantum:cells` → `body:blood` | held | held: checking | supported as written |
| 15 | `dimensions:curved` → `astronomy:einstein` | held | held: checking, unsourced | label observed → model; 1 of 2 claims unsourced |
| 16 | `dimensions:curved` → `astronomy:blackhole` | held | held: checking | supported as written |
| 17 | `philosophy:scientific` → `dimensions:point` | held | held: checking, unsourced | supported as written; 2 of 2 claims unsourced |
| 18 | `philosophy:modern` → `dimensions:plane` | held | held: checking, unsourced | supported as written; 1 of 1 claims unsourced |

### The 22 added with Religion, Engineering and Technology

| | Crossing | Was | Now | Verdict |
|---|---|---|---|---|
| · | `religion:gobekli` → `engineering:jericho` | map | held: upcoming, unsourced | text corrected; 2 of 2 claims unsourced |
| · | `religion:ziggurat` → `technology:writing` | map | held: upcoming, unsourced | supported as written; 2 of 2 claims unsourced |
| · | `religion:aten` → `astronomy:nut` | map | held: upcoming, unsourced | supported as written; 2 of 2 claims unsourced |
| · | `religion:buddha` → `philosophy:axial` | map | held: upcoming, unsourced | supported as written; 1 of 1 claims unsourced |
| · | `religion:dao` → `philosophy:axial` | map | held: upcoming, unsourced | supported as written; 2 of 2 claims unsourced |
| · | `religion:rose` → `engineering:gothic` | map | held: upcoming, unsourced | supported as written; 2 of 2 claims unsourced |
| · | `religion:sutra` → `technology:printing` | map | held: upcoming, unsourced | supported as written; 1 of 1 claims unsourced |
| · | `religion:reformation` → `technology:printing` | map | held: upcoming, unsourced | text corrected; 2 of 2 claims unsourced |
| · | `religion:doubt` → `philosophy:romantic` | map | held: upcoming, unsourced | supported as written; 2 of 2 claims unsourced |
| · | `religion:doubt` → `philosophy:modern` | map | held: upcoming, unsourced | supported as written; 1 of 1 claims unsourced |
| · | `engineering:nif` → `unfolding:fusion-ignites` | map | held: upcoming, unsourced | text corrected; label observed → model; 1 of 2 claims unsourced |
| · | `engineering:pile` → `elements:u` | map | held: upcoming, unsourced | supported as written; 2 of 2 claims unsourced |
| · | `engineering:archimedes` → `philosophy:hellenistic` | map | held: upcoming, unsourced | label record → tradition; 1 of 1 claims unsourced |
| · | `engineering:florence` → `philosophy:renaissance` | map | held: upcoming, unsourced | supported as written; 2 of 2 claims unsourced |
| · | `engineering:jazari` → `technology:antikythera` | map | held: upcoming, unsourced | supported as written; 2 of 2 claims unsourced |
| · | `astronomy:babylon` → `technology:antikythera` | map | held: upcoming, unsourced | supported as written; 2 of 2 claims unsourced |
| · | `technology:printing` → `philosophy:renaissance` | map | held: upcoming, unsourced | supported as written; 2 of 2 claims unsourced |
| · | `technology:zero` → `philosophy:faith` | map | held: upcoming, unsourced | supported as written; 1 of 1 claims unsourced |
| · | `technology:clock` → `philosophy:scientific` | map | held: upcoming, unsourced | supported as written; 2 of 2 claims unsourced |
| · | `technology:lovelace` → `philosophy:romantic` | map | held: upcoming, unsourced | text corrected; 2 of 2 claims unsourced |
| · | `technology:turing` → `philosophy:modern` | map | held: upcoming, unsourced | supported as written; 1 of 1 claims unsourced |
| · | `technology:now` → `tomorrow:journey` | map | held: upcoming | supported as written |
| · | `technology:chip` → `quantum:virus` | held | held: upcoming, checking, unsourced | supported as written; 1 of 2 claims unsourced |
| · | `technology:crispr` → `quantum:dna` | held | held: upcoming, checking, unsourced | supported as written; 2 of 2 claims unsourced |

## What the independent review should check

1. **The six crossings on the map**, against the source documents themselves: OpenStax *Astronomy 2e* 29.4 (transparency at about 380,000 years); Johnson, *Science* 2019 and the SDSS chart (hydrogen from the Big Bang; carbon from low-mass and massive stars); Physics Today on the EHT images (M87, 2019; ring round a shadow); NASA Goddard's black hole visualisation; ESO eso1436 (HL Tauri's rings and gaps, likely carved by planets); Space.com and ESO/Astronomy Now on pi1 Gruis (the Sun becoming a red giant). Does each source say what the journey records it says, and does each crossing sentence say no more than its quote?
2. **Every label change** in P1-4.
3. **The held crossings' wording**, ready for when their journeys cite sources.
4. **P2-2** (carbon and the s-process).

Results go in this file, under a heading of the reviewer's own, with each crossing marked agreed, corrected or rejected.
