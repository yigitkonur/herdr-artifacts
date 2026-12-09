// Unified Install, Live Config, Layout Auto-Wiring, SSH Sync, Cloudflare Worker & Doctor Engine.
// Shared across the interactive React + Ink TUI, `./install.sh`, `npx github:...`, and `herdr-artifact` CLI subcommands.

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { execFile, execFileSync, spawn } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import {
  buildRemoteConfigPayload,
  configPathOf,
  expandHome,
  loadConfig,
  mergeWithDefaults,
  saveConfig
} from "../cli/config-store.mjs";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const SOURCE_ROOT = path.resolve(__dirname, "..");
export const REPO_ROOT = SOURCE_ROOT; // Backwards-compatible alias

const MOD_NAMES = ["artifact-hub", "artifact-pane", "artifact-history"];

function hasBin(name) {
  try {
    execFileSync("which", [name], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function sameResolvedPath(a, b) {
  try {
    return fs.realpathSync(a) === fs.realpathSync(b);
  } catch {
    return path.resolve(a) === path.resolve(b);
  }
}

function copyDirSync(src, dst, opts = {}) {
  if (!fs.existsSync(src)) return;
  if (sameResolvedPath(src, dst)) return;
  const exclude = new Set(opts.exclude || []);
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (exclude.has(entry.name)) continue;
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isSymbolicLink()) {
      const target = fs.readlinkSync(s);
      try { fs.unlinkSync(d); } catch {}
      fs.symlinkSync(target, d);
    } else if (entry.isDirectory()) {
      copyDirSync(s, d, opts);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

function copyNodeModulesFast(src, dst) {
  if (!fs.existsSync(src) || sameResolvedPath(src, dst)) return;
  fs.rmSync(dst, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (process.platform === "darwin") {
    try {
      // APFS copy-on-write clone: instant (~80ms) and zero extra disk bytes, yet independent if source is deleted!
      execFileSync("cp", ["-cR", src, dst], { stdio: "ignore" });
      return;
    } catch {}
  }
  try {
    execFileSync("cp", ["-R", src, dst], { stdio: "ignore" });
  } catch {
    copyDirSync(src, dst);
  }
}

function parseSshConfigHosts(homeDir) {
  const sshCfg = path.join(homeDir, ".ssh", "config");
  if (!fs.existsSync(sshCfg)) return [];
  const hosts = [];
  const seen = new Set();
  try {
    const lines = fs.readFileSync(sshCfg, "utf8").split("\n");
    for (const raw of lines) {
      const m = raw.trim().match(/^Host\s+(.+)$/i);
      if (!m) continue;
      for (const token of m[1].split(/\s+/)) {
        const h = token.trim();
        if (!h || h.includes("*") || h.includes("?") || h.startsWith("!")) continue;
        if (["localhost", "127.0.0.1"].includes(h.toLowerCase())) continue;
        if (!seen.has(h)) {
          seen.add(h);
          hosts.push(h);
        }
      }
    }
  } catch {}
  return hosts;
}

export function findLayoutFloatingHost(root) {
  if (!root || typeof root !== "object") return null;
  let withFloating = null;
  let mainBlock = null;
  const walk = (n) => {
    if (!n || typeof n !== "object") return;
    if (!withFloating && Array.isArray(n.floating)) withFloating = n;
    if (!mainBlock && (n.id === "main" || (n.content && typeof n.content === "object" && "pane" in n.content))) {
      mainBlock = n;
    }
    if (Array.isArray(n.children)) {
      for (const c of n.children) walk(c);
    }
  };
  walk(root);
  return withFloating || mainBlock;
}

export function layoutHasArtifactHub(root) {
  let found = false;
  const walk = (n) => {
    if (!n || typeof n !== "object" || found) return;
    if (Array.isArray(n.floating)) {
      if (n.floating.some((x) => x && (x.id === "artifact-hub" || x.content?.mod === "artifact-hub"))) {
        found = true;
        return;
      }
    }
    if (Array.isArray(n.children)) {
      for (const c of n.children) walk(c);
    }
  };
  walk(root);
  return found;
}

function backupFileBounded(filePath, ts, keep = 3) {
  if (!fs.existsSync(filePath)) return;
  fs.copyFileSync(filePath, `${filePath}.bak-${ts}`);
  try {
    const dir = path.dirname(filePath);
    const prefix = `${path.basename(filePath)}.bak-`;
    const baks = fs.readdirSync(dir)
      .filter((f) => f.startsWith(prefix))
      .sort();
    while (baks.length > keep) {
      const oldest = baks.shift();
      try { fs.unlinkSync(path.join(dir, oldest)); } catch {}
    }
  } catch {}
}

export function wireLayoutHub(layoutPath, enable, ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)) {
  if (!fs.existsSync(layoutPath)) {
    return { ok: false, action: "missing", error: `Layout bulunamadı: ${layoutPath}` };
  }
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(layoutPath, "utf8"));
  } catch (err) {
    return { ok: false, action: "invalid-json", error: String(err.message || err) };
  }

  const already = layoutHasArtifactHub(parsed);
  if (enable && already) return { ok: true, action: "already-wired", changed: false };
  if (!enable && !already) return { ok: true, action: "already-absent", changed: false };

  if (enable) {
    const host = findLayoutFloatingHost(parsed);
    if (!host) {
      return { ok: false, action: "no-host-node", error: "Layout içinde uygun floating/main bloğu bulunamadı." };
    }
    if (!Array.isArray(host.floating)) host.floating = [];
    host.floating.push({
      id: "artifact-hub",
      content: { mod: "artifact-hub" },
      edge: "bottom",
      align: "end"
    });
  } else {
    const strip = (n) => {
      if (!n || typeof n !== "object") return;
      if (Array.isArray(n.floating)) {
        n.floating = n.floating.filter((x) => !(x && (x.id === "artifact-hub" || x.content?.mod === "artifact-hub")));
      }
      if (Array.isArray(n.children)) n.children.forEach(strip);
    };
    strip(parsed);
  }

  const serialized = JSON.stringify(parsed, null, 2) + "\n";
  // Round-trip safety check before writing
  JSON.parse(serialized);
  backupFileBounded(layoutPath, ts);
  fs.writeFileSync(layoutPath, serialized, "utf8");
  return { ok: true, action: enable ? "wired" : "unwired", changed: true };
}

function probeHerdrStatusSync() {
  if (!hasBin("herdr-app")) return { ok: false, activeLayout: null, errors: [], modErrors: [] };
  try {
    const raw = execFileSync("herdr-app", ["status"], {
      encoding: "utf8",
      timeout: 3000,
      stdio: ["ignore", "pipe", "pipe"]
    });
    const parsed = JSON.parse(raw);
    const errors = Array.isArray(parsed.errors) ? parsed.errors : [];
    const modErrors = errors.filter((e) => /artifact-(hub|pane|history)|\bmod\b/i.test(String(e)));
    return {
      ok: true,
      activeLayout: parsed.layout || null,
      errors,
      modErrors
    };
  } catch {
    return { ok: false, activeLayout: null, errors: [], modErrors: [] };
  }
}

function hasMarkedBlock(filePath) {
  if (!fs.existsSync(filePath)) return false;
  try {
    return /<!-- herdr-artifact:start -->[\s\S]*?<!-- herdr-artifact:end -->/m.test(fs.readFileSync(filePath, "utf8"));
  } catch {
    return false;
  }
}

function findBoundShortcut(keysPath) {
  if (!fs.existsSync(keysPath)) return null;
  try {
    const j = JSON.parse(fs.readFileSync(keysPath, "utf8"));
    for (const [k, v] of Object.entries(j.global || {})) {
      if (v === "artifact-hub.history-toggle") return k;
    }
  } catch {}
  return null;
}

export function detectEnvironment(homeDir = os.homedir()) {
  const herdrHome = process.env.HERDR_APP_HOME || path.join(homeDir, ".config", "herdr-app");
  const libDir = path.join(homeDir, ".local", "lib", "herdr-artifact");
  const binPath = path.join(homeDir, ".local", "bin", "herdr-artifact");
  const skillDir = path.join(homeDir, ".agents", "skills", "herdr-artifact");
  const crafterAgentPath = path.join(homeDir, ".claude", "agents", "herdr-artifact-crafter.md");
  const keysPath = path.join(herdrHome, "keys.json");
  const layoutsDir = path.join(herdrHome, "layouts");

  const bins = {
    node: hasBin("node"),
    npm: hasBin("npm"),
    git: hasBin("git"),
    herdrApp: hasBin("herdr-app"),
    hc: hasBin("hc"),
    agy: hasBin("agy"),
    claude: hasBin("claude"),
    codex: hasBin("codex"),
    wrangler: hasBin("wrangler"),
    ssh: hasBin("ssh"),
    scp: hasBin("scp"),
    sips: process.platform === "darwin" && hasBin("sips")
  };

  const herdrStatus = probeHerdrStatusSync();
  const layouts = [];
  if (fs.existsSync(layoutsDir)) {
    for (const f of fs.readdirSync(layoutsDir).sort()) {
      if (!f.endsWith(".json")) continue;
      const full = path.join(layoutsDir, f);
      try {
        const parsed = JSON.parse(fs.readFileSync(full, "utf8"));
        // Herdr layout JSONs use `"id": "root"` on their root split node; the layout name is always the filename stem!
        const id = f.replace(/\.json$/, "");
        layouts.push({
          id,
          file: f,
          path: full,
          hasHub: layoutHasArtifactHub(parsed),
          isActive: Boolean(herdrStatus.activeLayout && id === herdrStatus.activeLayout)
        });
      } catch {}
    }
  }

  const files = {
    herdrDir: fs.existsSync(herdrHome),
    keysPath,
    geminiMd: path.join(homeDir, ".gemini", "GEMINI.md"),
    geminiExists: fs.existsSync(path.join(homeDir, ".gemini", "GEMINI.md")),
    claudeMd: path.join(homeDir, ".claude", "CLAUDE.md"),
    claudeExists: fs.existsSync(path.join(homeDir, ".claude", "CLAUDE.md")),
    codexMd: path.join(homeDir, ".codex", "AGENTS.md"),
    codexExists: fs.existsSync(path.join(homeDir, ".codex", "AGENTS.md"))
  };

  const modsState = {};
  for (const m of MOD_NAMES) {
    modsState[m] = fs.existsSync(path.join(herdrHome, "mods", m, "main.js"));
  }
  const allMods = MOD_NAMES.every((m) => modsState[m]);

  const installed = {
    cli: fs.existsSync(binPath),
    tui: fs.existsSync(path.join(libDir, "installer", "index.mjs")) && fs.existsSync(path.join(libDir, "installer", "node_modules", "ink")),
    skill: fs.existsSync(path.join(skillDir, "SKILL.md")),
    crafter: fs.existsSync(crafterAgentPath),
    mods: modsState,
    allMods,
    shortcutKey: findBoundShortcut(keysPath),
    layoutsWired: layouts.filter((l) => l.hasHub).map((l) => l.id),
    harnesses: {
      gemini: hasMarkedBlock(files.geminiMd),
      claude: hasMarkedBlock(files.claudeMd),
      codex: hasMarkedBlock(files.codexMd)
    }
  };
  installed.isInstalled = Boolean(installed.cli && (installed.skill || installed.allMods));

  const config = loadConfig(homeDir);
  if (config.herdr.layouts.length === 0 && installed.layoutsWired.length > 0) {
    config.herdr.layouts = [...installed.layoutsWired];
  } else if (config.herdr.layouts.length === 0 && herdrStatus.activeLayout) {
    config.herdr.layouts = [herdrStatus.activeLayout];
  }

  return {
    homeDir,
    herdrHome,
    libDir,
    binPath,
    skillDir,
    crafterAgentPath,
    configPath: configPathOf(homeDir),
    sourceRoot: SOURCE_ROOT,
    nodeVersion: process.versions.node,
    bins,
    files,
    herdr: {
      dirExists: files.herdrDir,
      activeLayout: herdrStatus.activeLayout,
      statusOk: herdrStatus.ok,
      modErrors: herdrStatus.modErrors,
      layouts
    },
    installed,
    sshHosts: parseSshConfigHosts(homeDir),
    config
  };
}

export function loadPromptSnippet(lang, askTool) {
  const p = path.join(SOURCE_ROOT, "prompts", lang === "en" ? "global-en.md" : "global-tr.md");
  return fs.readFileSync(p, "utf8").trim().replaceAll("{{ASK_TOOL}}", askTool);
}

// A file installed from the working agreement (github.com/yigitkonur/global-agent-config-2027) carries its own
// delivery section between the herdr-artifact markers, as one numbered section of that file. Replacing the block
// puts a second contract in the middle of the agreement and removing it cuts the section out, so both leave
// such a file exactly as it is.
export function hasWorkingAgreement(text) {
  return /<!-- working-agreement:start\b/.test(text);
}

export function upsertMarkedBlock(existing, block) {
  if (hasWorkingAgreement(existing)) return { text: existing, action: "kept", kept: true };
  const re = /<!-- herdr-artifact:start -->[\s\S]*?<!-- herdr-artifact:end -->/m;
  if (re.test(existing)) {
    return { text: existing.replace(re, block).trim() + "\n", action: "updated" };
  }
  const base = existing.trim();
  return { text: base ? `${base}\n\n${block}\n` : `${block}\n`, action: base ? "appended" : "created" };
}

export function removeMarkedBlock(existing) {
  if (hasWorkingAgreement(existing)) return { text: existing, changed: false, kept: true };
  const re = /\n*<!-- herdr-artifact:start -->[\s\S]*?<!-- herdr-artifact:end -->\n*/m;
  if (!re.test(existing)) return { text: existing, changed: false };
  const cleaned = existing.replace(re, "\n\n").replace(/^\n+/, "").replace(/\n{3,}/g, "\n\n").trim();
  return { text: cleaned ? cleaned + "\n" : "", changed: true };
}

export function updateKeybinding(herdrHome, shortcut, enable, ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)) {
  const keysPath = path.join(herdrHome, "keys.json");
  if (!enable && !fs.existsSync(keysPath)) return { ok: true, note: "already absent" };
  fs.mkdirSync(path.dirname(keysPath), { recursive: true });
  let keys = { global: {}, terminal: {} };
  const existed = fs.existsSync(keysPath);
  if (existed) {
    const rawText = fs.readFileSync(keysPath, "utf8");
    if (rawText.trim()) {
      try {
        keys = JSON.parse(rawText);
      } catch (err) {
        // NEVER overwrite a user's existing keys.json if it failed to parse!
        return { ok: false, note: `invalid-json (${String(err.message || err).slice(0, 60)})` };
      }
    }
  }
  keys.global = keys.global || {};
  let changed = false;
  for (const [k, v] of Object.entries(keys.global)) {
    if (v === "artifact-hub.history-toggle" && (!enable || k !== shortcut)) {
      delete keys.global[k];
      changed = true;
    }
  }
  if (enable && shortcut) {
    if (keys.global[shortcut] !== "artifact-hub.history-toggle") {
      keys.global[shortcut] = "artifact-hub.history-toggle";
      changed = true;
    }
  }
  if (changed) {
    if (existed) backupFileBounded(keysPath, ts);
    fs.writeFileSync(keysPath, JSON.stringify(keys, null, 2) + "\n", "utf8");
  }
  return { ok: true, note: enable ? (changed ? `bound ${shortcut}` : `already ${shortcut}`) : (changed ? "removed" : "not bound") };
}

export function computePlan(env, selections) {
  const actions = [];
  const { homeDir, herdrHome, libDir, binPath, skillDir } = env;
  const lang = selections.lang === "en" ? "en" : "tr";
  const cfg = mergeWithDefaults({ ...(env.config || {}), ...(selections.config || {}), lang });

  if (selections.cliAndSkill !== false) {
    actions.push({ kind: "skill", label: "Skill + 42 Komponent Kataloğu", target: skillDir });
    actions.push({ kind: "cli", label: "herdr-artifact CLI + Self-Contained TUI + Crafter", target: binPath, libDir });
  }
  if (selections.herdrMods) {
    for (const m of MOD_NAMES) {
      actions.push({ kind: "mod", mod: m, label: `Herdr mod: ${m}`, target: path.join(herdrHome, "mods", m) });
    }
    const shortcut = cfg.herdr?.history_shortcut || "cmd-shift-y";
    actions.push({ kind: "key", shortcut, enable: true, label: `Kısayol: ${shortcut} → artifact-hub.history-toggle`, target: path.join(herdrHome, "keys.json") });

    if (selections.wireLayouts !== false) {
      const wantedIds = new Set(Array.isArray(selections.layouts) ? selections.layouts : (cfg.herdr?.layouts || []));
      for (const l of env.herdr.layouts) {
        const shouldWire = wantedIds.has(l.id);
        if (shouldWire !== l.hasHub || shouldWire) {
          actions.push({
            kind: "layout",
            layoutId: l.id,
            enable: shouldWire,
            label: shouldWire ? `Herdr layout: ${l.file} (+ artifact-hub)` : `Herdr layout: ${l.file} (− artifact-hub)`,
            target: l.path
          });
        }
      }
    }
  }

  const harnessSpecs = [
    // askTool is written into the snippet as it stands, so each value carries its own backticks.
    { key: "gemini", askTool: "`ask_question`", label: "Gemini / Antigravity global kuralı", target: env.files.geminiMd },
    { key: "claude", askTool: "`AskUserQuestion`", label: "Claude Code global kuralı", target: env.files.claudeMd },
    { key: "codex", askTool: lang === "en" ? "`request_user_input_async`, or `request_user_input` in Plan mode" : "`request_user_input_async`, Plan modunda `request_user_input`", label: "Codex global kuralı", target: env.files.codexMd }
  ];
  for (const h of harnessSpecs) {
    const enabled = Boolean(selections[h.key]);
    if (enabled) {
      actions.push({ kind: "md", enable: true, harness: h.key, label: h.label, target: h.target, snippet: loadPromptSnippet(lang, h.askTool) });
    } else if (selections.syncDisabledHarnesses && env.installed.harnesses[h.key]) {
      actions.push({ kind: "md", enable: false, harness: h.key, label: `${h.label} (kaldır)`, target: h.target });
    }
  }

  actions.push({ kind: "config", label: "Yapılandırma (chmod 600)", target: env.configPath, config: cfg });
  return actions;
}

export function applyPlan(env, selections, { dryRun = false } = {}) {
  const actions = computePlan(env, selections);
  const results = [];
  const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const { homeDir, herdrHome, libDir } = env;

  for (const act of actions) {
    if (dryRun) {
      results.push({ ok: true, dryRun: true, label: act.label, target: act.target, note: "dry-run" });
      continue;
    }

    try {
      if (act.kind === "skill") {
        fs.mkdirSync(act.target, { recursive: true });
        fs.copyFileSync(path.join(SOURCE_ROOT, "skill", "SKILL.md"), path.join(act.target, "SKILL.md"));
        fs.copyFileSync(path.join(SOURCE_ROOT, "catalog", "CATALOG.md"), path.join(act.target, "CATALOG.md"));
        fs.copyFileSync(path.join(SOURCE_ROOT, "catalog", "schema.json"), path.join(act.target, "schema.json"));
        results.push({ ok: true, label: act.label, target: act.target, note: "installed" });
      } else if (act.kind === "cli") {
        // Install self-contained runtime under ~/.local/lib/herdr-artifact/ mirroring repo layout!
        const cliDst = path.join(libDir, "cli");
        fs.mkdirSync(cliDst, { recursive: true });
        fs.mkdirSync(path.dirname(act.target), { recursive: true });

        if (!sameResolvedPath(SOURCE_ROOT, libDir)) {
          for (const fname of ["herdr-artifact", "render-html.mjs", "config-store.mjs"]) {
            const s = path.join(SOURCE_ROOT, "cli", fname);
            if (fs.existsSync(s)) fs.copyFileSync(s, path.join(cliDst, fname));
          }
          // Backwards-compatible flat copies for any script referencing ~/.local/lib/herdr-artifact/render-html.mjs
          fs.copyFileSync(path.join(cliDst, "render-html.mjs"), path.join(libDir, "render-html.mjs"));
          fs.copyFileSync(path.join(cliDst, "config-store.mjs"), path.join(libDir, "config-store.mjs"));
          copyDirSync(path.join(SOURCE_ROOT, "agents"), path.join(libDir, "agents"));
          copyDirSync(path.join(SOURCE_ROOT, "prompts"), path.join(libDir, "prompts"));
          copyDirSync(path.join(SOURCE_ROOT, "skill"), path.join(libDir, "skill"));
          copyDirSync(path.join(SOURCE_ROOT, "catalog"), path.join(libDir, "catalog"));
          copyDirSync(path.join(SOURCE_ROOT, "mods"), path.join(libDir, "mods"));
          copyDirSync(path.join(SOURCE_ROOT, "worker"), path.join(libDir, "worker"), { exclude: [".wrangler", "node_modules"] });
          copyDirSync(path.join(SOURCE_ROOT, "installer"), path.join(libDir, "installer"), { exclude: ["node_modules"] });
          // Copy React+Ink node_modules so `herdr-artifact config` works even if git clone is deleted!
          const srcNm = fs.existsSync(path.join(SOURCE_ROOT, "installer", "node_modules", "ink"))
            ? path.join(SOURCE_ROOT, "installer", "node_modules")
            : path.join(SOURCE_ROOT, "node_modules");
          if (fs.existsSync(srcNm)) {
            copyNodeModulesFast(srcNm, path.join(libDir, "installer", "node_modules"));
          }
        }

        const cliBinTarget = path.join(cliDst, "herdr-artifact");
        fs.chmodSync(cliBinTarget, 0o755);
        try { fs.unlinkSync(act.target); } catch {}
        fs.symlinkSync(cliBinTarget, act.target);

        const crafterSrc = path.join(libDir, "agents", "herdr-artifact-crafter.md");
        if (fs.existsSync(crafterSrc)) {
          const claudeAgentsDir = path.join(homeDir, ".claude", "agents");
          fs.mkdirSync(claudeAgentsDir, { recursive: true });
          fs.copyFileSync(crafterSrc, path.join(claudeAgentsDir, "herdr-artifact-crafter.md"));
        }
        results.push({ ok: true, label: act.label, target: act.target, note: "symlinked + self-contained TUI" });
      } else if (act.kind === "mod") {
        copyDirSync(path.join(SOURCE_ROOT, "mods", act.mod), act.target);
        // Optional dotfiles mirror (e.g. ~/dev/herdr-config)
        const mirror = selections.config?.paths?.herdr_config_mirror || env.config?.paths?.herdr_config_mirror;
        if (mirror) {
          const mirrorModDir = path.join(expandHome(mirror, homeDir), "herdr-app", "mods", act.mod);
          if (fs.existsSync(path.dirname(mirrorModDir))) {
            copyDirSync(path.join(SOURCE_ROOT, "mods", act.mod), mirrorModDir);
          }
        }
        results.push({ ok: true, label: act.label, target: act.target, note: "installed" });
      } else if (act.kind === "key") {
        const res = updateKeybinding(herdrHome, act.shortcut, act.enable, ts);
        results.push({ ok: res.ok, label: act.label, target: act.target, note: res.note });
      } else if (act.kind === "layout") {
        const res = wireLayoutHub(act.target, act.enable, ts);
        results.push({ ok: res.ok, label: act.label, target: act.target, note: res.action, error: res.error });
      } else if (act.kind === "md") {
        if (act.enable) {
          fs.mkdirSync(path.dirname(act.target), { recursive: true });
          const prev = fs.existsSync(act.target) ? fs.readFileSync(act.target, "utf8") : "";
          const { text, action, kept } = upsertMarkedBlock(prev, act.snippet);
          if (text !== prev) {
            if (prev) backupFileBounded(act.target, ts);
            fs.writeFileSync(act.target, text, "utf8");
            results.push({ ok: true, label: act.label, target: act.target, note: action });
          } else {
            results.push({ ok: true, label: act.label, target: act.target, note: kept ? "kept (working agreement owns this block)" : "unchanged" });
          }
        } else if (fs.existsSync(act.target)) {
          const prev = fs.readFileSync(act.target, "utf8");
          const { text, changed, kept } = removeMarkedBlock(prev);
          if (changed) {
            backupFileBounded(act.target, ts);
            fs.writeFileSync(act.target, text, "utf8");
          }
          results.push({ ok: true, label: act.label, target: act.target, note: changed ? "removed" : kept ? "kept (working agreement owns this block)" : "not present" });
        }
      } else if (act.kind === "config") {
        const nextCfg = mergeWithDefaults(act.config);
        if (!sameResolvedPath(SOURCE_ROOT, libDir) && !nextCfg.paths.repo_dir) {
          nextCfg.paths.repo_dir = SOURCE_ROOT;
        }
        saveConfig(nextCfg, homeDir);
        results.push({ ok: true, label: act.label, target: act.target, note: "saved (0600)" });
      }
    } catch (err) {
      results.push({ ok: false, label: act.label, target: act.target, note: "error", error: String(err.message || err) });
    }
  }

  // Fast non-hanging syntax verification on installed mods
  const checks = [];
  if (!dryRun && selections.herdrMods) {
    for (const m of MOD_NAMES) {
      const mFile = path.join(herdrHome, "mods", m, "main.js");
      if (!fs.existsSync(mFile)) continue;
      try {
        execFileSync(process.execPath, ["--check", mFile], { stdio: "pipe" });
        checks.push({ mod: m, ok: true });
      } catch (err) {
        checks.push({ mod: m, ok: false, error: String(err.stderr || err.message).slice(0, 160) });
      }
    }
  }
  return { results, checks };
}

export async function probeRemoteHost(host) {
  try {
    const { stdout } = await execFileAsync(
      "ssh",
      [
        "-o", "BatchMode=yes",
        "-o", "ConnectTimeout=4",
        "-o", "StrictHostKeyChecking=accept-new",
        host,
        'node -v 2>/dev/null || echo NO_NODE; [ -x "$HOME/.local/bin/herdr-artifact" ] && echo HAS_CLI || echo NO_CLI; [ -f "$HOME/.config/herdr-artifact/config.json" ] && echo HAS_CFG || echo NO_CFG'
      ],
      { timeout: 7000 }
    );
    const lines = stdout.trim().split("\n").map((s) => s.trim());
    const nodeVer = lines[0] && lines[0] !== "NO_NODE" ? lines[0] : null;
    return {
      host,
      reachable: true,
      hasNode: Boolean(nodeVer),
      nodeVersion: nodeVer,
      hasCli: lines.includes("HAS_CLI"),
      hasConfig: lines.includes("HAS_CFG"),
      detail: `${nodeVer || "node yok"} · ${lines.includes("HAS_CLI") ? "CLI kurulu" : "CLI yok"}`
    };
  } catch (err) {
    const msg = String(err.stderr || err.message || "ulaşılamadı").split("\n")[0].slice(0, 90);
    return { host, reachable: false, hasNode: false, hasCli: false, hasConfig: false, detail: msg };
  }
}

export async function syncRemoteHost(host, cfg, { syncConfig = true } = {}) {
  const tmpStage = fs.mkdtempSync(path.join(os.tmpdir(), "herdr-sync-"));
  try {
    fs.mkdirSync(path.join(tmpStage, "cli"), { recursive: true });
    fs.mkdirSync(path.join(tmpStage, "agents"), { recursive: true });
    fs.mkdirSync(path.join(tmpStage, "skill"), { recursive: true });
    fs.mkdirSync(path.join(tmpStage, "catalog"), { recursive: true });

    for (const f of ["herdr-artifact", "render-html.mjs", "config-store.mjs"]) {
      const s = path.join(SOURCE_ROOT, "cli", f);
      if (fs.existsSync(s)) fs.copyFileSync(s, path.join(tmpStage, "cli", f));
    }
    const crafterSrc = path.join(SOURCE_ROOT, "agents", "herdr-artifact-crafter.md");
    if (fs.existsSync(crafterSrc)) fs.copyFileSync(crafterSrc, path.join(tmpStage, "agents", "herdr-artifact-crafter.md"));
    const skillSrc = path.join(SOURCE_ROOT, "skill", "SKILL.md");
    if (fs.existsSync(skillSrc)) fs.copyFileSync(skillSrc, path.join(tmpStage, "skill", "SKILL.md"));
    for (const f of ["CATALOG.md", "schema.json"]) {
      const s = path.join(SOURCE_ROOT, "catalog", f);
      if (fs.existsSync(s)) fs.copyFileSync(s, path.join(tmpStage, "catalog", f));
    }
    if (syncConfig) {
      fs.writeFileSync(path.join(tmpStage, "remote-config.json"), JSON.stringify(buildRemoteConfigPayload(cfg), null, 2) + "\n", { mode: 0o600 });
    }

    const tarBuf = execFileSync("tar", ["-czf", "-", "-C", tmpStage, "."], {
      maxBuffer: 16 * 1024 * 1024,
      env: { ...process.env, COPYFILE_DISABLE: "1" }
    });
    const remoteScript = [
      "set -e",
      'LIB="$HOME/.local/lib/herdr-artifact"',
      'mkdir -p "$LIB/cli" "$LIB/agents" "$HOME/.local/bin" "$HOME/.claude/agents" "$HOME/.agents/skills/herdr-artifact" "$HOME/.config/herdr-artifact"',
      'TMP=$(mktemp -d)',
      'trap "rm -rf $TMP" EXIT',
      'tar -xzf - -C "$TMP"',
      'cp "$TMP/cli/"* "$LIB/cli/"',
      'cp "$TMP/cli/render-html.mjs" "$LIB/render-html.mjs"',
      'cp "$TMP/cli/config-store.mjs" "$LIB/config-store.mjs"',
      'chmod 755 "$LIB/cli/herdr-artifact"',
      'ln -sf "$LIB/cli/herdr-artifact" "$HOME/.local/bin/herdr-artifact"',
      '[ -f "$TMP/agents/herdr-artifact-crafter.md" ] && cp "$TMP/agents/herdr-artifact-crafter.md" "$LIB/agents/" && cp "$TMP/agents/herdr-artifact-crafter.md" "$HOME/.claude/agents/"',
      '[ -f "$TMP/skill/SKILL.md" ] && cp "$TMP/skill/SKILL.md" "$HOME/.agents/skills/herdr-artifact/"',
      '[ -f "$TMP/catalog/CATALOG.md" ] && cp "$TMP/catalog/"* "$HOME/.agents/skills/herdr-artifact/"',
      'if [ -f "$TMP/remote-config.json" ]; then chmod 600 "$TMP/remote-config.json"; mv "$TMP/remote-config.json" "$HOME/.config/herdr-artifact/config.json"; chmod 700 "$HOME/.config/herdr-artifact"; fi',
      'node --check "$LIB/cli/herdr-artifact" && node --check "$LIB/cli/render-html.mjs" && node --check "$LIB/cli/config-store.mjs"',
      'echo "SYNC_OK $(node -v)"'
    ].join("\n");

    const res = await new Promise((resolve) => {
      const child = spawn(
        "ssh",
        [
          "-o", "BatchMode=yes",
          "-o", "ConnectTimeout=6",
          "-o", "StrictHostKeyChecking=accept-new",
          host,
          remoteScript
        ],
        { stdio: ["pipe", "pipe", "pipe"] }
      );
      let out = "";
      let err = "";
      const timer = setTimeout(() => {
        try { child.kill("SIGKILL"); } catch {}
        resolve({ ok: false, host, error: "SSH zaman aşımı (20s)" });
      }, 20000);
      child.stdout.on("data", (d) => { out += d.toString(); });
      child.stderr.on("data", (d) => { err += d.toString(); });
      child.on("close", (code) => {
        clearTimeout(timer);
        if (code === 0 && out.includes("SYNC_OK")) {
          resolve({ ok: true, host, detail: out.trim().split("\n").pop() });
        } else {
          resolve({ ok: false, host, error: (err || out || `exit ${code}`).trim().slice(0, 180) });
        }
      });
      child.stdin.end(tarBuf);
    });

    return res;
  } finally {
    fs.rmSync(tmpStage, { recursive: true, force: true });
  }
}

export async function testShareConfig(url, token) {
  const cleanUrl = String(url || "").trim().replace(/\/+$/, "");
  if (!cleanUrl) return { ok: false, error: "share_url tanımlı değil." };
  const t0 = Date.now();
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const resp = await fetch(`${cleanUrl}/health`, { signal: ctrl.signal });
    clearTimeout(timer);
    const ms = Date.now() - t0;
    const body = await resp.json().catch(() => null);
    if (!resp.ok || !body?.ok) {
      return { ok: false, latencyMs: ms, error: `HTTP ${resp.status} (/health olumsuz)` };
    }
    const tokenWarning = !token || String(token).length < 16 ? "share_token eksik veya kısa" : null;
    return { ok: true, latencyMs: ms, service: body.service || "worker", tokenWarning };
  } catch (err) {
    return { ok: false, latencyMs: Date.now() - t0, error: String(err.message || err).slice(0, 140) };
  }
}

export async function deployShareWorker(cfg, homeDir = os.homedir()) {
  const workerDir = path.join(SOURCE_ROOT, "worker");
  if (!fs.existsSync(path.join(workerDir, "wrangler.toml"))) {
    return { ok: false, error: `Worker dizini bulunamadı: ${workerDir}` };
  }
  if (!hasBin("wrangler")) {
    return { ok: false, error: "wrangler CLI kurulu değil (`npm i -g wrangler`)." };
  }

  try {
    // 1. Ensure R2 bucket exists (ignore if already created)
    try {
      await execFileAsync("wrangler", ["r2", "bucket", "create", "herdr-artifacts"], { cwd: workerDir, timeout: 25000 });
    } catch {}

    // 2. Deploy Worker
    const { stdout: depOut, stderr: depErr } = await execFileAsync("wrangler", ["deploy"], { cwd: workerDir, timeout: 60000 });
    const combined = `${depOut}\n${depErr}`;
    const urlMatch = combined.match(/https:\/\/[a-z0-9.-]+\.workers\.dev/i);
    const deployedUrl = urlMatch ? urlMatch[0] : (cfg.share_url || null);
    if (!deployedUrl) {
      return { ok: false, error: "wrangler deploy URL döndürmedi — wrangler login durumunu kontrol et." };
    }

    // 3. Reuse or generate 48-hex share token and upload as secret
    const token = cfg.share_token && String(cfg.share_token).length >= 24
      ? cfg.share_token
      : crypto.randomBytes(24).toString("hex");
    await new Promise((resolve, reject) => {
      const child = spawn("wrangler", ["secret", "put", "HERDR_SHARE_TOKEN"], { cwd: workerDir, stdio: ["pipe", "pipe", "pipe"] });
      let err = "";
      child.stderr.on("data", (d) => { err += d.toString(); });
      child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(err || `secret put exit ${code}`))));
      child.stdin.end(`${token}\n`);
    });

    const nextCfg = saveConfig({ ...cfg, share_url: deployedUrl, share_token: token }, homeDir);
    return { ok: true, url: deployedUrl, config: nextCfg };
  } catch (err) {
    return { ok: false, error: String(err.stderr || err.message || err).slice(0, 220) };
  }
}

export async function runDoctor(homeDir = os.homedir(), { fix = false, checkRemotes = false } = {}) {
  const env = detectEnvironment(homeDir);
  const cfg = env.config;
  const checks = [];
  const fixed = [];
  const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);

  // 1. Node version
  const major = Number(String(process.versions.node).split(".")[0] || 0);
  checks.push({
    id: "node",
    label: "Node.js çalışma zamanı",
    status: major >= 18 ? "ok" : "fail",
    detail: `v${process.versions.node} ${major >= 18 ? "(>= 18)" : "(18+ gerekli)"}`
  });

  // 2. CLI binary + syntax
  let cliOk = env.installed.cli;
  let cliDetail = cliOk ? env.binPath : "Kurulu değil (~/.local/bin/herdr-artifact)";
  if (cliOk) {
    try {
      execFileSync(process.execPath, ["--check", env.binPath], { stdio: "pipe" });
      cliDetail = "kurulu ve söz dizimi temiz";
    } catch (e) {
      cliOk = false;
      cliDetail = `söz dizimi hatası: ${String(e.stderr || e.message).slice(0, 80)}`;
    }
  }
  checks.push({ id: "cli", label: "herdr-artifact CLI", status: cliOk ? "ok" : "fail", detail: cliDetail });

  // 3. Self-contained TUI bundle
  checks.push({
    id: "tui",
    label: "Bağımsız TUI paketi",
    status: env.installed.tui ? "ok" : "warn",
    detail: env.installed.tui ? "React + Ink kurulu (repo silinse de çalışır)" : "Kurulu değil — setup çalıştır"
  });

  // 4. config.json existence & 0600 permissions
  const cfgExists = fs.existsSync(env.configPath);
  if (!cfgExists && fix) {
    saveConfig(cfg, homeDir);
    fixed.push("config.json oluşturuldu (0600)");
  }
  if (fs.existsSync(env.configPath)) {
    const mode = fs.statSync(env.configPath).mode & 0o777;
    if (mode !== 0o600 && fix) {
      fs.chmodSync(env.configPath, 0o600);
      fixed.push("config.json izinleri 0600 yapıldı");
    }
    const finalMode = fs.statSync(env.configPath).mode & 0o777;
    checks.push({
      id: "config",
      label: "config.json güvenliği",
      status: finalMode === 0o600 ? "ok" : "warn",
      detail: finalMode === 0o600 ? `0600 · dil=${cfg.lang} · crafter=${cfg.crafter.model}` : `İzin 0${finalMode.toString(8)} (0600 olmalı)`,
      fixable: finalMode !== 0o600
    });
  } else {
    checks.push({ id: "config", label: "config.json güvenliği", status: "warn", detail: "Henüz oluşturulmamış", fixable: true });
  }

  // 5. Skill + Crafter
  checks.push({
    id: "skill",
    label: "Global Skill + 42 Katalog",
    status: env.installed.skill ? "ok" : "warn",
    detail: env.installed.skill ? env.skillDir : "Eksik"
  });
  checks.push({
    id: "crafter",
    label: "Dedicated Crafter ajanı",
    status: env.installed.crafter ? "ok" : "warn",
    detail: env.installed.crafter ? "~/.claude/agents/herdr-artifact-crafter.md" : "Eksik"
  });

  // 6. Herdr mods + syntax
  const modBroken = [];
  for (const m of MOD_NAMES) {
    const f = path.join(env.herdrHome, "mods", m, "main.js");
    if (!fs.existsSync(f)) { modBroken.push(`${m}:yok`); continue; }
    try { execFileSync(process.execPath, ["--check", f], { stdio: "pipe" }); }
    catch { modBroken.push(`${m}:hata`); }
  }
  checks.push({
    id: "mods",
    label: "Herdr modları (3/3)",
    status: modBroken.length === 0 ? "ok" : (env.herdr.dirExists ? "fail" : "warn"),
    detail: modBroken.length === 0 ? "artifact-hub, artifact-pane, artifact-history temiz" : modBroken.join(", ")
  });

  // 7. Active Herdr layout wiring
  if (env.herdr.dirExists && env.herdr.layouts.length > 0) {
    const active = env.herdr.layouts.find((l) => l.isActive) || env.herdr.layouts[0];
    if (active && !active.hasHub && fix) {
      const r = wireLayoutHub(active.path, true, ts);
      if (r.ok) {
        active.hasHub = true;
        fixed.push(`${active.file} içine artifact-hub bağlandı`);
      }
    }
    const wiredList = env.herdr.layouts.filter((l) => l.hasHub).map((l) => l.id);
    checks.push({
      id: "layout",
      label: "Herdr layout bağlantısı",
      status: wiredList.length > 0 && (!active || active.hasHub) ? "ok" : "warn",
      detail: wiredList.length > 0 ? `Bağlı: ${wiredList.join(", ")}` : `Aktif layout (${active?.file || "?"}) bağlı değil`,
      fixable: Boolean(active && !active.hasHub)
    });
  }

  // 8. keys.json shortcut
  if (env.herdr.dirExists) {
    let bound = env.installed.shortcutKey;
    const wanted = cfg.herdr?.history_shortcut || "cmd-shift-y";
    if (!bound && fix) {
      updateKeybinding(env.herdrHome, wanted, true, ts);
      bound = wanted;
      fixed.push(`keys.json içine ${wanted} kısayolu eklendi`);
    }
    checks.push({
      id: "keys",
      label: "Geçmiş kısayolu",
      status: bound ? "ok" : "warn",
      detail: bound ? `${bound} → artifact-hub.history-toggle` : `Bağlı değil (önerilen: ${wanted})`,
      fixable: !bound
    });
  }

  // 9. Live Herdr runtime mod errors
  if (env.bins.herdrApp) {
    checks.push({
      id: "herdr-runtime",
      label: "Herdr canlı durum",
      status: !env.herdr.statusOk ? "warn" : (env.herdr.modErrors.length === 0 ? "ok" : "fail"),
      detail: !env.herdr.statusOk
        ? "herdr-app yanıt vermedi (kapalı veya başka Space'te)"
        : (env.herdr.modErrors.length === 0 ? `0 artifact mod hatası · layout=${env.herdr.activeLayout || "?"}` : env.herdr.modErrors[0])
    });
  }

  // 10. AI engines
  const craftBin = cfg.crafter.engine === "agy" ? "agy" : "claude";
  const askBin = cfg.chat.engine;
  const enginesOk = Boolean(env.bins[craftBin] || env.bins[askBin]);
  checks.push({
    id: "engines",
    label: "AI CLI motorları",
    status: enginesOk ? "ok" : "warn",
    detail: `crafter:${craftBin}(${env.bins[craftBin] ? "✓" : "✕"}) · sor:${askBin}(${env.bins[askBin] ? "✓" : "✕"}) · hc(${env.bins.hc ? "✓" : "✕"})`
  });

  // 11. Cloudflare Share
  if (cfg.share_url) {
    const sh = await testShareConfig(cfg.share_url, cfg.share_token);
    checks.push({
      id: "share",
      label: "Cloudflare Share",
      status: sh.ok && !sh.tokenWarning ? "ok" : "warn",
      detail: sh.ok
        ? `${cfg.share_url.replace(/^https?:\/\//, "")} (${sh.latencyMs}ms)${sh.tokenWarning ? ` · ${sh.tokenWarning}` : ""}`
        : sh.error
    });
  } else {
    checks.push({ id: "share", label: "Cloudflare Share", status: "warn", detail: "Yapılandırılmamış (isteğe bağlı)" });
  }

  // 12. Configured SSH remotes
  if (checkRemotes && cfg.remotes.length > 0) {
    for (const host of cfg.remotes) {
      const p = await probeRemoteHost(host);
      checks.push({
        id: `remote-${host}`,
        label: `Uzak makine: ${host}`,
        status: p.reachable && p.hasCli ? "ok" : "warn",
        detail: p.detail
      });
    }
  }

  const hasFail = checks.some((c) => c.status === "fail");
  return { ok: !hasFail, checks, fixed };
}

export function uninstallHerdrArtifacts(homeDir = os.homedir(), { purgeArtifacts = false, dryRun = false } = {}) {
  const env = detectEnvironment(homeDir);
  const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const log = [];

  const act = (label, fn) => {
    if (dryRun) { log.push({ ok: true, dryRun: true, label }); return; }
    try {
      const note = fn();
      log.push({ ok: true, label, note: note || "removed" });
    } catch (err) {
      log.push({ ok: false, label, error: String(err.message || err) });
    }
  };

  // 1. CLI symlink + lib dir
  if (fs.existsSync(env.binPath)) act(`CLI symlink: ${env.binPath}`, () => { fs.unlinkSync(env.binPath); return "removed"; });
  if (fs.existsSync(env.libDir)) act(`Runtime: ${env.libDir}`, () => { fs.rmSync(env.libDir, { recursive: true, force: true }); return "removed"; });

  // 2. Skill & Crafter
  if (fs.existsSync(env.skillDir)) act(`Skill: ${env.skillDir}`, () => { fs.rmSync(env.skillDir, { recursive: true, force: true }); return "removed"; });
  if (fs.existsSync(env.crafterAgentPath)) act(`Crafter: ${env.crafterAgentPath}`, () => { fs.unlinkSync(env.crafterAgentPath); return "removed"; });

  // 3. Herdr mods + layouts + shortcut
  for (const m of MOD_NAMES) {
    const p = path.join(env.herdrHome, "mods", m);
    if (fs.existsSync(p)) act(`Herdr mod: ${m}`, () => { fs.rmSync(p, { recursive: true, force: true }); return "removed"; });
  }
  for (const l of env.herdr.layouts) {
    if (l.hasHub) act(`Layout bağlantısı: ${l.file}`, () => wireLayoutHub(l.path, false, ts).action);
  }
  if (env.installed.shortcutKey) {
    act("Kısayol: keys.json", () => updateKeybinding(env.herdrHome, null, false, ts).note);
  }

  // 4. Global harness marked blocks (never deletes user's own rules!)
  for (const mdPath of [env.files.geminiMd, env.files.claudeMd, env.files.codexMd]) {
    if (hasMarkedBlock(mdPath)) {
      act(`Global kural bloğu: ${mdPath}`, () => {
        const prev = fs.readFileSync(mdPath, "utf8");
        const { text, changed } = removeMarkedBlock(prev);
        if (changed) {
          fs.copyFileSync(mdPath, `${mdPath}.bak-${ts}`);
          fs.writeFileSync(mdPath, text, "utf8");
        }
        return changed ? "stripped block" : "unchanged";
      });
    }
  }

  // 5. Optional purge of ~/.herdr-artifacts store
  const storeDir = expandHome(env.config.store_dir || "~/.herdr-artifacts", homeDir);
  if (purgeArtifacts && fs.existsSync(storeDir)) {
    act(`Artifact geçmişi: ${storeDir}`, () => { fs.rmSync(storeDir, { recursive: true, force: true }); return "purged"; });
  }

  return { ok: log.every((x) => x.ok), removed: log, preservedStore: !purgeArtifacts };
}
