// Checks the page itself, without a browser: its links go where they should, its markup is
// accessible, and its text colours are readable on the Gazette's cream.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const path = (p) => fileURLToPath(new URL("../" + p, import.meta.url));
const read = (p) => readFileSync(path(p), "utf8");
const html = read("index.html"), css = read("styles.css"), js = read("atlas.js");
const atlas = JSON.parse(read("data/atlas.json"));
const stops = JSON.parse(read("data/stops.json"));
const links = [...html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({ href: m[1], text: m[2].replace(/<[^>]+>/g, "").trim() }));
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));

// Hosts the page may link to: the public site, the organisation's GitHub, and nothing private.
const HOSTS = ["honey-badger-labs.github.io", "github.com"];

test("every link resolves: anchors exist, local files exist, external links are public and https", () => {
  for (const { href, text } of links) {
    assert.ok(text, `a link to ${href} has no text`);
    if (href.startsWith("#")) { assert.ok(ids.has(href.slice(1)), `no element with id ${href}`); continue; }
    if (!/^[a-z]+:/.test(href)) { assert.ok(existsSync(path(href.split("#")[0])), `${href} does not exist`); continue; }
    const u = new URL(href);
    assert.equal(u.protocol, "https:", `${href} is not https`);
    assert.ok(HOSTS.includes(u.hostname), `${href} leaves the allowed hosts`);
    if (u.hostname === "github.com") assert.match(u.pathname, /^\/Honey-Badger-Labs(\/|$)/, `${href} is not one of the organisation's repositories`);
  }
});

test("nothing private or unfinished is linked", () => {
  assert.doesNotMatch(html + js + read("data/atlas.json"), /claude\.ai|chatgpt\.com|docs\.google\.com|drive\.google\.com/, "a private link is published");
  for (const j of atlas.journeys.filter((j) => j.status !== "live"))
    for (const { href } of links) assert.ok(!href.startsWith(j.url), `${j.title} is ${j.status} but linked`);
});

test("the files the page loads exist", () => {
  for (const m of html.matchAll(/(?:src|href)="([^":#]+)"/g)) assert.ok(existsSync(path(m[1])), `${m[1]} is missing`);
  for (const m of js.matchAll(/fetch\("([^"]+)"\)/g)) assert.ok(existsSync(path(m[1])), `atlas.js fetches ${m[1]}, which is missing`);
});

test("every stop's address opens its journey at a stage it has", () => {
  for (const j of atlas.journeys) for (const s of j.stops || stops.journeys[j.id] || []) {
    const url = new URL(j.url + (s.hash ? "#" + s.hash : ""));
    assert.equal(url.hostname, "honey-badger-labs.github.io");
    assert.match(s.hash, /^[a-z0-9-]*$/, `${j.id}:${s.id} has an address that needs escaping: ${s.hash}`);
  }
});

test("the page's structure is accessible", () => {
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.match(html, /<meta name="viewport"/);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, "one h1");
  assert.match(html, /<a class="skip" href="#main">/, "a skip link");
  assert.ok(ids.has("main") && /<main id="main">/.test(html), "the skip link lands on main");
  // headings never skip a level
  let last = 1;
  for (const m of html.matchAll(/<h([1-6])\b/g)) { const n = +m[1]; assert.ok(n <= last + 1, `h${n} follows h${last}`); last = n; }
  // every labelled region points at a heading that exists
  for (const m of html.matchAll(/aria-labelledby="([^"]+)"/g)) assert.ok(ids.has(m[1]), `aria-labelledby ${m[1]} has no target`);
  for (const m of html.matchAll(/<img\b[^>]*>/g)) assert.match(m[0], /\balt="/, "an image without alt text");
  assert.match(html, /<svg id="map" role="group" aria-label="[^"]+"/, "the map has a name");
  assert.match(html, /id="panel" aria-live="polite"/, "the panel announces changes");
  assert.match(html, /<details class="crossings">/, "every crossing is also listed as text");
});

test("the map is usable from the keyboard", () => {
  // stops and crossings are focusable buttons with names, answering Enter and Space
  assert.match(js, /"class": "join", tabindex: 0, role: "button"/);
  assert.match(js, /tabindex: 0, role: "button" \}, gLines\)/);
  assert.match(js, /el\("title", \{\}, p\)\.textContent/);
  assert.match(js, /e\.key === "Enter" \|\| e\.key === " "/);
  assert.match(css, /focus-visible/);
});

// WCAG 2.2 contrast
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const v = (name) => css.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`))[1];
const CREAMS = [v("cream"), v("cream-light")];

test("label chips and body text are readable on cream (4.5:1)", () => {
  for (const l of [...atlas.labels.map((l) => l.id), "route"]) {
    const m = css.match(new RegExp(`\\.chip-${l} \\{ color: (#[0-9A-Fa-f]{6})`));
    assert.ok(m, `no colour for .chip-${l}`);
    for (const bg of CREAMS) assert.ok(ratio(m[1], bg) >= 4.5, `.chip-${l} ${m[1]} on ${bg} is ${ratio(m[1], bg).toFixed(2)}:1`);
  }
  for (const name of ["navy", "charcoal", "teal", "teal-deep", "coral-ink", "brass-ink"])
    for (const bg of CREAMS) assert.ok(ratio(v(name), bg) >= 4.5, `--${name} on ${bg} is ${ratio(v(name), bg).toFixed(2)}:1`);
});

test("each journey's line name is readable on the map (4.5:1); faint journeys are exempt", () => {
  const ink = Object.fromEntries([...js.matchAll(/(\w+): "(#[0-9A-Fa-f]{6})"/g)].map((m) => [m[1], m[2]]));
  for (const j of atlas.journeys) {
    assert.ok(ink[j.id], `atlas.js has no ink for ${j.id}`);
    if (j.status === "live") assert.ok(ratio(ink[j.id], v("cream-light")) >= 4.5, `${j.id} ink ${ink[j.id]} is ${ratio(ink[j.id], v("cream-light")).toFixed(2)}:1`);
  }
});
