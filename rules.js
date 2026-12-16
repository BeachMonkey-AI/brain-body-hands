/*
 * Brain, Body, Hands: the model's data and grip rules.
 * Loaded by the page as a classic script (exposes window.BBH) and by
 * Node tests via require() (exports the same object).
 */
(function (root) {
  "use strict";

  var BRAINS = [
    { id: "gpt", name: "GPT", color: "#3fbf94" },
    { id: "claude", name: "Claude", color: "#e08a5f" },
    { id: "gemini", name: "Gemini", color: "#6c9cf5" },
    { id: "grok", name: "Grok", color: "#c4ccd6" },
    { id: "llama", name: "Llama", color: "#a68cf7" }
  ];

  var TOOLS = [
    {
      id: "mcp",
      name: "MCP server",
      short: "MCP",
      detail: "Calendar, email, CRM through a structured connector"
    },
    {
      id: "files",
      name: "File access / code execution",
      short: "FILE",
      detail: "Read and write files, run code"
    },
    {
      id: "search",
      name: "Web search",
      short: "WEB",
      detail: "Query a search API and get results back"
    },
    {
      id: "webapp",
      name: "Web app with no API",
      short: "APP",
      detail: "Only reachable by clicking through its screens"
    }
  ];

  var GRIPS = {
    firm: { id: "firm", label: "Firm grip", short: "Firm", detail: "Structured, exact, repeatable." },
    fumble: { id: "fumble", label: "Fumbles", short: "Fumbles", detail: "Slow, costly, brittle." },
    none: { id: "none", label: "Can't hold it", short: "Can't hold", detail: "No tentacle can grip it." }
  };

  var BODIES = {
    octopus: {
      id: "octopus",
      name: "Octopus",
      tagline: "Rich agent harness: eight tentacles, mixed fingers and pincers.",
      appendages: [
        { id: "files", label: "File system", kind: "finger", grasps: "Reads and writes files on disk with precision." },
        { id: "code", label: "Code editor", kind: "finger", grasps: "Edits and refactors code exactly where it should." },
        { id: "api", label: "APIs", kind: "finger", grasps: "Structured calls: MCP servers, connectors, search APIs." },
        { id: "memory", label: "Memory store", kind: "finger", grasps: "Saves and recalls context between runs." },
        { id: "shell", label: "Shell", kind: "pincer", grasps: "Runs commands and scripts. Powerful but coarse." },
        { id: "browser", label: "Browser", kind: "pincer", grasps: "Clicks through web pages on screen when there's no API." },
        { id: "desktop", label: "Desktop GUI", kind: "pincer", grasps: "Drives desktop apps with mouse and keyboard." },
        { id: "phone", label: "Phone & voice", kind: "pincer", grasps: "Places calls, speaks and listens." }
      ]
    },
    crab: {
      id: "crab",
      name: "Crab",
      tagline: "Specialized, locked-down harness: two big pincers, armored shell.",
      appendages: [
        { id: "claw-left", label: "Workspace pincer", kind: "pincer", grasps: "Its niche: files and code execution inside its sandbox. Strong and safe here." },
        { id: "claw-right", label: "Command pincer", kind: "pincer", grasps: "A locked-down shell that runs only allowlisted commands. It can clamp a fetch, but crudely." },
        { id: "legs", label: "Walking legs", kind: "legs", grasps: "Move it around its niche. They can't grip tools." }
      ]
    },
    fish: {
      id: "fish",
      name: "Fish",
      tagline: "Bare chat window: no tentacles, just fins.",
      appendages: [
        { id: "dorsal", label: "Dorsal fin", kind: "fin", grasps: "Keeps the conversation steady. Grips nothing." },
        { id: "pectoral", label: "Pectoral fin", kind: "fin", grasps: "Steers the reply. Grips nothing." },
        { id: "tail", label: "Tail fin", kind: "fin", grasps: "Speed: fast, smooth answers. Grips nothing." }
      ]
    }
  };

  var BODY_ORDER = ["octopus", "crab", "fish"];

  // grip: firm | fumble | none; by: appendage ids that hold the tool (first is the main grip)
  var RULES = {
    octopus: {
      mcp: { grip: "firm", by: ["api"], why: "The API finger holds a structured connector exactly." },
      files: { grip: "firm", by: ["files", "shell"], why: "The file finger and shell pincer hold files and code execution." },
      search: { grip: "firm", by: ["api"], why: "The API finger calls the search API directly." },
      webapp: { grip: "fumble", by: ["browser"], why: "Only the browser pincer can reach it, clicking through screens: slow, costly, brittle." }
    },
    crab: {
      mcp: { grip: "none", by: [], why: "Outside its niche: the crab has no API finger, so it can't pick up a connector." },
      files: { grip: "firm", by: ["claw-left", "claw-right"], why: "Its niche: both big pincers hold files and code execution firmly." },
      search: { grip: "fumble", by: ["claw-right"], why: "The command pincer can clamp a fetch of a results page, but only crudely." },
      webapp: { grip: "none", by: [], why: "Outside its niche: the crab has no browser tentacle to click through screens." }
    },
    fish: {
      mcp: { grip: "none", by: [], why: "A fish has fins, not tentacles. It can only describe the work." },
      files: { grip: "none", by: [], why: "A fish has fins, not tentacles. It can only describe the work." },
      search: { grip: "none", by: [], why: "A fish has fins, not tentacles. It can only describe the work." },
      webapp: { grip: "none", by: [], why: "A fish has fins, not tentacles. It can only describe the work." }
    }
  };

  var CRAB_RULE =
    "Crab rule: its two big pincers grip its niche (file access and code execution) firmly. " +
    "A tool it can only clamp crudely with a pincer (web search, through its allowlisted command pincer) fumbles. " +
    "A tool that needs a tentacle it doesn't have (an API finger for an MCP server, a browser for a no-API web app) can't be held.";

  function findTool(id) {
    for (var i = 0; i < TOOLS.length; i++) if (TOOLS[i].id === id) return TOOLS[i];
    return null;
  }

  function findBrain(id) {
    for (var i = 0; i < BRAINS.length; i++) if (BRAINS[i].id === id) return BRAINS[i];
    return null;
  }

  function findAppendage(bodyId, appId) {
    var body = BODIES[bodyId];
    if (!body) return null;
    for (var i = 0; i < body.appendages.length; i++) if (body.appendages[i].id === appId) return body.appendages[i];
    return null;
  }

  function evaluateGrip(bodyId, toolId) {
    var byBody = RULES[bodyId];
    if (!byBody || !byBody[toolId]) {
      return { grip: "none", by: [], why: "Unknown body or tool." };
    }
    var r = byBody[toolId];
    return { grip: r.grip, by: r.by.slice(), why: r.why };
  }

  // Number of appendages that can grip at least one tool: the body's "reach".
  function reachOf(bodyId) {
    var body = BODIES[bodyId];
    if (!body) return 0;
    var n = 0;
    body.appendages.forEach(function (a) {
      if (a.kind === "finger" || a.kind === "pincer") n++;
    });
    return n;
  }

  var api = {
    BRAINS: BRAINS,
    TOOLS: TOOLS,
    GRIPS: GRIPS,
    BODIES: BODIES,
    BODY_ORDER: BODY_ORDER,
    RULES: RULES,
    CRAB_RULE: CRAB_RULE,
    findTool: findTool,
    findBrain: findBrain,
    findAppendage: findAppendage,
    evaluateGrip: evaluateGrip,
    reachOf: reachOf
  };

  if (typeof module === "object" && module && module.exports) {
    module.exports = api;
  }
  root.BBH = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
