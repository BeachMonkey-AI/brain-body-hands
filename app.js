/* Brain, Body, Hands: harness matrix interactions. Plain JS, no dependencies. */
(function (root) {
  "use strict";

  var CAPS = [
    { id: "file", label: "file edit" },
    { id: "shell", label: "shell" },
    { id: "browser", label: "browser" },
    { id: "mcp", label: "MCP" },
    { id: "headless", label: "headless / CI" },
    { id: "gui", label: "desktop GUI" },
    { id: "voice", label: "voice" },
    { id: "memory", label: "memory" }
  ];

  // Descriptions and notes per harness. Capability values live in the HTML table.
  var HARNESSES = {
    "claude-cli": {
      name: "Claude CLI (claude -p)",
      description: "Claude Code run non-interactively: one prompt in, one result out. Used in scripts, pipelines and CI jobs.",
      notes: "Same tools and permission model as Claude Code. Tools must be pre-approved for unattended runs. Browser access is through web fetch and search or an MCP server."
    },
    "claude-code": {
      name: "Claude Code",
      description: "Anthropic's agentic coding harness for the terminal, with IDE extensions. It edits files, runs commands and uses MCP servers.",
      notes: "CLAUDE.md files and memory carry context across sessions. Voice input depends on version and setup, so it is marked Varies."
    },
    "claude-desktop": {
      name: "Claude desktop app",
      description: "Anthropic's Claude app for Windows and macOS: chat, projects, connectors and local MCP servers, plus voice.",
      notes: "File, shell and browser access depend on which connectors, extensions or agent modes are enabled, so they are marked Partial."
    },
    "copilot-ide": {
      name: "GitHub Copilot (IDE)",
      description: "Copilot inside VS Code, Visual Studio, JetBrains and other editors, with chat, multi-file edits and agent mode.",
      notes: "Headless work happens in the separate Copilot coding agent on GitHub, so headless is Partial. Memory is mostly custom instruction files."
    },
    "copilot-cli": {
      name: "Copilot CLI",
      description: "GitHub's terminal agent. It edits files, runs commands and talks to GitHub, interactively or from a script.",
      notes: "Repository custom instructions give it persistent guidance, so memory is marked Partial."
    },
    "cursor": {
      name: "Cursor",
      description: "An AI-first code editor built on VS Code, with an agent that edits code, runs terminal commands and uses MCP.",
      notes: "Background agents and a CLI reach beyond the editor, so headless is Partial. Rules and memories carry some context; details vary by plan."
    },
    "codex-cli": {
      name: "OpenAI Codex CLI",
      description: "OpenAI's open-source terminal coding agent. codex exec runs it non-interactively.",
      notes: "Sandboxed by default. AGENTS.md files supply project guidance, so memory is Partial."
    },
    "gemini-cli": {
      name: "Gemini CLI",
      description: "Google's open-source terminal agent for Gemini models, with built-in web fetch and search tools.",
      notes: "GEMINI.md context files and a save-memory tool persist context. Runs headless with a prompt flag."
    },
    "grok-build": {
      name: "Grok Build",
      description: "xAI's coding agent for Grok models.",
      notes: "Newer and less documented than the others, so most cells are marked Varies."
    },
    "windsurf": {
      name: "Windsurf",
      description: "An agentic IDE built around the Cascade agent, which edits code, runs commands and uses MCP servers.",
      notes: "Cascade memories and rules persist context. An in-IDE browser preview gives limited browser reach."
    }
  };

  var api = { CAPS: CAPS, HARNESSES: HARNESSES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document === "undefined") return;

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  var table = $("#matrix");
  var card = $("#detail-card");
  var live = $("#announcer");
  var buttons = $$(".harness-btn", table);
  var hintHtml = card.innerHTML;
  var selected = null;

  function announce(msg) {
    live.textContent = "";
    window.setTimeout(function () { live.textContent = msg; }, 30);
  }

  function rowValues(id) {
    var row = $('tr[data-harness="' + id + '"]', table);
    return $$("td .v", row).map(function (v, i) { return { cap: CAPS[i], value: v.textContent.trim() }; });
  }

  function summarize(id) {
    var groups = { Yes: [], Partial: [], Varies: [], No: [] };
    rowValues(id).forEach(function (c) { (groups[c.value] || (groups[c.value] = [])).push(c.cap.label); });
    return ["Yes", "Partial", "Varies", "No"]
      .filter(function (k) { return groups[k].length; })
      .map(function (k) { return { value: k, caps: groups[k] }; });
  }

  function text(tag, cls, content) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (content) n.textContent = content;
    return n;
  }

  function renderCard(id) {
    card.innerHTML = "";
    if (!id) { card.innerHTML = hintHtml; card.classList.remove("active"); return; }
    var h = HARNESSES[id];
    card.classList.add("active");
    card.appendChild(text("h3", "detail-title", h.name));
    card.appendChild(text("p", "detail-desc", h.description));
    var dl = document.createElement("dl");
    dl.className = "detail-caps";
    summarize(id).forEach(function (g) {
      var dt = document.createElement("dt");
      dt.appendChild(text("span", "v " + g.value.toLowerCase(), g.value));
      dl.appendChild(dt);
      dl.appendChild(text("dd", null, g.caps.join(", ")));
    });
    card.appendChild(dl);
    card.appendChild(text("p", "detail-notes", h.notes));
  }

  function select(id, opts) {
    opts = opts || {};
    if (id && !HARNESSES[id]) id = null;
    selected = id;
    table.classList.toggle("has-selection", !!id);
    $$("tbody tr", table).forEach(function (tr) {
      tr.classList.toggle("is-selected", tr.getAttribute("data-harness") === id);
    });
    buttons.forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-harness") === id));
    });
    renderCard(id);

    if (!opts.silent) {
      if (id) {
        var parts = summarize(id).map(function (g) { return g.value + ": " + g.caps.join(", "); });
        announce(HARNESSES[id].name + " selected. " + parts.join(". ") + ".");
      } else {
        announce("Selection cleared. All harnesses shown.");
      }
    }
    if (!opts.fromHash) {
      var hash = id ? "#harness=" + id : "";
      if (window.history && window.history.replaceState) {
        try { window.history.replaceState(null, "", hash || window.location.pathname + window.location.search); } catch (e) { /* file:// in some browsers */ }
      }
    }
  }

  buttons.forEach(function (b, i) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-harness");
      select(selected === id ? null : id);
    });
    b.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowDown") next = buttons[Math.min(i + 1, buttons.length - 1)];
      else if (e.key === "ArrowUp") next = buttons[Math.max(i - 1, 0)];
      else if (e.key === "Home") next = buttons[0];
      else if (e.key === "End") next = buttons[buttons.length - 1];
      else if (e.key === "Escape" && selected) { e.preventDefault(); select(null); return; }
      if (next) { e.preventDefault(); next.focus(); }
    });
  });

  // Show the scroll cue only when the matrix actually overflows.
  var scroller = $("#matrix-scroll");
  var cue = $("#scroll-cue");
  function updateCue() {
    var overflow = scroller.scrollWidth > scroller.clientWidth + 1;
    cue.hidden = !overflow;
    scroller.classList.toggle("overflows", overflow);
    scroller.classList.toggle("at-end", scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 2);
  }
  scroller.addEventListener("scroll", updateCue, { passive: true });
  window.addEventListener("resize", updateCue);
  updateCue();

  function fromHash() {
    var m = /(?:^|[#&?])harness=([a-z0-9-]+)/.exec(window.location.hash + "&" + window.location.search);
    select(m ? m[1] : null, { silent: true, fromHash: true });
  }
  window.addEventListener("hashchange", fromHash);
  fromHash();
})(this);
