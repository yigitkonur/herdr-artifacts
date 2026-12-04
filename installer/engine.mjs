// Pure install engine shared between interactive React Ink TUI and --yes / --dry-run CLI mode.

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, "..");

function hasBin(name) {
  try {
    execFileSync("which", [name], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

export function detectEnvironment(homeDir = os.homedir()) {
  const herdrHome = process.env.HERDR_APP_HOME || path.join(homeDir, ".config", "herdr-app");
  return {
    homeDir,
    herdrHome,
    bins: {
      herdrApp: hasBin("herdr-app"),
      hc: hasBin("hc"),
      agy: hasBin("agy"),
      claude: hasBin("claude"),
      codex: hasBin("codex"),
      wrangler: hasBin("wrangler")
    },
    files: {
      herdrDir: fs.existsSync(herdrHome),
      geminiMd: path.join(homeDir, ".gemini", "GEMINI.md"),
      geminiExists: fs.existsSync(path.join(homeDir, ".gemini", "GEMINI.md")),
      claudeMd: path.join(homeDir, ".claude", "CLAUDE.md"),
      claudeExists: fs.existsSync(path.join(homeDir, ".claude", "CLAUDE.md")),
      codexMd: path.join(homeDir, ".codex", "AGENTS.md"),
      codexExists: fs.existsSync(path.join(homeDir, ".codex", "AGENTS.md"))
    }
  };
}

export function loadPromptSnippet(lang, askTool) {
  const p = path.join(REPO_ROOT, "prompts", lang === "en" ? "global-en.md" : "global-tr.md");
  return fs.readFileSync(p, "utf8").trim().replaceAll("{{ASK_TOOL}}", askTool);
}

export function upsertMarkedBlock(existing, block) {
  const re = /<!-- herdr-artifact:start -->[\s\S]*?<!-- herdr-artifact:end -->/m;
  if (re.test(existing)) {
    return { text: existing.replace(re, block).trim() + "\n", action: "updated" };
  }
  const base = existing.trim();
  return { text: base ? `${base}\n\n${block}\n` : `${block}\n`, action: base ? "appended" : "created" };
}

function copyDirSync(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDirSync(s, d);
    else fs.copyFileSync(s, d);
  }
}

export function computePlan(env, selections) {
  const actions = [];
  const { homeDir, herdrHome } = env;
  const lang = selections.lang === "en" ? "en" : "tr";

  if (selections.cliAndSkill) {
    actions.push({ kind: "copy", label: "Skill + 42 Komponent Kataloğu", target: path.join(homeDir, ".agents", "skills", "herdr-artifact") });
    actions.push({ kind: "copy", label: "herdr-artifact CLI + Dedicated Crafter Agent", target: path.join(homeDir, ".local", "bin", "herdr-artifact") });
  }
  if (selections.herdrMods) {
    for (const m of ["artifact-hub", "artifact-pane", "artifact-history"]) {
      actions.push({ kind: "mod", label: `Herdr mod: ${m}`, target: path.join(herdrHome, "mods", m) });
    }
    actions.push({ kind: "key", label: "Kısayol: cmd-shift-y → artifact-hub.history-toggle", target: path.join(herdrHome, "keys.json") });
  }
  if (selections.gemini) {
    actions.push({ kind: "md", harness: "gemini", askTool: "ask_question", label: "Gemini / Antigravity global kuralı", target: env.files.geminiMd, snippet: loadPromptSnippet(lang, "ask_question") });
  }
  if (selections.claude) {
    actions.push({ kind: "md", harness: "claude", askTool: "AskUserQuestion", label: "Claude Code global kuralı", target: env.files.claudeMd, snippet: loadPromptSnippet(lang, "AskUserQuestion") });
  }
  if (selections.codex) {
    const tool = lang === "en" ? "structured multiple-choice question" : "yapılandırılmış çoktan seçmeli soru";
    actions.push({ kind: "md", harness: "codex", askTool: tool, label: "Codex global kuralı", target: env.files.codexMd, snippet: loadPromptSnippet(lang, tool) });
  }
  return actions;
}

export function applyPlan(env, selections, { dryRun = false } = {}) {
  const actions = computePlan(env, selections);
  const results = [];
  const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const { homeDir, herdrHome } = env;

  for (const act of actions) {
    if (dryRun) {
      results.push({ ok: true, dryRun: true, label: act.label, target: act.target, note: "dry-run" });
      continue;
    }

    if (act.kind === "copy" && act.target.includes("skills")) {
      fs.mkdirSync(act.target, { recursive: true });
      fs.copyFileSync(path.join(REPO_ROOT, "skill", "SKILL.md"), path.join(act.target, "SKILL.md"));
      fs.copyFileSync(path.join(REPO_ROOT, "catalog", "CATALOG.md"), path.join(act.target, "CATALOG.md"));
      fs.copyFileSync(path.join(REPO_ROOT, "catalog", "schema.json"), path.join(act.target, "schema.json"));
      results.push({ ok: true, label: act.label, target: act.target, note: "installed" });
    } else if (act.kind === "copy" && act.target.endsWith("herdr-artifact")) {
      const libDir = path.join(homeDir, ".local", "lib", "herdr-artifact");
      fs.mkdirSync(libDir, { recursive: true });
      fs.mkdirSync(path.dirname(act.target), { recursive: true });
      fs.copyFileSync(path.join(REPO_ROOT, "cli", "herdr-artifact"), path.join(libDir, "herdr-artifact"));
      fs.copyFileSync(path.join(REPO_ROOT, "cli", "render-html.mjs"), path.join(libDir, "render-html.mjs"));
      fs.chmodSync(path.join(libDir, "herdr-artifact"), 0o755);
      try { fs.unlinkSync(act.target); } catch {}
      fs.symlinkSync(path.join(libDir, "herdr-artifact"), act.target);
      const crafterSrc = path.join(REPO_ROOT, "agents", "herdr-artifact-crafter.md");
      if (fs.existsSync(crafterSrc)) {
        fs.mkdirSync(path.join(libDir, "agents"), { recursive: true });
        fs.copyFileSync(crafterSrc, path.join(libDir, "agents", "herdr-artifact-crafter.md"));
        const claudeAgentsDir = path.join(homeDir, ".claude", "agents");
        fs.mkdirSync(claudeAgentsDir, { recursive: true });
        fs.copyFileSync(crafterSrc, path.join(claudeAgentsDir, "herdr-artifact-crafter.md"));
      }
      results.push({ ok: true, label: act.label, target: act.target, note: "symlinked + crafter agent" });
    } else if (act.kind === "mod") {
      const modName = path.basename(act.target);
      copyDirSync(path.join(REPO_ROOT, "mods", modName), act.target);
      results.push({ ok: true, label: act.label, target: act.target, note: "installed" });
    } else if (act.kind === "key") {
      fs.mkdirSync(path.dirname(act.target), { recursive: true });
      let keys = { global: {}, terminal: {} };
      if (fs.existsSync(act.target)) {
        fs.copyFileSync(act.target, `${act.target}.bak-${ts}`);
        try { keys = JSON.parse(fs.readFileSync(act.target, "utf8")); } catch {}
      }
      keys.global = keys.global || {};
      if (!keys.global["cmd-shift-y"]) {
        keys.global["cmd-shift-y"] = "artifact-hub.history-toggle";
        fs.writeFileSync(act.target, JSON.stringify(keys, null, 2) + "\n", "utf8");
        results.push({ ok: true, label: act.label, target: act.target, note: "added cmd-shift-y" });
      } else {
        results.push({ ok: true, label: act.label, target: act.target, note: "already bound" });
      }
    } else if (act.kind === "md") {
      fs.mkdirSync(path.dirname(act.target), { recursive: true });
      const prev = fs.existsSync(act.target) ? fs.readFileSync(act.target, "utf8") : "";
      if (prev) fs.copyFileSync(act.target, `${act.target}.bak-${ts}`);
      const { text, action } = upsertMarkedBlock(prev, act.snippet);
      fs.writeFileSync(act.target, text, "utf8");
      results.push({ ok: true, label: act.label, target: act.target, note: action });
    }
  }

  // Save language preference in ~/.config/herdr-artifact/config.json if absent
  if (!dryRun) {
    const cfgDir = path.join(homeDir, ".config", "herdr-artifact");
    const cfgFile = path.join(cfgDir, "config.json");
    fs.mkdirSync(cfgDir, { recursive: true, mode: 0o700 });
    let cfg = {};
    try { cfg = JSON.parse(fs.readFileSync(cfgFile, "utf8")); } catch {}
    cfg.lang = selections.lang === "en" ? "en" : "tr";
    if (!cfg.default_ttl) cfg.default_ttl = "30d";
    fs.writeFileSync(cfgFile, JSON.stringify(cfg, null, 2) + "\n", { mode: 0o600 });
  }

  // Run `herdr-app check` on installed mods when available and not dry-run
  const checks = [];
  if (!dryRun && selections.herdrMods && env.bins.herdrApp) {
    for (const m of ["artifact-hub", "artifact-pane", "artifact-history"]) {
      const mDir = path.join(herdrHome, "mods", m);
      try {
        execFileSync("herdr-app", ["check", mDir], { stdio: "pipe" });
        checks.push({ mod: m, ok: true });
      } catch (err) {
        checks.push({ mod: m, ok: false, error: String(err.stderr || err.message).slice(0, 160) });
      }
    }
  }
  return { results, checks };
}
