# Brain, Body, Hands

An interactive, single-page model of Odin's "Brain, Body, Hands" mental model of LLM agent systems, based on Zira's guide. The LLM is the **brain** that thinks, the harness is the **body** that reaches, and plugins and tools are the **hands** it holds. Many complete agents linked together form a **colony**.

It's plain HTML, CSS and JavaScript with no build step, backend, CDN, external fonts or libraries. All illustrations are inline SVG.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure, controls and static SVG definitions |
| `styles.css` | Visual design, responsive layout, reduced-motion rules |
| `rules.js` | Model data (brains, bodies, appendages, tools) and the grip rules. Loads as a browser script (`window.BBH`) and in Node via `require` |
| `app.js` | Rendering, interactions, deep links and the colony simulation |
| `tests/selfcheck.mjs` | Headless self-check |

## Sections

1. **The brain.** Pick GPT, Claude, Gemini, Grok or Llama (click or hover). The chosen brain appears in the head of the current body, and a note confirms that reach is unchanged, because reach belongs to the body.
2. **The body.** Pick an octopus, crab or fish.
   - **Octopus** (rich agent harness): 8 tentacles. 4 finger tentacles with forked teal tips for fine work (File system, Code editor, APIs, Memory store) and 4 pincer tentacles with coral claw tips for coarse work (Shell, Browser, Desktop GUI, Phone & voice).
   - **Crab** (specialized, locked-down harness): an armored shell with 2 big pincers (Workspace pincer and Command pincer) plus walking legs.
   - **Fish** (bare chat window): fins only, no tentacles.

   Hover, tap or tab to any tentacle, pincer, leg or fin to see what it can grasp in the info panel. On desktop widths the body sits in a sticky stage beside sections 1–3; on mobile it sits between sections 2 and 3.
3. **The hands.** A tool palette (MCP server, File access / code execution, Web search, Web app with no API), a list of held tools, the full grip table, a legend and the crab rule.
4. **The colony.** Five agents (Mail, Finance, Health, Business, Research), each drawn as a small brain + body + hands, plus a Shared context node (repos, files, memory), linked by animated mycelial threads that carry context packets. A toggle switches to a single-router hierarchy, where every packet goes through one router at the top and queues up there. **Break a thread** cuts the Mail–Finance thread in the colony (packets reroute through other threads) or the router's thread in the hierarchy (the router goes down and everything stalls).

## Interactions

- **Brain selector:** click or hover a brain button.
- **Body selector:** click a body button. Switching bodies re-evaluates every held tool and announces the new results.
- **Tentacle info:** hover, click, or keyboard focus (Tab) on a tentacle, pincer, leg or fin.
- **Placing tools:**
  - Drag a tool from the palette onto the body, or
  - click or tap a tool to select it, then tap the body or press **Hand it to the body**. This works with touch and keyboard (Enter or Space on the tool, then on the button or on a focused tentacle). Esc cancels the selection.
- **Outcome:** each held tool shows a chip at the tentacle that grips it (firm chips sit still, fumbling chips wobble, a dashed ring marks a secondary gripping tentacle). The gripping tentacle glows. Tools the body can't hold drop to the sea floor with an ✕. The result is announced in a polite live region and listed under **Held tools**.
- **Removing tools:** **Remove** next to a held tool, or **Remove all tools**.
- **Colony:** **Mycelium colony** / **Single router** toggle and **Break a thread** / **Repair**.

## Grip rules

| Tool | Octopus | Crab | Fish |
| --- | --- | --- | --- |
| MCP server (calendar, email, CRM) | Firm grip: APIs finger | Can't hold it | Can't hold it |
| File access / code execution | Firm grip: File system finger + Shell pincer | Firm grip: both big pincers | Can't hold it |
| Web search | Firm grip: APIs finger | Fumbles: Command pincer | Can't hold it |
| Web app with no API (screen clicks) | Fumbles: Browser pincer | Can't hold it | Can't hold it |

- **Firm grip:** structured, exact, repeatable.
- **Fumbles:** slow, costly, brittle.
- **Can't hold it:** no tentacle can grip it.

**Crab rule:** its two big pincers grip its niche (file access and code execution) firmly. A tool it can only clamp crudely with a pincer (web search, through its allowlisted command pincer) fumbles. A tool that needs a tentacle it doesn't have (an API finger for an MCP server, a browser for a no-API web app) can't be held.

The rules live in `rules.js` (`RULES` and `evaluateGrip(body, tool)`).

## Deep links

State can be set from the URL hash (or the query string; the hash wins), so each state can be captured in a static screenshot without interaction. The page keeps the hash in sync as you interact.

| Parameter | Values | Default |
| --- | --- | --- |
| `brain` | `gpt`, `claude`, `gemini`, `grok`, `llama` | `claude` |
| `body` | `octopus`, `crab`, `fish` | `octopus` |
| `tools` (alias `tool`) | comma list of `mcp`, `files`, `search`, `webapp` | none |
| `colony` | `mycelium`, `router` | `mycelium` |
| `break` | `1` to break a thread (colony) or the router's thread (router view) | off |
| `info` | an appendage id to show in the info panel, e.g. `api`, `browser`, `claw-left`, `tail` | none |
| `select` | a tool id to preselect for click-to-place | none |

Examples:

- `index.html#body=crab`
- `index.html#body=fish&tools=mcp,files,search,webapp`
- `index.html#tools=mcp,files,search,webapp` (octopus holding everything; the web app fumbles)
- `index.html#body=crab&tools=files,search,mcp&info=claw-right`
- `index.html#brain=llama&body=octopus&info=browser`
- `index.html#colony=router` (queue piling up at the router)
- `index.html#colony=router&break=1` (router down, everything stalls)
- `index.html#break=1` (colony rerouting around a broken thread)

The colony simulation is seeded and pre-warmed, so deep-linked screenshots already show packets in flight and the pile-up at the router.

## Accessibility

- All controls are native buttons. SVG tentacles, pincers, legs and fins are focusable with `role="button"` and descriptive `aria-label`s.
- Keyboard focus is visible everywhere.
- Grip results, body switches and colony changes are announced in a polite live region.
- `prefers-reduced-motion` turns off swaying, wobbling and packet animation. The colony then shows a static snapshot of the simulation.
- Responsive down to about 390px wide with no horizontal page scrolling.

## Run locally

Open `index.html` in a browser, either directly from disk (`file://`) or from any static host such as GitHub Pages. All paths are relative.

## Tests

Requires Node (v24 tested):

```
node tests/selfcheck.mjs
```

The self-check uses `node:test` to verify:

- the grip outcome and gripping tentacle for every body × tool combination
- the body anatomy (8 octopus tentacles split 4/4, 2 crab pincers, fish fins only) and the five brains
- that `index.html` and `styles.css` reference no external http(s) scripts, styles or fonts, and that asset paths are relative
- that the header, the four sections in order, and the required controls and live region exist
