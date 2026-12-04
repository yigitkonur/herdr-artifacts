#!/usr/bin/env node
// Unified Herdr Artifacts Studio TUI — Fresh Install Wizard + 6-Tab Live Control Center.
// Works via `./install.sh`, `curl ... | bash`, `npx github:yigitkonur/herdr-artifacts`,
// `herdr-artifact setup`, and `herdr-artifact config` (self-contained even if git clone is deleted).

import React, { useEffect, useMemo, useState } from "react";
import { render, Box, Text, useInput, useApp } from "ink";
import {
  applyPlan,
  computePlan,
  deployShareWorker,
  detectEnvironment,
  loadPromptSnippet,
  probeRemoteHost,
  runDoctor,
  syncRemoteHost,
  testShareConfig,
  uninstallHerdrArtifacts,
  updateKeybinding,
  wireLayoutHub
} from "./engine.mjs";
import { mergeWithDefaults, saveConfig } from "../cli/config-store.mjs";
import {
  ActionRow,
  EditableRow,
  EnvBadge,
  FooterBar,
  PALETTE,
  SectionTitle,
  SelectRow,
  StatusBanner,
  TabStrip,
  ToggleRow
} from "./ui-kit.mjs";

const h = React.createElement;

function parseCliArgs(argv) {
  const out = {
    yes: false,
    dryRun: false,
    mode: null, // "wizard" | "config"
    tab: null,
    lang: null,
    shareUrl: null,
    shareToken: null,
    ttl: null,
    remotes: null,
    noMods: false,
    noLayout: false,
    noGemini: false,
    noClaude: false,
    noCodex: false,
    help: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = argv[i + 1];
    if (a === "--yes" || a === "-y") out.yes = true;
    else if (a === "--dry-run") out.dryRun = true;
    else if (a === "--help" || a === "-h") out.help = true;
    else if (a === "--no-mods") out.noMods = true;
    else if (a === "--no-layout") out.noLayout = true;
    else if (a === "--no-gemini") out.noGemini = true;
    else if (a === "--no-claude") out.noClaude = true;
    else if (a === "--no-codex") out.noCodex = true;
    else if (a === "--mode" && next) { out.mode = next; i++; }
    else if (a === "--wizard" || a === "setup") out.mode = "wizard";
    else if (a === "--config" || a === "config") out.mode = "config";
    else if (a === "--tab" && next) { out.tab = next; i++; }
    else if (a === "--lang" && next) { out.lang = next; i++; }
    else if (a === "--share-url" && next) { out.shareUrl = next; i++; }
    else if (a === "--share-token" && next) { out.shareToken = next; i++; }
    else if (a === "--ttl" && next) { out.ttl = next; i++; }
    else if (a === "--remotes" && next) { out.remotes = next.split(",").map((s) => s.trim()).filter(Boolean); i++; }
  }
  return out;
}

const args = parseCliArgs(process.argv.slice(2));

if (args.help) {
  console.log(`Herdr Artifacts — Kurulum Sihirbazı ve Canlı TUI Kontrol Merkezi

Kullanım:
  ./install.sh [seçenekler]
  herdr-artifact setup [seçenekler]     Kurulum sihirbazını aç
  herdr-artifact config                 6 sekmeli canlı kontrol merkezini aç

Başsız / Script seçenekleri:
  --yes, -y                 Etkileşimsiz kurulumu uygula
  --dry-run                 Hiçbir dosya yazmadan planı JSON olarak göster
  --lang tr|en              Varsayılan dil
  --share-url <url>         Cloudflare Share Worker URL
  --share-token <token>     Cloudflare Share Bearer token
  --ttl 30d|permanent       Varsayılan paylaşım süresi
  --remotes h1,h2           Uzak SSH host listesi
  --no-mods                 Herdr GPUI modlarını kurma (sadece CLI + Skill)
  --no-layout               Herdr layout dosyasına artifact-hub ekleme
  --no-gemini / --no-claude / --no-codex`);
  process.exit(0);
}

const initialEnv = detectEnvironment();

// Non-interactive headless mode (--yes or --dry-run without TTY)
if (args.yes || (args.dryRun && !process.stdin.isTTY)) {
  const cfg = mergeWithDefaults(initialEnv.config);
  if (args.lang) cfg.lang = args.lang === "en" ? "en" : "tr";
  if (args.shareUrl) cfg.share_url = args.shareUrl;
  if (args.shareToken) cfg.share_token = args.shareToken;
  if (args.ttl) cfg.default_ttl = args.ttl === "permanent" ? "permanent" : "30d";
  if (args.remotes) cfg.remotes = args.remotes;

  const activeLayout = initialEnv.herdr.layouts.find((l) => l.isActive)?.id || initialEnv.herdr.layouts[0]?.id || null;
  const targetLayouts = cfg.herdr.layouts.length > 0 ? cfg.herdr.layouts : (activeLayout ? [activeLayout] : []);
  cfg.herdr.layouts = targetLayouts;

  const selections = {
    lang: cfg.lang,
    cliAndSkill: true,
    herdrMods: !args.noMods && (initialEnv.herdr.dirExists || initialEnv.bins.herdrApp),
    wireLayouts: !args.noLayout,
    layouts: targetLayouts,
    gemini: !args.noGemini,
    claude: !args.noClaude,
    codex: !args.noCodex,
    config: cfg
  };
  const out = applyPlan(initialEnv, selections, { dryRun: args.dryRun });
  console.log(JSON.stringify({ ok: true, dryRun: args.dryRun, home: initialEnv.homeDir, ...out }, null, 2));
  process.exit(0);
}

if (!process.stdin.isTTY) {
  console.error("Etkileşimli TUI için bir TTY gerekir. Başsız kurulum için `--yes` veya `--dry-run` kullan.");
  process.exit(1);
}

const TABS = [
  { id: "components", label: "Bileşenler" },
  { id: "models", label: "Modeller" },
  { id: "herdr", label: "Herdr" },
  { id: "share", label: "Paylaşım" },
  { id: "remotes", label: "Uzak Makineler" },
  { id: "doctor", label: "Doctor" }
];

const CRAFTER_ENGINES = ["claude", "agy", "claude-only"];
const CRAFTER_MODELS = ["sonnet", "opus", "haiku"];
const CRAFTER_EFFORTS = ["low", "medium", "high"];
const CHAT_ENGINES = ["agy", "claude", "codex"];
const CHAT_FALLBACKS = ["claude", "agy", "codex", "none"];
const CHAT_MODELS = ["gemini-4-hydrogen-medium", "gemini-4-hydrogen-high", "sonnet", "haiku"];
const TTLS = ["30d", "permanent"];
const RATIOS = [1.8, 2.0, 2.2, 2.5, 3.0];
const FINISH_ACTIONS = ["archive", "pane-only", "close"];

function cycleOption(list, cur, delta = 1) {
  const idx = list.indexOf(cur);
  if (idx < 0) return list[0];
  return list[(idx + delta + list.length) % list.length];
}

function buildInitialState(env) {
  const cfg = mergeWithDefaults(env.config);
  if (args.lang) cfg.lang = args.lang === "en" ? "en" : "tr";
  if (args.shareUrl) cfg.share_url = args.shareUrl;
  if (args.shareToken) cfg.share_token = args.shareToken;
  if (args.ttl) cfg.default_ttl = args.ttl === "permanent" ? "permanent" : "30d";
  if (args.remotes) cfg.remotes = args.remotes;

  const activeLayout = env.herdr.layouts.find((l) => l.isActive)?.id || env.herdr.layouts[0]?.id || null;
  const wiredLayouts = env.herdr.layouts.filter((l) => l.hasHub).map((l) => l.id);
  const initialLayouts = wiredLayouts.length > 0 ? wiredLayouts : (activeLayout ? [activeLayout] : []);
  cfg.herdr.layouts = initialLayouts;

  return {
    cfg,
    components: {
      cliAndSkill: true,
      herdrMods: env.installed.isInstalled ? env.installed.allMods : (env.herdr.dirExists || env.bins.herdrApp),
      gemini: env.installed.isInstalled ? env.installed.harnesses.gemini : true,
      claude: env.installed.isInstalled ? env.installed.harnesses.claude : true,
      codex: env.installed.isInstalled ? env.installed.harnesses.codex : true
    }
  };
}

function StudioApp() {
  const { exit } = useApp();
  const [env, setEnv] = useState(initialEnv);
  const boot = useMemo(() => buildInitialState(initialEnv), []);
  const startMode = args.mode === "wizard"
    ? "wizard"
    : args.mode === "config"
      ? "config"
      : (initialEnv.installed.isInstalled ? "config" : "wizard");

  const [mode, setMode] = useState(startMode);
  const [wizStep, setWizStep] = useState(0); // 0: Welcome/Preset, 1: Components/Layout, 2: Models/Share/Remotes, 3: Preview, 4: Done
  const [wizPreset, setWizPreset] = useState("full"); // full | cli | custom
  const [tabIdx, setTabIdx] = useState(() => {
    if (!args.tab) return 0;
    const found = TABS.findIndex((t) => t.id === args.tab);
    return found >= 0 ? found : 0;
  });
  const [cursor, setCursor] = useState(0);

  const [cfg, setCfg] = useState(boot.cfg);
  const [comp, setComp] = useState(boot.components);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState(null);

  // Inline text editor state
  const [editing, setEditing] = useState(null); // { key, value, onCommit }
  const [revealSecret, setRevealSecret] = useState(false);

  // Async results for Share, Remotes, Doctor, Wizard Done, Uninstall
  const [doctorRes, setDoctorRes] = useState(null);
  const [remoteProbes, setRemoteProbes] = useState({});
  const [remoteLogs, setRemoteLogs] = useState([]);
  const [wizOutcome, setWizOutcome] = useState(null);
  const [confirmUninstall, setConfirmUninstall] = useState(false);
  const [customHosts, setCustomHosts] = useState([]);

  const allHosts = useMemo(() => {
    const s = new Set([...(env.sshHosts || []), ...(cfg.remotes || []), ...customHosts]);
    return [...s];
  }, [env.sshHosts, cfg.remotes, customHosts]);

  const refreshEnv = () => setEnv(detectEnvironment());

  const patchCfg = (fn) => {
    setCfg((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
    setDirty(true);
  };

  const patchComp = (fn) => {
    setComp((prev) => {
      const next = { ...prev };
      fn(next);
      return next;
    });
    setDirty(true);
  };

  // Auto-run Doctor when opening Doctor tab
  useEffect(() => {
    if (mode === "config" && TABS[tabIdx]?.id === "doctor" && !doctorRes && !busy) {
      setBusy(true);
      runDoctor(env.homeDir, { checkRemotes: cfg.remotes.length > 0 })
        .then((res) => setDoctorRes(res))
        .finally(() => setBusy(false));
    }
  }, [mode, tabIdx]);

  const applyAllChanges = async (opts = {}) => {
    setBusy(true);
    setBanner({ tone: "amber", text: "Değişiklikler uygulanıyor…" });
    try {
      const selections = {
        lang: cfg.lang,
        cliAndSkill: comp.cliAndSkill,
        herdrMods: comp.herdrMods,
        wireLayouts: true,
        layouts: cfg.herdr.layouts,
        gemini: comp.gemini,
        claude: comp.claude,
        codex: comp.codex,
        syncDisabledHarnesses: true,
        config: cfg
      };
      const out = applyPlan(env, selections, { dryRun: args.dryRun });
      // Also apply any disabled layouts cleanly when mods are enabled
      if (!args.dryRun && comp.herdrMods) {
        updateKeybinding(env.herdrHome, cfg.herdr.history_shortcut || "cmd-shift-y", true);
        const wanted = new Set(cfg.herdr.layouts || []);
        for (const l of env.herdr.layouts) {
          wireLayoutHub(l.path, wanted.has(l.id));
        }
      }
      saveConfig(cfg, env.homeDir);
      const nextEnv = detectEnvironment(env.homeDir);
      setEnv(nextEnv);
      setDirty(false);
      if (opts.runDoctorAfter) {
        const doc = await runDoctor(env.homeDir, { checkRemotes: false });
        setDoctorRes(doc);
        setWizOutcome({ ...out, doctor: doc });
      }
      const failed = out.results.filter((r) => !r.ok);
      if (failed.length > 0) {
        setBanner({ tone: "danger", text: `${failed.length} adımda hata: ${failed[0].error || failed[0].label}` });
      } else {
        setBanner({ tone: "ok", text: args.dryRun ? "Dry-run tamamlandı (dosya yazılmadı)." : `✓ ${out.results.length} işlem uygulandı ve config.json (0600) kaydedildi.` });
      }
      return out;
    } catch (err) {
      setBanner({ tone: "danger", text: `Hata: ${String(err.message || err)}` });
      return null;
    } finally {
      setBusy(false);
    }
  };

  // Build rows for the active Control Center tab
  const getConfigRows = () => {
    const tabId = TABS[tabIdx].id;
    if (tabId === "components") {
      return [
        {
          kind: "select",
          label: "Varsayılan dil",
          value: cfg.lang === "tr" ? "Türkçe" : "English",
          hint: "tr / en",
          onCycle: (d) => patchCfg((c) => { c.lang = cycleOption(["tr", "en"], c.lang, d); })
        },
        {
          kind: "toggle",
          label: "herdr-artifact CLI + Bağımsız TUI + Skill + Crafter",
          checked: comp.cliAndSkill,
          badge: { text: env.installed.cli && env.installed.tui ? "Kurulu" : "Eksik", color: env.installed.cli && env.installed.tui ? PALETTE.ok : PALETTE.warn },
          onToggle: () => patchComp((x) => { x.cliAndSkill = !x.cliAndSkill; })
        },
        {
          kind: "toggle",
          label: "Herdr GPUI Modları (hub + pane + history)",
          checked: comp.herdrMods,
          badge: { text: env.installed.allMods ? "3/3 kurulu" : "Eksik", color: env.installed.allMods ? PALETTE.ok : PALETTE.warn },
          onToggle: () => patchComp((x) => { x.herdrMods = !x.herdrMods; })
        },
        {
          kind: "toggle",
          label: "Gemini / Antigravity kuralı (~/.gemini/GEMINI.md)",
          checked: comp.gemini,
          badge: { text: env.installed.harnesses.gemini ? "Aktif" : "Kapalı", color: env.installed.harnesses.gemini ? PALETTE.ok : PALETTE.stone },
          onToggle: () => patchComp((x) => { x.gemini = !x.gemini; })
        },
        {
          kind: "toggle",
          label: "Claude Code kuralı (~/.claude/CLAUDE.md)",
          checked: comp.claude,
          badge: { text: env.installed.harnesses.claude ? "Aktif" : "Kapalı", color: env.installed.harnesses.claude ? PALETTE.ok : PALETTE.stone },
          onToggle: () => patchComp((x) => { x.claude = !x.claude; })
        },
        {
          kind: "toggle",
          label: "Codex kuralı (~/.codex/AGENTS.md)",
          checked: comp.codex,
          badge: { text: env.installed.harnesses.codex ? "Aktif" : "Kapalı", color: env.installed.harnesses.codex ? PALETTE.ok : PALETTE.stone },
          onToggle: () => patchComp((x) => { x.codex = !x.codex; })
        },
        {
          kind: "action",
          label: "Uygula & Yeniden Eşitle",
          detail: "Seçili bileşenleri ve kuralları şimdi diske uygula",
          color: PALETTE.ok,
          onRun: () => applyAllChanges()
        },
        {
          kind: "action",
          label: confirmUninstall ? "ONAYLA: Sistemi Kaldır (geçmiş korunur)" : "Sistemi Temiz Kaldır",
          detail: confirmUninstall ? "Enter → kaldır, Esc → vazgeç" : "Symlink, modlar, layout ve kural bloklarını temizler",
          color: PALETTE.danger,
          onRun: () => {
            if (!confirmUninstall) {
              setConfirmUninstall(true);
              setBanner({ tone: "danger", text: "Kaldırmayı onaylamak için aynı satırda tekrar Enter'a bas (~/.herdr-artifacts korunur)." });
              return;
            }
            const res = uninstallHerdrArtifacts(env.homeDir, { purgeArtifacts: false, dryRun: args.dryRun });
            setConfirmUninstall(false);
            refreshEnv();
            setBanner({ tone: res.ok ? "ok" : "danger", text: `Kaldırıldı (${res.removed.length} öğe temizlendi, artifact geçmişi korundu).` });
          }
        }
      ];
    }

    if (tabId === "models") {
      return [
        {
          kind: "select",
          label: "Crafter motoru",
          value: cfg.crafter.engine,
          hint: "claude / agy / claude-only",
          onCycle: (d) => patchCfg((c) => { c.crafter.engine = cycleOption(CRAFTER_ENGINES, c.crafter.engine, d); })
        },
        {
          kind: "editable",
          label: "Crafter modeli",
          value: cfg.crafter.model,
          hint: "sonnet / opus / haiku (←/→ veya Enter)",
          onCycle: (d) => patchCfg((c) => { c.crafter.model = cycleOption(CRAFTER_MODELS, c.crafter.model, d); }),
          onCommit: (v) => patchCfg((c) => { if (v.trim()) c.crafter.model = v.trim(); })
        },
        {
          kind: "select",
          label: "Crafter eforu",
          value: cfg.crafter.effort,
          hint: "low / medium / high",
          onCycle: (d) => patchCfg((c) => { c.crafter.effort = cycleOption(CRAFTER_EFFORTS, c.crafter.effort, d); })
        },
        {
          kind: "editable",
          label: "Crafter yedek modeli",
          value: cfg.crafter.fallback_model,
          onCommit: (v) => patchCfg((c) => { if (v.trim()) c.crafter.fallback_model = v.trim(); })
        },
        {
          kind: "toggle",
          label: "Otomatik 2. tur AI-koku / şema onarımı",
          checked: Boolean(cfg.crafter.second_pass),
          onToggle: () => patchCfg((c) => { c.crafter.second_pass = !c.crafter.second_pass; })
        },
        {
          kind: "select",
          label: "Yan panel 'Sor' motoru",
          value: cfg.chat.engine,
          hint: "agy / claude / codex",
          onCycle: (d) => patchCfg((c) => { c.chat.engine = cycleOption(CHAT_ENGINES, c.chat.engine, d); })
        },
        {
          kind: "editable",
          label: "Yan panel 'Sor' modeli",
          value: cfg.chat.model,
          hint: "←/→ veya Enter",
          onCycle: (d) => patchCfg((c) => { c.chat.model = cycleOption(CHAT_MODELS, c.chat.model, d); }),
          onCommit: (v) => patchCfg((c) => { if (v.trim()) c.chat.model = v.trim(); })
        },
        {
          kind: "select",
          label: "Yan panel yedek motoru",
          value: cfg.chat.fallback_engine,
          hint: "claude / agy / codex / none",
          onCycle: (d) => patchCfg((c) => { c.chat.fallback_engine = cycleOption(CHAT_FALLBACKS, c.chat.fallback_engine, d); })
        },
        {
          kind: "editable",
          label: "Sohbet zaman aşımı (sn)",
          value: String(cfg.chat.timeout_sec),
          onCommit: (v) => {
            const n = Number(v);
            if (Number.isFinite(n) && n >= 10 && n <= 300) patchCfg((c) => { c.chat.timeout_sec = Math.round(n); });
            else setBanner({ tone: "danger", text: "Zaman aşımı 10 ile 300 saniye arasında olmalı." });
          }
        },
        {
          kind: "editable",
          label: "Sohbet bağlam sınırı (kr)",
          value: String(cfg.chat.max_context_chars),
          onCommit: (v) => {
            const n = Number(v);
            if (Number.isFinite(n) && n >= 2000 && n <= 120000) patchCfg((c) => { c.chat.max_context_chars = Math.round(n); });
            else setBanner({ tone: "danger", text: "Bağlam sınırı 2000 ile 120000 arasında olmalı." });
          }
        }
      ];
    }

    if (tabId === "herdr") {
      const rows = [
        {
          kind: "toggle",
          label: "Artifact gelince sağ paneli otomatik aç (pane.split)",
          checked: Boolean(cfg.herdr.auto_open_pane),
          onToggle: () => patchCfg((c) => { c.herdr.auto_open_pane = !c.herdr.auto_open_pane; })
        },
        {
          kind: "toggle",
          label: "Yeni artifact bildirim tostu göster",
          checked: Boolean(cfg.herdr.notify_on_arrive),
          onToggle: () => patchCfg((c) => { c.herdr.notify_on_arrive = !c.herdr.notify_on_arrive; })
        },
        {
          kind: "select",
          label: "Bitir aksiyonu (boşta sekmede)",
          value: cfg.herdr.finish_action || "archive",
          hint: "archive | pane-only | close",
          onCycle: (d) => patchCfg((c) => { c.herdr.finish_action = cycleOption(FINISH_ACTIONS, c.herdr.finish_action || "archive", d); })
        },
        {
          kind: "editable",
          label: "Geçmiş penceresi kısayolu (keys.json)",
          value: cfg.herdr.history_shortcut || "cmd-shift-y",
          onCommit: (v) => patchCfg((c) => { if (v.trim()) c.herdr.history_shortcut = v.trim(); })
        },
        {
          kind: "select",
          label: "Uzun ekran görüntüsü kırpma eşiği (h/w)",
          value: String(cfg.herdr.tall_image_ratio),
          hint: "1.8 – 3.0",
          onCycle: (d) => patchCfg((c) => { c.herdr.tall_image_ratio = cycleOption(RATIOS, Number(c.herdr.tall_image_ratio), d); })
        },
        {
          kind: "editable",
          label: "Dotfiles / herdr-config ayna yolu (opsiyonel)",
          value: cfg.paths.herdr_config_mirror || "",
          placeholder: "(kapalı — örn. ~/dev/herdr-config)",
          onCommit: (v) => patchCfg((c) => { c.paths.herdr_config_mirror = v.trim() || null; })
        }
      ];
      for (const l of env.herdr.layouts) {
        const wired = (cfg.herdr.layouts || []).includes(l.id);
        rows.push({
          kind: "toggle",
          label: `Layout bağlantısı: ${l.file}${l.isActive ? " (aktif)" : ""}`,
          checked: wired,
          badge: { text: l.hasHub ? "diskte bağlı" : "bağlı değil", color: l.hasHub ? PALETTE.ok : PALETTE.stone },
          onToggle: () => patchCfg((c) => {
            const set = new Set(c.herdr.layouts || []);
            if (set.has(l.id)) set.delete(l.id); else set.add(l.id);
            c.herdr.layouts = [...set];
          })
        });
      }
      return rows;
    }

    if (tabId === "share") {
      return [
        {
          kind: "editable",
          label: "Worker Share URL",
          value: cfg.share_url || "",
          placeholder: "https://herdr-artifacts-share.<hesap>.workers.dev",
          onCommit: (v) => patchCfg((c) => { c.share_url = v.trim() || null; })
        },
        {
          kind: "editable",
          label: "Share Bearer Token",
          value: cfg.share_token || "",
          secret: !revealSecret,
          placeholder: "(tanımsız)",
          hint: revealSecret ? "v gizle · Enter düzenle" : "v göster · Enter düzenle",
          onCommit: (v) => patchCfg((c) => { c.share_token = v.trim() || null; })
        },
        {
          kind: "select",
          label: "Varsayılan paylaşım süresi (TTL)",
          value: cfg.default_ttl === "permanent" ? "Kalıcı (permanent)" : "30 gün (30d)",
          hint: "30d / permanent",
          onCycle: (d) => patchCfg((c) => { c.default_ttl = cycleOption(TTLS, c.default_ttl, d); })
        },
        {
          kind: "action",
          label: "Canlı /health Testi Çalıştır",
          detail: "Worker erişimini ve gecikmesini doğrula",
          color: PALETTE.ok,
          onRun: async () => {
            setBusy(true);
            const r = await testShareConfig(cfg.share_url, cfg.share_token);
            setBusy(false);
            setBanner(
              r.ok
                ? { tone: r.tokenWarning ? "amber" : "ok", text: `✓ Worker sağlıklı (${r.latencyMs}ms)${r.tokenWarning ? ` · Uyarı: ${r.tokenWarning}` : ""}` }
                : { tone: "danger", text: `✕ Paylaşım testi başarısız: ${r.error}` }
            );
          }
        },
        {
          kind: "action",
          label: "Tek Tıkla Cloudflare Worker + R2 Deploy (wrangler)",
          detail: env.bins.wrangler ? "R2 bucket + worker + gizli token otomatik kurulur" : "wrangler kurulu değil",
          color: PALETTE.amber,
          onRun: async () => {
            setBusy(true);
            setBanner({ tone: "amber", text: "Wrangler ile R2 bucket + Worker deploy ediliyor…" });
            const r = await deployShareWorker(cfg, env.homeDir);
            setBusy(false);
            if (r.ok) {
              setCfg(r.config);
              setDirty(false);
              setBanner({ tone: "ok", text: `✓ Worker yayında: ${r.url} (token 0600 kaydedildi)` });
            } else {
              setBanner({ tone: "danger", text: `✕ Deploy hatası: ${r.error}` });
            }
          }
        }
      ];
    }

    if (tabId === "remotes") {
      const rows = allHosts.map((host) => {
        const selected = (cfg.remotes || []).includes(host);
        const probe = remoteProbes[host];
        return {
          kind: "toggle",
          label: host,
          checked: selected,
          hint: probe ? probe.detail : "",
          badge: probe
            ? { text: probe.reachable ? (probe.hasCli ? "hazır" : "CLI yok") : "kapalı", color: probe.reachable ? (probe.hasCli ? PALETTE.ok : PALETTE.warn) : PALETTE.danger }
            : { text: selected ? "seçili" : "", color: PALETTE.amber },
          onToggle: () => patchCfg((c) => {
            const set = new Set(c.remotes || []);
            if (set.has(host)) set.delete(host); else set.add(host);
            c.remotes = [...set];
          })
        };
      });
      rows.push({
        kind: "editable",
        label: "+ Özel SSH host ekle",
        value: "",
        placeholder: "örn. user@sunucu veya ssh-alias",
        onCommit: (v) => {
          const host = v.trim();
          if (!host) return;
          setCustomHosts((p) => (p.includes(host) ? p : [...p, host]));
          patchCfg((c) => {
            const set = new Set(c.remotes || []);
            set.add(host);
            c.remotes = [...set];
          });
        }
      });
      rows.push({
        kind: "action",
        label: "SSH Erişimini Tara",
        detail: `${allHosts.length} makineye hızlı bağlantı testi`,
        color: PALETTE.amber,
        onRun: async () => {
          setBusy(true);
          const targets = cfg.remotes.length > 0 ? cfg.remotes : allHosts.slice(0, 6);
          setBanner({ tone: "amber", text: `${targets.length} SSH makinesi taranıyor…` });
          const next = { ...remoteProbes };
          await Promise.all(targets.map(async (host) => { next[host] = await probeRemoteHost(host); }));
          setRemoteProbes(next);
          setBusy(false);
          setBanner({ tone: "ok", text: `✓ ${targets.length} makine tarandı.` });
        }
      });
      rows.push({
        kind: "action",
        label: `Seçili Makinelere Eşitle (${cfg.remotes.length})`,
        detail: "CLI + HTML derleyici + Crafter + Skill + config.json (0600)",
        color: PALETTE.ok,
        onRun: async () => {
          if (cfg.remotes.length === 0) {
            setBanner({ tone: "amber", text: "Önce yukarıdan en az bir uzak makine seç." });
            return;
          }
          setBusy(true);
          saveConfig(cfg, env.homeDir);
          setDirty(false);
          const logs = [];
          for (const host of cfg.remotes) {
            setBanner({ tone: "amber", text: `${host} eşitleniyor…` });
            const r = await syncRemoteHost(host, cfg, { syncConfig: true });
            logs.push(r);
          }
          setRemoteLogs(logs);
          setBusy(false);
          const okN = logs.filter((x) => x.ok).length;
          setBanner({
            tone: okN === logs.length ? "ok" : "danger",
            text: `${okN}/${logs.length} uzak makine eşitlendi.`
          });
        }
      });
      return rows;
    }

    // Doctor tab
    return [
      {
        kind: "action",
        label: "Tüm Kontrolleri Yeniden Çalıştır",
        detail: "CLI, TUI, modlar, layout, keys, Share ve SSH",
        color: PALETTE.amber,
        onRun: async () => {
          setBusy(true);
          const res = await runDoctor(env.homeDir, { checkRemotes: cfg.remotes.length > 0 });
          setDoctorRes(res);
          setBusy(false);
          setBanner({ tone: res.ok ? "ok" : "danger", text: res.ok ? "✓ Tüm kritik kontroller geçti." : "Bazı kontrollerde uyarı/hata var." });
        }
      },
      {
        kind: "action",
        label: "Otomatik Onar (--fix)",
        detail: "config.json 0600, eksik layout bağlantısı ve keys.json kısayolu",
        color: PALETTE.ok,
        onRun: async () => {
          setBusy(true);
          const res = await runDoctor(env.homeDir, { fix: true, checkRemotes: false });
          setDoctorRes(res);
          refreshEnv();
          setBusy(false);
          setBanner({
            tone: "ok",
            text: res.fixed.length > 0 ? `✓ Onarıldı: ${res.fixed.join(" · ")}` : "Onarılacak eksik bulunmadı."
          });
        }
      }
    ];
  };

  // Build rows for Wizard steps 0, 1, 2
  const getWizardRows = () => {
    if (wizStep === 0) {
      return [
        {
          kind: "select",
          label: "Dil / Language",
          value: cfg.lang === "tr" ? "Türkçe" : "English",
          hint: "tr / en",
          onCycle: (d) => patchCfg((c) => { c.lang = cycleOption(["tr", "en"], c.lang, d); })
        },
        {
          kind: "select",
          label: "Kurulum profili",
          value: wizPreset === "full" ? "Tam Kurulum (Herdr + CLI + Harnesses)" : wizPreset === "cli" ? "Sadece CLI + Skill + Crafter" : "Özel seçim",
          hint: "← / → değiştir",
          onCycle: (d) => {
            const next = cycleOption(["full", "cli", "custom"], wizPreset, d);
            setWizPreset(next);
            if (next === "full") {
              setComp({ cliAndSkill: true, herdrMods: env.herdr.dirExists || env.bins.herdrApp, gemini: true, claude: true, codex: true });
            } else if (next === "cli") {
              setComp({ cliAndSkill: true, herdrMods: false, gemini: false, claude: false, codex: false });
            }
          }
        }
      ];
    }
    if (wizStep === 1) {
      const rows = [
        { kind: "toggle", label: "herdr-artifact CLI + Bağımsız TUI + Skill + 42 Katalog + Crafter", checked: comp.cliAndSkill, onToggle: () => patchComp((x) => { x.cliAndSkill = !x.cliAndSkill; }) },
        { kind: "toggle", label: "Herdr Modları (artifact-hub, artifact-pane, artifact-history)", checked: comp.herdrMods, onToggle: () => patchComp((x) => { x.herdrMods = !x.herdrMods; }) },
        { kind: "editable", label: "Geçmiş kısayolu (keys.json)", value: cfg.herdr.history_shortcut, onCommit: (v) => patchCfg((c) => { if (v.trim()) c.herdr.history_shortcut = v.trim(); }) },
        { kind: "toggle", label: "Gemini / Antigravity kuralı (~/.gemini/GEMINI.md)", checked: comp.gemini, onToggle: () => patchComp((x) => { x.gemini = !x.gemini; }) },
        { kind: "toggle", label: "Claude Code kuralı (~/.claude/CLAUDE.md)", checked: comp.claude, onToggle: () => patchComp((x) => { x.claude = !x.claude; }) },
        { kind: "toggle", label: "Codex kuralı (~/.codex/AGENTS.md)", checked: comp.codex, onToggle: () => patchComp((x) => { x.codex = !x.codex; }) }
      ];
      if (comp.herdrMods && env.herdr.layouts.length > 0) {
        for (const l of env.herdr.layouts) {
          const on = (cfg.herdr.layouts || []).includes(l.id);
          rows.push({
            kind: "toggle",
            label: `Herdr layout: ${l.file}${l.isActive ? " (aktif)" : ""}`,
            checked: on,
            onToggle: () => patchCfg((c) => {
              const s = new Set(c.herdr.layouts || []);
              if (s.has(l.id)) s.delete(l.id); else s.add(l.id);
              c.herdr.layouts = [...s];
            })
          });
        }
      }
      return rows;
    }
    if (wizStep === 2) {
      const rows = [
        { kind: "select", label: "Crafter motoru", value: cfg.crafter.engine, hint: "claude / agy", onCycle: (d) => patchCfg((c) => { c.crafter.engine = cycleOption(CRAFTER_ENGINES, c.crafter.engine, d); }) },
        { kind: "editable", label: "Crafter modeli", value: cfg.crafter.model, onCycle: (d) => patchCfg((c) => { c.crafter.model = cycleOption(CRAFTER_MODELS, c.crafter.model, d); }), onCommit: (v) => patchCfg((c) => { if (v.trim()) c.crafter.model = v.trim(); }) },
        { kind: "select", label: "Crafter eforu", value: cfg.crafter.effort, hint: "low / medium / high", onCycle: (d) => patchCfg((c) => { c.crafter.effort = cycleOption(CRAFTER_EFFORTS, c.crafter.effort, d); }) },
        { kind: "select", label: "Yan panel 'Sor' motoru", value: cfg.chat.engine, hint: "agy / claude / codex", onCycle: (d) => patchCfg((c) => { c.chat.engine = cycleOption(CHAT_ENGINES, c.chat.engine, d); }) },
        { kind: "editable", label: "Cloudflare Share URL (opsiyonel)", value: cfg.share_url || "", placeholder: "(sonra da ayarlanabilir)", onCommit: (v) => patchCfg((c) => { c.share_url = v.trim() || null; }) },
        { kind: "editable", label: "Cloudflare Share Token (opsiyonel)", value: cfg.share_token || "", secret: true, placeholder: "(sonra da ayarlanabilir)", onCommit: (v) => patchCfg((c) => { c.share_token = v.trim() || null; }) },
        { kind: "select", label: "Varsayılan paylaşım süresi", value: cfg.default_ttl, hint: "30d / permanent", onCycle: (d) => patchCfg((c) => { c.default_ttl = cycleOption(TTLS, c.default_ttl, d); }) }
      ];
      for (const host of allHosts.slice(0, 5)) {
        const on = (cfg.remotes || []).includes(host);
        rows.push({
          kind: "toggle",
          label: `Uzak SSH eşitle: ${host}`,
          checked: on,
          onToggle: () => patchCfg((c) => {
            const s = new Set(c.remotes || []);
            if (s.has(host)) s.delete(host); else s.add(host);
            c.remotes = [...s];
          })
        });
      }
      return rows;
    }
    return [];
  };

  const activeRows = mode === "wizard" ? getWizardRows() : getConfigRows();
  const safeCursor = activeRows.length > 0 ? Math.min(cursor, activeRows.length - 1) : 0;

  useInput((input, key) => {
    if (key.ctrl && input === "c") { exit(); return; }
    if (busy) return;

    // Inline editor keyboard capture
    if (editing) {
      if (key.escape) {
        setEditing(null);
      } else if (key.return) {
        const commit = editing.onCommit;
        const val = editing.draft;
        setEditing(null);
        commit(val);
      } else if (key.backspace || key.delete) {
        setEditing((e) => ({ ...e, draft: e.draft.slice(0, -1) }));
      } else if (input && !key.ctrl && !key.meta) {
        setEditing((e) => ({ ...e, draft: e.draft + input }));
      }
      return;
    }

    if (key.escape) {
      if (confirmUninstall) { setConfirmUninstall(false); setBanner(null); return; }
      exit();
      return;
    }
    if (input === "q") { exit(); return; }

    // Global Save shortcut (Ctrl+S) in Control Center
    if (mode === "config" && key.ctrl && input === "s") {
      applyAllChanges();
      return;
    }

    // Mode toggle shortcuts
    if (mode === "config" && input === "w") {
      setMode("wizard");
      setWizStep(0);
      setCursor(0);
      setBanner(null);
      return;
    }
    if (mode === "wizard" && wizStep === 4 && input === "c") {
      setMode("config");
      setTabIdx(0);
      setCursor(0);
      return;
    }

    // Control Center Tab switching
    if (mode === "config") {
      if (key.tab) {
        setTabIdx((i) => (i + (key.shift ? -1 : 1) + TABS.length) % TABS.length);
        setCursor(0);
        setConfirmUninstall(false);
        return;
      }
      if (input >= "1" && input <= String(TABS.length)) {
        setTabIdx(Number(input) - 1);
        setCursor(0);
        setConfirmUninstall(false);
        return;
      }
      if (TABS[tabIdx].id === "share" && input === "v") {
        setRevealSecret((v) => !v);
        return;
      }
    }

    // Wizard navigation
    if (mode === "wizard") {
      if (wizStep === 3) {
        if (input === "b" || key.leftArrow) { setWizStep(2); setCursor(0); return; }
        if (key.return) {
          applyAllChanges({ runDoctorAfter: true }).then(async () => {
            if (!args.dryRun && cfg.remotes.length > 0) {
              const logs = [];
              for (const host of cfg.remotes) logs.push(await syncRemoteHost(host, cfg, { syncConfig: true }));
              setRemoteLogs(logs);
            }
            setWizStep(4);
          });
          return;
        }
        return;
      }
      if (wizStep === 4) {
        if (key.return) exit();
        return;
      }
      if (input === "n" || (key.return && activeRows[safeCursor]?.kind !== "editable")) {
        if (wizStep < 3) { setWizStep((s) => s + 1); setCursor(0); return; }
      }
      if (input === "b" && wizStep > 0) {
        setWizStep((s) => s - 1);
        setCursor(0);
        return;
      }
    }

    // Row navigation (↑ / ↓)
    if (activeRows.length > 0) {
      if (key.upArrow || input === "k") {
        setCursor((c) => (c - 1 + activeRows.length) % activeRows.length);
        return;
      }
      if (key.downArrow || input === "j") {
        setCursor((c) => (c + 1) % activeRows.length);
        return;
      }

      const row = activeRows[safeCursor];
      if (!row) return;

      if (row.kind === "toggle" && (input === " " || (mode === "config" && key.return))) {
        row.onToggle();
        return;
      }
      if (row.kind === "select") {
        if (key.rightArrow || input === " ") { row.onCycle(1); return; }
        if (key.leftArrow) { row.onCycle(-1); return; }
      }
      if (row.kind === "editable") {
        if (row.onCycle && key.rightArrow) { row.onCycle(1); return; }
        if (row.onCycle && key.leftArrow) { row.onCycle(-1); return; }
        if (key.return || input === " ") {
          setEditing({ label: row.label, draft: String(row.value || ""), onCommit: row.onCommit });
          return;
        }
      }
      if (row.kind === "action" && (key.return || input === " ")) {
        row.onRun();
      }
    }
  });

  const renderRows = (rows) =>
    rows.map((row, idx) => {
      const active = idx === safeCursor;
      const isEditing = Boolean(editing && active && row.kind === "editable");
      if (row.kind === "toggle") {
        return h(ToggleRow, { key: idx, active, checked: row.checked, label: row.label, hint: row.hint, badge: row.badge });
      }
      if (row.kind === "select") {
        return h(SelectRow, { key: idx, active, label: row.label, value: row.value, optionsHint: row.hint });
      }
      if (row.kind === "editable") {
        return h(EditableRow, {
          key: idx,
          active,
          editing: isEditing,
          label: row.label,
          value: row.value,
          draft: isEditing ? editing.draft : "",
          secret: Boolean(row.secret),
          placeholder: row.placeholder,
          hint: row.hint
        });
      }
      return h(ActionRow, { key: idx, active, label: row.label, detail: row.detail, color: row.color });
    });

  const wizPlan = useMemo(() => {
    if (mode !== "wizard" || wizStep !== 3) return [];
    return computePlan(env, {
      lang: cfg.lang,
      cliAndSkill: comp.cliAndSkill,
      herdrMods: comp.herdrMods,
      wireLayouts: true,
      layouts: cfg.herdr.layouts,
      gemini: comp.gemini,
      claude: comp.claude,
      codex: comp.codex,
      config: cfg
    });
  }, [mode, wizStep, env, cfg, comp]);

  return h(
    Box,
    { flexDirection: "column", paddingX: 2, paddingY: 1, borderStyle: "round", borderColor: PALETTE.accent },
    // Top Brand Header
    h(
      Box,
      { justifyContent: "space-between", marginBottom: 1 },
      h(
        Box,
        null,
        h(Text, { bold: true, color: PALETTE.accent }, "◆ Herdr Artifacts Studio"),
        h(Text, { color: PALETTE.stone }, mode === "wizard" ? "  ·  Kurulum Sihirbazı" : "  ·  Canlı Kontrol Merkezi")
      ),
      h(
        Text,
        { color: env.installed.isInstalled ? PALETTE.ok : PALETTE.amber },
        args.dryRun ? "[DRY-RUN]" : (env.installed.isInstalled ? "● Kurulu" : "○ Yeni Kurulum")
      )
    ),
    // Detected Runtime Strip
    h(
      Box,
      { marginBottom: 1, flexWrap: "wrap" },
      h(EnvBadge, { ok: env.bins.herdrApp, label: "herdr-app" }),
      h(EnvBadge, { ok: env.bins.hc, label: "hc" }),
      h(EnvBadge, { ok: env.bins.claude, label: "claude" }),
      h(EnvBadge, { ok: env.bins.agy, label: "agy" }),
      h(EnvBadge, { ok: env.bins.codex, label: "codex" }),
      h(EnvBadge, { ok: env.bins.wrangler, label: "wrangler" }),
      h(EnvBadge, { ok: env.herdr.activeLayout != null, label: `layout:${env.herdr.activeLayout || "—"}` })
    ),

    // === MODE A: LIVE 6-TAB CONTROL CENTER ===
    mode === "config" && h(
      Box,
      { flexDirection: "column" },
      h(TabStrip, { tabs: TABS, activeIndex: tabIdx }),
      TABS[tabIdx].id === "components" && h(SectionTitle, { title: "Kurulu Bileşenler & AI Kural Dosyaları", right: "Space değiştir · Ctrl+S uygula" }),
      TABS[tabIdx].id === "models" && h(SectionTitle, { title: "Crafter & Yan Panel 'Sor' Modelleri", right: "Kaydedince canlı okunur (restart gerekmez)" }),
      TABS[tabIdx].id === "herdr" && h(SectionTitle, { title: "Herdr Panel Davranışı, Kısayol & Layout Bağlantısı", right: `${env.herdr.layouts.length} layout bulundu` }),
      TABS[tabIdx].id === "share" && h(SectionTitle, { title: "Cloudflare Worker + R2 Paylaşım", right: "v token göster/gizle" }),
      TABS[tabIdx].id === "remotes" && h(SectionTitle, { title: "Uzak SSH Makineleri (~/.ssh/config)", right: `${cfg.remotes.length} seçili` }),
      TABS[tabIdx].id === "doctor" && h(SectionTitle, { title: "Sistem Sağlığı & Canlı Tanı", right: doctorRes ? (doctorRes.ok ? "Sağlıklı" : "Dikkat") : "Taranıyor…" }),
      h(Box, { height: 1 }),
      ...renderRows(activeRows),

      // Remote sync log output
      TABS[tabIdx].id === "remotes" && remoteLogs.length > 0 && h(
        Box,
        { flexDirection: "column", marginTop: 1, paddingX: 1, borderStyle: "single", borderColor: PALETTE.rule },
        ...remoteLogs.map((r, i) =>
          h(Text, { key: i, color: r.ok ? PALETTE.ok : PALETTE.danger }, `  ${r.ok ? "✓" : "✕"} ${r.host}: ${r.ok ? r.detail : r.error}`)
        )
      ),

      // Doctor live matrix
      TABS[tabIdx].id === "doctor" && doctorRes && h(
        Box,
        { flexDirection: "column", marginTop: 1, paddingX: 1, borderStyle: "single", borderColor: PALETTE.rule },
        ...doctorRes.checks.map((c) => {
          const icon = c.status === "ok" ? "✓" : c.status === "warn" ? "!" : "✕";
          const col = c.status === "ok" ? PALETTE.ok : c.status === "warn" ? PALETTE.warn : PALETTE.danger;
          return h(
            Box,
            { key: c.id, justifyContent: "space-between" },
            h(Text, { color: col }, ` ${icon} ${c.label}`),
            h(Text, { color: PALETTE.stone }, c.detail)
          );
        })
      ),

      h(StatusBanner, { banner }),
      h(FooterBar, {
        dirty,
        busy,
        hints: "1-6/Tab Sekme · ↑↓ Gezin · Space/←→ Değiştir · Enter Düzenle · Ctrl+S Kaydet · w Sihirbaz · q Çık"
      })
    ),

    // === MODE B: 4-STEP FRESH INSTALL WIZARD ===
    mode === "wizard" && h(
      Box,
      { flexDirection: "column" },
      wizStep === 0 && h(
        Box,
        { flexDirection: "column" },
        h(SectionTitle, { title: "Adım 1 / 4 · Dil & Kurulum Profili", right: "Enter / n → İleri" }),
        h(Box, { height: 1 }),
        ...renderRows(activeRows),
        h(Box, { height: 1 }),
        h(Text, { color: PALETTE.stone }, "Kurulum sonrası herhangi bir dizinden `herdr-artifact config` yazarak bu TUI'yi canlı kontrol merkezi olarak açabilirsin.")
      ),

      wizStep === 1 && h(
        Box,
        { flexDirection: "column" },
        h(SectionTitle, { title: "Adım 2 / 4 · Bileşenler, Herdr Layout & Kural Dosyaları", right: "b Geri · Enter/n İleri" }),
        h(Box, { height: 1 }),
        ...renderRows(activeRows)
      ),

      wizStep === 2 && h(
        Box,
        { flexDirection: "column" },
        h(SectionTitle, { title: "Adım 3 / 4 · Modeller, Paylaşım & Uzak Makineler (opsiyonel)", right: "b Geri · n İleri" }),
        h(Box, { height: 1 }),
        ...renderRows(activeRows)
      ),

      wizStep === 3 && h(
        Box,
        { flexDirection: "column" },
        h(SectionTitle, { title: `Adım 4 / 4 · Önizleme (${wizPlan.length} işlem — mevcut dosyalar otomatik yedeklenir)`, right: "b Geri · Enter Kur" }),
        h(Box, { height: 1 }),
        ...wizPlan.slice(0, 12).map((a, i) =>
          h(Text, { key: i }, h(Text, { color: PALETTE.ok }, "  + "), h(Text, { color: PALETTE.ink }, a.label), h(Text, { color: PALETTE.stone }, ` → ${a.target}`))
        ),
        cfg.remotes.length > 0 && h(Text, { color: PALETTE.amber }, `  + Uzak SSH eşitleme → ${cfg.remotes.join(", ")}`),
        h(Box, { height: 1 }),
        h(Text, { color: PALETTE.stone }, "Global kural bloğu önizlemesi (idempotent işaretçili):"),
        h(
          Box,
          { borderStyle: "single", borderColor: PALETTE.rule, paddingX: 1 },
          h(Text, { color: PALETTE.stone }, loadPromptSnippet(cfg.lang, "ask_question / AskUserQuestion").split("\n").slice(0, 6).join("\n") + "\n  …")
        )
      ),

      wizStep === 4 && wizOutcome && h(
        Box,
        { flexDirection: "column" },
        h(SectionTitle, { title: args.dryRun ? "✓ Dry-run tamamlandı" : "✓ Kurulum tamamlandı!", right: "c Kontrol Merkezi · Enter/q Çık" }),
        h(Box, { height: 1 }),
        ...wizOutcome.results.map((r, i) =>
          h(Text, { key: i, color: r.ok ? PALETTE.ink : PALETTE.danger }, `  ${r.ok ? "✓" : "✕"} ${r.label} (${r.note})`)
        ),
        remoteLogs.length > 0 && h(Box, { height: 1 }),
        ...remoteLogs.map((r, i) =>
          h(Text, { key: `rem-${i}`, color: r.ok ? PALETTE.ok : PALETTE.danger }, `  ${r.ok ? "✓" : "✕"} SSH ${r.host}: ${r.ok ? r.detail : r.error}`)
        ),
        wizOutcome.doctor && h(Box, { height: 1 }),
        wizOutcome.doctor && h(
          Text,
          { color: wizOutcome.doctor.ok ? PALETTE.ok : PALETTE.warn },
          `  Doctor: ${wizOutcome.doctor.checks.filter((c) => c.status === "ok").length}/${wizOutcome.doctor.checks.length} kontrol geçti`
        ),
        h(Box, { height: 1 }),
        h(Text, { color: PALETTE.amber }, "  [c] Canlı Kontrol Merkezini Aç   ·   [Enter / q] Çıkış")
      ),

      h(StatusBanner, { banner }),
      h(FooterBar, {
        dirty: false,
        busy,
        hints: wizStep < 3
          ? "↑↓ Gezin · Space/←→ Seç · Enter Düzenle · n İleri · b Geri · q Çık"
          : wizStep === 3
            ? "Enter Kurulumu Başlat · b Geri · q İptal"
            : "c Kontrol Merkezi · Enter / q Çık"
      })
    )
  );
}

render(h(StudioApp));
