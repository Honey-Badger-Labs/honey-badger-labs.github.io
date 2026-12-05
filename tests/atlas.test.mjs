// Checks the Atlas of Everything's data: every journey, stop and crossing is complete, and
// every crossing's claims quote the stops they rest on and name the sources those stops cite.
// If the journeys' repositories are checked out next to this one, it also checks that the
// gathered files still match them (run `npm run gather` if not).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gather } from "../tools/gather.mjs";

const path = (p) => fileURLToPath(new URL("../" + p, import.meta.url));
const read = (p) => readFileSync(path(p), "utf8");
const atlas = JSON.parse(read("data/atlas.json"));
const gatheredFile = JSON.parse(read("data/stops.json"));
const gathered = gatheredFile.journeys;
const evidence = JSON.parse(read("data/evidence.json")).journeys;
const held = JSON.parse(read("data/held-crossings.json")).crossings;
const html = read("index.html");
const standard = read("docs/evidence-standard.md");

const LABEL = new Map(atlas.labels.map((l) => [l.id, l]));
const TERR = new Set(atlas.territories.map((t) => t.id));
const STATUS = new Set(atlas.statuses.map((s) => s.id));
const JOURNEY = new Map(atlas.journeys.map((j) => [j.id, j]));
const stopsOf = (j) => j.stops || gathered[j.id] || [];
const stop = new Map();
for (const j of atlas.journeys) for (const s of stopsOf(j)) stop.set(`${j.id}:${s.id}`, { j, s });
const statusOf = (end) => JOURNEY.get(end.split(":")[0])?.status;

// Quotes are compared with typographic quotes, dashes and spaces made plain.
const plain = (t) => t.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/\s+/g, " ").toLowerCase();
const textOfStop = (end) => { const [j, s] = end.split(":"); return evidence[j]?.stops?.[s]?.text || []; };
const sourceOf = (ref) => { const [j, s] = ref.split(":"); return evidence[j]?.sources?.[s]; };

test("labels are documented in the evidence standard and ranked", () => {
  for (const l of atlas.labels) {
    assert.ok(l.name && l.means, `label ${l.id} incomplete`);
    assert.equal(typeof l.rank, "number", `label ${l.id} has no rank`);
    assert.ok(standard.includes("`" + l.id + "`"), `docs/evidence-standard.md does not document ${l.id}`);
  }
  for (const s of atlas.statuses) assert.ok(standard.includes("`" + s.id + "`"), `docs/evidence-standard.md does not document status ${s.id}`);
});

test("every journey is complete, placed in a territory and read by a known reader", async () => {
  const { readerNames } = await import("../tools/readers.mjs");
  assert.equal(JOURNEY.size, atlas.journeys.length, "duplicate journey id");
  for (const j of atlas.journeys) {
    for (const f of ["id", "repo", "reader", "title", "short", "territory", "url", "status"]) assert.ok(j[f], `${j.id} lacks ${f}`);
    assert.ok(TERR.has(j.territory), `${j.id} in unknown territory ${j.territory}`);
    assert.ok(STATUS.has(j.status), `${j.id} has unknown status ${j.status}`);
    assert.ok(readerNames.includes(j.reader), `${j.id} names unknown reader ${j.reader}`);
    assert.match(j.url, /^https:\/\/honey-badger-labs\.github\.io\//, `${j.id} links off the public site`);
    assert.ok(stopsOf(j).length > 0, `${j.id} has no stops (run npm run gather)`);
    for (const v of Object.values(j.labelMap || {})) assert.ok(LABEL.has(v), `${j.id} maps to unknown label ${v}`);
  }
});

test("every stop has a title, an address and a label the shared standard knows", () => {
  for (const [key, { j, s }] of stop) {
    assert.ok(s.title, `${key} has no title`);
    assert.equal(typeof s.hash, "string", `${key} has no address`);
    if (s.label !== null) assert.ok(j.labelMap?.[s.label], `${key}: ${j.id} does not map its label "${s.label}"`);
  }
});

test("a territory with nothing on the map says what it is for", () => {
  for (const t of atlas.territories) {
    const drawn = atlas.journeys.some((j) => j.territory === t.id && j.status !== "upcoming");
    if (!drawn) assert.ok(t.purpose && t.purpose.length <= 140, `${t.name} is uncharted and needs a short purpose`);
  }
});

// The provenance rules, for crossings on the map and held ones alike.
function checkCrossing(c, { onMap }) {
  const name = `${c.from} → ${c.to}`;
  assert.ok(stop.has(c.from), `${name}: no stop ${c.from}`);
  assert.ok(stop.has(c.to), `${name}: no stop ${c.to}`);
  assert.notEqual(c.from.split(":")[0], c.to.split(":")[0], `${name} stays inside one journey`);
  assert.ok(c.text && c.text.length <= 220, `${name}: text missing or over 220 characters`);
  assert.ok(Array.isArray(c.claims), `${name}: no claims`);

  if (c.label === null) { assert.equal(c.claims.length, 0, `${name}: a crossing that makes claims needs a label`); return; }
  assert.ok(LABEL.has(c.label), `${name}: unknown label ${c.label}`);
  assert.ok(c.claims.length > 0, `${name}: a labelled crossing must say which stop says each thing`);

  // Every word of the text is some claim's: nothing is added between the quotes.
  let rest = c.text;
  for (const cl of c.claims) {
    assert.ok(c.text.includes(cl.says), `${name}: "${cl.says}" is not in its text`);
    rest = rest.replace(cl.says, " ");
  }
  assert.match(rest, /^[\s,;:.—–-]*$/, `${name}: "${rest.trim()}" is in the text but no claim says where it comes from`);

  for (const cl of c.claims) {
    const at = `${name}: "${cl.says}"`;
    assert.ok(cl.stop === c.from || cl.stop === c.to, `${at} rests on ${cl.stop}, which is not one of its ends`);
    assert.ok(LABEL.has(cl.label), `${at} has unknown label ${cl.label}`);
    assert.ok(LABEL.get(c.label).rank <= LABEL.get(cl.label).rank, `${at} is ${cl.label}, weaker than the crossing's ${c.label}`);
    const { j, s } = stop.get(cl.stop);
    const own = s.label && j.labelMap?.[s.label];
    if (own && own !== cl.label) {
      assert.ok(cl.why, `${at} is labelled ${cl.label} but its stage is ${own}: say why`);
      assert.ok(LABEL.get(cl.label).rank < LABEL.get(own).rank, `${at} may weaken its stage's label, never strengthen it`);
    }
    // The quote: the stage's own words, or the words its journey records for a source it cites.
    const quotes = Array.isArray(cl.quote) ? cl.quote : [cl.quote];
    const where = [...textOfStop(cl.stop), ...cl.sources.map((r) => sourceOf(r)?.supports || "")].map(plain);
    for (const q of quotes) assert.ok(q && where.some((t) => t.includes(plain(q))), `${at}: quote "${q}" is not in ${cl.stop} or its sources`);
    for (const r of cl.sources) {
      assert.ok(sourceOf(r), `${at} cites ${r}, which no journey lists`);
      const [jid, sid] = r.split(":"), stageCites = evidence[jid].stops[cl.stop.split(":")[1]]?.sources;
      if (jid === cl.stop.split(":")[0] && sourceOf(r).scope !== "page")
        assert.ok(stageCites?.includes(sid), `${at} cites ${r}, which its stage does not cite`);
    }
    if (onMap) assert.ok(cl.sources.length > 0, `${at} has no source: hold the crossing (data/held-crossings.json) until its journey cites one`);
  }
}

test("crossings on the map quote their stops and cite sources for every claim", () => {
  const seen = new Set();
  for (const c of atlas.crossings) {
    const name = `${c.from} → ${c.to}`;
    assert.ok(!seen.has(name), `${name} twice`); seen.add(name);
    assert.ok(!c.held, `${name} is marked held but is on the map`);
    for (const end of [c.from, c.to]) assert.equal(statusOf(end), "live", `${name} touches ${end}, which is not live: hold it`);
    checkCrossing(c, { onMap: true });
  }
});

test("held crossings follow the same rules and still have a reason to wait", () => {
  const onMap = new Set(atlas.crossings.map((c) => `${c.from} → ${c.to}`));
  for (const c of held) {
    const name = `${c.from} → ${c.to}`;
    assert.ok(!onMap.has(name), `${name} is both held and on the map`);
    checkCrossing(c, { onMap: false });
    assert.ok(Array.isArray(c.held) && c.held.length, `${name} does not say why it waits`);
    const why = {
      checking: [c.from, c.to].some((e) => statusOf(e) === "checking"),
      upcoming: [c.from, c.to].some((e) => statusOf(e) === "upcoming"),
      unsourced: c.claims.some((cl) => !cl.sources.length),
    };
    for (const r of c.held) assert.ok(r in why, `${name}: unknown reason ${r}`);
    for (const [r, applies] of Object.entries(why)) assert.equal(c.held.includes(r), applies, `${name}: reason "${r}" is ${applies ? "missing" : "out of date"}`);
  }
});

test("the gathered files know every source a crossing on the map cites", () => {
  for (const c of atlas.crossings) for (const cl of c.claims) for (const r of cl.sources)
    assert.ok(gatheredFile.cited?.[r], `data/stops.json lacks ${r}: run npm run gather`);
  for (const j of atlas.journeys) if (j.reader !== "inline")
    assert.ok(["stage", "page", "none"].includes(gatheredFile.sourcing?.[j.id]), `data/stops.json does not say how ${j.id} cites sources`);
});

test("the page names no journey that is not live, and loads the map", () => {
  assert.match(html, /<script src="atlas\.js" defer><\/script>/);
  for (const j of atlas.journeys) {
    if (j.status === "live") assert.ok(html.includes(j.url), `the shelf lacks ${j.title}`);
    else assert.ok(!html.includes(j.url), `index.html links ${j.title}, which is ${j.status}`);
  }
});

const siblings = path("../");
test("the gathered files match the journeys' repositories", { skip: !existsSync(siblings + "the-unfolding") && "journey checkouts not found next to this repository" }, () => {
  const { stops, evidence: ev } = gather({ here: path(""), root: siblings, strict: true, log: () => {}, warn: () => {} });
  assert.deepEqual(stops, gatheredFile, "data/stops.json is stale: run npm run gather and commit it");
  assert.deepEqual(ev.journeys, evidence, "data/evidence.json is stale: run npm run gather and commit it");
});
