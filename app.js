/* Brain, Body, Hands: body-first interactions. Plain JS, no dependencies. */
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
      notes: "CLAUDE.md files and memory carry context across sessions. The official VS Code extension adds a graphical chat panel, so desktop GUI is Partial. Voice input depends on version and setup, so it is marked Varies."
    },
    "claude-desktop": {
      name: "Claude desktop app",
      description: "Anthropic's Claude app for Windows and macOS: chat, projects, connectors and local MCP servers, plus voice and Cowork.",
      notes: "Cowork uses a browser built into the app by default (or Chrome through Claude in Chrome), so browser is Yes; computer use depends on plan and settings. Cowork cloud and scheduled tasks keep running unattended, so headless is Partial. File and shell reach depend on connected folders and on Claude Code inside the app, so they stay Partial."
    },
    "copilot-ide": {
      name: "GitHub Copilot (IDE)",
      description: "Copilot inside VS Code, Visual Studio, JetBrains and other editors, with chat, multi-file edits and agent mode.",
      notes: "Headless work happens in the separate Copilot coding agent on GitHub, so headless is Partial. Copilot Memory stores repository facts and user preferences on paid plans (turn on the local setting in VS Code), alongside custom instruction files."
    },
    "copilot-cli": {
      name: "Copilot CLI",
      description: "GitHub's terminal agent. It edits files, runs commands and talks to GitHub, interactively or from a script.",
      notes: "Copilot Memory stores repository facts and personal preferences, on top of repository custom instructions. Voice dictation is built in. Switch models with /model."
    },
    "cursor": {
      name: "Cursor",
      description: "An AI-first code editor built on VS Code, with an agent that edits code, runs terminal commands and uses MCP.",
      notes: "Background and cloud agents and a CLI reach beyond the editor, so headless is Partial. Browser use is a built-in feature, voice chat works in the IDE, Agents Window, web and iOS, and Memories plus a cloud-agent memory tool carry context."
    },
    "codex-cli": {
      name: "OpenAI Codex CLI",
      description: "OpenAI's open-source (Apache-2.0) terminal coding agent. codex exec runs it non-interactively.",
      notes: "Sandboxed by default: codex exec runs read-only unless you widen it. AGENTS.md supplies project guidance and Codex Memories (off by default) carry context from earlier work. The Codex IDE extension and the ChatGPT desktop app are sibling GUIs, so desktop GUI is Partial. Voice depends on the CLI build and session, so it is Varies."
    },
    "gemini-cli": {
      name: "Gemini CLI",
      description: "Google's open-source terminal agent for Gemini models, with built-in web fetch and search tools.",
      notes: "GEMINI.md context files persist context, and the agent saves memories by editing Markdown memory files. Runs headless with -p / --prompt."
    },
    "grok-build": {
      name: "Grok Build",
      description: "xAI's coding agent, with a terminal UI, an Agents Window and IDE surface, web and iOS.",
      notes: "Its docs cover file edits, shell, a browser tool, MCP (stdio, SSE and Streamable HTTP), headless runs for scripting and CI, voice chat, and cross-session memory that is on by default and managed with /memory."
    },
    "windsurf": {
      name: "Windsurf",
      description: "An agentic IDE built around the Cascade agent, which edits code, runs commands and uses MCP servers.",
      notes: "Cascade memories and rules persist context. Cascade gets browser tools (screenshots, DOM, console) in the Windsurf Browser, plus in-IDE previews, and voice input by speech to text. No Windsurf headless mode is documented."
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
      description: "An open-source, self-hosted personal agent platform (formerly Clawdbot, then Moltbot, then OpenClaw). It runs continuously and talks to you through the chat apps you already use.",
      notes: "Identity and memory live in plain files the agent reads and updates. Scheduled jobs and heartbeats let it act unprompted. Multiple isolated agents, each with its own workspace and routed by bindings, are built in. Voice depends on setup, so it is Partial."
    },
    "hermes": {
      name: "Hermes",
      description: "Hermes Agent, Nous Research's open-source (MIT) self-improving agent. It runs in a terminal interface and on messaging apps from one gateway, with shell, file, browser and MCP tools.",
      notes: "Memory files persist across sessions and past conversations are searchable. A built-in cron scheduler runs jobs unattended and delivers results to any platform. Channels include Telegram, Discord, Slack, WhatsApp, Signal, SMS and email. Voice works in the CLI and on messaging platforms. It spawns isolated subagents for parallel work, and a SOUL.md persona file plus named profiles give it its own identity."
    },
    "meta-muse": {
      name: "Meta (Muse)",
      description: "Muse, Meta's personal AI agent. You chat with it in the Muse app on mobile and desktop or in WhatsApp, by message or with voice mode.",
      notes: "It gets to know you and keeps working on your goals, so memory is Yes. Schedules, multi-agent and own identity were not confirmed from Meta's product page, so they stay Varies."
    },
    "dots": {
      name: "Dots",
      description: "OpenAI's always-on agent in ChatGPT. Each member gets a personal dot, names it and picks an avatar, and it works in the background.",
      notes: "A dot has its own memory and also receives ChatGPT memories. It runs reminders and recurring checks, takes messages and voice calls in ChatGPT, and works in Slack and Teams; texting by iMessage or RCS is limited to eligible Pro users. It runs background agents in parallel, but more dots per person are described as future, so multi-agent is Partial."
    },
    "grok-bot": {
      name: "Grok Bot",
      description: "Grok-based always-on Bots, each with a computer in the cloud, that work together and then bring you in: a multi-agent flock.",
      notes: "Each Bot keeps its own memory, can save steps as a skill and rerun them on a schedule, works on desktop, mobile, Slack and X (X Chat is rolling out gradually), and can be called or sent a voice note."
    },
    "lindy": {
      name: "Lindy (approximate)",
      description: "A hosted AI employee, your Lindy, that works across email, calendar, Slack, iMessage, SMS and phone.",
      notes: "Added as a well-known comparison point; values are approximate. Memory keeps context across your work, routines run on a schedule or on events, and you can call your Lindy, have it call you or send voice notes. Multi-agent stays Partial: the docs opened neither confirm nor rule it out."
    },
    "letta": {
      name: "Letta (approximate)",
      description: "A platform for stateful agents (from the MemGPT project) whose long-term memory and persona persist across every conversation.",
      notes: "Added as a well-known comparison point; values are approximate. Memory is the core feature, and schedules are built in (letta cron add, in Letta Cloud or locally). Channels and voice come through the API and integrations, so they are marked Varies."
    }
  };

  // Old platform ids that still work in deep links.
  var PLATFORM_ALIASES = { "muse": "meta-muse" };

  // Model families shown as brain chips, in order.
  var BRAIN_FAMILIES = [
    { id: "claude", name: "Claude", vendor: "Anthropic" },
    { id: "gpt", name: "GPT", vendor: "OpenAI" },
    { id: "gemini", name: "Gemini", vendor: "Google" },
    { id: "grok", name: "Grok", vendor: "xAI" },
    { id: "other", name: "Other models", vendor: "Llama, Mistral, own models and more" }
  ];

  // Brains each body can run. choice: locked (one vendor), multi (several vendors) or varies (not published).
  // models: Yes (offered), No (not offered) or Varies (not confirmed) per family. Mirrors the brain table in the HTML.
  function locked(vendor, family, note) {
    var models = {};
    BRAIN_FAMILIES.forEach(function (f) { models[f.id] = f.id === family ? "Yes" : "No"; });
    return { choice: "locked", vendor: vendor, models: models, note: note };
  }
  function multi(models, note) { return { choice: "multi", models: models, note: note }; }
  function varies(note) {
    var models = {};
    BRAIN_FAMILIES.forEach(function (f) { models[f.id] = "Varies"; });
    return { choice: "varies", models: models, note: note };
  }
  var ALL = { claude: "Yes", gpt: "Yes", gemini: "Yes", grok: "Yes", other: "Yes" };
  var CLAUDE_ONLY = "Claude models only, whether through Anthropic or a cloud provider such as Amazon Bedrock, Google Cloud or Microsoft Foundry.";

  var BRAINS = {
    "claude-cli": locked("Anthropic", "claude", CLAUDE_ONLY),
    "claude-code": locked("Anthropic", "claude", CLAUDE_ONLY + " Pick one with /model."),
    "claude-desktop": locked("Anthropic", "claude", "Claude models only."),
    "copilot-ide": multi(ALL, "Pick from Claude, GPT, Gemini and Grok models, plus others such as Microsoft MAI and Kimi. What you see depends on plan and admin policy."),
    "copilot-cli": multi(ALL, "Switch with /model or --model between Claude, GPT, Gemini and Grok models, plus others. What you see depends on plan and admin policy."),
    "cursor": multi(ALL, "Frontier models from Anthropic, OpenAI, Google and xAI, plus Cursor's own models."),
    "codex-cli": locked("OpenAI", "gpt", "OpenAI GPT models. A custom gateway with a compatible Responses API endpoint is possible, but the shipped models are OpenAI's."),
    "gemini-cli": locked("Google", "gemini", "Google's Gemini models (and Google's open Gemma models)."),
    "grok-build": multi({ claude: "Yes", gpt: "Yes", gemini: "Varies", grok: "Yes", other: "Varies" }, "First-party Grok models, plus other vendors' models that a team admin enables or that you add with your own OpenAI or Anthropic key. Gemini is only documented for auto-review."),
    "windsurf": multi({ claude: "Yes", gpt: "Yes", gemini: "Yes", grok: "Varies", other: "Yes" }, "Claude, GPT and Gemini models, plus Cognition's own SWE models. Grok was not confirmed in the models docs."),
    "openclaw": multi(ALL, "Any of many providers, including Anthropic, OpenAI, Google, xAI, Mistral, DeepSeek and local models through Ollama or LM Studio."),
    "hermes": multi({ claude: "Yes", gpt: "Yes", gemini: "Varies", grok: "Varies", other: "Yes" }, "Use any model: Nous Portal, OpenRouter, OpenAI, Anthropic or your own endpoint, switched with hermes model. Gemini and Grok were not confirmed by name."),
    "meta-muse": varies("Meta's product page does not say which model powers Muse."),
    "dots": varies("A dot runs inside ChatGPT, but the help pages do not say which model it uses."),
    "grok-bot": varies("The Grok Bot docs do not say which model powers it."),
    "lindy": varies("Lindy's docs do not name its models or offer a model picker."),
    "letta": multi(ALL, "Model-agnostic: Claude, GPT, Gemini, Grok, Mistral, DeepSeek, local models and more, switchable at any time.")
  };

  // Body type per harness or platform: simple (turn-based chat, two arms), agentic (autonomous,
  // many arms: shell, files, browser, MCP, schedules, sub-agents) or partial (offers both a plain chat and an agent mode).
  var BODY_TYPE_LABELS = { simple: "Simple chat body", agentic: "Fully agentic body", partial: "Partial: chat and agent" };
  var BODY_TYPES = {
    "claude-cli": "agentic",
    "claude-code": "agentic",
    "claude-desktop": "partial",
    "copilot-ide": "partial",
    "copilot-cli": "agentic",
    "cursor": "agentic",
    "codex-cli": "agentic",
    "gemini-cli": "agentic",
    "grok-build": "agentic",
    "windsurf": "agentic",
    "openclaw": "agentic",
    "hermes": "agentic",
    "meta-muse": "agentic",
    "dots": "agentic",
    "grok-bot": "agentic",
    "lindy": "agentic",
    "letta": "agentic"
  };

  function choiceLabel(b) {
    if (b.choice === "locked") return "Locked to " + b.vendor;
    if (b.choice === "multi") return "Multi-model";
    return "Varies";
  }

  // Deep links: "#harness=<id>", "#platform=<id>" or both, joined with "&". Returns null for plain anchors such as "#body".
  // Unknown ids come back as null; the old "muse" platform id maps to "meta-muse".
  function parseHash(hash, search) {
    if (hash && hash.indexOf("=") < 0) return null;
    var src = (hash || "") + "&" + (search || "");
    var pick = function (key) {
      var m = new RegExp("(?:^|[#&?])" + key + "=([a-z0-9-]+)").exec(src);
      return m ? m[1] : null;
    };
    var harness = pick("harness");
    var platform = pick("platform");
    var aliased = !!(platform && PLATFORM_ALIASES[platform]);
    if (aliased) platform = PLATFORM_ALIASES[platform];
    return {
      harness: harness && HARNESSES[harness] ? harness : null,
      platform: platform && PLATFORMS[platform] ? platform : null,
      aliased: aliased
    };
  }

  var api = {
    CAPS: CAPS, HARNESSES: HARNESSES, AGENT_CAPS: AGENT_CAPS, PLATFORMS: PLATFORMS, PLATFORM_ALIASES: PLATFORM_ALIASES,
    BRAIN_FAMILIES: BRAIN_FAMILIES, BRAINS: BRAINS, choiceLabel: choiceLabel, parseHash: parseHash,
    BODY_TYPES: BODY_TYPES, BODY_TYPE_LABELS: BODY_TYPE_LABELS
  };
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

  function brainSentence(id) {
    var b = BRAINS[id];
    if (!b) return "";
    var yes = BRAIN_FAMILIES.filter(function (f) { return b.models[f.id] === "Yes"; }).map(function (f) { return f.name; });
    return choiceLabel(b) + (yes.length ? " (" + yes.join(", ") + ")" : "") + ".";
  }

  // Show the scroll cue only when a matrix actually overflows.
  function setupCue(scrollerSel, cueSel) {
    var scroller = $(scrollerSel);
    var cue = $(cueSel);
    if (!scroller || !cue) return;
    var update = function () {
      var overflow = scroller.scrollWidth > scroller.clientWidth + 1;
      cue.hidden = !overflow;
      scroller.classList.toggle("overflows", overflow);
      scroller.classList.toggle("at-end", scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 2);
    };
    scroller.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  // Up/Down/Home/End move focus within a group of buttons; Esc calls onEscape.
  function arrowKeys(buttons, onEscape) {
    buttons.forEach(function (b, i) {
      b.addEventListener("keydown", function (e) {
        var next = null;
        if (e.key === "ArrowDown") next = buttons[Math.min(i + 1, buttons.length - 1)];
        else if (e.key === "ArrowUp") next = buttons[Math.max(i - 1, 0)];
        else if (e.key === "Home") next = buttons[0];
        else if (e.key === "End") next = buttons[buttons.length - 1];
        else if (e.key === "Escape" && onEscape(b)) { e.preventDefault(); return; }
        if (next) { e.preventDefault(); next.focus(); }
      });
    });
  }

  var matrices = {};
  var order = [];
  var lastBody = null; // { key: "harness" | "platform", id } that drives the brain panel

  // Write every selection into the hash, e.g. #harness=cursor&platform=openclaw
  function syncHash() {
    var parts = order.filter(function (k) { return matrices[k].selected; }).map(function (k) { return k + "=" + matrices[k].selected; });
    var hash = parts.length ? "#" + parts.join("&") : "";
    if (window.history && window.history.replaceState) {
      try { window.history.replaceState(null, "", hash || window.location.pathname + window.location.search); } catch (e) { /* file:// in some browsers */ }
    }
  }

  // One interactive capability matrix: toggle buttons, row highlight, detail card, live announcement.
  function setupMatrix(cfg) {
    var table = $(cfg.table);
    var card = $(cfg.card);
    if (!table || !card) return;
    var attr = cfg.attr;
    var buttons = $$("button[" + attr + "]", table);
    var hintHtml = card.innerHTML;
    var m = { key: cfg.key, selected: null };
    matrices[cfg.key] = m;
    order.push(cfg.key);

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
      var b = BRAINS[id];
      card.classList.add("active");
      card.appendChild(text("h3", "detail-title", h.name));
      var t = BODY_TYPES[id];
      if (t) {
        var tp = text("p", "detail-type");
        tp.appendChild(text("span", "btype " + t, BODY_TYPE_LABELS[t]));
        card.appendChild(tp);
      }
      card.appendChild(text("p", "detail-desc", h.description));
      if (b) {
        var p = text("p", "detail-brain");
        p.appendChild(text("span", "choice " + b.choice, choiceLabel(b)));
        p.appendChild(document.createTextNode(" " + b.note));
        card.appendChild(p);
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
      var aliased = !!(id && cfg.aliases && cfg.aliases[id]);
      if (aliased) id = cfg.aliases[id];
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

      // The newest selection drives the brain panel; clearing falls back to the other matrix.
      if (id) lastBody = { key: cfg.key, id: id };
      else if (lastBody && lastBody.key === cfg.key) {
        var other = order.filter(function (k) { return k !== cfg.key && matrices[k].selected; })[0];
        lastBody = other ? { key: other, id: matrices[other].selected } : null;
      }
      renderBrain();

      if (!opts.silent) {
        if (id) {
          var parts = summarize(id).map(function (g) { return g.value + ": " + g.caps.join(", "); });
          announce(cfg.data[id].name + " selected. Body type: " + BODY_TYPE_LABELS[BODY_TYPES[id]] + ". Brain: " + brainSentence(id) + " " + parts.join(". ") + ".");
        } else {
          announce(cfg.cleared);
        }
      }
      // An old alias in the hash is rewritten to the current id.
      if (!opts.fromHash || aliased) syncHash();
    }
    m.select = select;

    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute(attr);
        select(m.selected === id ? null : id);
      });
    });
    arrowKeys(buttons, function () {
      if (!m.selected) return false;
      select(null);
      return true;
    });
    setupCue(cfg.scroller, cfg.cue);
  }

  // Section 2: brain chips and the brain-options table, driven by the body selection.
  var brainTable = $("#brain-matrix");
  var brainButtons = brainTable ? $$("button[data-body]", brainTable) : [];
  // Name buttons under the two body-type figures in section 1.
  var typeButtons = $$(".type-btn[data-body]");

  function renderBrain() {
    if (brainTable) {
      var any = false;
      $$("tr[data-body]", brainTable).forEach(function (tr) {
        var m = matrices[tr.getAttribute("data-kind")];
        var on = !!(m && m.selected === tr.getAttribute("data-body"));
        any = any || on;
        tr.classList.toggle("is-selected", on);
      });
      brainTable.classList.toggle("has-selection", any);
    }
    brainButtons.concat(typeButtons).forEach(function (b) {
      var m = matrices[b.getAttribute("data-kind")];
      b.setAttribute("aria-pressed", String(!!(m && m.selected === b.getAttribute("data-body"))));
    });
    // Highlight the figure of the body type that drives the brain panel (both for Partial).
    var type = lastBody ? BODY_TYPES[lastBody.id] : null;
    $$(".body-type[data-type]").forEach(function (f) {
      var t = f.getAttribute("data-type");
      f.classList.toggle("is-active", !!type && (type === t || type === "partial"));
    });

    var panel = $("#brain-panel");
    if (!panel) return;
    var bodyName = $("#brain-body");
    var badge = $("#brain-choice");
    var note = $("#brain-note");
    if (!panel.hasAttribute("data-hint")) panel.setAttribute("data-hint", note.textContent);

    if (!lastBody) {
      panel.classList.remove("active");
      bodyName.textContent = "no body selected";
      badge.className = "choice none";
      badge.textContent = "Pick a body";
      note.textContent = panel.getAttribute("data-hint");
      $$(".brain-chip", panel).forEach(function (c) {
        c.removeAttribute("data-state");
        $(".bc-state", c).textContent = "–";
      });
      return;
    }
    var data = lastBody.key === "harness" ? HARNESSES : PLATFORMS;
    var b = BRAINS[lastBody.id];
    panel.classList.add("active");
    bodyName.textContent = data[lastBody.id].name;
    badge.className = "choice " + b.choice;
    badge.textContent = choiceLabel(b);
    note.textContent = b.note;
    $$(".brain-chip", panel).forEach(function (c) {
      var v = b.models[c.getAttribute("data-brain")] || "Varies";
      c.setAttribute("data-state", v.toLowerCase());
      $(".bc-state", c).textContent = v === "Yes" ? "Available" : v === "No" ? "Not available" : "Not confirmed";
    });
  }

  setupMatrix({
    key: "harness", table: "#matrix", card: "#detail-card", attr: "data-harness",
    caps: CAPS, data: HARNESSES, scroller: "#matrix-scroll", cue: "#scroll-cue",
    cleared: "Harness selection cleared. All harnesses shown."
  });
  setupMatrix({
    key: "platform", table: "#agent-matrix", card: "#agent-detail-card", attr: "data-platform",
    caps: AGENT_CAPS, data: PLATFORMS, aliases: PLATFORM_ALIASES, scroller: "#agent-matrix-scroll", cue: "#agent-scroll-cue",
    cleared: "Platform selection cleared. All agentic platforms shown."
  });

  // Rows in the brain table and names under the body-type figures select the same body as the matrices.
  function clearKind(b) {
    var m = matrices[b.getAttribute("data-kind")];
    if (!m || !m.selected) return false;
    m.select(null);
    return true;
  }
  brainButtons.concat(typeButtons).forEach(function (b) {
    b.addEventListener("click", function () {
      var m = matrices[b.getAttribute("data-kind")];
      var id = b.getAttribute("data-body");
      if (m) m.select(m.selected === id ? null : id);
    });
  });
  arrowKeys(brainButtons, clearKind);
  $$(".bt-list").forEach(function (list) { arrowKeys($$(".type-btn", list), clearKind); });
  setupCue("#brain-matrix-scroll", "#brain-scroll-cue");

  function fromHash() {
    // Plain anchors such as #body (the skip link) leave the selections alone.
    var link = parseHash(window.location.hash, window.location.search);
    if (!link) return;
    // Platform first, so a linked harness drives the brain panel when both are given.
    if (matrices.platform) matrices.platform.select(link.platform, { silent: true, fromHash: true });
    if (matrices.harness) matrices.harness.select(link.harness, { silent: true, fromHash: true });
    // An old alias in the hash is rewritten to the current id.
    if (link.aliased) syncHash();
  }
  window.addEventListener("hashchange", fromHash);
  fromHash();
  renderBrain();
})(this);
