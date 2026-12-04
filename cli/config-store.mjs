// Shared zero-dependency configuration store for Herdr Artifacts.
// Used by the CLI, installer engine, React Ink TUI, and mirrored by live Herdr mods.
// Keeps top-level legacy keys (`lang`, `share_url`, `share_token`, `default_ttl`) in sync
// while providing structured sections (`crafter`, `chat`, `herdr`, `harnesses`, `remotes`, `paths`).

import fs from "node:fs";
import path from "node:path";
import os from "node:os";

export const DEFAULT_CONFIG = {
  version: 2,
  lang: "tr",
  store_dir: "~/.herdr-artifacts",
  default_ttl: "30d",
  share_url: null,
  share_token: null,
  crafter: {
    engine: "claude",
    model: "sonnet",
    effort: "medium",
    fallback_engine: "agy",
    fallback_model: "gemini-4-hydrogen-medium",
    second_pass: true
  },
  chat: {
    engine: "agy",
    model: "gemini-4-hydrogen-medium",
    fallback_engine: "claude",
    timeout_sec: 75,
    max_history_turns: 10,
    max_context_chars: 20000
  },
  herdr: {
    auto_open_pane: true,
    notify_on_arrive: true,
    finish_action: "archive",
    history_shortcut: "cmd-shift-y",
    tall_image_ratio: 2.2,
    layouts: []
  },
  harnesses: {
    gemini: true,
    claude: true,
    codex: true
  },
  remotes: [],
  paths: {
    repo_dir: null,
    herdr_config_mirror: null
  }
};

const KEY_ALIASES = {
  "share.url": "share_url",
  "share.token": "share_token",
  "share.default_ttl": "default_ttl",
  "share.ttl": "default_ttl",
  "ttl": "default_ttl"
};

export function configDirOf(homeDir = os.homedir()) {
  return path.join(homeDir, ".config", "herdr-artifact");
}

export function configPathOf(homeDir = os.homedir()) {
  return path.join(configDirOf(homeDir), "config.json");
}

export function expandHome(p, homeDir = os.homedir()) {
  if (!p) return p;
  const s = String(p);
  if (s === "~") return homeDir;
  if (s.startsWith("~/")) return path.join(homeDir, s.slice(2));
  return s;
}

function isPlainObject(v) {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v);
}

export function mergeWithDefaults(raw) {
  const base = structuredClone(DEFAULT_CONFIG);
  if (!isPlainObject(raw)) return base;

  const merge = (dst, src) => {
    for (const [k, v] of Object.entries(src)) {
      if (v === undefined) continue;
      if (isPlainObject(dst[k]) && isPlainObject(v)) {
        merge(dst[k], v);
      } else {
        dst[k] = structuredClone(v);
      }
    }
  };
  merge(base, raw);

  // Honor nested `share` object if someone manually wrote it
  if (isPlainObject(raw.share)) {
    if (raw.share.url && !raw.share_url) base.share_url = raw.share.url;
    if (raw.share.token && !raw.share_token) base.share_token = raw.share.token;
    if (raw.share.default_ttl && !raw.default_ttl) base.default_ttl = raw.share.default_ttl;
    delete base.share;
  }

  base.version = 2;
  base.lang = base.lang === "en" ? "en" : "tr";
  base.default_ttl = base.default_ttl === "permanent" ? "permanent" : "30d";
  if (!Array.isArray(base.remotes)) base.remotes = [];
  if (!Array.isArray(base.herdr.layouts)) base.herdr.layouts = [];
  return base;
}

export function loadConfig(homeDir = os.homedir()) {
  const file = configPathOf(homeDir);
  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    return mergeWithDefaults(raw);
  } catch {
    return structuredClone(DEFAULT_CONFIG);
  }
}

export function saveConfig(cfg, homeDir = os.homedir()) {
  const dir = configDirOf(homeDir);
  const file = configPathOf(homeDir);
  const normalized = mergeWithDefaults(cfg);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(normalized, null, 2) + "\n", { mode: 0o600 });
  fs.renameSync(tmp, file);
  try { fs.chmodSync(file, 0o600); } catch {}
  return normalized;
}

export function resolveAlias(dotKey) {
  const clean = String(dotKey || "").trim();
  return KEY_ALIASES[clean] || clean;
}

export function getConfigValue(cfg, dotKey) {
  const resolved = resolveAlias(dotKey);
  if (!resolved) return cfg;
  const parts = resolved.split(".");
  let cur = cfg;
  for (const part of parts) {
    if (cur == null || typeof cur !== "object" || !(part in cur)) return undefined;
    cur = cur[part];
  }
  return cur;
}

function coerceValue(rawVal, template) {
  if (rawVal === null || rawVal === "null" || rawVal === "") {
    if (template === null) return { ok: true, value: null };
    if (Array.isArray(template)) return { ok: true, value: [] };
    if (typeof template === "string") return { ok: true, value: "" };
  }
  if (typeof template === "boolean") {
    if (typeof rawVal === "boolean") return { ok: true, value: rawVal };
    const s = String(rawVal).trim().toLowerCase();
    if (["true", "1", "yes", "y", "on", "evet", "acik", "açık"].includes(s)) return { ok: true, value: true };
    if (["false", "0", "no", "n", "off", "hayir", "hayır", "kapali", "kapalı"].includes(s)) return { ok: true, value: false };
    return { ok: false, error: `Boolean bekleniyor (true/false), gelen: "${rawVal}"` };
  }
  if (typeof template === "number") {
    const n = Number(rawVal);
    if (!Number.isFinite(n)) return { ok: false, error: `Sayı bekleniyor, gelen: "${rawVal}"` };
    return { ok: true, value: n };
  }
  if (Array.isArray(template)) {
    if (Array.isArray(rawVal)) return { ok: true, value: rawVal.map((x) => String(x).trim()).filter(Boolean) };
    const s = String(rawVal).trim();
    if (s.startsWith("[")) {
      try {
        const arr = JSON.parse(s);
        if (Array.isArray(arr)) return { ok: true, value: arr.map((x) => String(x).trim()).filter(Boolean) };
      } catch {}
    }
    return { ok: true, value: s.split(",").map((x) => x.trim()).filter(Boolean) };
  }
  return { ok: true, value: String(rawVal).trim() };
}

const ENUM_RULES = {
  lang: ["tr", "en"],
  default_ttl: ["30d", "permanent"],
  "crafter.engine": ["claude", "agy", "claude-only"],
  "crafter.effort": ["low", "medium", "high"],
  "chat.engine": ["agy", "claude", "codex"],
  "chat.fallback_engine": ["claude", "agy", "codex", "none"],
  "herdr.finish_action": ["archive", "close", "pane-only"]
};

export function setConfigValue(cfg, dotKey, rawVal) {
  const resolved = resolveAlias(dotKey);
  if (!resolved) return { ok: false, error: "Boş anahtar." };
  const template = getConfigValue(DEFAULT_CONFIG, resolved);
  if (template === undefined) {
    return { ok: false, error: `Bilinmeyen ayar anahtarı: "${dotKey}".` };
  }
  const coerced = coerceValue(rawVal, template);
  if (!coerced.ok) return coerced;

  if (ENUM_RULES[resolved] && !ENUM_RULES[resolved].includes(coerced.value)) {
    return {
      ok: false,
      error: `"${resolved}" için geçerli değerler: ${ENUM_RULES[resolved].join(", ")}`
    };
  }
  if (resolved === "herdr.tall_image_ratio" && (coerced.value < 1.2 || coerced.value > 10)) {
    return { ok: false, error: "herdr.tall_image_ratio 1.2 ile 10 arasında olmalı." };
  }
  if (resolved === "chat.timeout_sec" && (coerced.value < 10 || coerced.value > 300)) {
    return { ok: false, error: "chat.timeout_sec 10 ile 300 saniye arasında olmalı." };
  }

  const next = mergeWithDefaults(cfg);
  const parts = resolved.split(".");
  let cur = next;
  for (let i = 0; i < parts.length - 1; i++) {
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = coerced.value;
  return { ok: true, key: resolved, value: coerced.value, config: next };
}

export function maskSecret(val) {
  if (!val) return null;
  const s = String(val);
  if (s.length <= 6) return "••••••";
  return `••••${s.slice(-4)} (${s.length} kr)`;
}

export function maskConfig(cfg) {
  const walk = (node) => {
    if (Array.isArray(node)) return node.map(walk);
    if (!isPlainObject(node)) return node;
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      if (/(token|secret|password|api_key)/i.test(k)) {
        out[k] = v ? maskSecret(v) : null;
      } else {
        out[k] = walk(v);
      }
    }
    return out;
  };
  return walk(cfg);
}

export function buildRemoteConfigPayload(cfg) {
  const c = mergeWithDefaults(cfg);
  return {
    version: 2,
    lang: c.lang,
    default_ttl: c.default_ttl,
    share_url: c.share_url,
    share_token: c.share_token,
    crafter: c.crafter,
    chat: c.chat
  };
}
