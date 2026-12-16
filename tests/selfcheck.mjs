// Headless self-check for Brain, Body, Hands.
// Run: node tests/selfcheck.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const read = (f) => readFileSync(join(root, f), "utf8");

const SHIPPED = ["index.html", "styles.css", "app.js", "README.md"];
const html = read("index.html");
const css = read("styles.css");
const appJs = read("app.js");
const App = require(join(root, "app.js"));

const text = (s) => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const sectionHtml = (id) => {
  const start = html.indexOf(`<section id="${id}"`);
  assert.ok(start > 0, `section #${id} present`);
  return html.slice(start, html.indexOf("</section>", start));
};

test("title, header and the two sections exist in order", () => {
  assert.match(html, /<title>Brain, Body, Hands<\/title>/);
  assert.match(html, /<h1>Brain, Body, Hands<\/h1>/);
  const a = html.indexOf('<section id="taxonomy"');
  const b = html.indexOf('<section id="harnesses"');
  assert.ok(a > 0 && b > a, "taxonomy comes before the harness matrix");
});

test("taxonomy has Brain, Body and Tools rows with icons and agent terms", () => {
  const tax = sectionHtml("taxonomy");
  for (const [id, term, agent] of [["tax-brain", "Brain", "LLM model"], ["tax-body", "Body", "Agent harness"], ["tax-tools", "Tools", "Tools and skills"]]) {
    const start = tax.indexOf(`id="${id}"`);
    assert.ok(start > 0, `${id} row present`);
    const row = tax.slice(start, tax.indexOf('class="tax-row', start + 1) > 0 ? tax.indexOf('class="tax-row', start + 1) : undefined);
    assert.match(row, /<svg\b/, `${id} has an inline SVG icon`);
    assert.match(text(row), new RegExp(`\\b${term}\\b`));
    assert.match(text(row), new RegExp(agent));
  }
  assert.match(text(tax), /reasoning/i, "brain maps to reasoning");
});

test("taxonomy examples: brains, bodies and tools", () => {
  const t = text(sectionHtml("taxonomy"));
  for (const ex of ["GPT", "Claude", "Gemini", "Grok", "Llama"]) assert.match(t, new RegExp(`\\b${ex}\\b`), `brain example ${ex}`);
  for (const ex of ["Claude Code", "GitHub Copilot", "Cursor", "Codex CLI", "Grok Build"]) assert.ok(t.includes(ex), `body example ${ex}`);
  for (const ex of ["Wrench", "Hammer", "Power tool", "iPhone", "Computer"]) assert.ok(t.includes(ex), `tool example ${ex}`);
});

test("no calculator anywhere", () => {
  for (const f of SHIPPED) assert.doesNotMatch(read(f), /calculator/i, `${f} mentions a calculator`);
});

const REQUIRED_HARNESSES = {
  "claude-cli": /Claude CLI/,
  "claude-code": /Claude Code/,
  "claude-desktop": /Claude desktop app/,
  "copilot-ide": /GitHub Copilot \(IDE\)/,
  "copilot-cli": /Copilot CLI/,
  "cursor": /Cursor/,
  "codex-cli": /Codex CLI/,
  "gemini-cli": /Gemini CLI/,
  "grok-build": /Grok Build/,
  "windsurf": /Windsurf/
};
const COLUMNS = ["File edit", "Shell", "Browser", "MCP", "Headless / CI", "Desktop GUI", "Voice", "Memory"];
const VALUES = ["Yes", "Partial", "Varies", "No"];

const rows = [...html.matchAll(/<tr data-harness="([a-z0-9-]+)">([\s\S]*?)<\/tr>/g)].map((m) => ({ id: m[1], body: m[2] }));

test("every required harness has a row with a real toggle button", () => {
  for (const [id, name] of Object.entries(REQUIRED_HARNESSES)) {
    const row = rows.find((r) => r.id === id);
    assert.ok(row, `row for ${id}`);
    assert.match(text(row.body), name);
    assert.match(row.body, new RegExp(`<th scope="row"><button type="button" class="harness-btn" data-harness="${id}" aria-pressed="false">`));
  }
  assert.match(html, /claude -p/, "headless Claude CLI is named");
});

test("matrix columns exist in order", () => {
  const head = html.slice(html.indexOf("<thead>"), html.indexOf("</thead>"));
  const cols = [...head.matchAll(/<th scope="col"[^>]*>([^<]+)<\/th>/g)].map((m) => m[1].trim());
  assert.deepEqual(cols, ["Harness", ...COLUMNS]);
  assert.equal(App.CAPS.length, COLUMNS.length);
});

test("every row has one known value per column, with matching classes", () => {
  for (const r of rows) {
    const cells = [...r.body.matchAll(/<td><span class="v (\w+)">(\w+)<\/span><\/td>/g)];
    assert.equal(cells.length, COLUMNS.length, `${r.id} has ${COLUMNS.length} cells`);
    for (const [, cls, val] of cells) {
      assert.ok(VALUES.includes(val), `${r.id}: ${val} is a legend value`);
      assert.equal(cls, val.toLowerCase(), `${r.id}: class matches value`);
    }
  }
});

test("legend covers every value and the page says it is approximate as of December 2026", () => {
  const legend = html.slice(html.indexOf('class="legend"'), html.indexOf("</ul>", html.indexOf('class="legend"')));
  for (const v of VALUES) assert.match(legend, new RegExp(`class="v ${v.toLowerCase()}">${v}<`));
  assert.match(text(html), /approximate as of December 2026/i);
  assert.match(read("README.md"), /approximate as of December 2026/i);
});

test("every harness row has a description and notes in app.js, and vice versa", () => {
  assert.deepEqual(Object.keys(App.HARNESSES).sort(), rows.map((r) => r.id).sort());
  for (const [id, h] of Object.entries(App.HARNESSES)) {
    assert.ok(h.name && h.description.length > 20 && h.notes.length > 20, `${id} has details`);
  }
});

test("selection is accessible: live region, detail card, scroll container", () => {
  assert.match(html, /id="announcer"[^>]*aria-live="polite"/);
  assert.match(html, /id="detail-card"/);
  assert.match(html, /class="matrix-scroll"[^>]*role="region"[^>]*tabindex="0"/);
  assert.match(html, /id="scroll-cue"/);
  assert.match(appJs, /aria-pressed/);
  assert.match(css, /\.is-selected/);
  assert.match(css, /has-selection[^{]*:not\(\.is-selected\)\s*\{[^}]*opacity/);
  assert.match(css, /:focus-visible/);
});

test("section 2 has the Coding harnesses and Agentic harnesses sub-headings, in order", () => {
  const sec = sectionHtml("harnesses");
  const coding = sec.indexOf(">Coding harnesses</h3>");
  const agentic = sec.indexOf(">Agentic harnesses</h3>");
  assert.ok(coding > 0, "Coding harnesses sub-heading");
  assert.ok(agentic > coding, "Agentic harnesses sub-heading after it");
  const codingMatrix = sec.indexOf('id="matrix"');
  const agentMatrix = sec.indexOf('id="agent-matrix"');
  assert.ok(coding < codingMatrix && codingMatrix < agentic, "coding matrix sits under Coding harnesses");
  assert.ok(agentic < agentMatrix, "agentic matrix sits under Agentic harnesses");
});

test("coding matrix harness list is unchanged", () => {
  assert.deepEqual(rows.map((r) => r.id), Object.keys(REQUIRED_HARNESSES));
  assert.deepEqual(Object.keys(App.HARNESSES), Object.keys(REQUIRED_HARNESSES));
});

const REQUIRED_PLATFORMS = {
  "openclaw": /^OpenClaw formerly ClawdBot$/,
  "meta-muse": /^Meta \(Muse\)/,
  "dots": /^Dots\b/,
  "grok-bot": /^Grok Bot\b/,
  "lindy": /^Lindy approximate$/,
  "letta": /^Letta approximate$/
};
const AGENT_COLUMNS = ["Persistent memory", "Schedules / routines", "Messaging channels", "Voice", "Multi-agent", "Own identity"];
const platformRows = [...html.matchAll(/<tr data-platform="([a-z0-9-]+)">([\s\S]*?)<\/tr>/g)].map((m) => ({ id: m[1], body: m[2] }));
const buttonText = (body) => text(body.slice(body.indexOf("<button"), body.indexOf("</button>"))).trim();

test("agentic platforms are neutral rows with toggle buttons, in order", () => {
  assert.deepEqual(platformRows.map((r) => r.id), Object.keys(REQUIRED_PLATFORMS));
  for (const [id, name] of Object.entries(REQUIRED_PLATFORMS)) {
    const row = platformRows.find((r) => r.id === id);
    assert.match(buttonText(row.body), name, `${id} button label`);
    assert.match(row.body, new RegExp(`<th scope="row"><button type="button" class="harness-btn platform-btn" data-platform="${id}" aria-pressed="false">`));
  }
});

test("Meta (Muse) and Dots are separate rows, and the old muse id is only an alias", () => {
  const meta = platformRows.find((r) => r.id === "meta-muse");
  const dots = platformRows.find((r) => r.id === "dots");
  assert.ok(meta && dots && meta !== dots, "two separate rows");
  assert.doesNotMatch(buttonText(meta.body), /Dots?\b/, "Meta (Muse) row does not mention Dots");
  assert.doesNotMatch(buttonText(dots.body), /Muse|Meta/, "Dots row does not mention Muse or Meta");
  assert.equal(App.PLATFORMS["meta-muse"].name, "Meta (Muse)");
  assert.equal(App.PLATFORMS["dots"].name, "Dots");
  assert.ok(!platformRows.some((r) => r.id === "muse"), "no row with the old muse id");
  assert.ok(!App.PLATFORMS.muse, "no muse entry in app.js");
  assert.deepEqual(App.PLATFORM_ALIASES, { muse: "meta-muse" });
  assert.doesNotMatch(html, /&rarr;\s*Dot|→\s*Dot/, "no Muse → Dot label");
});

test("no Example agents column, chips or detail-card section", () => {
  const sec = html.slice(html.indexOf('id="agent-matrix"'));
  const head = sec.slice(sec.indexOf("<thead>"), sec.indexOf("</thead>"));
  assert.doesNotMatch(head, /Example agents|col-agents/);
  for (const f of SHIPPED) assert.doesNotMatch(read(f), /example agents?|agent-chip|agent-role|detail-agents|detail-label|td\.agents/i, `${f} has example-agent leftovers`);
  for (const p of Object.values(App.PLATFORMS)) assert.equal(p.agents, undefined, `${p.name} has no agents list`);
});

test("removed personal agents and roles appear nowhere in the shipped files or README", () => {
  const banned = [/Crockpot/i, /\bVex\b/i, /\bForge\b/i, /\bDot\b/, /chief of staff/i, /dev director/i, /User-built assistants/i, /User-defined stateful agents/i];
  for (const f of SHIPPED) for (const re of banned) assert.doesNotMatch(read(f), re, `${f} mentions ${re}`);
});

test("agentic capability fields exist in order and every cell is a legend value", () => {
  const sec = html.slice(html.indexOf('id="agent-matrix"'));
  const head = sec.slice(sec.indexOf("<thead>"), sec.indexOf("</thead>"));
  const cols = [...head.matchAll(/<th scope="col"[^>]*>([^<]+)<\/th>/g)].map((m) => m[1].trim());
  assert.deepEqual(cols, ["Platform", ...AGENT_COLUMNS]);
  assert.equal(App.AGENT_CAPS.length, AGENT_COLUMNS.length);
  for (const r of platformRows) {
    const cells = [...r.body.matchAll(/<td><span class="v (\w+)">(\w+)<\/span><\/td>/g)];
    assert.equal(cells.length, AGENT_COLUMNS.length, `${r.id} has ${AGENT_COLUMNS.length} cells`);
    for (const [, cls, val] of cells) {
      assert.ok(VALUES.includes(val), `${r.id}: ${val} is a legend value`);
      assert.equal(cls, val.toLowerCase(), `${r.id}: class matches value`);
    }
  }
  assert.deepEqual(Object.keys(App.PLATFORMS).sort(), platformRows.map((r) => r.id).sort());
  for (const [id, p] of Object.entries(App.PLATFORMS)) {
    assert.ok(p.name && p.description.length > 20 && p.notes.length > 20, `${id} has details`);
  }
});

test("agentic values are marked approximate as of December 2026, on the page and in the README", () => {
  assert.match(text(html), /Agentic-harness values are approximate as of December 2026/i);
  assert.match(read("README.md"), /agentic-harness values are approximate as of December 2026/i);
});

test("agentic matrix has its own accessible selection hooks", () => {
  assert.match(html, /id="agent-detail-card"/);
  assert.match(html, /class="matrix-scroll"[^>]*id="agent-matrix-scroll"[^>]*role="region"[^>]*tabindex="0"/);
  assert.match(html, /id="agent-scroll-cue"/);
  assert.match(html, /<table class="matrix agent-matrix" id="agent-matrix">/, "reuses the matrix highlight styles");
  assert.match(appJs, /#agent-matrix/);
});

test("no leftover creature, appendage or colony code", () => {
  const banned = /octopus|crab|fish|tentacle|pincer|colony|mycelium|rules\.js|window\.BBH/i;
  for (const f of SHIPPED) assert.doesNotMatch(read(f), banned, `${f} has leftovers`);
  assert.ok(!existsSync(join(root, "rules.js")), "rules.js removed");
});

test("no external http(s) assets", () => {
  const external = /<(script|link|img|iframe|source|use|image)\b[^>]*\b(src|href|xlink:href)\s*=\s*["']?\s*(https?:)?\/\//gi;
  assert.equal(html.match(external), null, "no external src/href");
  assert.doesNotMatch(html, /@import|fonts\.googleapis|fonts\.gstatic|cdn\./i);
  assert.doesNotMatch(css, /url\(\s*["']?(https?:)?\/\//i, "no external url() in CSS");
  assert.doesNotMatch(css, /@import|@font-face/i);
  assert.doesNotMatch(appJs, /\bfetch\(|XMLHttpRequest|import\(|https?:\/\//, "app.js loads nothing remote");
});

test("local assets use relative paths", () => {
  const refs = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((r) => !r.startsWith("data:"));
  assert.deepEqual(refs.sort(), ["app.js", "styles.css"]);
});

test("inline SVG favicon and responsive viewport", () => {
  assert.match(html, /<link\b[^>]*rel="icon"[^>]*href="data:image\/svg\+xml,/);
  assert.match(html, /name="viewport"[^>]*width=device-width/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});
