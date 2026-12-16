// Headless self-check for Brain, Body, Hands.
// Run: node tests/selfcheck.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const M = require(join(root, "rules.js"));
const html = readFileSync(join(root, "index.html"), "utf8");
const css = readFileSync(join(root, "styles.css"), "utf8");
const appJs = readFileSync(join(root, "app.js"), "utf8");

// Expected grip outcome and main gripping appendage for every body x tool.
const EXPECTED = {
  octopus: {
    mcp: ["firm", "api"],
    files: ["firm", "files"],
    search: ["firm", "api"],
    webapp: ["fumble", "browser"]
  },
  crab: {
    mcp: ["none", null],
    files: ["firm", "claw-left"],
    search: ["fumble", "claw-right"],
    webapp: ["none", null]
  },
  fish: {
    mcp: ["none", null],
    files: ["none", null],
    search: ["none", null],
    webapp: ["none", null]
  }
};

for (const [body, tools] of Object.entries(EXPECTED)) {
  for (const [tool, [grip, by]] of Object.entries(tools)) {
    test(`grip: ${body} + ${tool} -> ${grip}`, () => {
      const r = M.evaluateGrip(body, tool);
      assert.equal(r.grip, grip);
      if (by) assert.equal(r.by[0], by);
      else assert.equal(r.by.length, 0);
      assert.ok(r.why && r.why.length > 10, "has an explanation");
      for (const a of r.by) assert.ok(M.findAppendage(body, a), `appendage ${a} exists on ${body}`);
    });
  }
}

test("rules cover every body x tool and nothing else", () => {
  assert.deepEqual(Object.keys(M.RULES).sort(), [...M.BODY_ORDER].sort());
  for (const body of M.BODY_ORDER) {
    assert.deepEqual(Object.keys(M.RULES[body]).sort(), M.TOOLS.map((t) => t.id).sort());
  }
});

test("octopus has 8 tentacles: 4 fingers and 4 pincers", () => {
  const apps = M.BODIES.octopus.appendages;
  assert.equal(apps.length, 8);
  assert.equal(apps.filter((a) => a.kind === "finger").length, 4);
  assert.equal(apps.filter((a) => a.kind === "pincer").length, 4);
});

test("crab has 2 big pincers; fish has only fins", () => {
  assert.equal(M.BODIES.crab.appendages.filter((a) => a.kind === "pincer").length, 2);
  assert.ok(M.BODIES.fish.appendages.every((a) => a.kind === "fin"));
  assert.equal(M.reachOf("fish"), 0);
});

test("five interchangeable brains", () => {
  assert.deepEqual(M.BRAINS.map((b) => b.id), ["gpt", "claude", "gemini", "grok", "llama"]);
});

test("unknown body or tool can't be held", () => {
  assert.equal(M.evaluateGrip("squid", "mcp").grip, "none");
  assert.equal(M.evaluateGrip("octopus", "teleporter").grip, "none");
});

test("index.html has no external http(s) scripts, styles or fonts", () => {
  const external = /<(script|link|img|iframe|source)\b[^>]*\b(src|href)\s*=\s*["']?\s*(https?:)?\/\//gi;
  assert.equal(html.match(external), null, "no external src/href");
  assert.doesNotMatch(html, /@import|fonts\.googleapis|fonts\.gstatic|cdn\./i);
  assert.doesNotMatch(css, /url\(\s*["']?(https?:)?\/\//i, "no external url() in CSS");
  assert.doesNotMatch(css, /@import|@font-face/i);
  assert.doesNotMatch(appJs, /\bfetch\(|XMLHttpRequest|import\(/, "app.js loads nothing remote");
});

test("local assets use relative paths", () => {
  const refs = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((r) => !r.startsWith("data:"));
  assert.ok(refs.length >= 3);
  for (const r of refs) assert.doesNotMatch(r, /^(\/|[a-z]+:)/i, `${r} is relative`);
});

test("index.html declares an inline SVG favicon (no /favicon.ico request)", () => {
  assert.match(html, /<link\b[^>]*rel="icon"[^>]*href="data:image\/svg\+xml,/);
});

test("every grip has a short label for narrow screens", () => {
  for (const g of Object.values(M.GRIPS)) assert.ok(g.short && g.short.length <= g.label.length);
});

test("header and sections exist in order: Brain, Body, Hands, Colony", () => {
  assert.match(html, /<h1>Brain, Body, Hands<\/h1>/);
  const ids = ["brain", "body", "hands", "colony"].map((id) => html.indexOf(`<section id="${id}"`));
  ids.forEach((i) => assert.ok(i > 0, "section present"));
  assert.deepEqual([...ids].sort((a, b) => a - b), ids, "sections in order");
});

test("required controls exist", () => {
  for (const b of M.BRAINS) assert.match(html, new RegExp(`<button[^>]*data-brain="${b.id}"`));
  for (const b of M.BODY_ORDER) assert.match(html, new RegExp(`<button[^>]*data-body="${b}"`));
  for (const t of M.TOOLS) assert.match(html, new RegExp(`<button[^>]*data-tool="${t.id}"[^>]*draggable="true"`));
  assert.match(html, /<button[^>]*data-colony="mycelium"/);
  assert.match(html, /<button[^>]*data-colony="router"/);
  assert.match(html, /<button[^>]*id="place-btn"/);
  assert.match(html, /<button[^>]*id="break-btn"/);
  assert.match(html, /id="grip-table"/);
  assert.match(html, /id="stage-svg"/);
  assert.match(html, /id="colony-svg"/);
  assert.match(html, /id="announcer"[^>]*aria-live="polite"/);
});

test("styles respect reduced motion and the viewport is responsive", () => {
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(html, /name="viewport"[^>]*width=device-width/);
  assert.match(appJs, /prefers-reduced-motion/);
});
