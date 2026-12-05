// Checks tools/gather.mjs and tools/readers.mjs on small made-up journeys (tests/fixtures):
// each reader, what it refuses, and what happens when a journey's checkout is missing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gather } from "../tools/gather.mjs";
import { readJourney, literalAt, textOf, pageSources } from "../tools/readers.mjs";

const fx = fileURLToPath(new URL("fixtures/", import.meta.url));
const quiet = { log: () => {}, warn: () => {} };
const atlas = JSON.parse(readFileSync(join(fx, "site/data/atlas.json"), "utf8"));
const journey = (id) => atlas.journeys.find((j) => j.id === id);

test("the JSON reader keeps each stage's words and the sources it cites", () => {
  const { stops, sources } = readJourney(join(fx, "repos"), journey("stars"));
  assert.deepEqual(stops.map((s) => s.id), ["sun", "moon"]);
  assert.ok(stops[0].text.includes("The Sun is a star, one of billions."));
  assert.deepEqual(stops[0].sources, ["book"]);
  assert.equal(sources.book.url, "https://example.org/book");
});

test("the Through the Ages reader tolerates the page's own constants", () => {
  const { stops } = readJourney(join(fx, "repos"), journey("ages"));
  assert.deepEqual(stops.map((s) => [s.id, s.label, s.when]), [["first", "seen", "1000 BCE"], ["second", "seen", "1500"]]);
});

test("a reader refuses duplicate ids, unknown readers and missing markers", () => {
  assert.throws(() => readJourney(join(fx, "repos"), { ...journey("ages"), id: "broken", repo: "broken" }), /duplicate stop id "first"/);
  assert.throws(() => readJourney(join(fx, "repos"), { ...journey("ages"), reader: "nope" }), /unknown reader "nope"/);
  assert.throws(() => readJourney(join(fx, "repos"), { ...journey("ages"), options: { first: "absent" } }), /marker not found/);
});

test("a stop may only cite a source its journey lists", () => {
  const root = mkdtempSync(join(tmpdir(), "atlas-")); cpSync(join(fx, "repos"), root, { recursive: true });
  writeFileSync(join(root, "stars/data/sources.json"), JSON.stringify({ sources: [] }));
  assert.throws(() => readJourney(root, journey("stars")), /cites unknown source "book"/);
});

test("text and literal helpers", () => {
  assert.deepEqual(textOf({ id: "jazari", y: "1206", ink: "#C25A1F", note: "Fifty machines." }), ["1206", "Fifty machines."]);
  assert.deepEqual(literalAt("const X={a:'}',b:[1,2]};", "const X="), { a: "}", b: [1, 2] });
  const page = pageSources('<div class="srcs"><p><a href="https://www.who.int/x">WHO, blood</a></p><p>Sender R. et al., Cells, PLoS Biology, 2016</p></div>', '<div class="srcs">');
  assert.deepEqual(Object.keys(page), ["who", "sender-2016"]);
  assert.equal(page.who.scope, "page");
});

test("gather reads every journey, records commits and the sources crossings cite", () => {
  const { stops, evidence } = gather({ here: join(fx, "site"), root: join(fx, "repos"), ...quiet });
  assert.deepEqual(Object.keys(stops.journeys), ["stars", "ages"]);
  assert.equal(stops.sourcing.stars, "stage");
  assert.equal(stops.sourcing.ages, "none");
  assert.equal(stops.cited["stars:book"].title, "A book about stars");
  assert.ok(evidence.journeys.stars.commit);
  assert.deepEqual(evidence.journeys.stars.stops.sun.sources, ["book"]);
});

test("a missing checkout keeps what was gathered before, and fails in strict mode", () => {
  const site = mkdtempSync(join(tmpdir(), "atlas-site-")), root = mkdtempSync(join(tmpdir(), "atlas-repos-"));
  cpSync(join(fx, "site"), site, { recursive: true });
  cpSync(join(fx, "repos/stars"), join(root, "stars"), { recursive: true });
  // first run: both present
  cpSync(join(fx, "repos/ages"), join(root, "ages"), { recursive: true });
  const first = gather({ here: site, root, ...quiet });
  writeFileSync(join(site, "data/stops.json"), JSON.stringify(first.stops));
  writeFileSync(join(site, "data/evidence.json"), JSON.stringify(first.evidence));
  // second run: ages has gone
  const gone = mkdtempSync(join(tmpdir(), "atlas-repos-")); cpSync(join(root, "stars"), join(gone, "stars"), { recursive: true });
  const warnings = [];
  const second = gather({ here: site, root: gone, log: () => {}, warn: (m) => warnings.push(m) });
  assert.deepEqual(second.stops.journeys.ages, first.stops.journeys.ages);
  assert.equal(second.evidence.journeys.ages.stale, true);
  assert.match(warnings[0], /ages: no checkout/);
  assert.throws(() => gather({ here: site, root: gone, strict: true, ...quiet }), /ages: no checkout/);
  // and with nothing gathered before, a missing checkout is always an error
  assert.throws(() => gather({ here: join(fx, "site"), root: gone, ...quiet }), /nothing gathered before/);
});

test("gather refuses a crossing that cites a source no journey lists", () => {
  const site = mkdtempSync(join(tmpdir(), "atlas-site-")); cpSync(join(fx, "site"), site, { recursive: true });
  const a = JSON.parse(readFileSync(join(site, "data/atlas.json"), "utf8"));
  a.crossings[0].claims[0].sources = ["stars:nowhere"];
  writeFileSync(join(site, "data/atlas.json"), JSON.stringify(a));
  assert.throws(() => gather({ here: site, root: join(fx, "repos"), ...quiet }), /cites unknown source stars:nowhere/);
});
