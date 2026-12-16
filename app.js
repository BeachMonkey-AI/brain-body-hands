/* Brain, Body, Hands: harness matrix interactions. Plain JS, no dependencies. */
(function (root) {
  "use strict";

  // Coding-harness capability columns, in table order.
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

  // Descriptions and notes per coding harness. Capability values live in the HTML table.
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

  // Agentic-harness capability columns, in table order.
  var AGENT_CAPS = [
    { id: "memory", label: "persistent memory" },
    { id: "schedules", label: "schedules / routines" },
    { id: "channels", label: "messaging channels" },
    { id: "voice", label: "voice" },
    { id: "multi", label: "multi-agent" },
    { id: "identity", label: "own identity" }
  ];

  // Always-on agent platforms. Capability values live in the HTML table.
  var PLATFORMS = {
    "openclaw": {
      name: "OpenClaw",
      description: "An open-source, self-hosted personal agent platform (formerly ClawdBot). It runs continuously and talks to you through the chat apps you already use.",
      agents: ["Crockpot"],
      notes: "Identity and memory live in plain files the agent reads and updates. Scheduled jobs and heartbeats let it act unprompted. Voice and multi-agent support depend on setup, so they are marked Partial."
    },
    "muse": {
      name: "Muse",
      description: "An always-on agent platform that hosts named agents. Shown here as Muse → Dot.",
      agents: ["Dot"],
      notes: "Public detail is limited, so most cells are marked Varies. Dot is listed only as an example agent."
    },
    "grok-bot": {
      name: "Grok Bot",
      description: "A Grok-based platform that hosts a multi-agent flock: several named agents with their own roles that work together.",
      agents: ["Vex (chief of staff)", "Forge (dev director)"],
      notes: "Multi-agent by design: the flock splits work between roles such as chief of staff and dev director. Other capabilities depend on setup, so they are marked Varies or Partial."
    },
    "lindy": {
      name: "Lindy (approximate)",
      description: "A hosted platform for building always-on AI assistants that work across email, calendar, Slack, SMS and phone.",
      agents: ["User-built assistants (for example an inbox or scheduling assistant)"],
      notes: "Added as a well-known comparison point; values are approximate. Trigger- and schedule-driven by design. Agents are usually task assistants rather than characters, so own identity is Partial."
    },
    "letta": {
      name: "Letta (approximate)",
      description: "A platform for stateful agents (from the MemGPT project) whose long-term memory and persona persist across every conversation.",
      agents: ["User-defined stateful agents (persona held in a memory block)"],
      notes: "Added as a well-known comparison point; values are approximate. Memory is the core feature. Channels, schedules and voice come through the API and integrations, so they are marked Varies."
    }
  };

  var api = { CAPS: CAPS, HARNESSES: HARNESSES, AGENT_CAPS: AGENT_CAPS, PLATFORMS: PLATFORMS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document === "undefined") return;

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  var live = $("#announcer");

  function announce(msg) {
    live.textContent = "";
    window.setTimeout(function () { live.textContent = msg; }, 30);
  }

  function text(tag, cls, content) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (content) n.textContent = content;
    return n;
  }

  var matrices = [];

  // Write every matrix's selection into the hash, e.g. #harness=cursor&platform=openclaw
  function syncHash() {
    var parts = matrices.filter(function (m) { return m.selected; }).map(function (m) { return m.key + "=" + m.selected; });
    var hash = parts.length ? "#" + parts.join("&") : "";
    if (window.history && window.history.replaceState) {
      try { window.history.replaceState(null, "", hash || window.location.pathname + window.location.search); } catch (e) { /* file:// in some browsers */ }
    }
  }

  // One interactive matrix: toggle buttons, row highlight, detail card, live announcement, scroll cue.
  function setupMatrix(cfg) {
    var table = $(cfg.table);
    var card = $(cfg.card);
    if (!table || !card) return;
    var attr = cfg.attr;
    var buttons = $$("button[" + attr + "]", table);
    var hintHtml = card.innerHTML;
    var m = { key: cfg.key, selected: null };
    matrices.push(m);

    function rowValues(id) {
      var row = $("tr[" + attr + '="' + id + '"]', table);
      return $$("td .v", row).map(function (v, i) { return { cap: cfg.caps[i], value: v.textContent.trim() }; });
    }

    function summarize(id) {
      var groups = { Yes: [], Partial: [], Varies: [], No: [] };
      rowValues(id).forEach(function (c) { (groups[c.value] || (groups[c.value] = [])).push(c.cap.label); });
      return ["Yes", "Partial", "Varies", "No"]
        .filter(function (k) { return groups[k].length; })
        .map(function (k) { return { value: k, caps: groups[k] }; });
    }

    function renderCard(id) {
      card.innerHTML = "";
      if (!id) { card.innerHTML = hintHtml; card.classList.remove("active"); return; }
      var h = cfg.data[id];
      card.classList.add("active");
      card.appendChild(text("h3", "detail-title", h.name));
      card.appendChild(text("p", "detail-desc", h.description));
      if (h.agents) {
        var wrap = text("div", "detail-agents");
        wrap.appendChild(text("p", "detail-label", h.agents.length > 1 ? "Example agents" : "Example agent"));
        var ul = text("ul", "agent-chips");
        h.agents.forEach(function (a) { ul.appendChild(text("li", "chip agent-chip", a)); });
        wrap.appendChild(ul);
        card.appendChild(wrap);
      }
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
      if (id && !cfg.data[id]) id = null;
      m.selected = id;
      table.classList.toggle("has-selection", !!id);
      $$("tbody tr", table).forEach(function (tr) {
        tr.classList.toggle("is-selected", tr.getAttribute(attr) === id);
      });
      buttons.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.getAttribute(attr) === id));
      });
      renderCard(id);

      if (!opts.silent) {
        if (id) {
          var h = cfg.data[id];
          var parts = summarize(id).map(function (g) { return g.value + ": " + g.caps.join(", "); });
          var agents = h.agents ? " Example " + (h.agents.length > 1 ? "agents" : "agent") + ": " + h.agents.join(", ") + "." : "";
          announce(h.name + " selected." + agents + " " + parts.join(". ") + ".");
        } else {
          announce(cfg.cleared);
        }
      }
      if (!opts.fromHash) syncHash();
    }
    m.select = select;

    buttons.forEach(function (b, i) {
      b.addEventListener("click", function () {
        var id = b.getAttribute(attr);
        select(m.selected === id ? null : id);
      });
      b.addEventListener("keydown", function (e) {
        var next = null;
        if (e.key === "ArrowDown") next = buttons[Math.min(i + 1, buttons.length - 1)];
        else if (e.key === "ArrowUp") next = buttons[Math.max(i - 1, 0)];
        else if (e.key === "Home") next = buttons[0];
        else if (e.key === "End") next = buttons[buttons.length - 1];
        else if (e.key === "Escape" && m.selected) { e.preventDefault(); select(null); return; }
        if (next) { e.preventDefault(); next.focus(); }
      });
    });

    // Show the scroll cue only when the matrix actually overflows.
    var scroller = $(cfg.scroller);
    var cue = $(cfg.cue);
    if (scroller && cue) {
      var updateCue = function () {
        var overflow = scroller.scrollWidth > scroller.clientWidth + 1;
        cue.hidden = !overflow;
        scroller.classList.toggle("overflows", overflow);
        scroller.classList.toggle("at-end", scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 2);
      };
      scroller.addEventListener("scroll", updateCue, { passive: true });
      window.addEventListener("resize", updateCue);
      updateCue();
    }
  }

  setupMatrix({
    key: "harness", table: "#matrix", card: "#detail-card", attr: "data-harness",
    caps: CAPS, data: HARNESSES, scroller: "#matrix-scroll", cue: "#scroll-cue",
    cleared: "Selection cleared. All harnesses shown."
  });
  setupMatrix({
    key: "platform", table: "#agent-matrix", card: "#agent-detail-card", attr: "data-platform",
    caps: AGENT_CAPS, data: PLATFORMS, scroller: "#agent-matrix-scroll", cue: "#agent-scroll-cue",
    cleared: "Selection cleared. All agentic platforms shown."
  });

  function fromHash() {
    var src = window.location.hash + "&" + window.location.search;
    matrices.forEach(function (m) {
      var match = new RegExp("(?:^|[#&?])" + m.key + "=([a-z0-9-]+)").exec(src);
      m.select(match ? match[1] : null, { silent: true, fromHash: true });
    });
  }
  window.addEventListener("hashchange", fromHash);
  fromHash();
})(this);
