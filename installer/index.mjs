#!/usr/bin/env node
// Interactive React Ink TUI Installer for Herdr Artifacts.
// Supports both rich TUI mode (`./install.sh`) and headless/CI verification (`--dry-run`, `--yes`, `--lang tr|en`).

import React, { useState } from "react";
import { render, Box, Text, useInput, useApp } from "ink";
import { applyPlan, computePlan, detectEnvironment, loadPromptSnippet } from "./engine.mjs";

const h = React.createElement;

const argv = process.argv.slice(2);
const flagYes = argv.includes("--yes") || argv.includes("-y");
const flagDry = argv.includes("--dry-run");
const langIdx = argv.indexOf("--lang");
const flagLang = langIdx >= 0 && argv[langIdx + 1] ? argv[langIdx + 1] : "tr";

const env = detectEnvironment();

// Non-interactive mode (--yes or --dry-run without TTY)
if (flagYes || (flagDry && !process.stdin.isTTY)) {
  const selections = {
    lang: flagLang === "en" ? "en" : "tr",
    cliAndSkill: true,
    herdrMods: true,
    gemini: true,
    claude: true,
    codex: true
  };
  const out = applyPlan(env, selections, { dryRun: flagDry });
  console.log(JSON.stringify({ ok: true, dryRun: flagDry, home: env.homeDir, ...out }, null, 2));
  process.exit(0);
}

const ITEMS = [
  { key: "cliAndSkill", label: "herdr-artifact CLI + Global Skill + 28 Komponent Kataloğu" },
  { key: "herdrMods", label: "Herdr Modları (artifact-hub, artifact-pane, artifact-history) + ⌘⇧Y" },
  { key: "gemini", label: "Gemini / Antigravity global kuralı (~/.gemini/GEMINI.md)" },
  { key: "claude", label: "Claude Code global kuralı (~/.claude/CLAUDE.md)" },
  { key: "codex", label: "Codex global kuralı (~/.codex/AGENTS.md)" }
];

function Badge({ ok, label }) {
  return h(
    Box,
    { marginRight: 2 },
    h(Text, { color: ok ? "green" : "gray" }, ok ? "● " : "○ "),
    h(Text, { color: ok ? "white" : "gray" }, label)
  );
}

function InstallerApp() {
  const { exit } = useApp();
  const [step, setStep] = useState("select"); // select -> preview -> done
  const [cursor, setCursor] = useState(0);
  const [sel, setSel] = useState({
    lang: flagLang === "en" ? "en" : "tr",
    cliAndSkill: true,
    herdrMods: true,
    gemini: true,
    claude: true,
    codex: true
  });
  const [outcome, setOutcome] = useState(null);

  useInput((input, key) => {
    if (key.escape || (key.ctrl && input === "c")) {
      exit();
      return;
    }
    if (step === "select") {
      if (key.upArrow) setCursor((c) => (c - 1 + ITEMS.length + 1) % (ITEMS.length + 1));
      else if (key.downArrow) setCursor((c) => (c + 1) % (ITEMS.length + 1));
      else if (input === " ") {
        if (cursor === 0) {
          setSel((s) => ({ ...s, lang: s.lang === "tr" ? "en" : "tr" }));
        } else {
          const item = ITEMS[cursor - 1];
          setSel((s) => ({ ...s, [item.key]: !s[item.key] }));
        }
      } else if (key.return) {
        setStep("preview");
      }
    } else if (step === "preview") {
      if (input === "b" || key.leftArrow) {
        setStep("select");
      } else if (key.return) {
        const res = applyPlan(env, sel, { dryRun: flagDry });
        setOutcome(res);
        setStep("done");
      }
    } else if (step === "done") {
      if (key.return || input === "q") exit();
    }
  });

  const plan = computePlan(env, sel);
  const snippetPreview = loadPromptSnippet(sel.lang, "ask_question / AskUserQuestion").split("\n").slice(0, 10).join("\n");

  return h(
    Box,
    { flexDirection: "column", padding: 1, borderStyle: "round", borderColor: "yellow" },
    // Title
    h(
      Box,
      { justifyContent: "space-between", marginBottom: 1 },
      h(Text, { bold: true, color: "yellow" }, "Herdr Artifacts — Etkileşimli Kurulum"),
      h(Text, { dimColor: true }, flagDry ? "[DRY-RUN]" : "v1.0")
    ),
    // Detected environment strip
    h(
      Box,
      { marginBottom: 1, flexWrap: "wrap" },
      h(Badge, { ok: env.bins.herdrApp, label: "herdr-app" }),
      h(Badge, { ok: env.bins.hc, label: "hc" }),
      h(Badge, { ok: env.bins.agy, label: "agy" }),
      h(Badge, { ok: env.bins.claude, label: "claude" }),
      h(Badge, { ok: env.bins.codex, label: "codex" }),
      h(Badge, { ok: env.bins.wrangler, label: "wrangler" })
    ),

    // STEP 1: Select components
    step === "select" &&
      h(
        Box,
        { flexDirection: "column" },
        h(Text, { bold: true }, "1 / 2 · Kurulacak bileşenleri seç (↑/↓ gezin, Space değiştir, Enter önizle):"),
        h(Box, { height: 1 }),
        h(
          Text,
          { color: cursor === 0 ? "yellow" : "white" },
          `${cursor === 0 ? "› " : "  "}Dil / Language: [${sel.lang === "tr" ? "Türkçe" : "English"}]`
        ),
        ...ITEMS.map((item, idx) => {
          const active = cursor === idx + 1;
          const on = Boolean(sel[item.key]);
          return h(
            Text,
            { key: item.key, color: active ? "yellow" : on ? "white" : "gray" },
            `${active ? "› " : "  "}[${on ? "✓" : " "}] ${item.label}`
          );
        }),
        h(Box, { height: 1 }),
        h(Text, { dimColor: true }, "Enter → Eklenecek kuralları ve dosyaları önizle   |   Esc → Çıkış")
      ),

    // STEP 2: Preview exact files + global prompt snippet
    step === "preview" &&
      h(
        Box,
        { flexDirection: "column" },
        h(Text, { bold: true, color: "yellow" }, `2 / 2 · Değişiklik Önizlemesi (${plan.length} işlem — mevcut dosyalar otomatik yedeklenir):`),
        h(Box, { height: 1 }),
        ...plan.map((a, i) =>
          h(Text, { key: i }, `  + ${a.label} `, h(Text, { dimColor: true }, `→ ${a.target}`))
        ),
        h(Box, { height: 1 }),
        h(Text, { bold: true }, "Global instruction dosyalarına eklenecek blok (idempotent işaretçili):"),
        h(
          Box,
          { borderStyle: "single", borderColor: "gray", paddingX: 1, marginTop: 0 },
          h(Text, { dimColor: true }, snippetPreview + "\n  …")
        ),
        h(Box, { height: 1 }),
        h(Text, { color: "green" }, "Enter → Kurulumu başlat   |   b / ← → Geri dön   |   Esc → İptal")
      ),

    // STEP 3: Done
    step === "done" &&
      outcome &&
      h(
        Box,
        { flexDirection: "column" },
        h(Text, { bold: true, color: "green" }, flagDry ? "✓ Dry-run tamamlandı (hiçbir dosya değiştirilmedi)." : "✓ Kurulum tamamlandı!"),
        h(Box, { height: 1 }),
        ...outcome.results.map((r, i) =>
          h(Text, { key: i, color: r.ok ? "white" : "red" }, `  ${r.ok ? "✓" : "✕"} ${r.label} (${r.note})`)
        ),
        outcome.checks.length > 0 && h(Box, { height: 1 }),
        ...outcome.checks.map((c, i) =>
          h(Text, { key: `chk-${i}`, color: c.ok ? "green" : "red" }, `  ${c.ok ? "✓" : "✕"} herdr-app check ${c.mod}`)
        ),
        h(Box, { height: 1 }),
        h(Text, { dimColor: true }, "Layout'unda floating[] içine artifact-hub ekleyip `herdr-artifact publish` ile test edebilirsin. (Enter/q ile çık)")
      )
  );
}

render(h(InstallerApp));
