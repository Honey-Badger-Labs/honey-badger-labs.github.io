// Checks the Atlas of Everything: every journey, stop and crossing is complete,
// labelled from the shared evidence standard, and joined to stops that exist.
// If the journeys' repositories are checked out next to this one, it also checks
// that data/stops.json still matches them (run `npm run gather` if not).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const path = (p) => fileURLToPath(new URL("../" + p, import.meta.url));
const read = (p) => readFileSync(path(p), "utf8");
const atlas = JSON.parse(read("data/atlas.json"));
const gathered = JSON.parse(read("data/stops.json")).journeys;
const html = read("index.html");
const standard = read("docs/evidence-standard.md");

const LABELS = new Set(atlas.labels.map((l) => l.id));
const TERR = new Set(atlas.territories.map((t) => t.id));
const stopsOf = (j) => j.stops || gathered[j.id] || [];
const stop = new Map();
for (const j of atlas.journeys) for (const s of stopsOf(j)) stop.set(`${j.id}:${s.id}`, { j, s });

test("the label set is the one the evidence standard documents", () => {
  for (const l of atlas.labels) {
    assert.ok(l.name && l.means, `label ${l.id} incomplete`);
    assert.ok(standard.includes("`" + l.id + "`"), `docs/evidence-standard.md does not document ${l.id}`);
  }
});

test("every journey is complete and placed in a territory", () => {
  assert.equal(new Set(atlas.journeys.map((j) => j.id)).size, atlas.journeys.length, "duplicate journey id");
  for (const j of atlas.journeys) {
    for (const f of ["id", "repo", "title", "territory", "url", "status"]) assert.ok(j[f], `${j.id} lacks ${f}`);
    assert.ok(TERR.has(j.territory), `${j.id} in unknown territory ${j.territory}`);
    assert.ok(["live", "checking"].includes(j.status), `${j.id} has unknown status ${j.status}`);
    assert.match(j.url, /^https:\/\/honey-badger-labs\.github\.io\//, `${j.id} links off the public site`);
    assert.ok(stopsOf(j).length > 0, `${j.id} has no stops (run npm run gather)`);
    for (const v of Object.values(j.labelMap)) assert.ok(LABELS.has(v), `${j.id} maps to unknown label ${v}`);
  }
});

test("every stop has a title, an address and a label the shared standard knows", () => {
  for (const [key, { j, s }] of stop) {
    assert.ok(s.title, `${key} has no title`);
    assert.equal(typeof s.hash, "string", `${key} has no address`);
    if (s.label !== null) assert.ok(j.labelMap[s.label], `${key}: ${j.id} does not map its label "${s.label}"`);
  }
});

test("every crossing joins two stops in different journeys, with a label and support", () => {
  const seen = new Set();
  for (const c of atlas.crossings) {
    const name = `${c.from} → ${c.to}`;
    assert.ok(stop.has(c.from), `${name}: no stop ${c.from}`);
    assert.ok(stop.has(c.to), `${name}: no stop ${c.to}`);
    assert.notEqual(c.from.split(":")[0], c.to.split(":")[0], `${name} stays inside one journey`);
    assert.ok(!seen.has(name), `${name} twice`); seen.add(name);
    assert.ok(c.text && c.text.length <= 220, `${name}: text missing or over 220 characters`);
    if (c.label === null) assert.equal(c.support.length, 0, `${name}: a crossing that makes claims needs a label`);
    else {
      assert.ok(LABELS.has(c.label), `${name}: unknown label ${c.label}`);
      assert.ok(c.support.length > 0, `${name}: a labelled crossing must name the stop(s) that already say it`);
    }
    for (const s of c.support) assert.ok(s === c.from || s === c.to, `${name}: support ${s} is not one of its ends`);
  }
});

const checking = new Set(atlas.journeys.filter((j) => j.status === "checking").map((j) => j.id));
const held = JSON.parse(read("data/held-crossings.json")).crossings;

test("journeys still being checked are on the map but never linked", () => {
  for (const j of atlas.journeys.filter((j) => checking.has(j.id)))
    assert.ok(!html.includes(j.url), `index.html links ${j.title}, which is still being checked`);
});

test("no crossing on the map touches a journey still being checked", () => {
  for (const c of atlas.crossings)
    for (const end of [c.from, c.to])
      assert.ok(!checking.has(end.split(":")[0]), `${c.from} → ${c.to} repeats claims from ${end}, still being checked: move it to data/held-crossings.json`);
});

test("held crossings wait only for journeys still being checked, and still join real stops", () => {
  for (const c of held) {
    const name = `${c.from} → ${c.to}`;
    assert.ok(stop.has(c.from) && stop.has(c.to), `${name}: a stop no longer exists`);
    assert.ok([c.from, c.to].some((e) => checking.has(e.split(":")[0])), `${name} no longer needs holding: move it back to data/atlas.json`);
    assert.ok(LABELS.has(c.label) && c.support.length, `${name}: label or support missing`);
  }
});

test("the page has a no-script shelf and loads the map", () => {
  assert.match(html, /<script src="atlas\.js" defer><\/script>/);
  for (const j of atlas.journeys.filter((j) => j.status === "live")) assert.ok(html.includes(j.url), `the shelf lacks ${j.title}`);
});

const siblings = path("../");
test("data/stops.json matches the journeys' repositories", { skip: !existsSync(siblings + "the-unfolding") && "journey checkouts not found next to this repository" }, () => {
  const before = read("data/stops.json");
  execFileSync(process.execPath, [path("tools/gather.mjs"), siblings], { stdio: "pipe" });
  assert.equal(read("data/stops.json"), before, "data/stops.json was stale; it has been regathered, so review and commit it");
});
