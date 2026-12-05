// Readers turn a journey's own repository into stops and evidence for the Atlas.
// Each reader returns { stops, sources }:
//   stops:   [{ id, title, label, hash, when, text, sources }]
//            text    = every sentence the stage shows, so a crossing can quote it
//            sources = ids of the sources this stage cites itself ([] if the journey only cites at page level)
//   sources: { id: { title, publisher, url, supports } } that the journey cites, at stage or page level
// A journey picks its reader in data/atlas.json ("reader"), so a new journey built on an
// existing engine needs no code here: only a new entry there.
import { readFileSync } from "node:fs";
import { join } from "node:path";

// The literal (array or object) that starts at, or just before, `marker` in a page's script.
// Unknown names inside it (a drawing's constants, say) read as undefined: only text fields matter here.
export function literalAt(src, marker, { before = false } = {}) {
  const i = src.indexOf(marker);
  if (i < 0) throw new Error(`marker not found: ${marker}`);
  let j = i;
  if (before) { while (j > 0 && src[j] !== "[") j--; }
  else { while (j < src.length && src[j] !== "[" && src[j] !== "{") j++; }
  const open = src[j], close = open === "[" ? "]" : "}";
  let depth = 0, k = j, quote = null;
  for (; k < src.length; k++) {
    const c = src[k];
    if (quote) { if (c === "\\") k++; else if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'" || c === "`") quote = c;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) break;
  }
  if (depth !== 0) throw new Error(`unbalanced literal at: ${marker}`);
  const scope = new Proxy({}, { has: () => true, get: (t, name) => name === Symbol.unscopables ? undefined : globalThis[name] });
  return Function("scope", "with (scope) { return (" + src.slice(j, k + 1) + "); }")(scope);
}

// Every human sentence in a stage record, at any depth: strings with a space or a digit in them
// (so "1206" counts and an id like "jazari" or a colour like "#C25A1F" does not).
export function textOf(value, depth = 0) {
  if (typeof value === "string") { const t = value.trim(); return /\s/.test(t) || /^[^#]*\d/.test(t) ? [t] : []; }
  if (depth > 3 || value === null || typeof value !== "object") return [];
  return Object.values(value).flatMap((v) => textOf(v, depth + 1));
}

const strip = (html) => html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-");

// Page-level sources: the links and plain citations in one element of the page. Their ids are
// stable and readable: a link is named after its site (science, sdss, iupac), a citation after its
// first author and year (sender-2016). `note` keeps the page's own words about what they cover.
function hostId(url) {
  const parts = new URL(url).hostname.split(".").filter((p) => !["www", "blog"].includes(p));
  return parts[0];
}
export function pageSources(html, containerMarker) {
  const i = html.indexOf(containerMarker);
  if (i < 0) throw new Error(`source list not found: ${containerMarker}`);
  const close = containerMarker.startsWith("<div") ? "</div>" : "</p>";
  const block = html.slice(i, html.indexOf(close, i) + close.length);
  const note = strip(block);
  const out = {};
  const add = (id, rec) => { let k = id, n = 2; while (out[k]) k = `${id}-${n++}`; out[k] = { publisher: "", supports: "", scope: "page", note, ...rec }; };
  for (const m of block.matchAll(/<a href="(https:[^"]+)">([^<]+)<\/a>/g)) add(hostId(m[1]), { title: strip(m[2]), publisher: new URL(m[1]).hostname.replace(/^www\./, ""), url: m[1] });
  for (const m of block.matchAll(/<p>([^<]+)<\/p>/g)) {
    const text = strip(m[1]), who = /^([A-Z][\p{L}-]+)/u.exec(text), year = /(\d{4})\s*$/.exec(text);
    if (who && year) add(`${slug(who[1])}-${year[1]}`, { title: text, url: "" });
  }
  return out;
}

const READERS = {
  // data/<file> holds { <list>: [{ id, tick?, title, label, note, sources, ... }] } and data/sources.json
  "atlas-json"(ctx, j) {
    const o = j.options || {};
    const list = ctx.json(o.file)[o.list];
    const src = ctx.json("data/sources.json").sources;
    return {
      stops: list.map((s) => ({
        id: s.id, title: s.title, label: s.label ?? null,
        hash: o.hash === "tick" ? s.tick.toLowerCase() : s.id,
        when: s.era || null, text: textOf(s), sources: s.sources || [],
      })),
      sources: Object.fromEntries(src.map((x) => [x.id, { title: x.title, publisher: x.publisher || "", url: x.url || "", supports: x.supports || "" }])),
    };
  },
  // Psychedelic Mandelbrot: data/sets.json, one stop per set
  "sets"(ctx) {
    const sets = ctx.json("data/sets.json").sets;
    let src = {};
    try { src = Object.fromEntries(ctx.json("data/sources.json").sources.map((x) => [x.id, { title: x.title, publisher: x.publisher || "", url: x.url || "", supports: x.supports || "" }])); } catch { /* optional */ }
    const cites = (s) => [...new Set([...(s.sources || []), ...(s.stages || []).flatMap((t) => t.sources || [])])];
    return { stops: sets.map((s) => ({ id: s.id, title: s.title || s.name, label: "math", hash: s.id, when: null, text: textOf(s), sources: cites(s) })), sources: src };
  },
  // The "Through the Ages" engine: a stage array S of { id, y, t, chip, note, ... } in index.html
  "ages"(ctx, j) {
    const S = literalAt(ctx.read("index.html"), `{id:"${j.options.first}"`, { before: true });
    return { stops: S.map((s) => ({ id: s.id, title: s.t, label: s.chip ?? null, hash: s.id, when: s.y || null, text: textOf(s), sources: [] })), sources: {} };
  },
  // Philosophy Through the Ages: eras (ERA), with the figures (RAW) whose year falls in each
  "philosophy"(ctx) {
    const html = ctx.read("index.html");
    const B = literalAt(html, "const B="), ERA = literalAt(html, "const ERA="), RAW = literalAt(html, "const RAW=");
    return {
      stops: ERA.map((e, i) => ({
        id: e.id, title: e.n, label: null, hash: e.id, when: e.y || null, sources: [],
        text: [...textOf(e), ...RAW.filter((f) => f[3] >= B[i] && f[3] < B[i + 1]).map((f) => `${f[1]} (${f[4]}): ${f[8]}`)],
      })),
      sources: {},
    };
  },
  // Human Body: organ records in D, page-level sources in the ledger
  "organs"(ctx) {
    const html = ctx.read("index.html");
    const D = literalAt(html, "const D="), seen = new Set(), stops = [];
    for (const o of D) {
      if (seen.has(o.id)) continue;
      seen.add(o.id);
      stops.push({ id: o.id, title: o.name, label: null, hash: o.id, when: null, text: textOf(o), sources: [] });
    }
    return { stops, sources: pageSources(html, '<div class="srcs">') };
  },
  // The Elements: chosen elements from RAW, with their fact (FACT) and cosmic origin (ORG)
  "elements"(ctx, j) {
    const html = ctx.read("index.html");
    const start = html.indexOf("const RAW=`") + 11, rows = html.slice(start, html.indexOf("`", start)).trim().split("\n").map((l) => l.split("|"));
    const ORG = literalAt(html, "const ORG="), FACT = literalAt(html, "const FACT=");
    return {
      stops: j.options.pick.map((sym) => {
        const z = rows.findIndex((f) => f[0] === sym) + 1;
        if (!z) throw new Error(`no element ${sym}`);
        const r = rows[z - 1], org = r[11].split("").map((k) => ORG[k]).filter(Boolean);
        return {
          id: sym.toLowerCase(), title: r[1], label: null, hash: sym.toLowerCase(), when: null, sources: [],
          text: [
            ...(FACT[z] ? [`${FACT[z][0]}. ${FACT[z][1]}`] : []),
            ...org.flatMap((o) => [o.n, o.t]),
          ],
        };
      }),
      sources: pageSources(html, '<p class="src"'),
    };
  },
  // Stops written in data/atlas.json itself (Journey Through Tomorrow)
  "inline"(ctx, j) {
    return { stops: j.stops.map((s) => ({ text: [], sources: [], when: null, ...s })), sources: {} };
  },
};

export const readerNames = Object.keys(READERS);

export function readJourney(root, j) {
  const reader = READERS[j.reader];
  if (!reader) throw new Error(`${j.id}: unknown reader "${j.reader}" (known: ${readerNames.join(", ")})`);
  const base = join(root, j.repo);
  const ctx = {
    read: (f) => readFileSync(join(base, f), "utf8"),
    json: (f) => JSON.parse(readFileSync(join(base, f), "utf8")),
  };
  const out = reader(ctx, j);
  validate(j, out);
  return out;
}

// What every reader must give back, whatever its journey looks like.
export function validate(j, { stops, sources }) {
  if (!Array.isArray(stops) || !stops.length) throw new Error(`${j.id}: no stops`);
  const ids = new Set();
  for (const s of stops) {
    if (!s.id || typeof s.id !== "string") throw new Error(`${j.id}: a stop has no id`);
    if (ids.has(s.id)) throw new Error(`${j.id}: duplicate stop id "${s.id}"`);
    ids.add(s.id);
    if (!s.title) throw new Error(`${j.id}:${s.id} has no title`);
    if (typeof s.hash !== "string") throw new Error(`${j.id}:${s.id} has no address`);
    if (!Array.isArray(s.text) || !Array.isArray(s.sources)) throw new Error(`${j.id}:${s.id} has no text or source list`);
    for (const id of s.sources) if (!sources[id]) throw new Error(`${j.id}:${s.id} cites unknown source "${id}"`);
  }
}
