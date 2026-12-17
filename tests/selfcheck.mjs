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

test("title, header and the three sections exist in order: Body, Brain, Tools", () => {
  assert.match(html, /<title>Brain, Body, Hands<\/title>/);
  assert.match(html, /<h1>Brain, Body, Hands<\/h1>/);
  const body = html.indexOf('<section id="body"');
  const brain = html.indexOf('<section id="brain"');
  const tools = html.indexOf('<section id="tools"');
  assert.ok(body > 0 && brain > body && tools > brain, "body, then brain, then tools");
  const headings = [...html.matchAll(/<h2 id="(\w+)-title"><span class="num" aria-hidden="true">(\d)<\/span>/g)].map((m) => `${m[2]}:${m[1]}`);
  assert.deepEqual(headings, ["1:body", "2:brain", "3:tools"], "section numbers follow the new order");
  assert.match(html, /<a class="skip-link" href="#body">/);
});

test("header summary leads with the body", () => {
  const summary = text(html.slice(html.indexOf('class="summary"'), html.indexOf("</p>", html.indexOf('class="summary"'))));
  const body = summary.indexOf("body"), brain = summary.indexOf("brain"), tools = summary.indexOf("tools");
  assert.ok(body > 0 && body < brain && brain < tools, "summary names body, then brain, then tools");
  assert.match(summary, /locked to one vendor/);
});

test("each section opens with its taxonomy row: icon, human term and agent term", () => {
  for (const [section, id, term, agent] of [["body", "tax-body", "Body", "Agent harness"], ["brain", "tax-brain", "Brain", "LLM model"], ["tools", "tax-tools", "Tools", "Tools and skills"]]) {
    const sec = sectionHtml(section);
    const start = sec.indexOf(`id="${id}"`);
    assert.ok(start > 0, `${id} row in #${section}`);
    const row = sec.slice(start);
    assert.match(row, /<svg\b/, `${id} has an inline SVG icon`);
    assert.match(text(row), new RegExp(`\\b${term}\\b`));
    assert.match(text(row), new RegExp(agent));
  }
  assert.match(text(sectionHtml("brain")), /reasoning/i, "brain maps to reasoning");
});

test("taxonomy examples: bodies, brains and tools", () => {
  const b = text(sectionHtml("body"));
  for (const ex of ["Claude Code", "GitHub Copilot", "Cursor", "Codex CLI", "Gemini CLI", "Grok Build", "Windsurf"]) assert.ok(b.includes(ex), `body example ${ex}`);
  const br = text(sectionHtml("brain"));
  for (const ex of ["GPT", "Claude", "Gemini", "Grok", "Llama"]) assert.match(br, new RegExp(`\\b${ex}\\b`), `brain example ${ex}`);
  const t = text(sectionHtml("tools"));
  for (const ex of ["Wrench", "Hammer", "Power tool", "iPhone", "Computer"]) assert.ok(t.includes(ex), `tool example ${ex}`);
});

test("the old model-swap line is gone and the lock-in line replaces it", () => {
  for (const f of SHIPPED) {
    assert.doesNotMatch(read(f), /Swap GPT for Claude/i, `${f} still has the old swap line`);
    assert.doesNotMatch(read(f), /reach stays the same/i, `${f} still says reach stays the same`);
  }
  const quote = text(sectionHtml("brain").match(/<blockquote class="quote">([\s\S]*?)<\/blockquote>/)[1]);
  assert.match(quote, /only where the body lets you/);
  assert.match(quote, /Claude Code, Codex CLI and Gemini CLI lock the brain to their own vendor/);
  assert.match(quote, /Multi-model harnesses such as Cursor and GitHub Copilot let you swap/);
});

test("no calculator anywhere", () => {
  for (const f of SHIPPED) assert.doesNotMatch(read(f), /calculator/i, `${f} mentions a calculator`);
});

const REQUIRED_HARNESSES = {
  "claude-cli": /Claude CLI/,
  "claude-code": /Claude Code/,
  "claude-desktop": /Claude desktop app/,
  "grok-app": /Grok chat app/,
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

test("section 1 has the Coding harnesses and Agentic harnesses sub-headings, in order", () => {
  const sec = sectionHtml("body");
  const coding = sec.indexOf(">Coding harnesses</h3>");
  const agentic = sec.indexOf(">Agentic harnesses</h3>");
  assert.ok(coding > 0, "Coding harnesses sub-heading");
  assert.ok(agentic > coding, "Agentic harnesses sub-heading after it");
  const codingMatrix = sec.indexOf('id="matrix"');
  const agentMatrix = sec.indexOf('id="agent-matrix"');
  assert.ok(coding < codingMatrix && codingMatrix < agentic, "coding matrix sits under Coding harnesses");
  assert.ok(agentic < agentMatrix, "agentic matrix sits under Agentic harnesses");
});

test("coding matrix harness list, with the Grok chat app next to the Claude desktop app", () => {
  const ids = rows.map((r) => r.id);
  assert.equal(ids.indexOf("grok-app"), ids.indexOf("claude-desktop") + 1, "grok-app sits right after claude-desktop");
  assert.deepEqual(rows.map((r) => r.id), Object.keys(REQUIRED_HARNESSES));
  assert.deepEqual(Object.keys(App.HARNESSES), Object.keys(REQUIRED_HARNESSES));
});

const REQUIRED_PLATFORMS = {
  "openclaw": /^OpenClaw formerly Clawdbot, then Moltbot$/,
  "hermes": /^Hermes Nous Research, open source$/,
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

// Verified cell values, approximate as of December 2026.
const cellsOf = (body) => [...body.matchAll(/<td><span class="v (\w+)">(\w+)<\/span><\/td>/g)].map((m) => m[2]);
const EXPECTED_CODING = {
  "claude-cli":     ["Yes", "Yes", "Partial", "Yes", "Yes", "No", "No", "Yes"],
  "claude-code":    ["Yes", "Yes", "Partial", "Yes", "Yes", "Partial", "Varies", "Yes"],
  "claude-desktop": ["Partial", "Partial", "Yes", "Yes", "Partial", "Yes", "Yes", "Yes"],
  "grok-app":       ["No", "No", "Partial", "Yes", "Varies", "Partial", "Yes", "Varies"],
  "copilot-ide":    ["Yes", "Yes", "Partial", "Yes", "Partial", "Yes", "Partial", "Yes"],
  "copilot-cli":    ["Yes", "Yes", "Partial", "Yes", "Yes", "No", "Yes", "Yes"],
  "cursor":         ["Yes", "Yes", "Yes", "Yes", "Partial", "Yes", "Yes", "Yes"],
  "codex-cli":      ["Yes", "Yes", "Partial", "Yes", "Yes", "Partial", "Varies", "Yes"],
  "gemini-cli":     ["Yes", "Yes", "Partial", "Yes", "Yes", "No", "No", "Yes"],
  "grok-build":     ["Yes", "Yes", "Yes", "Yes", "Yes", "Yes", "Yes", "Yes"],
  "windsurf":       ["Yes", "Yes", "Yes", "Yes", "No", "Yes", "Yes", "Yes"]
};
const EXPECTED_AGENTIC = {
  "openclaw":  ["Yes", "Yes", "Yes", "Partial", "Yes", "Yes"],
  "hermes":    ["Yes", "Yes", "Yes", "Yes", "Yes", "Yes"],
  "meta-muse": ["Yes", "Varies", "Yes", "Yes", "Varies", "Varies"],
  "dots":      ["Yes", "Yes", "Yes", "Yes", "Partial", "Yes"],
  "grok-bot":  ["Yes", "Yes", "Yes", "Yes", "Yes", "Yes"],
  "lindy":     ["Yes", "Yes", "Yes", "Yes", "Partial", "Yes"],
  "letta":     ["Yes", "Yes", "Varies", "Varies", "Yes", "Yes"]
};

test("coding matrix cells match the verified values", () => {
  for (const [id, want] of Object.entries(EXPECTED_CODING)) assert.deepEqual(cellsOf(rows.find((r) => r.id === id).body), want, id);
});

test("agentic matrix cells match the verified values", () => {
  for (const [id, want] of Object.entries(EXPECTED_AGENTIC)) assert.deepEqual(cellsOf(platformRows.find((r) => r.id === id).body), want, id);
});

test("corrected descriptions and notes", () => {
  const H = App.HARNESSES, P = App.PLATFORMS;
  assert.doesNotMatch(H["grok-build"].notes, /less documented|most cells are marked Varies/);
  assert.doesNotMatch(H["grok-build"].description, /for Grok models/);
  assert.doesNotMatch(H["gemini-cli"].notes, /save-memory/);
  assert.match(H["gemini-cli"].notes, /Markdown memory files/);
  assert.match(H["copilot-ide"].notes, /Copilot Memory/);
  assert.doesNotMatch(H["copilot-ide"].notes, /mostly custom instruction files/);
  assert.match(H["copilot-cli"].notes, /Copilot Memory/);
  assert.match(H["codex-cli"].notes, /Codex Memories/);
  assert.match(H["codex-cli"].description, /Apache-2\.0/);
  assert.match(H["claude-desktop"].notes, /browser built into the app/);
  assert.match(H["windsurf"].notes, /Windsurf Browser/);
  assert.doesNotMatch(H["windsurf"].notes, /limited browser reach/);
  assert.match(P["openclaw"].description, /formerly Clawdbot, then Moltbot, then OpenClaw/);
  assert.match(P["dots"].description, /^OpenAI's/);
  assert.match(P["meta-muse"].description, /Meta's personal AI agent/);
  for (const f of SHIPPED) assert.doesNotMatch(read(f), /limited public detail|public detail is limited|ClawdBot/, `${f} has a stale note`);
});

const FAMILIES = ["claude", "gpt", "gemini", "grok", "other"];
const ALL_BODIES = [...Object.keys(REQUIRED_HARNESSES), ...Object.keys(REQUIRED_PLATFORMS)];

test("brain availability per body: lock-in and multi-model harnesses", () => {
  assert.deepEqual(App.BRAIN_FAMILIES.map((f) => f.id), FAMILIES);
  assert.deepEqual(Object.keys(App.BRAINS).sort(), [...ALL_BODIES].sort(), "every body has brain data");
  const lockedTo = (id, vendor, family) => {
    const b = App.BRAINS[id];
    assert.equal(b.choice, "locked", `${id} is locked`);
    assert.equal(App.choiceLabel(b), `Locked to ${vendor}`);
    for (const f of FAMILIES) assert.equal(b.models[f], f === family ? "Yes" : "No", `${id} ${f}`);
  };
  for (const id of ["claude-cli", "claude-code", "claude-desktop"]) lockedTo(id, "Anthropic", "claude");
  lockedTo("codex-cli", "OpenAI", "gpt");
  lockedTo("grok-app", "xAI", "grok");
  lockedTo("gemini-cli", "Google", "gemini");
  for (const id of ["cursor", "copilot-ide", "copilot-cli"]) {
    assert.equal(App.BRAINS[id].choice, "multi", `${id} is multi-model`);
    for (const f of ["claude", "gpt", "gemini", "grok"]) assert.equal(App.BRAINS[id].models[f], "Yes", `${id} offers ${f}`);
  }
  assert.equal(App.BRAINS["grok-build"].choice, "multi");
  assert.equal(App.BRAINS["windsurf"].choice, "multi");
  assert.equal(App.BRAINS["openclaw"].choice, "multi");
  assert.equal(App.BRAINS["letta"].choice, "multi");
  assert.equal(App.BRAINS["hermes"].choice, "multi");
  assert.deepEqual(App.BRAINS["hermes"].models, { claude: "Yes", gpt: "Yes", gemini: "Varies", grok: "Varies", other: "Yes" });
  for (const id of ["meta-muse", "dots", "grok-bot", "lindy"]) {
    assert.equal(App.BRAINS[id].choice, "varies", `${id} varies`);
    for (const f of FAMILIES) assert.equal(App.BRAINS[id].models[f], "Varies");
  }
  for (const [id, b] of Object.entries(App.BRAINS)) {
    assert.ok(b.note && b.note.length > 15, `${id} has a brain note`);
    assert.doesNotMatch(b.note, /\d+\.\d/, `${id} brain note avoids version numbers`);
  }
});

test("brain table in section 2 mirrors the brain data, with one row per body", () => {
  const sec = sectionHtml("brain");
  assert.match(sec, /<table class="matrix brain-matrix" id="brain-matrix">/, "reuses the matrix highlight styles");
  const head = sec.slice(sec.indexOf("<thead>"), sec.indexOf("</thead>"));
  const cols = [...head.matchAll(/<th scope="col"[^>]*>([^<]+)<\/th>/g)].map((m) => m[1].trim());
  assert.deepEqual(cols, ["Body", "Brain choice", "Claude", "GPT", "Gemini", "Grok", "Other"]);
  const brainRows = [...sec.matchAll(/<tr data-kind="(harness|platform)" data-body="([a-z0-9-]+)">([\s\S]*?)<\/tr>/g)];
  assert.deepEqual(brainRows.map((m) => m[2]), ALL_BODIES, "same bodies, same order as section 1");
  for (const [, kind, id, body] of brainRows) {
    assert.equal(kind, REQUIRED_HARNESSES[id] ? "harness" : "platform", `${id} kind`);
    assert.match(body, new RegExp(`<button type="button" class="harness-btn body-btn" data-kind="${kind}" data-body="${id}" aria-pressed="false">`));
    const b = App.BRAINS[id];
    const choice = body.match(/<span class="choice (\w+)">([^<]+)<\/span>/);
    assert.equal(choice[1], b.choice, `${id} choice class`);
    assert.equal(choice[2], App.choiceLabel(b), `${id} choice label`);
    assert.deepEqual(cellsOf(body), FAMILIES.map((f) => b.models[f]), `${id} family cells`);
  }
});

test("brain panel: chips for every family, a status badge and a note", () => {
  const sec = sectionHtml("brain");
  assert.match(sec, /id="brain-panel"/);
  assert.match(sec, /id="brain-choice"/);
  assert.match(sec, /id="brain-note"/);
  const chips = [...sec.matchAll(/<li class="brain-chip" data-brain="(\w+)">/g)].map((m) => m[1]);
  assert.deepEqual(chips, FAMILIES);
  assert.match(css, /\.brain-chip\[data-state="yes"\]/);
  assert.match(css, /\.brain-chip\[data-state="no"\][^{]*\{[^}]*opacity/);
  assert.match(appJs, /Not available/);
  assert.match(appJs, /Available/);
});

test("deep links: harness, platform, both, the muse alias and plain anchors", () => {
  assert.deepEqual(App.parseHash("#harness=cursor", ""), { harness: "cursor", platform: null, aliased: false, tip: null });
  assert.deepEqual(App.parseHash("#platform=openclaw", ""), { harness: null, platform: "openclaw", aliased: false, tip: null });
  assert.deepEqual(App.parseHash("#harness=cursor&platform=openclaw", ""), { harness: "cursor", platform: "openclaw", aliased: false, tip: null });
  assert.deepEqual(App.parseHash("#platform=muse", ""), { harness: null, platform: "meta-muse", aliased: true, tip: null });
  assert.deepEqual(App.parseHash("#harness=nope&platform=nope", ""), { harness: null, platform: null, aliased: false, tip: null });
  assert.deepEqual(App.parseHash("", "?harness=codex-cli"), { harness: "codex-cli", platform: null, aliased: false, tip: null });
  assert.equal(App.parseHash("#body", ""), null, "the skip-link anchor leaves selections alone");
  for (const id of ALL_BODIES) {
    const key = REQUIRED_HARNESSES[id] ? "harness" : "platform";
    assert.equal(App.parseHash(`#${key}=${id}`, "")[key], id, `#${key}=${id}`);
  }
  assert.match(html, /#harness=cursor&amp;platform=openclaw/, "footer documents the combined link");
});

test("no leftover creature or grip code (octopus bodies appear only in the agentic and colony figures)", () => {
  const banned = /crab|fish|tentacle|pincer|grip|fumble|rules\.js|window\.BBH/i;
  for (const f of SHIPPED) assert.doesNotMatch(read(f), banned, `${f} has leftovers`);
  assert.ok(!existsSync(join(root, "rules.js")), "rules.js removed");
  const octopus = [...html.matchAll(/octopus/gi)].map((m) => m.index);
  const inFigure = (i, id) => {
    const s = html.indexOf(`id="${id}"`);
    return i > s && i < html.indexOf("</figure>", s);
  };
  assert.ok(octopus.length > 0 && octopus.every((i) => inFigure(i, "body-type-agentic") || inFigure(i, "body-type-colony")), "octopus only in the agentic and colony figures");
  assert.doesNotMatch(appJs + css, /octopus/i, "no octopus logic in app.js or styles.css");
});

test("section 1 introduces the three body types with accessible figures, before the matrices", () => {
  const sec = sectionHtml("body");
  const types = sec.indexOf(">Three body types</h3>");
  assert.ok(types > 0 && types < sec.indexOf(">Coding harnesses</h3>"), "body types come before the coding matrix");
  assert.ok(sec.indexOf('id="body-type-simple"') < sec.indexOf('id="body-type-agentic"') && sec.indexOf('id="body-type-agentic"') < sec.indexOf('id="body-type-colony"'), "simple, agentic, colony in order");
  for (const [type, name, title] of [["simple", "Simple chat body", /human figure that listens with its ears, answers with its mouth/], ["agentic", "Fully agentic body", /octopus with many arms/], ["colony", "Colony", /octopus bodies linked by a mycelial mesh network/]]) {
    const start = sec.indexOf(`id="body-type-${type}"`);
    assert.ok(start > 0, `${type} figure`);
    const fig = sec.slice(start, sec.indexOf("</figure>", start));
    assert.match(fig, new RegExp(`<svg class="bt-figure[^"]*"[^>]*role="img"[^>]*aria-labelledby="bt-${type}-title bt-${type}-desc"`), `${type} svg is an accessible image`);
    assert.match(fig, new RegExp(`<title id="bt-${type}-title">[^<]*</title>`));
    assert.match(fig, title);
    assert.match(fig, new RegExp(`<h4 class="bt-name">${name}</h4>`));
  }
  const simple = text(sec.slice(sec.indexOf('id="body-type-simple"'), sec.indexOf('id="body-type-agentic"')));
  assert.match(simple, /you ask/);
  assert.match(simple, /it answers/);
  const agentic = sec.slice(sec.indexOf('id="body-type-agentic"'), sec.indexOf('id="body-type-colony"'));
  for (const arm of ["shell", "files", "browser", "MCP", "schedules", "sub-agents"]) assert.match(agentic, new RegExp(`<text class="bt-label"[^>]*>${arm}</text>`), `octopus arm ${arm}`);
  assert.match(css, /\.body-types\s*\{[^}]*grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/, "three figures side by side on wide screens");
  assert.match(css, /@media \(max-width: 860px\)[\s\S]*?\.body-types\s*\{\s*grid-template-columns:\s*minmax\(0, 1fr\)/, "figures stack on mobile");
  assert.match(css, /\.bt-figure\s*\{[^}]*width:\s*100%[^}]*height:\s*auto/, "figures scale down to fit 390px");
});

const figureHtml = (type) => {
  const start = html.indexOf(`id="body-type-${type}"`);
  return html.slice(start, html.indexOf("</figure>", start));
};

test("simple chat figure talks with its head: ears, mouth, chat bubbles and two standard tools", () => {
  const fig = figureHtml("simple");
  const svg = fig.slice(fig.indexOf("<svg"), fig.indexOf("</svg>"));
  assert.equal([...svg.matchAll(/<ellipse class="bt-ear"/g)].length, 2, "two ears");
  assert.match(svg, /<path class="bt-mouth" d="[^"]+"/, "a mouth");
  assert.match(svg, /<g class="bt-bubble">[\s\S]*?<rect[\s\S]*?<rect/, "chat bubble motif near the head");
  assert.match(svg, /class="bt-wave"/, "sound waves into the ear");
  assert.match(svg, /<g class="bt-tool">\s*<circle[^>]*\/>\s*<path[^>]*\/>\s*<rect/, "magnifying glass and a document in its hands");
  for (const label of ["you ask", "it answers", "web search", "file upload"]) assert.match(svg, new RegExp(`<text class="bt-label"[^>]*>${label}</text>`), label);
  assert.match(svg, /<desc id="bt-simple-desc">[^<]*ear[^<]*mouth[^<]*magnifying glass for web search[^<]*document for file upload/);
  assert.match(text(fig), /listens with its ears and answers with its mouth/);
  for (const cls of ["bt-ear", "bt-mouth", "bt-wave", "bt-tool"]) assert.match(css, new RegExp(`\\.${cls}\\b`), `${cls} styled`);
});

test("colony figure: several small agentic bodies over a mycelial mesh", () => {
  const fig = figureHtml("colony");
  const svg = fig.slice(fig.indexOf("<svg"), fig.indexOf("</svg>"));
  assert.match(svg, /<svg class="bt-figure bt-colony"/);
  const heads = svg.slice(svg.indexOf('<g class="bt-head">'), svg.indexOf("</g>", svg.indexOf('<g class="bt-head">')));
  assert.ok([...heads.matchAll(/<ellipse/g)].length >= 3, "at least three bodies");
  assert.match(svg, /<g class="bt-mesh">[\s\S]*?<path/, "mesh network");
  assert.match(svg, /<g class="bt-node">[\s\S]*?<circle/, "mesh nodes");
  assert.ok(svg.indexOf('class="bt-mesh"') < svg.indexOf('class="bt-head"'), "mesh drawn behind the bodies");
  assert.match(svg, /<desc id="bt-colony-desc">[^<]*shared memory and messages/);
  assert.match(text(fig), /\bColony\b/);
  assert.match(text(fig), /multi-agent/);
  assert.match(css, /\.bt-mesh path/);
});

test("coding harnesses are a sub-label inside the fully agentic type, not a fourth type", () => {
  const fig = figureHtml("agentic");
  const sub = fig.match(/<p class="bt-sub" id="bt-sub-coding">([\s\S]*?)<\/p>/);
  assert.ok(sub, "coding sub-label under the agentic figure");
  assert.match(text(sub[1]), /Coding harnesses/);
  assert.match(text(sub[1]), /agentic body specialized for code: its arms hold dev tools \(editor, shell, git, tests\)/);
  assert.equal([...html.matchAll(/<figure class="body-type"/g)].length, 3, "exactly three body-type figures");
  assert.match(css, /\.bt-sub\b/);
});

// Colony members, from the Multi-agent column of the agentic matrix and the sources behind it.
const EXPECTED_COLONY = { openclaw: "yes", hermes: "yes", "grok-bot": "yes", letta: "yes", dots: "partial" };

test("colony membership follows the Multi-agent column, with Dots as Partial", () => {
  assert.deepEqual(App.COLONY, EXPECTED_COLONY);
  const multi = AGENT_COLUMNS.indexOf("Multi-agent");
  for (const [id, level] of Object.entries(App.COLONY)) {
    assert.equal(App.BODY_TYPES[id], "agentic", `${id} is an agentic body`);
    const cell = EXPECTED_AGENTIC[id][multi];
    assert.equal(level === "yes" ? "Yes" : "Partial", cell, `${id} colony level matches its Multi-agent cell`);
  }
  for (const [id, cells] of Object.entries(EXPECTED_AGENTIC)) {
    if (cells[multi] === "Yes") assert.ok(App.COLONY[id], `${id} has Multi-agent = Yes, so it is in the colony`);
    if (cells[multi] === "Varies") assert.ok(!App.COLONY[id], `${id} is not confirmed, so it is not in the colony`);
  }
  assert.ok(!App.COLONY.lindy, "Lindy's multi-agent support is not confirmed");
  const start = html.indexOf('id="bt-list-colony"');
  const list = html.slice(start, html.indexOf("</ul>", start));
  const items = [...list.matchAll(/<button type="button" class="type-btn" data-kind="platform" data-body="([a-z0-9-]+)" aria-pressed="false">([\s\S]*?)<\/button>/g)];
  assert.deepEqual(items.map((m) => m[1]).sort(), Object.keys(EXPECTED_COLONY).sort(), "colony list matches COLONY");
  for (const [, id, body] of items) {
    assert.equal(/class="btype partial">Partial</.test(body), App.COLONY[id] === "partial", `${id} Partial marker`);
  }
  assert.deepEqual(App.COLONY_LABELS, { yes: "Colony", partial: "Colony: Partial" });
  assert.match(appJs, /btype colony/, "detail card shows a colony badge");
  assert.match(css, /\.btype\.colony/);
});

// Every Partial / Varies pill in the three tables, keyed "<row id>:<column id>".
const tipKeysIn = (tableId, rowRe, cols) => {
  const start = html.indexOf(`id="${tableId}"`);
  const table = html.slice(start, html.indexOf("</table>", start));
  const keys = [];
  for (const m of table.matchAll(rowRe)) {
    const cells = [...m[2].matchAll(/<td>([\s\S]*?)<\/td>/g)].map((c) => c[1]);
    assert.equal(cells.length, cols.length, `${m[1]} cell count in #${tableId}`);
    cells.forEach((c, i) => { if (/class="(?:v (?:partial|varies)|choice varies)"/.test(c)) keys.push(`${m[1]}:${cols[i]}`); });
  }
  return keys;
};
const PILL_KEYS = [
  ...tipKeysIn("matrix", /<tr data-harness="([a-z0-9-]+)">([\s\S]*?)<\/tr>/g, App.CAPS.map((c) => c.id)),
  ...tipKeysIn("agent-matrix", /<tr data-platform="([a-z0-9-]+)">([\s\S]*?)<\/tr>/g, App.AGENT_CAPS.map((c) => c.id)),
  ...tipKeysIn("brain-matrix", /<tr data-kind="(?:harness|platform)" data-body="([a-z0-9-]+)">([\s\S]*?)<\/tr>/g, ["choice", ...FAMILIES])
];

test("every Partial and Varies pill in all three tables has a pop-up explanation, and Yes/No have none", () => {
  assert.ok(PILL_KEYS.length >= 50, `found ${PILL_KEYS.length} pills`);
  for (const key of PILL_KEYS) {
    const tip = App.TIPS[key];
    assert.ok(typeof tip === "string" && tip.length > 25, `${key} has an explanation`);
    assert.doesNotMatch(tip, /\d+\.\d/, `${key} avoids version numbers`);
  }
  assert.deepEqual(Object.keys(App.TIPS).sort(), [...PILL_KEYS].sort(), "no explanations for Yes/No or missing cells");
  for (const key of ["claude-desktop:headless", "copilot-ide:headless", "dots:multi", "codex-cli:gui", "grok-build:gemini", "letta:voice"]) assert.ok(PILL_KEYS.includes(key), key);
  assert.match(App.TIPS["dots:multi"], /more dots per person are described as future/);
  assert.match(App.TIPS["copilot-ide:headless"], /Copilot coding agent on GitHub/);
});

test("pill pop-ups are accessible, unclipped and work by hover, focus, tap and Esc", () => {
  assert.match(html, /<div id="pill-tip" class="pill-tip" role="tooltip" hidden><\/div>/);
  assert.ok(html.indexOf('id="pill-tip"') > html.indexOf("</main>"), "rendered outside the scroll containers");
  assert.match(css, /\.pill-tip\s*\{[^}]*position:\s*fixed/, "fixed position so matrix scrollers cannot clip it");
  assert.match(css, /\.pill-tip\s*\{[^}]*max-width:\s*min\(320px, calc\(100vw - 16px\)\)/, "fits a 390px viewport");
  assert.match(appJs, /setAttribute\("tabindex", "0"\)/, "pills become focusable");
  assert.match(appJs, /setAttribute\("aria-describedby", "pill-tip"\)/);
  for (const ev of ["mouseenter", "mouseleave", "focus", "blur", "click", "pointerdown"]) assert.match(appJs, new RegExp(`addEventListener\\("${ev}"`), `${ev} handler`);
  assert.match(appJs, /e\.key === "Escape" && hideTip\(\)/, "Esc closes it");
  assert.match(appJs, /vw - tw - 8/, "clamped inside the viewport");
  assert.match(css, /\.has-tip\b/, "visual cue on pills with details");
});

// The self-check has no DOM, so the detail cards and the brain-choice badge are checked two ways:
// statically (the render code wires their pills to the pure helpers) and by a DOM-less simulation
// that feeds every harness and platform row through the same helpers the render code calls.
const fnBody = (name) => {
  const start = appJs.indexOf(`function ${name}(`);
  assert.ok(start > 0, `${name} in app.js`);
  const next = appJs.indexOf("\n  function ", start + 10);
  return appJs.slice(start, next > 0 ? next : undefined);
};

test("render code: detail-card pills and brain-choice badges get pop-ups from the shared helpers", () => {
  const card = fnBody("renderCard");
  assert.match(card, /setTip\(pill, detailPillTip\(id, g\)\)/, "detail-card value pills");
  assert.match(card, /setTip\(badge, brainChoiceTip\(id\)\)/, "detail-card brain-choice badge");
  assert.match(card, /groupCaps|summarize\(id\)/, "groups come from the matrix row");
  const brain = fnBody("renderBrain");
  assert.match(brain, /setTip\(badge, brainChoiceTip\(lastBody\.id\)\)/, "#brain-choice badge");
  assert.match(brain, /setTip\(badge, null\)/, "no pop-up on the 'Pick a body' placeholder");
  const set = fnBody("setTip");
  for (const a of ['classList.add\\("has-tip"\\)', 'setAttribute\\("tabindex", "0"\\)', 'setAttribute\\("data-tip", tip\\.keys\\)', "wireTip\\(el\\)"]) assert.match(set, new RegExp(a), a);
  const wire = fnBody("wireTip");
  for (const ev of ["mouseenter", "mouseleave", "focus", "blur", "click"]) assert.match(wire, new RegExp(`addEventListener\\("${ev}"`), `${ev} on every pill`);
  assert.match(fnBody("showTip"), /tipEntries\(pill\.getAttribute\("data-tip"\), pill\.getAttribute\("data-tip-text"\)\)/);
  assert.match(fnBody("showTip"), /setAttribute\("aria-describedby", "pill-tip"\)/);
  assert.match(fnBody("showLinkedTip"), /closest\("table"\)/, "a deep-linked key opens the table pill first");
  assert.match(css, /\.pill-tip-list/);
});

test("legends and hint lines stay without pop-ups", () => {
  for (const cls of ["legend", "tip-hint"]) {
    for (const m of html.matchAll(new RegExp(`class="${cls}[^"]*"[\\s\\S]*?</(?:ul|p)>`, "g"))) {
      assert.doesNotMatch(m[0], /data-tip|tabindex/, `${cls} has no pop-up`);
    }
  }
  assert.doesNotMatch(fnBody("tagPills"), /legend|tip-hint/);
});

const isTipValue = (v) => v === "Partial" || v === "Varies";

test("simulated detail cards: every Partial/Varies pill for every harness and platform has a pop-up from TIPS", () => {
  let pills = 0, multi = 0;
  for (const [rowsOf, caps, data] of [[rows, App.CAPS, App.HARNESSES], [platformRows, App.AGENT_CAPS, App.PLATFORMS]]) {
    for (const r of rowsOf) {
      const groups = App.groupCaps(cellsOf(r.body), caps);
      assert.deepEqual(groups.flatMap((g) => g.caps.map((c) => c.id)).sort(), caps.map((c) => c.id).sort(), `${r.id} every cap grouped once`);
      for (const g of groups) {
        const tip = App.detailPillTip(r.id, g);
        if (!isTipValue(g.value)) { assert.equal(tip, null, `${r.id} ${g.value} has no pop-up`); continue; }
        pills++;
        assert.ok(tip && tip.keys, `${r.id} ${g.value} pill has data-tip`);
        const keys = tip.keys.split(" ");
        assert.deepEqual(keys, g.caps.map((c) => `${r.id}:${c.id}`), `${r.id} ${g.value}: one key per listed capability`);
        const entries = App.tipEntries(tip.keys);
        assert.equal(entries.length, g.caps.length, `${r.id} ${g.value}: one entry per capability`);
        entries.forEach((e, i) => {
          assert.ok(e.text.length > 0, `${e.key} non-empty`);
          assert.equal(e.text, App.TIPS[e.key], `${e.key} text is the matrix text`);
          assert.equal(e.label, g.caps[i].label, `${e.key} labelled with its capability`);
        });
        assert.equal(tip.title, `${data[r.id].name} · ${g.caps.map((c) => c.label).join(", ")}: ${g.value}`);
        if (keys.length > 1) multi++;
      }
    }
  }
  assert.ok(pills >= 15, `found ${pills} detail-card pills`);
  assert.ok(multi >= 1, "at least one grouped pill");
  const desk = App.groupCaps(cellsOf(rows.find((r) => r.id === "claude-desktop").body), App.CAPS).find((g) => g.value === "Partial");
  assert.equal(App.detailPillTip("claude-desktop", desk).title, "Claude desktop app · file edit, shell, headless / CI: Partial");
  const dots = App.groupCaps(cellsOf(platformRows.find((r) => r.id === "dots").body), App.AGENT_CAPS).find((g) => g.value === "Partial");
  assert.deepEqual(App.tipEntries(App.detailPillTip("dots", dots).keys).map((e) => e.text), [App.TIPS["dots:multi"]], "single-cap pill uses that cell's text");
});

test("simulated brain-choice badges: Varies badges use the brain table's explanation, others have none", () => {
  for (const id of ALL_BODIES) {
    const b = App.BRAINS[id];
    const tip = App.brainChoiceTip(id);
    if (b.choice !== "varies") { assert.equal(tip, null, `${id} ${App.choiceLabel(b)} badge has no pop-up`); continue; }
    assert.equal(tip.keys, `${id}:choice`);
    assert.ok(PILL_KEYS.includes(tip.keys), `${id} badge key matches its brain-table pill`);
    const entries = App.tipEntries(tip.keys, tip.text);
    assert.equal(entries.length, 1);
    assert.equal(entries[0].text, App.TIPS[`${id}:choice`], `${id} badge uses the brain-table text`);
    assert.ok(entries[0].text.includes(b.note), `${id} text matches the note shown beside the badge`);
    assert.match(tip.title, /brain choice: Varies$/);
  }
  assert.equal(App.tipEntries("x:choice", "Shown note.")[0].text, "Shown note.", "fallback to the shown note when no TIPS entry exists");
});

test("deep link #tip=<row>:<column> opens a pop-up and is documented", () => {
  assert.equal(App.parseHash("#tip=cursor:headless", "").tip, "cursor:headless");
  assert.equal(App.parseHash("#tip=cursor%3Aheadless", "").tip, "cursor:headless");
  assert.equal(App.parseHash("#harness=cursor&tip=dots:multi", "").harness, "cursor");
  assert.equal(App.parseHash("#harness=cursor&tip=dots:multi", "").tip, "dots:multi");
  assert.equal(App.parseHash("#tip=cursor:file", "").tip, null, "Yes cells have no pop-up");
  assert.equal(App.parseHash("#tip=nope", "").tip, null);
  for (const key of PILL_KEYS) assert.equal(App.parseHash(`#tip=${key}`, "").tip, key);
  assert.match(read("README.md"), /#tip=<row-id>:<cap-id>/);
  assert.match(html, /#tip=cursor:headless/);
});

test("every harness and platform has a body type, shown under its figure and in the detail card", () => {
  assert.deepEqual(Object.keys(App.BODY_TYPES).sort(), [...ALL_BODIES].sort(), "one body type per body");
  for (const [id, t] of Object.entries(App.BODY_TYPES)) assert.ok(["simple", "agentic", "partial"].includes(t), `${id}: ${t}`);
  assert.deepEqual(Object.keys(App.BODY_TYPE_LABELS).sort(), ["agentic", "partial", "simple"]);
  for (const id of ["claude-code", "codex-cli", "cursor", "openclaw", "hermes"]) assert.equal(App.BODY_TYPES[id], "agentic", id);
  for (const id of ["claude-desktop", "copilot-ide"]) assert.equal(App.BODY_TYPES[id], "partial", id);
  const listIds = (type) => {
    const start = html.indexOf(`id="bt-list-${type}"`);
    return [...html.slice(start, html.indexOf("</ul>", start)).matchAll(/<button type="button" class="type-btn" data-kind="(harness|platform)" data-body="([a-z0-9-]+)" aria-pressed="false">/g)]
      .map((m) => { assert.equal(m[1], REQUIRED_HARNESSES[m[2]] ? "harness" : "platform", `${m[2]} kind`); return m[2]; });
  };
  const simple = listIds("simple"), agentic = listIds("agentic");
  for (const id of ALL_BODIES) {
    const t = App.BODY_TYPES[id];
    assert.equal(simple.includes(id), t !== "agentic", `${id} under the simple figure`);
    assert.equal(agentic.includes(id), t !== "simple", `${id} under the agentic figure`);
  }
  assert.match(html, /Plain chat in any chat app/);
  assert.match(appJs, /detail-type/);
  assert.match(appJs, /Body type: /, "the live announcement names the body type");
  assert.match(css, /\.btype\.partial/);
});

test("Grok chat app: its own row, distinct from Grok Build and Grok Bot, with pop-ups and deep links", () => {
  const H = App.HARNESSES["grok-app"];
  assert.equal(H.name, "Grok chat app");
  assert.match(H.description, /not Grok Build \(xAI's coding agent\) or Grok Bot \(the multi-agent flock platform\)/);
  assert.ok(!App.PLATFORMS["grok-app"], "not an agentic platform");
  assert.notEqual(App.HARNESSES["grok-build"].name, H.name);
  assert.equal(App.PLATFORMS["grok-bot"].name, "Grok Bot");
  const row = rows.find((r) => r.id === "grok-app");
  assert.match(buttonText(row.body), /^Grok chat app xAI$/);
  // Body type: simple chat body, listed only under the simple figure.
  assert.equal(App.BODY_TYPES["grok-app"], "simple");
  assert.ok(!App.COLONY["grok-app"]);
  const list = (type) => { const s = html.indexOf(`id="bt-list-${type}"`); return html.slice(s, html.indexOf("</ul>", s)); };
  assert.match(list("simple"), /data-kind="harness" data-body="grok-app" aria-pressed="false">Grok chat app<\/button>/);
  assert.doesNotMatch(list("agentic") + list("colony"), /grok-app/);
  // Brain table row and data.
  const brain = sectionHtml("brain");
  assert.match(brain, /<tr data-kind="harness" data-body="grok-app">[\s\S]*?<span class="choice locked">Locked to xAI<\/span>/);
  assert.equal(App.choiceLabel(App.BRAINS["grok-app"]), "Locked to xAI");
  assert.equal(App.brainChoiceTip("grok-app"), null, "a locked badge has no pop-up");
  // Every Partial / Varies cell has a pop-up, in the matrix and in the detail card.
  const caps = App.CAPS.map((c) => c.id);
  const tipCaps = EXPECTED_CODING["grok-app"].map((v, i) => (isTipValue(v) ? caps[i] : null)).filter(Boolean);
  assert.deepEqual(tipCaps, ["browser", "headless", "gui", "memory"]);
  assert.deepEqual(Object.keys(App.TIPS).filter((k) => k.startsWith("grok-app:")).sort(), tipCaps.map((c) => `grok-app:${c}`).sort());
  for (const c of tipCaps) assert.ok(PILL_KEYS.includes(`grok-app:${c}`), `${c} pill in the matrix`);
  for (const c of ["headless", "memory"]) assert.match(App.TIPS[`grok-app:${c}`], /Depends on plan, setup or version/);
  for (const k of Object.keys(App.TIPS).filter((k) => k.startsWith("grok-app:"))) assert.doesNotMatch(App.TIPS[k], /Grok Build['’]s|Grok Bot['’]s/);
  const groups = App.groupCaps(cellsOf(row.body), App.CAPS);
  assert.equal(App.detailPillTip("grok-app", groups.find((g) => g.value === "Partial")).title, "Grok chat app · browser, desktop GUI: Partial");
  assert.equal(App.detailPillTip("grok-app", groups.find((g) => g.value === "Varies")).title, "Grok chat app · headless / CI, memory: Varies");
  // MCP is Yes (custom MCP connectors at grok.com/connectors) and shell is No, so neither has a pop-up.
  for (const c of ["mcp", "shell"]) assert.equal(App.parseHash(`#tip=grok-app:${c}`, "").tip, null, `${c} has no pop-up`);
  assert.match(H.notes, /custom MCP/);
  // Deep links.
  assert.deepEqual(App.parseHash("#harness=grok-app", ""), { harness: "grok-app", platform: null, aliased: false, tip: null });
  for (const c of tipCaps) assert.equal(App.parseHash(`#tip=grok-app:${c}`, "").tip, `grok-app:${c}`);
  assert.equal(App.parseHash("#tip=grok-app:voice", "").tip, null, "Yes cell has no pop-up");
  assert.match(read("README.md"), /Grok chat app/);
});

test("Hermes is a verified agentic platform row", () => {
  const P = App.PLATFORMS.hermes;
  assert.equal(P.name, "Hermes");
  assert.match(P.description, /Nous Research's open-source \(MIT\)/);
  assert.equal(App.parseHash("#platform=hermes", "").platform, "hermes");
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
