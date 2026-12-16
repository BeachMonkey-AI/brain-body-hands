# Brain, Body, Hands

A single-page guide to LLM agent systems in human-body terms, based on Zira's guide. The LLM is the **brain** that reasons, the agent harness is the **body** that acts, and tools are what its **hands** hold: the skills and capabilities it can use. The page has a static taxonomy and an interactive capability matrix of real agent harnesses.

It's plain HTML, CSS and JavaScript with no build step, backend, CDN, external fonts or libraries. All icons are inline SVG, including the favicon.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure, the taxonomy diagram and the capability matrix (all cell values live here) |
| `styles.css` | Visual design, responsive layout, highlight styles, reduced-motion rules |
| `app.js` | Harness descriptions and notes, selection, detail card, live announcements, scroll cue and deep links. Also loads in Node via `require` for the tests |
| `tests/selfcheck.mjs` | Headless self-check |

## Sections

1. **The taxonomy.** A static diagram with three aligned rows, each reading *human term → agent term → examples*, with an inline SVG icon:
   - **Brain → LLM model** (reasoning, planning, language): GPT, Claude, Gemini, Grok, Llama.
   - **Body → Agent harness** (runs the loop, holds permissions, reaches files, shells and apps): Claude Code, GitHub Copilot, Cursor, Codex CLI, Gemini CLI, Grok Build, Windsurf.
   - **Tools → Tools and skills** (capabilities the harness lets the model use), each tool mapped to an agent capability: wrench → file edits, hammer → shell commands, power tool → MCP servers and APIs, iPhone → voice and messaging, computer → browser and desktop control.
2. **Bodies compared: harness capabilities.** A matrix with one row per harness and one column per capability: file edit, shell, browser, MCP, headless/CI, desktop GUI, voice, memory. Harnesses: Claude CLI (`claude -p`, headless), Claude Code, the Claude desktop app, GitHub Copilot (IDE), Copilot CLI, Cursor, OpenAI Codex CLI, Gemini CLI, Grok Build and Windsurf. A legend and a detail card sit below it.

The capability matrix is **approximate as of December 2026**. These products change quickly, so anything uncertain is marked Partial or Varies.

## Matrix legend

| Value | Meaning |
| --- | --- |
| **Yes** | Built in and well documented |
| **Partial** | Limited, indirect (for example through MCP or an extension) or in a sibling product |
| **Varies** | Depends on version, plan or setup, or not confirmed |
| **No** | Not offered |

## Interactions

- Every harness is always shown. Each harness name is a toggle button (`aria-pressed`). Click, tap, or press Enter or Space to select it; select it again to clear the selection.
- The selected row gets an accent background and a left accent bar, the other rows dim slightly, and a detail card shows the harness description, a capability summary grouped by value, and notes. The same treatment applies on desktop, mobile, keyboard and touch.
- A polite live region announces the selection and its capability summary.
- Keyboard: Tab to a harness, Up/Down/Home/End to move between harness buttons, Esc to clear the selection. Focus is always visible.
- On narrow screens the matrix scrolls sideways inside its own container (keyboard-focusable), with the harness column pinned, a "swipe or scroll sideways" cue and a right-edge fade while more columns are hidden. The page itself never scrolls sideways.
- Deep link: `index.html#harness=<id>` preselects a harness. Ids: `claude-cli`, `claude-code`, `claude-desktop`, `copilot-ide`, `copilot-cli`, `cursor`, `codex-cli`, `gemini-cli`, `grok-build`, `windsurf`. The hash follows the selection.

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
- every required harness has a row with a toggle button, and a description and notes in `app.js`
- the matrix columns, one legend value per cell, the legend itself and the "approximate as of December 2026" note on the page and in this README
- the accessibility hooks: live region, detail card, focusable scroll region, scroll cue, selection and dimming styles, focus styles
- no leftover code from earlier versions of the model
- no external http(s) assets, relative asset paths, the inline SVG favicon, the responsive viewport and reduced-motion rules
