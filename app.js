/* Brain, Body, Hands: interactive model. Plain JS, no dependencies. */
(function () {
  "use strict";

  var M = window.BBH;
  var SVGNS = "http://www.w3.org/2000/svg";
  var reduceMotionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function reducedMotion() { return !!(reduceMotionQuery && reduceMotionQuery.matches); }

  var DEFAULTS = { brain: "claude", body: "octopus", colony: "mycelium" };

  var state = {
    brain: DEFAULTS.brain,
    body: DEFAULTS.body,
    tools: [],          // held tool ids, in order of placement
    selectedTool: null, // tool picked for click-to-place
    colony: DEFAULTS.colony,
    broken: false,
    info: null          // appendage id shown in the info panel
  };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function el(name, attrs, parent) {
    var node = document.createElementNS(SVGNS, name);
    if (attrs) for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function announce(msg) {
    var live = $("#announcer");
    live.textContent = "";
    // Next frame so screen readers pick up repeated messages.
    window.setTimeout(function () { live.textContent = msg; }, 30);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ------------------------------------------------------------------ */
  /* Deep links                                                          */
  /* ------------------------------------------------------------------ */

  function readParams() {
    var out = {};
    var add = function (str) {
      if (!str) return;
      str.replace(/^[?#]/, "").split("&").forEach(function (pair) {
        if (!pair) return;
        var i = pair.indexOf("=");
        var k = decodeURIComponent(i < 0 ? pair : pair.slice(0, i)).toLowerCase();
        var v = i < 0 ? "1" : decodeURIComponent(pair.slice(i + 1).replace(/\+/g, " "));
        out[k] = v;
      });
    };
    add(window.location.search);
    add(window.location.hash); // hash wins over query
    return out;
  }

  function applyParams(p) {
    if (p.brain && M.findBrain(p.brain.toLowerCase())) state.brain = p.brain.toLowerCase();
    if (p.body && M.BODIES[p.body.toLowerCase()]) state.body = p.body.toLowerCase();
    var toolStr = p.tools || p.tool || p.hold;
    if (toolStr !== undefined) {
      var seen = {};
      state.tools = toolStr.split(",").map(function (t) { return t.trim().toLowerCase(); })
        .filter(function (t) { if (!M.findTool(t) || seen[t]) return false; seen[t] = true; return true; });
    }
    if (p.colony) {
      var c = p.colony.toLowerCase();
      if (c === "router" || c === "hierarchy" || c === "org") state.colony = "router";
      else state.colony = "mycelium";
    }
    if (p["break"] !== undefined || p.broken !== undefined) {
      var b = (p["break"] !== undefined ? p["break"] : p.broken).toLowerCase();
      state.broken = !(b === "0" || b === "false" || b === "no" || b === "");
    }
    if (p.info && M.findAppendage(state.body, p.info.toLowerCase())) state.info = p.info.toLowerCase();
    else state.info = null;
    if (p.select && M.findTool(p.select.toLowerCase())) state.selectedTool = p.select.toLowerCase();
  }

  var writingHash = false;
  function writeHash() {
    var parts = [];
    if (state.brain !== DEFAULTS.brain) parts.push("brain=" + state.brain);
    if (state.body !== DEFAULTS.body) parts.push("body=" + state.body);
    if (state.tools.length) parts.push("tools=" + state.tools.join(","));
    if (state.colony !== DEFAULTS.colony) parts.push("colony=" + state.colony);
    if (state.broken) parts.push("break=1");
    var hash = parts.length ? "#" + parts.join("&") : "";
    if (hash === window.location.hash || (!hash && !window.location.hash)) return;
    try {
      writingHash = true;
      var base = window.location.href.split("#")[0];
      window.history.replaceState(null, "", hash || base);
    } catch (e) {
      /* Some file:// contexts refuse; deep links still work on load. */
    } finally {
      writingHash = false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Body geometry                                                       */
  /* ------------------------------------------------------------------ */

  // Octopus: 4 fingers on the left, 4 pincers on the right.
  var OCTO_ORDER = ["files", "code", "api", "memory", "shell", "browser", "desktop", "phone"];
  function octoGeometry() {
    var g = {};
    OCTO_ORDER.forEach(function (id, i) {
      var off = i - 3.5;
      var bx = 300 + off * 25;
      var by = 222;
      var tx = 300 + off * 70;
      var ty = 382 + (i % 2 ? 16 : 0);
      g[id] = { base: { x: bx, y: by }, tip: { x: tx, y: ty }, wave: (i % 2 ? 1 : -1) * 26 };
    });
    return g;
  }
  var GEOM = {
    octopus: octoGeometry(),
    crab: {
      "claw-left": { tip: { x: 92, y: 92 } },
      "claw-right": { tip: { x: 508, y: 92 } },
      legs: { tip: { x: 300, y: 400 } }
    },
    fish: {
      dorsal: { tip: { x: 300, y: 130 } },
      pectoral: { tip: { x: 300, y: 300 } },
      tail: { tip: { x: 520, y: 250 } }
    }
  };

  function brainColor() { return M.findBrain(state.brain).color; }

  function drawBrain(parent, cx, cy, scale) {
    var b = M.findBrain(state.brain);
    var g = el("g", { "class": "brain-mount", transform: "translate(" + cx + " " + cy + ") scale(" + (scale || 1) + ")" }, parent);
    el("ellipse", { cx: 0, cy: 0, rx: 62, ry: 40, fill: b.color, opacity: 0.35 }, g);
    el("ellipse", { cx: 0, cy: 0, rx: 54, ry: 34, fill: "url(#g-brain)", stroke: b.color, "stroke-width": 4 }, g);
    // Little cortex folds
    ["M-40 -12 q8 -12 18 -4 q8 -12 20 -2", "M6 -16 q10 -10 20 0 q8 -6 14 6", "M-42 14 q10 8 20 0", "M22 16 q10 6 18 -4"].forEach(function (d) {
      el("path", { d: d, "class": "brain-fold" }, g);
    });
    var t = el("text", { x: 0, y: 7, "class": "brain-label" }, g);
    t.textContent = b.name;
    var s = el("text", { x: 0, y: 22, "class": "brain-sub" }, g);
    s.textContent = "BRAIN";
    return g;
  }

  function makeApp(parent, bodyId, a) {
    var g = el("g", {
      "class": "app",
      tabindex: "0",
      role: "button",
      "data-app": a.id,
      "aria-label": a.label + " (" + a.kind + "): " + a.grasps
    }, parent);
    return g;
  }

  function addSuckers(path, parent, count) {
    try {
      var len = path.getTotalLength();
      for (var i = 1; i <= count; i++) {
        var p = path.getPointAtLength(len * (0.18 + i * 0.12));
        el("circle", { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: Math.max(1.6, 3.6 - i * 0.35), "class": "sucker" }, parent);
      }
    } catch (e) { /* geometry not ready; suckers are decorative */ }
  }

  function drawOctopus(layer) {
    var body = M.BODIES.octopus;
    var geom = GEOM.octopus;
    var sway = el("g", { "class": reducedMotion() ? "" : "sway" }, layer);
    var tentLayer = el("g", null, sway);
    body.appendages.forEach(function (a) {
      var gm = geom[a.id];
      var bx = gm.base.x, by = gm.base.y, tx = gm.tip.x, ty = gm.tip.y, w = gm.wave;
      var d = "M" + bx + " " + by +
        " C" + (bx + (tx - bx) * 0.15 + w) + " " + (by + 70) +
        " " + (tx - (tx - bx) * 0.05 - w) + " " + (ty - 100) +
        " " + tx + " " + (ty - 14);
      var g = makeApp(tentLayer, "octopus", a);
      el("path", { d: d, "class": "hit" }, g);
      el("path", { d: d, "class": "tent", stroke: "url(#g-octo)", "stroke-width": 17 }, g);
      el("path", { d: d, "class": "tent", stroke: "#9a55d0", "stroke-width": 13 }, g);
      var inner = el("path", { d: d, "class": "tent-inner", "stroke-width": 4 }, g);
      addSuckers(inner, g, 5);
      if (a.kind === "finger") {
        var f = el("g", { "class": "tip-finger", transform: "translate(" + tx + " " + (ty - 14) + ")" }, g);
        el("path", { d: "M0 0 L-10 15 M0 0 L0 18 M0 0 L10 15" }, f);
        el("circle", { cx: 0, cy: 0, r: 5, fill: "#4fd1c5", stroke: "none" }, f);
      } else {
        var c = el("g", { "class": "tip-pincer", transform: "translate(" + tx + " " + (ty - 14) + ")" }, g);
        el("path", { d: "M0 -4 C-16 0 -18 16 -8 24 C-10 14 -6 8 -1 6 Z" }, c);
        el("path", { d: "M0 -4 C16 0 18 16 8 24 C10 14 6 8 1 6 Z" }, c);
      }
      el("circle", { cx: tx, cy: ty, r: 26, "class": "focus-ring" }, g);
      var lbl = el("text", { x: tx, y: ty + 30, "class": "tip-label" }, g);
      lbl.textContent = shortLabel(a);
    });
    // Mantle (head) on top of tentacle roots
    var head = el("g", null, sway);
    el("path", {
      d: "M180 200 C170 90 230 30 300 30 C370 30 430 90 420 200 C410 238 190 238 180 200 Z",
      fill: "url(#g-octo)", stroke: "#5c2a8f", "stroke-width": 3
    }, head);
    el("path", { d: "M215 80 q30 -30 70 -36", fill: "none", stroke: "rgba(255,255,255,0.35)", "stroke-width": 6, "stroke-linecap": "round" }, head);
    drawBrain(head, 300, 112, 1);
    eye(head, 252, 186); eye(head, 348, 186);
    el("path", { d: "M286 210 q14 10 28 0", fill: "none", stroke: "#3d1a60", "stroke-width": 3, "stroke-linecap": "round" }, head);
  }

  function shortLabel(a) {
    var map = { "Phone & voice": "Phone", "Desktop GUI": "Desktop", "File system": "Files", "Code editor": "Code", "Memory store": "Memory" };
    return map[a.label] || a.label;
  }

  function eye(parent, x, y) {
    el("ellipse", { cx: x, cy: y, rx: 14, ry: 12, "class": "eye-white" }, parent);
    el("ellipse", { cx: x + 2, cy: y + 1, rx: 6, ry: 8, "class": "eye-pupil" }, parent);
    el("circle", { cx: x + 4, cy: y - 3, r: 2, fill: "#fff" }, parent);
  }

  function drawCrab(layer) {
    var body = M.BODIES.crab;
    var wrap = el("g", { "class": reducedMotion() ? "" : "bob" }, layer);
    var legs = body.appendages[2], left = body.appendages[0], right = body.appendages[1];

    // Walking legs (one focusable group)
    var lg = makeApp(wrap, "crab", legs);
    var legPaths = [
      "M200 290 L150 330 L130 400", "M215 305 L180 350 L172 415", "M235 315 L215 365 L215 425",
      "M400 290 L450 330 L470 400", "M385 305 L420 350 L428 415", "M365 315 L385 365 L385 425"
    ];
    legPaths.forEach(function (d) {
      el("path", { d: d, "class": "hit" }, lg);
      el("path", { d: d, "class": "tent", stroke: "#b8462a", "stroke-width": 9, "stroke-linejoin": "round" }, lg);
    });
    el("rect", { x: 120, y: 380, width: 360, height: 60, rx: 20, "class": "focus-ring" }, lg);
    var ll = el("text", { x: 300, y: 450, "class": "tip-label" }, lg);
    ll.textContent = "Walking legs";

    // Arms + big claws
    drawClaw(wrap, left, -1);
    drawClaw(wrap, right, 1);

    // Eye stalks
    el("path", { d: "M268 205 L258 150 M332 205 L342 150", stroke: "#b8462a", "stroke-width": 7, "stroke-linecap": "round" }, wrap);
    eye(wrap, 256, 142); eye(wrap, 344, 142);

    // Armored shell with plates
    el("path", {
      d: "M150 262 C150 190 230 178 300 178 C370 178 450 190 450 262 C450 318 380 336 300 336 C220 336 150 318 150 262 Z",
      fill: "url(#g-crab)", stroke: "#6e2412", "stroke-width": 4
    }, wrap);
    ["M175 230 Q300 200 425 230", "M165 290 Q300 315 435 290", "M235 190 Q220 262 240 330", "M365 190 Q380 262 360 330"].forEach(function (d) {
      el("path", { d: d, fill: "none", stroke: "rgba(70,18,8,0.55)", "stroke-width": 3 }, wrap);
    });
    [[200, 260], [400, 260], [300, 315]].forEach(function (p) {
      el("circle", { cx: p[0], cy: p[1], r: 5, fill: "rgba(255,220,200,0.45)" }, wrap);
    });
    drawBrain(wrap, 300, 258, 0.9);
  }

  function drawClaw(parent, a, side) {
    var g = makeApp(parent, "crab", a);
    var sx = 300 + side * 140, sy = 262;
    var ex = 300 + side * 215, ey = 205;
    var tip = GEOM.crab[a.id].tip;
    var cx = tip.x, cy = tip.y + 58;
    var arm = "M" + sx + " " + sy + " Q" + (sx + side * 40) + " " + (sy - 10) + " " + ex + " " + ey + " L" + cx + " " + cy;
    el("path", { d: arm, "class": "hit" }, g);
    el("path", { d: arm, "class": "tent", stroke: "#c0482a", "stroke-width": 20, "stroke-linejoin": "round" }, g);
    el("path", { d: arm, "class": "tent-inner", "stroke-width": 5 }, g);
    // Big claw: palm + fixed finger + movable finger
    var cg = el("g", { transform: "translate(" + cx + " " + cy + ") scale(" + side + " 1)" }, g);
    el("path", { d: "M-34 6 C-44 -30 -14 -56 6 -52 C22 -48 30 -30 26 -14 L4 -20 C-4 -34 -20 -20 -12 -2 Z", "class": "shape", fill: "url(#g-crab)", stroke: "#6e2412", "stroke-width": 3 }, cg);
    el("path", { d: "M-12 -2 C-18 -24 -2 -40 14 -30 C2 -24 0 -12 2 -4 Z", "class": "shape", fill: "#d9573a", stroke: "#6e2412", "stroke-width": 3 }, cg);
    el("path", { d: "M-34 6 C-30 26 0 30 18 10", fill: "none", stroke: "#6e2412", "stroke-width": 3 }, cg);
    el("circle", { cx: cx, cy: cy - 22, r: 48, "class": "focus-ring" }, g);
    var lbl = el("text", { x: cx + side * -6, y: cy + 44, "class": "tip-label" }, g);
    lbl.textContent = a.label;
  }

  function drawFish(layer) {
    var body = M.BODIES.fish;
    var wrap = el("g", { "class": reducedMotion() ? "" : "bob" }, layer);
    var byId = {};
    body.appendages.forEach(function (a) { byId[a.id] = a; });

    // Tail fin
    var tg = makeApp(wrap, "fish", byId.tail);
    var tail = "M440 250 C470 220 520 170 560 160 C540 210 540 290 560 340 C520 330 470 280 440 250 Z";
    el("path", { d: tail, "class": "shape", fill: "url(#g-fish)", stroke: "#1b4d78", "stroke-width": 3 }, tg);
    ["M455 250 L545 185", "M455 250 L540 250", "M455 250 L545 315"].forEach(function (d) {
      el("path", { d: d, stroke: "rgba(255,255,255,0.25)", "stroke-width": 2 }, tg);
    });
    el("circle", { cx: 510, cy: 250, r: 70, "class": "focus-ring" }, tg);
    var tl = el("text", { x: 515, y: 375, "class": "tip-label" }, tg);
    tl.textContent = "Tail fin";

    // Dorsal fin
    var dg = makeApp(wrap, "fish", byId.dorsal);
    var dorsal = "M220 170 C250 110 330 90 390 120 C360 130 340 150 330 175 Z";
    el("path", { d: dorsal, "class": "shape", fill: "#3a8cc6", stroke: "#1b4d78", "stroke-width": 3 }, dg);
    el("circle", { cx: 300, cy: 140, r: 55, "class": "focus-ring" }, dg);
    var dl = el("text", { x: 310, y: 96, "class": "tip-label" }, dg);
    dl.textContent = "Dorsal fin";

    // Body
    el("path", {
      d: "M110 250 C110 180 200 155 290 155 C380 155 450 200 455 250 C450 300 380 345 290 345 C200 345 110 320 110 250 Z",
      fill: "url(#g-fish)", stroke: "#1b4d78", "stroke-width": 4
    }, wrap);
    // Scales
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 4; c++) {
        el("path", { d: "M" + (330 + c * 26) + " " + (205 + r * 34) + " q12 14 0 28", fill: "none", stroke: "rgba(255,255,255,0.18)", "stroke-width": 2 }, wrap);
      }
    }
    el("path", { d: "M175 190 q-12 60 0 120", fill: "none", stroke: "#1b4d78", "stroke-width": 3 }, wrap);
    eye(wrap, 150, 228);
    el("path", { d: "M112 262 q10 6 20 2", fill: "none", stroke: "#123a5c", "stroke-width": 3, "stroke-linecap": "round" }, wrap);
    // Speech bubbles: it can only talk
    var bubbles = el("g", { opacity: 0.8 }, wrap);
    el("circle", { cx: 88, cy: 228, r: 6, fill: "none", stroke: "#bfe6ff", "stroke-width": 2 }, bubbles);
    el("circle", { cx: 70, cy: 200, r: 9, fill: "none", stroke: "#bfe6ff", "stroke-width": 2 }, bubbles);
    el("circle", { cx: 56, cy: 164, r: 13, fill: "none", stroke: "#bfe6ff", "stroke-width": 2 }, bubbles);
    drawBrain(wrap, 275, 238, 0.9);

    // Pectoral fin, on top of the body
    var pg = makeApp(wrap, "fish", byId.pectoral);
    var pect = "M230 285 C250 300 290 320 320 318 C300 300 270 288 240 278 Z";
    el("path", { d: pect, "class": "shape", fill: "#5fb3e8", stroke: "#1b4d78", "stroke-width": 3 }, pg);
    el("circle", { cx: 275, cy: 300, r: 40, "class": "focus-ring" }, pg);
    var pl = el("text", { x: 280, y: 372, "class": "tip-label" }, pg);
    pl.textContent = "Pectoral fin";
  }

  /* ------------------------------------------------------------------ */
  /* Held tools on the stage                                            */
  /* ------------------------------------------------------------------ */

  function chip(parent, tool, grip, x, y, isNew) {
    var g = el("g", { "class": "tool-chip " + grip + (isNew && !reducedMotion() ? " enter" : ""), "aria-hidden": "true" }, parent);
    el("rect", { x: x - 27, y: y - 13, width: 54, height: 26, rx: 7 }, g);
    var t = el("text", { x: x, y: y + 5 }, g);
    t.textContent = tool.short;
    if (grip === "none") {
      el("path", { d: "M" + (x + 20) + " " + (y - 20) + " l10 10 m0 -10 l-10 10", "class": "x" }, g);
    }
    return g;
  }

  var lastPlaced = null;

  function renderTools() {
    var layer = $("#tool-layer");
    while (layer.firstChild) layer.removeChild(layer.firstChild);
    $$("#body-layer .app").forEach(function (a) {
      a.classList.remove("gripping", "grip-firm", "grip-fumble");
    });
    var perTip = {};
    var dropped = [];
    state.tools.forEach(function (id) {
      var tool = M.findTool(id);
      var r = M.evaluateGrip(state.body, id);
      if (r.grip === "none") { dropped.push(tool); return; }
      r.by.forEach(function (appId, idx) {
        var appEl = $('#body-layer .app[data-app="' + appId + '"]');
        if (appEl) {
          appEl.classList.add("gripping");
          if (!appEl.classList.contains("grip-fumble")) appEl.classList.add("grip-" + r.grip);
        }
        var gm = GEOM[state.body][appId];
        if (!gm) return;
        var key = appId;
        perTip[key] = perTip[key] || 0;
        var n = perTip[key]++;
        var x, y;
        if (state.body === "octopus") { x = gm.tip.x; y = gm.tip.y + 54 + n * 30; }
        else { x = gm.tip.x; y = gm.tip.y - 40 - n * 30; }
        if (idx > 0) {
          // Secondary grip: a dashed link and a small echo of the chip
          el("circle", { cx: x, cy: y, r: 7, "class": "grip-link " + r.grip, "aria-hidden": "true" }, layer);
          return;
        }
        chip(layer, tool, r.grip, x, y, id === lastPlaced);
      });
    });
    if (dropped.length) {
      var y = 498;
      var start = 300 - (dropped.length - 1) * 35;
      var lbl = el("text", { x: 300, y: y - 24, "class": "floor-label", "aria-hidden": "true" }, layer);
      lbl.textContent = "DROPPED: CAN'T HOLD";
      dropped.forEach(function (tool, i) { chip(layer, tool, "none", start + i * 70, y, tool.id === lastPlaced); });
    }
    lastPlaced = null;
  }

  /* ------------------------------------------------------------------ */
  /* Rendering                                                           */
  /* ------------------------------------------------------------------ */

  function renderBody() {
    var layer = $("#body-layer");
    while (layer.firstChild) layer.removeChild(layer.firstChild);
    if (state.body === "octopus") drawOctopus(layer);
    else if (state.body === "crab") drawCrab(layer);
    else drawFish(layer);
    $("#stage").setAttribute("data-body", state.body);
    $("#stage-svg").setAttribute("aria-label", M.findBrain(state.brain).name + " mounted in a " + M.BODIES[state.body].name.toLowerCase() + ". " + M.BODIES[state.body].tagline);
    $$(".body-btn").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.body === state.body)); });
    $("#body-tagline").textContent = M.BODIES[state.body].tagline;
    renderInfo();
  }

  function renderBrainControls() {
    var b = M.findBrain(state.brain);
    $$(".brain-btn").forEach(function (btn) {
      var br = M.findBrain(btn.dataset.brain);
      btn.style.setProperty("--c", br.color);
      btn.setAttribute("aria-pressed", String(btn.dataset.brain === state.brain));
    });
    var body = M.BODIES[state.body];
    var reach = M.reachOf(state.body);
    var reachText = reach === 0
      ? "fins only, so it can still only talk"
      : reach + " " + (state.body === "crab" ? "big pincers" : "tentacles") + ", the same tools as before";
    $("#reach-note").innerHTML = "Installed: <strong>" + escapeHtml(b.name) + "</strong> in the " + escapeHtml(body.name.toLowerCase()) +
      ". Reach unchanged: " + escapeHtml(reachText) + ". Reach belongs to the body.";
  }

  function renderInfo() {
    var panel = $("#info-panel");
    $$("#body-layer .app").forEach(function (a) { a.classList.toggle("active", a.dataset.app === state.info); });
    var a = state.info ? M.findAppendage(state.body, state.info) : null;
    if (!a) {
      panel.innerHTML = '<p class="info-hint">Hover, tap or tab to a ' +
        (state.body === "fish" ? "fin" : state.body === "crab" ? "pincer" : "tentacle") +
        " to see what it can grasp.</p>";
      return;
    }
    var holding = state.tools.filter(function (id) {
      var r = M.evaluateGrip(state.body, id);
      return r.grip !== "none" && r.by.indexOf(a.id) >= 0;
    }).map(function (id) {
      var r = M.evaluateGrip(state.body, id);
      return escapeHtml(M.findTool(id).name) + ' <span class="badge ' + r.grip + '">' + M.GRIPS[r.grip].label + "</span>";
    });
    var canGrip = M.TOOLS.filter(function (t) {
      var r = M.evaluateGrip(state.body, t.id);
      return r.grip !== "none" && r.by.indexOf(a.id) >= 0;
    }).map(function (t) {
      return escapeHtml(t.name) + " (" + M.GRIPS[M.evaluateGrip(state.body, t.id).grip].label.toLowerCase() + ")";
    });
    panel.innerHTML =
      "<h3>" + escapeHtml(a.label) + ' <span class="kind ' + a.kind + '">' + a.kind + "</span></h3>" +
      "<p>" + escapeHtml(a.grasps) + "</p>" +
      "<p><strong>Tools from the palette it grips:</strong> " + (canGrip.length ? canGrip.join(", ") : "none") + "</p>" +
      (holding.length ? "<p><strong>Holding now:</strong> " + holding.join(", ") + "</p>" : "");
  }

  function renderPalette() {
    $$(".tool-btn").forEach(function (btn) {
      var id = btn.dataset.tool;
      var selected = state.selectedTool === id;
      var held = state.tools.indexOf(id) >= 0;
      btn.setAttribute("aria-pressed", String(selected));
      btn.classList.toggle("held", held);
      var tool = M.findTool(id);
      btn.setAttribute("aria-label", tool.name + (held ? ", held" : "") + (selected ? ", selected: press Hand it to the body or tap the body" : ""));
    });
    var placeBtn = $("#place-btn");
    placeBtn.disabled = !state.selectedTool;
    placeBtn.textContent = state.selectedTool ? "Hand " + M.findTool(state.selectedTool).name + " to the body" : "Hand it to the body";
    $("#clear-btn").disabled = state.tools.length === 0;
    $("#stage").classList.toggle("armed", !!state.selectedTool);
    var hint = $("#drop-hint");
    hint.hidden = !state.selectedTool;
    if (state.selectedTool) hint.textContent = "Tap the body to hand over " + M.findTool(state.selectedTool).short;
  }

  function renderHeld() {
    var list = $("#held-list");
    list.innerHTML = "";
    if (!state.tools.length) {
      list.innerHTML = '<li class="held-empty">Nothing held yet.</li>';
      return;
    }
    state.tools.forEach(function (id) {
      var tool = M.findTool(id);
      var r = M.evaluateGrip(state.body, id);
      var li = document.createElement("li");
      var by = r.by.map(function (aid) { return M.findAppendage(state.body, aid).label; }).join(" + ");
      li.innerHTML =
        '<span class="held-name">' + escapeHtml(tool.name) + "</span>" +
        '<span class="badge ' + r.grip + '">' + M.GRIPS[r.grip].label + "</span>" +
        '<button type="button" class="remove-btn" data-remove="' + id + '" aria-label="Remove ' + escapeHtml(tool.name) + '">Remove</button>' +
        '<span class="held-why">' + (by ? "Held by: " + escapeHtml(by) + ". " : "") + escapeHtml(r.why) + "</span>";
      list.appendChild(li);
    });
  }

  function renderGripTable() {
    var tbody = $("#grip-tbody");
    tbody.innerHTML = "";
    M.TOOLS.forEach(function (tool) {
      var tr = document.createElement("tr");
      var html = '<th scope="row">' + escapeHtml(tool.name) + "</th>";
      M.BODY_ORDER.forEach(function (bodyId) {
        var r = M.evaluateGrip(bodyId, tool.id);
        var by = r.by.map(function (aid) {
          var a = M.findAppendage(bodyId, aid);
          return a.label + " " + a.kind;
        }).join(", ");
        var g = M.GRIPS[r.grip];
        html += '<td data-col="' + bodyId + '"><span class="badge ' + r.grip + '"><span class="badge-long">' + g.label +
          '</span><span class="badge-short">' + g.short + "</span></span>" +
          '<span class="by">' + escapeHtml(by || (bodyId === "fish" ? "no tentacle" : "no matching tentacle")) + "</span></td>";
      });
      tr.innerHTML = html;
      tbody.appendChild(tr);
    });
    highlightTableColumn();
  }

  function highlightTableColumn() {
    $$("#grip-table [data-col]").forEach(function (c) { c.classList.toggle("current", c.dataset.col === state.body); });
  }

  function renderCaption() {
    var b = M.findBrain(state.brain).name;
    var body = M.BODIES[state.body].name.toLowerCase();
    var parts = state.tools.map(function (id) {
      return M.findTool(id).name + ": " + M.GRIPS[M.evaluateGrip(state.body, id).grip].label.toLowerCase();
    });
    $("#stage-caption").textContent = b + " in " + (body === "octopus" ? "an " : "a ") + body + ". " +
      (parts.length ? "Holding " + parts.join("; ") + "." : "Holding nothing yet.");
  }

  function renderStage() {
    renderBody();
    renderTools();
    renderCaption();
  }

  function renderAll() {
    renderBrainControls();
    renderStage();
    renderPalette();
    renderHeld();
    highlightTableColumn();
    writeHash();
  }

  /* ------------------------------------------------------------------ */
  /* Actions                                                             */
  /* ------------------------------------------------------------------ */

  function setBrain(id) {
    if (id === state.brain || !M.findBrain(id)) return;
    state.brain = id;
    renderBrainControls();
    renderStage();
    writeHash();
  }

  function setBody(id) {
    if (id === state.body || !M.BODIES[id]) return;
    state.body = id;
    state.info = null;
    renderAll();
    if (state.tools.length) {
      var summary = state.tools.map(function (t) {
        return M.findTool(t).name + ": " + M.GRIPS[M.evaluateGrip(id, t).grip].label;
      }).join(". ");
      announce("Switched to the " + M.BODIES[id].name.toLowerCase() + ". Re-evaluated held tools. " + summary + ".");
    } else {
      announce("Switched to the " + M.BODIES[id].name.toLowerCase() + ". " + M.BODIES[id].tagline);
    }
  }

  function placeTool(id) {
    var tool = M.findTool(id);
    if (!tool) return;
    var r = M.evaluateGrip(state.body, id);
    if (state.tools.indexOf(id) < 0) {
      state.tools.push(id);
      lastPlaced = id;
    }
    state.selectedTool = null;
    renderStage();
    renderPalette();
    renderHeld();
    writeHash();
    var by = r.by.map(function (aid) { return M.findAppendage(state.body, aid).label; }).join(" and ");
    announce(tool.name + " handed to the " + M.BODIES[state.body].name.toLowerCase() + ": " + M.GRIPS[r.grip].label + ". " +
      (by ? "Held by the " + by + ". " : "") + r.why);
  }

  function removeTool(id) {
    var i = state.tools.indexOf(id);
    if (i < 0) return;
    state.tools.splice(i, 1);
    renderStage();
    renderPalette();
    renderHeld();
    writeHash();
    announce(M.findTool(id).name + " removed.");
  }

  function selectTool(id) {
    state.selectedTool = state.selectedTool === id ? null : id;
    renderPalette();
    if (state.selectedTool) announce(M.findTool(id).name + " selected. Press Hand it to the body, or tap the body.");
  }

  function showInfo(appId) {
    if (state.info === appId) return;
    state.info = appId;
    renderInfo();
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                              */
  /* ------------------------------------------------------------------ */

  function bindEvents() {
    $$(".brain-btn").forEach(function (btn) {
      btn.addEventListener("click", function () { setBrain(btn.dataset.brain); });
      btn.addEventListener("mouseenter", function () { setBrain(btn.dataset.brain); });
    });
    $$(".body-btn").forEach(function (btn) {
      btn.addEventListener("click", function () { setBody(btn.dataset.body); });
    });

    // Tentacles: hover, focus, click, keyboard
    var bodyLayer = $("#body-layer");
    function appFrom(e) {
      var t = e.target;
      while (t && t !== bodyLayer) {
        if (t.getAttribute && t.getAttribute("data-app")) return t;
        t = t.parentNode;
      }
      return null;
    }
    bodyLayer.addEventListener("mouseover", function (e) { var a = appFrom(e); if (a) showInfo(a.dataset.app); });
    bodyLayer.addEventListener("focusin", function (e) { var a = appFrom(e); if (a) showInfo(a.dataset.app); });
    bodyLayer.addEventListener("keydown", function (e) {
      var a = appFrom(e);
      if (!a) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (state.selectedTool) placeTool(state.selectedTool);
        else { state.info = null; showInfo(a.dataset.app); }
      }
    });

    // Stage: click-to-place, and info on click when nothing is selected
    var stage = $("#stage");
    stage.addEventListener("click", function (e) {
      if (state.selectedTool) { placeTool(state.selectedTool); return; }
      var a = appFrom(e);
      if (a) showInfo(a.dataset.app);
    });

    // Drag and drop
    $$(".tool-btn").forEach(function (btn) {
      btn.addEventListener("click", function () { selectTool(btn.dataset.tool); });
      btn.addEventListener("dragstart", function (e) {
        try {
          e.dataTransfer.setData("text/plain", btn.dataset.tool);
          e.dataTransfer.effectAllowed = "copy";
        } catch (err) { /* ignore */ }
        dragging = btn.dataset.tool;
      });
      btn.addEventListener("dragend", function () { dragging = null; stage.classList.remove("drag-over"); });
    });
    var dragging = null;
    stage.addEventListener("dragover", function (e) {
      e.preventDefault();
      try { e.dataTransfer.dropEffect = "copy"; } catch (err) { /* ignore */ }
      stage.classList.add("drag-over");
    });
    stage.addEventListener("dragleave", function (e) {
      if (!stage.contains(e.relatedTarget)) stage.classList.remove("drag-over");
    });
    stage.addEventListener("drop", function (e) {
      e.preventDefault();
      stage.classList.remove("drag-over");
      var id = null;
      try { id = e.dataTransfer.getData("text/plain"); } catch (err) { /* ignore */ }
      id = id || dragging;
      if (M.findTool(id)) placeTool(id);
    });

    $("#place-btn").addEventListener("click", function () { if (state.selectedTool) placeTool(state.selectedTool); });
    $("#clear-btn").addEventListener("click", function () {
      state.tools = [];
      renderStage(); renderPalette(); renderHeld(); writeHash();
      announce("All tools removed.");
    });
    $("#held-list").addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-remove]") : null;
      if (b) removeTool(b.getAttribute("data-remove"));
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && state.selectedTool) { state.selectedTool = null; renderPalette(); announce("Selection cleared."); }
    });

    // Colony
    $$(".seg-btn").forEach(function (btn) {
      btn.addEventListener("click", function () { setColony(btn.dataset.colony); });
    });
    $("#break-btn").addEventListener("click", function () { setBroken(!state.broken); });

    window.addEventListener("hashchange", function () {
      if (writingHash) return;
      var prevColony = state.colony, prevBroken = state.broken;
      state.tools = [];
      state.brain = DEFAULTS.brain; state.body = DEFAULTS.body; state.colony = DEFAULTS.colony; state.broken = false;
      applyParams(readParams());
      renderAll();
      if (prevColony !== state.colony || prevBroken !== state.broken) colony.reset();
    });

    if (reduceMotionQuery && reduceMotionQuery.addEventListener) {
      reduceMotionQuery.addEventListener("change", function () { renderStage(); colony.reset(); });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Colony simulation                                                   */
  /* ------------------------------------------------------------------ */

  var AGENTS = [
    { id: "mail", name: "Mail", color: "#6c9cf5" },
    { id: "finance", name: "Finance", color: "#5ad38f" },
    { id: "health", name: "Health", color: "#ef6a7c" },
    { id: "business", name: "Business", color: "#f5bd4a" },
    { id: "research", name: "Research", color: "#a68cf7" },
    { id: "shared", name: "Shared context", color: "#e3cfa6", shared: true }
  ];

  var LAYOUTS = {
    mycelium: {
      pos: {
        mail: { x: 120, y: 95 }, finance: { x: 320, y: 62 }, health: { x: 520, y: 95 },
        business: { x: 525, y: 300 }, research: { x: 320, y: 345 }, shared: { x: 115, y: 300 }
      },
      edges: [
        ["mail", "finance"], ["finance", "health"], ["health", "business"], ["business", "research"],
        ["research", "shared"], ["shared", "mail"], ["finance", "research"], ["shared", "health"], ["mail", "business"]
      ],
      breakEdge: 0 // mail–finance
    },
    router: {
      pos: {
        router: { x: 320, y: 70 },
        mail: { x: 75, y: 320 }, finance: { x: 200, y: 320 }, health: { x: 320, y: 320 },
        business: { x: 440, y: 320 }, research: { x: 565, y: 320 }, shared: { x: 565, y: 70 }
      },
      edges: [
        ["router", "mail"], ["router", "finance"], ["router", "health"], ["router", "business"], ["router", "research"], ["router", "shared"]
      ]
    }
  };

  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var colony = (function () {
    var svg, gEdges, gPackets, gNodes, status;
    var layout, edgePaths = [], edgeLen = [], adjacency = {};
    var packets = [], queue = [], rng, spawnT = 0, serveT = 0, delivered = 0, rerouted = 0, dropped = 0;
    var raf = null, lastTs = null, visible = true;
    var SPEED = 120; // px per second
    var SPAWN_MYC = 0.42, SPAWN_ROUTER = 0.36, SERVE = 1.05, QUEUE_CAP = 28;

    function init() {
      svg = $("#colony-svg"); gEdges = $("#colony-edges"); gPackets = $("#colony-packets"); gNodes = $("#colony-nodes");
      status = $("#colony-status");
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
          if (visible) start();
        }).observe(svg);
      }
      document.addEventListener("visibilitychange", function () { if (!document.hidden) start(); });
      reset();
    }

    function edgeKey(a, b) { return a < b ? a + "|" + b : b + "|" + a; }

    function isBroken(i) {
      return state.broken && state.colony === "mycelium" && i === layout.breakEdge;
    }

    function routerDown() { return state.broken && state.colony === "router"; }

    function buildGraph() {
      layout = LAYOUTS[state.colony];
      adjacency = {};
      layout.edges.forEach(function (e, i) {
        (adjacency[e[0]] = adjacency[e[0]] || []).push({ to: e[1], edge: i, dir: 1 });
        (adjacency[e[1]] = adjacency[e[1]] || []).push({ to: e[0], edge: i, dir: -1 });
      });
    }

    function nextHop(from, to) {
      // BFS over unbroken threads
      if (from === to) return null;
      var prev = {}; prev[from] = null;
      var q = [from];
      while (q.length) {
        var n = q.shift();
        if (n === to) break;
        var nbrs = adjacency[n] || [];
        for (var i = 0; i < nbrs.length; i++) {
          var h = nbrs[i];
          if (isBroken(h.edge) || prev.hasOwnProperty(h.to)) continue;
          prev[h.to] = { node: n, hop: h };
          q.push(h.to);
        }
      }
      if (!prev.hasOwnProperty(to)) return null;
      var cur = to, step = prev[cur];
      while (step && step.node !== from) { cur = step.node; step = prev[cur]; }
      return step ? step.hop : null;
    }

    function curve(a, b, i) {
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      var dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
      var bend = state.colony === "router" ? 0 : (i % 2 ? 1 : -1) * Math.min(34, len * 0.12);
      var cx = mx - dy / len * bend, cy = my + dx / len * bend;
      return "M" + a.x + " " + a.y + " Q" + cx.toFixed(1) + " " + cy.toFixed(1) + " " + b.x + " " + b.y;
    }

    function drawStatic() {
      [gEdges, gPackets, gNodes].forEach(function (g) { while (g.firstChild) g.removeChild(g.firstChild); });
      edgePaths = []; edgeLen = [];
      var pos = layout.pos;
      layout.edges.forEach(function (e, i) {
        var d = curve(pos[e[0]], pos[e[1]], i);
        var broken = isBroken(i);
        if (state.colony === "mycelium") el("path", { d: d, "class": "thread-glow" }, gEdges);
        var p = el("path", { d: d, "class": "thread" + (state.colony === "router" ? " router-link" : "") + (broken ? " broken" : "") }, gEdges);
        edgePaths.push(p);
        edgeLen.push(p.getTotalLength ? p.getTotalLength() : 200);
        if (broken) {
          var mid = p.getPointAtLength(edgeLen[i] / 2);
          el("path", { d: "M" + (mid.x - 9) + " " + (mid.y - 9) + " l18 18 m0 -18 l-18 18", "class": "break-mark" }, gEdges);
        }
      });
      // Fine hyphae for texture in mycelium mode
      if (state.colony === "mycelium") {
        var r = makeRng(7);
        AGENTS.forEach(function (a) {
          var p = pos[a.id];
          for (var k = 0; k < 5; k++) {
            var ang = r() * Math.PI * 2, l = 30 + r() * 26;
            var ex = p.x + Math.cos(ang) * l, ey = p.y + Math.sin(ang) * l;
            el("path", { d: "M" + p.x + " " + p.y + " Q" + (p.x + Math.cos(ang + 0.6) * l * 0.6).toFixed(1) + " " + (p.y + Math.sin(ang + 0.6) * l * 0.6).toFixed(1) + " " + ex.toFixed(1) + " " + ey.toFixed(1), "class": "hypha" }, gEdges);
          }
        });
      }
      if (state.colony === "router") drawRouter(pos.router);
      AGENTS.forEach(function (a) { drawAgent(a, pos[a.id]); });
    }

    function drawAgent(a, p) {
      var g = el("g", { transform: "translate(" + p.x + " " + p.y + ")" }, gNodes);
      if (a.shared) {
        el("rect", { x: -34, y: -26, width: 68, height: 52, rx: 12, "class": "shared-node" }, g);
        [[-18, -14], [-6, -18], [6, -14]].forEach(function (o, i) {
          el("rect", { x: o[0], y: o[1], width: 18, height: 24, rx: 3, "class": "shared-doc", opacity: 0.55 + i * 0.15 }, g);
        });
        el("path", { d: "M-22 16 h44", stroke: "#e3cfa6", "stroke-width": 3, "stroke-linecap": "round" }, g);
        var t = el("text", { x: 0, y: 46, "class": "node-label" }, g);
        t.textContent = a.name;
        var s = el("text", { x: 0, y: 62, "class": "node-label", style: "font-size:11px;font-weight:600" }, g);
        s.textContent = "repos, files, memory";
        return;
      }
      // Mini agent: tentacles (hands), body, brain
      [-14, -5, 5, 14].forEach(function (dx, i) {
        el("path", { d: "M" + dx * 0.6 + " 10 q" + (dx * 0.4) + " 12 " + dx + " 22", "class": "node-tent", stroke: i < 2 ? "#4fd1c5" : "#ff8a65" }, g);
      });
      el("ellipse", { cx: 0, cy: 0, rx: 24, ry: 21, fill: a.color, "class": "node-head" }, g);
      el("ellipse", { cx: 0, cy: -5, rx: 13, ry: 9, "class": "node-brain" }, g);
      el("path", { d: "M-8 -6 q4 -5 8 0 q4 -5 8 0", fill: "none", stroke: "rgba(16,32,44,0.45)", "stroke-width": 1.6 }, g);
      el("circle", { cx: -7, cy: 8, r: 2.4, fill: "#0b1720" }, g);
      el("circle", { cx: 7, cy: 8, r: 2.4, fill: "#0b1720" }, g);
      var lbl = el("text", { x: 0, y: 50, "class": "node-label" }, g);
      lbl.textContent = a.name;
    }

    function drawRouter(p) {
      var g = el("g", { transform: "translate(" + p.x + " " + p.y + ")" }, gNodes);
      el("rect", { x: -52, y: -28, width: 104, height: 56, rx: 10, "class": "router-box" + (routerDown() ? " down" : "") }, g);
      var t = el("text", { x: 0, y: 5, "class": "node-label" }, g);
      t.textContent = "Router";
      var s = el("text", { x: 0, y: 46, "class": "node-label", style: "font-size:11px;font-weight:600" }, g);
      s.textContent = routerDown() ? "single point of failure: DOWN" : "every request goes through here";
      if (routerDown()) el("path", { d: "M-20 -42 l40 40 m0 -40 l-40 40", "class": "router-x" }, g);
    }

    function pointOn(edge, dir, t) {
      var len = edgeLen[edge];
      var d = dir === 1 ? t * len : (1 - t) * len;
      return edgePaths[edge].getPointAtLength(Math.max(0, Math.min(len, d)));
    }

    function spawn() {
      var workers = AGENTS.map(function (a) { return a.id; });
      var src = workers[Math.floor(rng() * workers.length)];
      var dst = src;
      while (dst === src) dst = workers[Math.floor(rng() * workers.length)];
      var color = AGENTS.filter(function (a) { return a.id === src; })[0].color;
      var pk = { src: src, dst: dst, at: src, color: color, edge: -1, dir: 1, t: 0, phase: "travel" };
      if (state.colony === "router") pk.dst = dst; // routed via the router
      if (!advance(pk)) return;
      packets.push(pk);
    }

    // Choose the next edge for a packet sitting at pk.at. Returns false if it can't move.
    function advance(pk) {
      var hop;
      if (state.colony === "router") {
        var target = pk.at === "router" ? pk.dst : "router";
        hop = (adjacency[pk.at] || []).filter(function (h) { return h.to === target; })[0];
      } else {
        hop = nextHop(pk.at, pk.dst);
      }
      if (!hop) return false;
      pk.edge = hop.edge; pk.dir = hop.dir; pk.to = hop.to; pk.t = 0;
      return true;
    }

    function step(dt) {
      // Spawn
      spawnT += dt;
      var spawnEvery = state.colony === "router" ? SPAWN_ROUTER : SPAWN_MYC;
      while (spawnT >= spawnEvery) { spawnT -= spawnEvery; spawn(); }

      // Router serves its queue slowly; when down it serves nothing.
      if (state.colony === "router" && !routerDown()) {
        serveT += dt;
        while (serveT >= SERVE && queue.length) {
          serveT -= SERVE;
          var pk = queue.shift();
          pk.at = "router";
          if (advance(pk)) { pk.phase = "travel"; packets.push(pk); }
        }
        if (!queue.length) serveT = Math.min(serveT, SERVE);
      }

      // Move
      for (var i = packets.length - 1; i >= 0; i--) {
        var p = packets[i];
        p.t += (SPEED * dt) / Math.max(1, edgeLen[p.edge]);
        if (p.t < 1) continue;
        p.at = p.to;
        if (p.at === p.dst) { packets.splice(i, 1); delivered++; continue; }
        if (state.colony === "router" && p.at === "router") {
          packets.splice(i, 1);
          if (queue.length >= QUEUE_CAP) { dropped++; continue; }
          queue.push(p);
          continue;
        }
        if (!advance(p)) { packets.splice(i, 1); dropped++; }
      }
    }

    function drawPackets() {
      while (gPackets.firstChild) gPackets.removeChild(gPackets.firstChild);
      packets.forEach(function (p) {
        var pt = pointOn(p.edge, p.dir, p.t);
        el("circle", { cx: pt.x.toFixed(1), cy: pt.y.toFixed(1), r: 6.5, fill: p.color, "class": "packet" }, gPackets);
      });
      if (state.colony === "router") {
        var r = layout.pos.router;
        // Queue piles up in a grid to the left of the router
        queue.forEach(function (p, i) {
          var col = i % 7, row = Math.floor(i / 7);
          el("circle", { cx: r.x - 72 - col * 15, cy: r.y - 22 + row * 15, r: 6, fill: p.color, "class": "packet" }, gPackets);
        });
        var lbl = el("text", { x: 22, y: 150, "class": "queue-label" + (routerDown() ? " down" : "") }, gPackets);
        lbl.textContent = (routerDown() ? "STALLED: " : "Queue: ") + queue.length + " waiting" + (dropped ? ", " + dropped + " dropped" : "");
      }
    }

    function updateStatus() {
      var text;
      if (state.colony === "mycelium") {
        text = state.broken
          ? "Thread broken between Mail and Finance. The colony routes around it through other threads; nothing stalls."
          : "Mycelium: every node is autonomous, and context packets take any open thread to wherever there's demand.";
      } else {
        text = routerDown()
          ? "The router is down. Every request was routed through it, so the whole org chart stalls."
          : "Single router: every request queues at the top. It works when small, but the router becomes the bottleneck.";
      }
      if (status.textContent !== text) status.textContent = text;
    }

    function updateControls() {
      $$(".seg-btn").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.colony === state.colony)); });
      var bb = $("#break-btn");
      bb.setAttribute("aria-pressed", String(state.broken));
      bb.textContent = state.broken
        ? (state.colony === "router" ? "Repair the router" : "Repair the thread")
        : (state.colony === "router" ? "Break the router's thread" : "Break a thread");
    }

    function reset() {
      buildGraph();
      rng = makeRng(state.colony === "router" ? 42 : 17);
      packets = []; queue = []; spawnT = 0; serveT = 0; delivered = 0; rerouted = 0; dropped = 0;
      drawStatic();
      // Prewarm so a static screenshot already shows flow (and the pile-up at the router).
      var warm = state.colony === "router" ? 14 : 4;
      for (var t = 0; t < warm; t += 1 / 30) step(1 / 30);
      drawPackets();
      updateStatus();
      updateControls();
      start();
    }

    // Toggle break without resetting flow, so rerouting is visible.
    function onBreakChanged() {
      drawStatic();
      if (state.colony === "mycelium" && state.broken) {
        packets.forEach(function (p) {
          if (p.edge === layout.breakEdge) {
            // Bounce back to the node it came from and reroute.
            var from = p.dir === 1 ? layout.edges[p.edge][0] : layout.edges[p.edge][1];
            p.dir = -p.dir; p.t = 1 - p.t; p.to = from;
            rerouted++;
          }
        });
      }
      if (reducedMotion()) {
        for (var t = 0; t < 6; t += 1 / 30) step(1 / 30);
      }
      drawPackets();
      updateStatus();
      updateControls();
      start();
    }

    function frame(ts) {
      raf = null;
      if (reducedMotion() || !visible || document.hidden) { lastTs = null; return; }
      if (lastTs === null) lastTs = ts;
      var dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      step(dt);
      drawPackets();
      raf = window.requestAnimationFrame(frame);
    }

    function start() {
      if (raf !== null || reducedMotion() || !visible || document.hidden) return;
      lastTs = null;
      raf = window.requestAnimationFrame(frame);
    }

    return { init: init, reset: reset, onBreakChanged: onBreakChanged, updateControls: function () { updateControls(); } };
  })();

  function setColony(mode) {
    if (mode === state.colony) return;
    state.colony = mode;
    colony.reset();
    writeHash();
    announce(mode === "router" ? "Switched to a single-router hierarchy." : "Switched to the mycelium colony.");
  }

  function setBroken(b) {
    state.broken = b;
    colony.onBreakChanged();
    writeHash();
    announce($("#colony-status").textContent);
  }

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */

  function boot() {
    applyParams(readParams());
    renderGripTable();
    bindEvents();
    renderAll();
    colony.init();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
