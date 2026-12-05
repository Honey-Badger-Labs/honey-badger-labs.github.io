// The Atlas of Everything: draws data/atlas.json and data/stops.json as a
// transit map. Territories are columns, journeys are lines, stages are stops,
// and crossings join stops in different journeys. No dependencies.
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var COL = 200, TOP = 196, BOTTOM = 34, H = 760, W = 1200;
  var INK = {
    unfolding: "#1A5A62", astronomy: "#14213D", quantum: "#7A3E8E", dimensions: "#E4572E",
    mandelbrot: "#B8336A", elements: "#86680A", body: "#B23A1A", philosophy: "#4F7A3A", tomorrow: "#22201E",
    religion: "#8C2B5A", engineering: "#C25A1F", technology: "#2E7D5B"
  };

  var atlas, labels = {}, stops = {}, journeys = {}, crossings = [], selected = null, sourcing = {}, cited = {};
  var map = document.getElementById("map"), panel = document.getElementById("panel");

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function chip(id) {
    if (!id) return h("span", "chip chip-route", "A way through");
    var c = h("span", "chip chip-" + id, labels[id].name);
    c.title = labels[id].means;
    return c;
  }
  function href(stop) { return stop.j.url + (stop.s.hash ? "#" + stop.s.hash : ""); }
  function live(stop) { return stop.j.status === "live"; }
  function stopLink(stop, cls) {
    var name = stop.j.title + " · " + stop.s.title;
    if (!live(stop)) {
      var span = h("span", cls, name);
      span.appendChild(h("small", "soon", " (opening soon)"));
      return span;
    }
    var a = h("a", cls, name);
    a.href = href(stop);
    return a;
  }

  Promise.all([fetch("data/atlas.json"), fetch("data/stops.json")])
    .then(function (r) { return Promise.all([r[0].json(), r[1].json()]); })
    .then(function (d) { atlas = d[0]; sourcing = d[1].sourcing || {}; cited = d[1].cited || {}; build(d[1].journeys); })
    .catch(function (e) { console.error("The Atlas could not be loaded", e); });

  function build(gathered) {
    atlas.labels.forEach(function (l) { labels[l.id] = l; });
    var cols = {};
    atlas.territories.forEach(function (t, i) { cols[t.id] = { t: t, i: i, lanes: [], next: [] }; });
    atlas.journeys.forEach(function (j) {
      journeys[j.id] = j;
      j.ink = INK[j.id] || "#14213D";
      j.list = j.stops || gathered[j.id] || [];
      // An upcoming journey is named in its territory but not drawn: no line, no stops, no links.
      if (j.status === "upcoming") cols[j.territory].next.push(j.short || j.title);
      else cols[j.territory].lanes.push(j);
    });

    map.setAttribute("viewBox", "0 0 " + W + " " + H);
    var gCols = el("g", { "class": "cols" }, map);
    var gCross = el("g", { "class": "joins" }, map);
    var gLines = el("g", { "class": "lines" }, map);

    // territories
    atlas.territories.forEach(function (t, i) {
      var x0 = i * COL, c = cols[t.id];
      if (i) el("line", { x1: x0, y1: 18, x2: x0, y2: H - 12, "class": "rule" }, gCols);
      el("text", { x: x0 + COL / 2, y: 46, "class": "terr" }, gCols).textContent = t.name;
      var q = el("text", { x: x0 + COL / 2, y: 70, "class": "question" }, gCols);
      wrap(q, t.question, 26, x0 + COL / 2, 15);
      if (!c.lanes.length) {
        el("text", { x: x0 + COL / 2, y: TOP + 40, "class": "uncharted" }, gCols).textContent = "Uncharted";
        if (t.purpose) wrap(el("text", { x: x0 + COL / 2, y: TOP + 70, "class": "purpose" }, gCols), t.purpose, 27, x0 + COL / 2, 16);
      }
      if (c.next.length) {
        var nx = el("text", { x: x0 + COL / 2, y: c.lanes.length ? H - 12 : TOP + 210, "class": "next" }, gCols);
        nx.textContent = "Next: " + c.next.join(", ");
      }
    });

    // lines and stops
    atlas.territories.forEach(function (t, i) {
      var lanes = cols[t.id].lanes, n = lanes.length;
      lanes.forEach(function (j, k) {
        var x = i * COL + COL * (k + 1) / (n + 1), m = j.list.length;
        var y0 = TOP, y1 = m > 1 ? H - BOTTOM : TOP;
        var g = el("g", { "class": "line" + (j.status === "live" ? "" : " checking") }, gLines);
        var name = el("text", { x: 0, y: 0, "class": "lane", transform: "translate(" + (x + 4) + "," + (TOP - 18) + ") rotate(-90)", fill: j.ink }, g);
        name.textContent = j.short || j.title;
        if (m > 1) el("line", { x1: x, y1: y0, x2: x, y2: y1, stroke: j.ink, "class": "track" }, g);
        j.list.forEach(function (s, idx) {
          var y = m > 1 ? y0 + (y1 - y0) * idx / (m - 1) : y0;
          var key = j.id + ":" + s.id;
          stops[key] = { key: key, j: j, s: s, x: x, y: y, joins: [] };
        });
      });
    });

    atlas.crossings.forEach(function (c) {
      var a = stops[c.from], b = stops[c.to];
      if (!a || !b) return console.warn("crossing to a missing stop", c);
      var cx = (a.x + b.x) / 2, bend = Math.abs(a.x - b.x) < 1 ? 70 : 0;
      var d = "M" + a.x + "," + a.y + " C" + (cx + bend) + "," + a.y + " " + (cx + bend) + "," + b.y + " " + b.x + "," + b.y;
      var p = el("g", { "class": "join", tabindex: 0, role: "button" }, gCross);
      el("title", {}, p).textContent = a.s.title + " — " + b.s.title;
      el("path", { d: d, "class": "vis" }, p);
      el("path", { d: d, "class": "hit" }, p);
      var x = { c: c, a: a, b: b, node: p };
      crossings.push(x); a.joins.push(x); b.joins.push(x);
      on(p, function () { pick(x, "join"); });
    });

    Object.keys(stops).forEach(function (key) {
      var st = stops[key], j = st.j, g = el("g", { "class": "stop" + (st.joins.length ? " hub" : ""), tabindex: 0, role: "button" }, gLines);
      el("title", {}, g).textContent = j.title + ": " + st.s.title;
      el("circle", { cx: st.x, cy: st.y, r: st.joins.length ? 7.5 : 4.2, stroke: j.ink, fill: st.joins.length || j.status !== "live" ? "#FAF4E6" : j.ink }, g);
      st.node = g;
      on(g, function () { pick(st, "stop"); });
    });

    list();
    legend();
    intro();
    document.getElementById("atlas").hidden = false;
  }

  function wrap(node, text, max, x, lh) {
    var words = text.split(" "), line = "", first = true;
    function flush() {
      var t = el("tspan", { x: x, dy: first ? 0 : lh }, node); t.textContent = line; first = false;
    }
    words.forEach(function (w) {
      if (line && (line + " " + w).length > max) { flush(); line = w; } else line = line ? line + " " + w : w;
    });
    if (line) flush();
  }

  function on(node, fn) {
    node.addEventListener("click", fn);
    node.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); }
    });
  }

  function clear() {
    crossings.forEach(function (x) { x.node.classList.remove("lit"); });
    Object.keys(stops).forEach(function (k) { stops[k].node.classList.remove("lit"); });
  }

  function pick(thing, kind) {
    clear();
    selected = thing;
    panel.textContent = "";
    if (kind === "stop") {
      thing.node.classList.add("lit");
      thing.joins.forEach(function (x) { x.node.classList.add("lit"); });
      var head = h("p", "panel-kicker", thing.j.title);
      head.style.color = thing.j.ink;
      panel.appendChild(head);
      var t = h("h3", null, thing.s.title);
      panel.appendChild(t);
      var meta = h("p", "panel-meta");
      if (thing.s.when) meta.appendChild(h("span", "when", thing.s.when + " "));
      var shared = thing.s.label && thing.j.labelMap && thing.j.labelMap[thing.s.label];
      if (shared) meta.appendChild(chip(shared));
      else meta.appendChild(h("span", "unlabelled", "No evidence label on this stage yet"));
      panel.appendChild(meta);
      panel.appendChild(h("p", "panel-how", HOW[sourcing[thing.j.id]] || HOW.none));
      if (live(thing)) {
        var go = h("a", "btn", "Open at this stage");
        go.href = href(thing);
        panel.appendChild(go);
      } else panel.appendChild(h("p", "pending-note", "Opening soon: its sources are being checked"));
      if (thing.joins.length) {
        panel.appendChild(h("p", "panel-sub", thing.joins.length === 1 ? "Where it meets another journey" : "Where it meets other journeys"));
        var ul = h("ul", "panel-joins");
        thing.joins.forEach(function (x) {
          var other = x.a === thing ? x.b : x.a, li = h("li");
          var b = h("button", "linkish", other.j.title + " · " + other.s.title);
          b.type = "button";
          b.addEventListener("click", function () { pick(x, "join"); });
          li.appendChild(b);
          ul.appendChild(li);
        });
        panel.appendChild(ul);
      }
    } else {
      thing.node.classList.add("lit");
      thing.a.node.classList.add("lit");
      thing.b.node.classList.add("lit");
      panel.appendChild(h("p", "panel-kicker", "Where two journeys meet"));
      var ends = h("p", "panel-ends");
      ends.appendChild(stopLink(thing.a, "end"));
      ends.appendChild(h("span", "arrow", " ⟷ "));
      ends.appendChild(stopLink(thing.b, "end"));
      panel.appendChild(ends);
      panel.appendChild(h("p", "panel-text", thing.c.text));
      var m2 = h("p", "panel-meta");
      m2.appendChild(chip(thing.c.label));
      panel.appendChild(m2);
      sources(thing.c, panel);
    }
  }

  var HOW = {
    stage: "This journey cites its sources stage by stage.",
    page: "This journey lists its sources on its page, not stage by stage.",
    none: "This journey does not cite sources yet, so nothing from it is repeated on the map."
  };

  // The sources behind a crossing: each sentence repeats a stage, and these are the sources those stages cite.
  function sources(c, parent) {
    var seen = {}, refs = [];
    (c.claims || []).forEach(function (cl) { cl.sources.forEach(function (r) { if (!seen[r]) { seen[r] = 1; refs.push(r); } }); });
    if (!refs.length) return;
    parent.appendChild(h("p", "panel-sub", "Sources"));
    var ul = h("ul", "panel-sources");
    refs.forEach(function (r) {
      var src = cited[r], li = h("li");
      if (!src) return;
      var a = h("a", null, src.title);
      a.href = src.url;
      a.rel = "noopener";
      li.appendChild(a);
      var j = journeys[r.split(":")[0]];
      li.appendChild(h("span", "via", (src.publisher ? " · " + src.publisher : "") + " · cited by " + (j ? j.title : "") + (src.scope === "page" ? " on its page" : "")));
      ul.appendChild(li);
    });
    parent.appendChild(ul);
  }

  function intro() {
    panel.textContent = "";
    panel.appendChild(h("p", "panel-kicker", "Start anywhere"));
    var drawn = atlas.journeys.filter(function (j) { return j.status !== "upcoming"; }).length;
    panel.appendChild(h("p", "panel-text", drawn + " journeys, " + Object.keys(stops).length + " stages and " + crossings.length + " places where they meet, each quoting its stages and naming their sources. Ringed dots are where one journey meets another. Faint lines are journeys whose sources are still being checked."));
    var b = h("button", "btn", "Show me one");
    b.type = "button";
    b.addEventListener("click", function () {
      pick(crossings[Math.floor(Math.random() * crossings.length)], "join");
    });
    panel.appendChild(b);
  }

  function list() {
    var ol = document.getElementById("crossings");
    crossings.forEach(function (x) {
      var li = h("li");
      var ends = h("p", "ends");
      ends.appendChild(stopLink(x.a, "end"));
      ends.appendChild(h("span", "arrow", " ⟷ "));
      ends.appendChild(stopLink(x.b, "end"));
      li.appendChild(ends);
      var p = h("p", null, x.c.text + " ");
      p.appendChild(chip(x.c.label));
      li.appendChild(p);
      sources(x.c, li);
      ol.appendChild(li);
    });
  }

  function legend() {
    var ul = document.getElementById("legend");
    atlas.labels.forEach(function (l) {
      var li = h("li");
      li.appendChild(chip(l.id));
      li.appendChild(h("span", null, " " + l.means));
      ul.appendChild(li);
    });
  }
})();
