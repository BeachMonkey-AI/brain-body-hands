# Brain, Body, Hands

A single-page guide to LLM agent systems in human-body terms, based on Zira's guide. The LLM is the **brain** that reasons, the agent harness is the **body** that acts, and tools are what its **hands** hold: the skills and capabilities it can use. The page has a static taxonomy and two interactive capability matrices: one for coding harnesses and one for always-on agentic harnesses.

It's plain HTML, CSS and JavaScript with no build step, backend, CDN, external fonts or libraries. All icons are inline SVG, including the favicon.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure, the taxonomy diagram and both capability matrices (all cell values live here) |
| `styles.css` | Visual design, responsive layout, highlight styles, reduced-motion rules |
| `app.js` | Harness and platform descriptions and notes, selection, detail cards, live announcements, scroll cues and deep links. Also loads in Node via `require` for the tests |
| `tests/selfcheck.mjs` | Headless self-check |

## Sections

1. **The taxonomy.** A static diagram with three aligned rows, each reading *human term → agent term → examples*, with an inline SVG icon:
   - **Brain → LLM model** (reasoning, planning, language): GPT, Claude, Gemini, Grok, Llama.
   - **Body → Agent harness** (runs the loop, holds permissions, reaches files, shells and apps): Claude Code, GitHub Copilot, Cursor, Codex CLI, Gemini CLI, Grok Build, Windsurf.
   - **Tools → Tools and skills** (capabilities the harness lets the model use), each tool mapped to an agent capability: wrench → file edits, hammer → shell commands, power tool → MCP servers and APIs, iPhone → voice and messaging, computer → browser and desktop control.
2. **Bodies compared: harness capabilities.** Two sub-sections, each with its own matrix, detail card and selection:
   - **Coding harnesses.** One row per harness and one column per capability: file edit, shell, browser, MCP, headless/CI, desktop GUI, voice, memory. Harnesses: Claude CLI (`claude -p`, headless), Claude Code, the Claude desktop app, GitHub Copilot (IDE), Copilot CLI, Cursor, OpenAI Codex CLI, Gemini CLI, Grok Build and Windsurf. A legend sits below it.
   - **Agentic harnesses.** Always-on, persistent agent platforms that run agents with their own identity, memory, schedules and channels. Columns: persistent memory, schedules/routines, messaging channels (email, Slack, SMS and chat apps), voice, multi-agent, own identity. Platforms:
     - **OpenClaw** (formerly ClawdBot).
     - **Meta (Muse)**, limited public detail, so every cell is Varies.
     - **Dots**, limited public detail, so every cell is Varies.
     - **Grok Bot**, multi-agent by design.
     - **Lindy** (approximate).
     - **Letta** (approximate).

     Lindy and Letta are well-known always-on / persistent agent platforms added as comparison points. It uses the same legend as the coding matrix.

The coding matrix is **approximate as of December 2026**. The **agentic-harness values are approximate as of December 2026** too, and less certain: these platforms are newer and less documented, so anything uncertain is marked Partial or Varies.

## Matrix legend

| Value | Meaning |
| --- | --- |
| **Yes** | Built in and well documented |
| **Partial** | Limited, indirect (for example through MCP or an extension) or in a sibling product |
| **Varies** | Depends on version, plan or setup, or not confirmed |
| **No** | Not offered |

## Interactions

Both matrices behave the same way and keep separate selections, so one coding harness and one agentic platform can be selected at once.

- Every row is always shown. Each harness or platform name is a toggle button (`aria-pressed`). Click, tap, or press Enter or Space to select it; select it again to clear the selection.
- The selected row gets an accent background and a left accent bar, the other rows in that matrix dim slightly, and the matrix's detail card shows the description, a capability summary grouped by value, and notes. The same treatment applies on desktop, mobile, keyboard and touch.
- A polite live region announces the selection and its capability summary.
- Keyboard: Tab to a name, Up/Down/Home/End to move between the buttons of that matrix, Esc to clear its selection. Focus is always visible.
- On narrow screens each matrix scrolls sideways inside its own container (keyboard-focusable), with the name column pinned, a "swipe or scroll sideways" cue and a right-edge fade while more columns are hidden. The page itself never scrolls sideways.
- Deep links: `index.html#harness=<id>` preselects a coding harness, `index.html#platform=<id>` preselects an agentic platform, and `#harness=<id>&platform=<id>` does both. The hash follows the selections.
  - Harness ids: `claude-cli`, `claude-code`, `claude-desktop`, `copilot-ide`, `copilot-cli`, `cursor`, `codex-cli`, `gemini-cli`, `grok-build`, `windsurf`.
  - Platform ids: `openclaw`, `meta-muse`, `dots`, `grok-bot`, `lindy`, `letta`. The old id `muse` still works as an alias for `meta-muse` and is rewritten in the hash.

## Run locally

Open `index.html` in a browser, either directly from disk (`file://`) or from any static host such as GitHub Pages. All paths are relative.

## Tests

Requires Node (v24 tested):

```
node tests/selfcheck.mjs
```

The self-check uses `node:test` to verify:

- the title, header and both sections, in order
- the taxonomy rows (Brain, Body, Tools) with icons, agent terms and examples, and that the one excluded tool example appears nowhere in the shipped files
- the "Coding harnesses" and "Agentic harnesses" sub-headings, in order, each above its matrix
- the coding harness list is unchanged; every harness has a row with a toggle button, and a description and notes in `app.js`
- the coding matrix columns, one legend value per cell, the legend itself and the "approximate as of December 2026" note on the page and in this README
- the agentic platforms OpenClaw, Meta (Muse), Dots, Grok Bot, Lindy and Letta as separate rows with toggle buttons, in order, with Lindy and Letta marked approximate, and the `muse` deep-link alias
- the agentic matrix has only the platform column and the capability columns (no per-platform agent list), and no personal agent names appear in the shipped files or this README
- the agentic capability columns, one legend value per cell, matching data in `app.js`, and the agentic "approximate as of December 2026" note on the page and in this README
- the accessibility hooks for both matrices: live region, detail cards, focusable scroll regions, scroll cues, selection and dimming styles, focus styles
- no leftover code from earlier versions of the model
- no external http(s) assets, relative asset paths, the inline SVG favicon, the responsive viewport and reduced-motion rules
