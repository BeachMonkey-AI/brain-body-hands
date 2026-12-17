# Brain, Body, Hands

A single-page guide to LLM agent systems in human-body terms, based on Zira's guide. It starts with the **body**, the agent harness people actually install and use, because the body decides which **brain** (the LLM that reasons) you can run and which **tools** its hands can hold (the skills and capabilities it can use).

It's plain HTML, CSS and JavaScript with no build step, backend, CDN, external fonts or libraries. All icons are inline SVG, including the favicon.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure, the three sections, both capability matrices and the brain table (all cell values live here) |
| `styles.css` | Visual design, responsive layout, highlight styles, brain chips, reduced-motion rules |
| `app.js` | Harness and platform descriptions and notes, brain availability per body, body types and colony membership, pill pop-up texts and behaviour, selection, detail cards, brain panel, live announcements, scroll cues and deep links. Also loads in Node via `require` for the tests |
| `tests/selfcheck.mjs` | Headless self-check |

## Sections

1. **The body: pick a harness.** Opens with the taxonomy row *Body → Agent harness* (runs the loop, holds permissions, reaches files, shells and apps), then the three body types and two selectable matrices:
   - **Three body types.** Three inline SVG figures (accessible images with a title and description), side by side on wide screens and stacked on mobile (no sideways page scroll at 390px):
     - **Simple chat body**: a human figure whose head is the chat interface. It listens with its ears (a "you ask" chat bubble with sound waves going into one ear) and answers with its mouth (an "it answers" bubble), one turn at a time. Its two hands hold standard chat tools: a magnifying glass for web search and a document for file upload. Listed under it: plain chat in any chat app, plus the bodies that also have a plain chat mode.
     - **Fully agentic body**: an octopus whose arms are labelled shell, files, browser, MCP, schedules and sub-agents; it works autonomously. A sub-label marks the **coding harnesses** as an agentic body specialized for code, whose arms hold dev tools (editor, shell, git, tests). They are not a separate body type.
     - **Colony**: three small octopus bodies over a mycelial mesh network that carries shared memory and messages, standing for multi-agent systems. Listed only where the agentic matrix's Multi-agent cell and its sources support it: OpenClaw (multiple isolated agents routed by bindings), Hermes (isolated subagents for parallel work), Grok Bot (Bots that work together as a flock) and Letta (agents that share memory and message each other, plus subagents), with Dots marked **Partial** (parallel background agents, but more dots per person are described as future). Lindy (multi-agent not confirmed) and Meta (Muse) (Varies) are not listed.
     - Every harness and platform has a body type: Claude CLI, Claude Code, Copilot CLI, Cursor, Codex CLI, Gemini CLI, Grok Build, Windsurf and all agentic platforms are **fully agentic**; the Claude desktop app and GitHub Copilot (IDE) are **Partial** (they offer both a plain chat and an agent mode) and are listed under both the simple and the agentic figure. The Grok chat app is a **simple chat body** (no agentic features confirmed from xAI's sources) and is listed under the simple figure only. Colony members also appear under the colony figure. The names under each figure are buttons that select that body, the detail card shows a body-type badge (plus a **Colony** or **Colony: Partial** badge), and the figures for the selected body's types are highlighted.
   - **Coding harnesses.** Columns: file edit, shell, browser, MCP, headless/CI, desktop GUI, voice, memory. Harnesses: Claude CLI (`claude -p`, headless), Claude Code, the Claude desktop app, the Grok chat app, GitHub Copilot (IDE), Copilot CLI, Cursor, OpenAI Codex CLI, Gemini CLI, Grok Build and Windsurf. A legend sits below it.
     - The **Grok chat app** is xAI's consumer Grok chat (grok.com on the web, the iOS and Android apps, and Grok inside X). It sits next to the Claude desktop app as a chat app for comparison. It is not Grok Build (xAI's coding agent, its own row in this matrix) or Grok Bot (the multi-agent flock platform in the agentic matrix), and none of their features are counted for it.
   - **Agentic harnesses.** Always-on, persistent agent platforms. Columns: persistent memory, schedules/routines, messaging channels, voice, multi-agent, own identity. Platforms: OpenClaw (formerly Clawdbot, then Moltbot), Hermes (Nous Research's open-source Hermes Agent), Meta (Muse) from Meta, Dots from OpenAI, Grok Bot, Lindy (approximate) and Letta (approximate). Lindy and Letta are well-known comparison points.
2. **The brain: models for the chosen body.** Opens with the taxonomy row *Brain → LLM model* (reasoning, planning, language). A brain panel shows the selected body, a badge (**Locked to &lt;vendor&gt;**, **Multi-model** or **Varies**) and one chip per model family (Claude, GPT, Gemini, Grok, other models): available families are highlighted, unavailable ones are greyed out and struck through, unconfirmed ones are dashed, and every chip also says its state in text. A note explains that you can swap the brain only where the body lets you. Below it, the **Brain options per body** table lists every body and the families it can run.
3. **The hands: tools.** The taxonomy row *Tools → Tools and skills*, each tool mapped to a capability column of section 1: wrench → file edits, hammer → shell commands, power tool → MCP servers and APIs, iPhone → voice and messaging, computer → browser and desktop control.

### Brain availability per body

Model families, not versions, from each vendor's own docs:

| Body | Brain choice | Families |
| --- | --- | --- |
| Claude CLI, Claude Code, Claude desktop app | Locked to Anthropic | Claude |
| Grok chat app | Locked to xAI | Grok |
| OpenAI Codex CLI | Locked to OpenAI | GPT |
| Gemini CLI | Locked to Google | Gemini (and Google's Gemma) |
| GitHub Copilot (IDE), Copilot CLI | Multi-model | Claude, GPT, Gemini, Grok and others |
| Cursor | Multi-model | Claude, GPT, Gemini, Grok and Cursor's own |
| Grok Build | Multi-model | Grok, plus Claude and GPT through admin-enabled models or your own key; Gemini and others not confirmed |
| Windsurf | Multi-model | Claude, GPT, Gemini and Cognition's own; Grok not confirmed |
| OpenClaw, Letta | Multi-model | Claude, GPT, Gemini, Grok, open-weight and local models |
| Hermes | Multi-model | Claude, GPT, Nous Portal, OpenRouter and your own endpoint; Gemini and Grok not confirmed by name |
| Meta (Muse), Dots, Grok Bot, Lindy | Varies | The vendor does not say which model it uses |

The coding matrix is **approximate as of December 2026**. The **agentic-harness values are approximate as of December 2026** too, and model availability is approximate as of the same date. Anything not confirmed from official sources is marked Partial or Varies.

## Matrix legend

| Value | Meaning |
| --- | --- |
| **Yes** | Built in and well documented |
| **Partial** | Limited, indirect (for example through MCP or an extension) or in a sibling product |
| **Varies** | Depends on version, plan or setup, or not confirmed |
| **No** | Not offered |

In the brain table, Yes means the family is offered, No means it is not (the body is locked to another vendor), and Varies means it was not confirmed.

### Pill pop-ups

Every **Partial** and **Varies** pill in the coding matrix, the agentic matrix and the brain table (including the Varies brain-choice badges) has a short pop-up that says why that cell is Partial or Varies for that product, drawn from the notes and sources behind the tables. Where the reason is not known it says so (depends on plan, setup or version). Yes and No pills have none. The texts live in `TIPS` in `app.js`, keyed `<row-id>:<cap-id>`.

The selected product's detail cards have the same pop-ups on their Partial and Varies pills. A detail-card pill that groups several capabilities (for example "file edit, shell, headless / CI") lists the matrix text for each one, labelled with its capability name; a pill for one capability shows that cell's text. The Varies brain-choice badge in section 2 (`#brain-choice`) and in the detail card's brain line uses the brain table's explanation for that product. The legends and hint lines have no pop-ups.

- Pills with a pop-up show a dotted underline and a small "i" mark.
- Mouse: hover a pill (the pop-up stays while the pointer moves onto it); click pins it open.
- Keyboard: the pills are focusable (`tabindex="0"`); focusing one shows its pop-up, Esc closes it.
- Touch: tap a pill to open it, tap it again or anywhere else to close it.
- One shared `role="tooltip"` element is linked with `aria-describedby` while open. It is fixed-positioned outside the scrollable tables, so it is never clipped, and it is kept inside the viewport.

## Interactions

- Every row is always shown. Each harness or platform name is a toggle button (`aria-pressed`). Click, tap, or press Enter or Space to select it; select it again to clear the selection.
- The selected row gets an accent background and a left accent bar, the other rows dim slightly, and the matrix's detail card shows the description, the brain choice, a capability summary grouped by value, and notes. The same treatment applies on desktop, mobile, keyboard and touch.
- One coding harness and one agentic platform can be selected at once. The most recent selection drives the brain panel in section 2; clearing it falls back to the other selection.
- The names under the two body-type figures are the same selection too (Up/Down/Home/End move within each list, Esc clears).
- The brain table rows are the same selection: selecting a row there selects it in section 1 and the reverse, and both tables highlight the selected bodies.
- A polite live region announces the selection, its brain choice and its capability summary.
- Keyboard: Tab to a name, Up/Down/Home/End to move between the buttons of that table, Esc to clear its selection. Focus is always visible.
- On narrow screens each table scrolls sideways inside its own keyboard-focusable container, with the name column pinned, a "swipe or scroll sideways" cue and a right-edge fade while more columns are hidden. The page itself never scrolls sideways (checked at 390px).
- Deep links: `index.html#harness=<id>` preselects a coding harness, `index.html#platform=<id>` preselects an agentic platform, and `#harness=<id>&platform=<id>` does both (the harness then drives the brain panel). The hash follows the selections. Plain anchors such as the skip link's `#body` leave selections alone.
  - Harness ids: `claude-cli`, `claude-code`, `claude-desktop`, `grok-app`, `copilot-ide`, `copilot-cli`, `cursor`, `codex-cli`, `gemini-cli`, `grok-build`, `windsurf`.
  - Platform ids: `openclaw`, `hermes`, `meta-muse`, `dots`, `grok-bot`, `lindy`, `letta`. The old id `muse` still works as an alias for `meta-muse` and is rewritten in the hash.
  - `#tip=<row-id>:<cap-id>` opens one pill pop-up on load, for screenshots, scrolling the pill into view. Row ids are the harness and platform ids above. Cap ids: `file`, `shell`, `browser`, `mcp`, `headless`, `gui`, `voice`, `memory` (coding matrix); `memory`, `schedules`, `channels`, `voice`, `multi`, `identity` (agentic matrix); `choice`, `claude`, `gpt`, `gemini`, `grok`, `other` (brain table). Examples: `#tip=cursor:headless`, `#tip=dots:multi`, `#tip=grok-build:gemini`. It combines with selections, e.g. `#platform=dots&tip=dots:multi`. Only Partial and Varies cells have a pop-up; other keys are ignored. When the selected product's detail card or brain panel shows a pill with the same key, the table pill opens.

## Run locally

Open `index.html` in a browser, either directly from disk (`file://`) or from any static host such as GitHub Pages. All paths are relative.

## Tests

Requires Node (v24 tested):

```
node tests/selfcheck.mjs
```

The self-check uses `node:test` to verify:

- the title, the header summary leading with the body, and the three sections in order (Body, Brain, Tools) with matching section numbers
- each section's taxonomy row with its icon, terms and examples, and that the one excluded tool example appears nowhere in the shipped files
- the lock-in line is present and the old line claiming any model can be swapped into any body is gone
- the "Coding harnesses" and "Agentic harnesses" sub-headings in section 1, each above its matrix
- the three body types before the matrices, as accessible SVG images that stack on mobile: the simple chat figure (two ears, a mouth, chat bubbles and sound waves, a magnifying glass for web search and a document for file upload, with the you ask / it answers labels), the agentic octopus with labelled arms and its coding-harness sub-label (no fourth type), and the colony figure (three bodies drawn over a mycelial mesh with nodes)
- every harness and platform has a body type, each is listed under the right figure (Partial under both), and the detail card and announcement show it
- colony membership: it matches the agentic Multi-agent column (every Yes is in, Varies is out, Dots is Partial, Lindy is out), the colony list matches the data with the right Partial markers, and the colony badge is styled
- a pop-up explanation for every Partial and Varies pill in all three tables (and none for Yes/No), the tooltip's accessibility and positioning hooks (role, `aria-describedby`, focusable pills, hover, focus, tap, tap-elsewhere and Esc handlers, fixed position, viewport clamping) and the `#tip=` deep link
- pop-ups on the detail-card and brain-choice pills: the self-check has no DOM, so it checks that the render code wires those pills to the shared pop-up helpers, then simulates the detail card of every harness and platform and the brain-choice badge of every body without a DOM, asserting each Partial or Varies pill gets a `data-tip` and a non-empty explanation from `TIPS` (one labelled entry per grouped capability); legends and hint lines stay without pop-ups
- the Hermes row, its verified cells and its brain data
- the Grok chat app row (`grok-app`): next to the Claude desktop app in the coding matrix, distinct from Grok Build and Grok Bot, a simple chat body under the simple figure only, locked to xAI in the brain table, a pop-up on every Partial and Varies cell in the matrix and detail card, and its `#harness=grok-app` and `#tip=grok-app:<cap>` deep links
- every coding harness and agentic platform has a row with a toggle button, plus a description and notes in `app.js`
- the matrix columns, one legend value per cell, and every cell matching the verified values
- the corrected descriptions and notes (Grok Build, Gemini CLI, Copilot, Codex, Claude desktop, Windsurf, OpenClaw lineage, Dots from OpenAI, Meta (Muse) from Meta)
- brain availability per body: Claude bodies locked to Anthropic, Codex CLI to OpenAI, Gemini CLI to Google, Cursor and Copilot multi-model, and the rest as listed above, with no version numbers in the notes
- the brain table mirrors that data row for row, and the brain panel has a chip per model family with available and unavailable styles
- deep links: `#harness=`, `#platform=`, `#tip=`, combinations, the `muse` alias, unknown ids and plain anchors
- the "approximate as of December 2026" notes on the page and in this README
- the accessibility hooks: live region, detail cards, focusable scroll regions, scroll cues, selection and dimming styles, focus styles
- no leftover code from earlier versions (octopus bodies appear only in the agentic and colony figures), no external http(s) assets, relative asset paths, the inline SVG favicon, the responsive viewport and reduced-motion rules
