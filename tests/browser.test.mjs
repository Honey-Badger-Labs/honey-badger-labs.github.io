// Opens the page in a real browser, if Playwright and Chromium are installed (they are not
// dependencies; the test is skipped without them). Checks the map draws without console errors,
// works from the keyboard, names its sources, and shows Creation as uncharted with its purpose.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

let chromium = null;
try { chromium = createRequire(import.meta.url)("playwright").chromium; } catch { /* not installed */ }

const root = fileURLToPath(new URL("../", import.meta.url));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const atlas = JSON.parse(await readFile(root + "data/atlas.json", "utf8"));

test("the map in a browser", { skip: !chromium && "Playwright is not installed" }, async (t) => {
  const server = createServer(async (req, res) => {
    const file = root + (decodeURIComponent(new URL(req.url, "http://x").pathname).slice(1) || "index.html");
    try { res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" }).end(await readFile(file)); }
    catch { res.writeHead(404).end(); }
  }).listen(0);
  let browser;
  try { browser = await chromium.launch(); } catch (e) { server.close(); return t.skip("Chromium could not start: " + e.message.split("\n")[0]); }
  const page = await browser.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); // no network beyond the page itself
  try {
    await page.goto(`http://localhost:${server.address().port}/`);
    await page.waitForSelector("#atlas:not([hidden])");
    assert.deepEqual(errors.filter((e) => !/net::ERR_FAILED/.test(e)), [], "console errors");
    assert.equal(await page.locator("#map .join").count(), atlas.crossings.length, "every crossing drawn");
    assert.equal(await page.locator("#crossings > li").count(), atlas.crossings.length, "every crossing listed");

    const svgText = await page.locator("#map").textContent();
    assert.match(svgText, /Uncharted/);
    assert.ok(svgText.includes("What minds make"), "Creation states its purpose");
    assert.match(svgText, /Next: Religion/);
    assert.match(svgText, /Next: Engineering, Technology/);
    const lanes = await page.$$eval("#map .lane", (ns) => ns.map((n) => n.textContent));
    for (const j of atlas.journeys) assert.equal(lanes.includes(j.short), j.status !== "upcoming", `${j.title} (${j.status}) drawn wrongly`);

    // keyboard: focus the first stop and press Enter; the panel shows it
    await page.locator("#map .stop").first().focus();
    await page.keyboard.press("Enter");
    assert.ok((await page.locator("#panel h3").textContent()).length > 0, "Enter opens a stop");
    assert.match(await page.locator("#panel").textContent(), /cites its sources|lists its sources|does not cite sources/);

    // a crossing names its sources, with links
    await page.locator("#map .join").first().focus();
    await page.keyboard.press(" ");
    assert.match(await page.locator("#panel").textContent(), /Sources/);
    assert.ok(await page.locator("#panel .panel-sources a").count() > 0, "sources are linked");
  } finally {
    await browser.close();
    server.close();
  }
});
