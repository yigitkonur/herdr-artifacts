// Herdr-native dual-mode interaction engine:
// 1) Direct send to left agent via `hc send <terminal> <msg>`
// 2) Repo-aware & session-aware multi-turn Q&A via:
//    `agy -p --model gemini-4-hydrogen-medium --output-format json --disable-slash-commands`
//    with full XML <artifact_context> + <session_info> + <conversation_history> + Power Mode approval/revision.

import { exec, hc, home, readTextFile } from "herdr";

async function loadChatConfig() {
  const defaults = {
    engine: "agy",
    model: "gemini-4-hydrogen-medium",
    fallback_engine: "claude",
    timeout_sec: 75,
    max_history_turns: 10,
    max_context_chars: 20000
  };
  try {
    const raw = await readTextFile(`${home()}/.config/herdr-artifact/config.json`);
    if (!raw) return defaults;
    const j = JSON.parse(raw);
    const c = j?.chat || {};
    return {
      engine: c.engine || defaults.engine,
      model: c.model || defaults.model,
      fallback_engine: c.fallback_engine ?? defaults.fallback_engine,
      timeout_sec: Math.max(10, Math.min(300, Number(c.timeout_sec) || defaults.timeout_sec)),
      max_history_turns: Math.max(2, Math.min(30, Number(c.max_history_turns) || defaults.max_history_turns)),
      max_context_chars: Math.max(2000, Math.min(120000, Number(c.max_context_chars) || defaults.max_context_chars))
    };
  } catch {
    return defaults;
  }
}

function escXml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function composeSelectedActionsPrompt(artifact, selectedIds, extraNote, lang = "tr") {
  const picked = [];
  for (const card of artifact?.cards || []) {
    for (const block of card.blocks || []) {
      if (block.type !== "next_actions_picker") continue;
      for (const item of block.items || []) {
        const key = item.id || item.title;
        if (selectedIds.has(key)) {
          picked.push(item.prompt || item.title);
        }
      }
    }
  }
  const note = String(extraNote || "").trim();
  if (picked.length === 0) return note;
  let base;
  if (picked.length === 1) {
    base = picked[0];
  } else {
    const header = lang === "en"
      ? `Execute these ${picked.length} steps in order:`
      : `Şu ${picked.length} adımı sırayla uygula:`;
    base = `${header}\n${picked.map((p, i) => `${i + 1}. ${p}`).join("\n")}`;
  }
  if (!note) return base;
  const notePrefix = lang === "en" ? "\n\nAdditional note: " : "\n\nEk not: ";
  return `${base}${notePrefix}${note}`;
}

export function buildXmlAskPrompt({ artifact, manifestPath, terminal, machine, cwd, history, question, lang = "tr", maxContextChars = 20000, maxHistoryTurns = 10 }) {
  // Trim oversized base64/noise while keeping full semantic content & preventing ARG_MAX overflow
  const compactArtifact = JSON.stringify(artifact, null, 2).slice(0, maxContextChars);
  const turnsXml = (history || [])
    .slice(-maxHistoryTurns)
    .map((m, i) => {
      const tag = m.role === "user" ? "user" : "assistant";
      const clipped = String(m.text || "").slice(0, 1800);
      const prop = m.proposal ? `\n    <proposed_hc_send status="${escXml(m.proposal.status)}" target="${escXml(m.proposal.target)}">${escXml(String(m.proposal.text || "").slice(0, 1200))}</proposed_hc_send>` : "";
      return `  <turn index="${i + 1}" role="${tag}">${escXml(clipped)}${prop}</turn>`;
    })
    .join("\n");

  const replyLang = lang === "en" ? "English" : "Türkçe (yalın, net, gereksiz jargondan uzak)";
  const agenticRules = `AGENTIC YETENEKLER (VARSAYILAN AÇIK):
- İhtiyaç duyarsan bulunduğun çalışma dizinindeki (${cwd || "."}) dosyaları, git diff/log bilgisini okuyabilir veya \`hc read ${terminal || "<terminal>"}\` ile soldaki ana oturumun geçmişine bakabilirsin.
- Kullanıcı doğrudan soru soruyorsa net, kısa ve taranabilir Markdown (başlık, madde, kod bloğu) ile yanıtla — gereksiz uzun paragraf yazma.
- Kullanıcı soldaki ana oturuma bir talimat, düzeltme, değişiklik veya takip işi göndermeni isterse (veya bir taslağı revize etmeni isterse), ASLA doğrudan kendin \`hc send\` çalıştırma veya dosya değiştirme; kısa açıklamanı yazıp yanıtının EN SONUNA şu XML bloğunu ekle:
<proposed_hc_send target="${terminal || ""}">
Soldaki agent'a gönderilecek eksiksiz, net talimat
</proposed_hc_send>
- Kullanıcı bu taslağı ekranda görüp onayladığında Herdr doğrudan soldaki oturuma gönderecektir.`;

  return `<system_instructions>
Sen Herdr Artifact yan panelinde çalışan, repoyu ve oturumu bilen asistanısın.
- Yanıt dili: ${replyLang}. Kısa, doğrudan ve okunaklı yanıt ver.
- ${agenticRules}
</system_instructions>

<session_info terminal="${escXml(terminal || "")}" machine="${escXml(machine || "local")}" cwd="${escXml(cwd || "")}" manifest="${escXml(manifestPath || "")}" />

<artifact_context>
${escXml(compactArtifact)}
</artifact_context>

<conversation_history>
${turnsXml || "  <!-- İlk soru -->"}
</conversation_history>

<current_question>
${escXml(question)}
</current_question>`;
}

export function extractAssistantReply(rawStdout) {
  let text = String(rawStdout || "").trim();
  if (!text) return { text: "", proposal: null };

  // Try parsing `agy --output-format json` or NDJSON envelope
  try {
    const parsed = JSON.parse(text);
    if (typeof parsed === "string") text = parsed;
    else if (typeof parsed.result === "string") text = parsed.result;
    else if (typeof parsed.response === "string") text = parsed.response;
    else if (typeof parsed.text === "string") text = parsed.text;
    else if (typeof parsed.output === "string") text = parsed.output;
    else if (typeof parsed.message === "string") text = parsed.message;
    else if (Array.isArray(parsed.content)) {
      text = parsed.content.map((c) => c?.text || "").filter(Boolean).join("\n");
    }
  } catch {
    // Some CLIs print logs before final JSON line; try last JSON line
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    for (let i = lines.length - 1; i >= 0; i--) {
      if (!lines[i].startsWith("{")) continue;
      try {
        const obj = JSON.parse(lines[i]);
        const cand = obj.result || obj.response || obj.text || obj.output || obj.message;
        if (typeof cand === "string" && cand.trim()) {
          text = cand.trim();
          break;
        }
      } catch {}
    }
  }

  // Extract optional Power Mode <proposed_hc_send target="...">...</proposed_hc_send>
  let proposal = null;
  const match = text.match(/<proposed_hc_send(?:\s+target="([^"]*)")?\s*>([\s\S]*?)<\/proposed_hc_send>/i);
  if (match) {
    proposal = {
      target: (match[1] || "").trim(),
      text: match[2].trim(),
      status: "pending" // pending | editing | sent | cancelled
    };
    text = text.replace(match[0], "").trim();
  }
  return { text, proposal };
}

async function safeExec(cmd, args, execOpts) {
  try {
    return await exec(cmd, args, execOpts);
  } catch (err) {
    const msg = String(err?.message || err);
    // If the recorded repo cwd (e.g. a deleted git worktree) no longer exists, retry once without cwd
    if (execOpts?.cwd && /no such file|enoent|cwd|directory/i.test(msg)) {
      try {
        const retryOpts = { ...execOpts };
        delete retryOpts.cwd;
        return await exec(cmd, args, retryOpts);
      } catch (err2) {
        return { code: 127, stdout: "", stderr: String(err2?.message || err2), rejected: true };
      }
    }
    return { code: 127, stdout: "", stderr: msg, rejected: true };
  }
}

async function runAskEngine(engineName, model, prompt, timeoutSec, execOpts) {
  if (engineName === "claude") {
    const args = ["-p", "--output-format", "json"];
    if (model && /^(sonnet|opus|haiku|claude-)/i.test(model)) args.push("--model", model);
    args.push(prompt);
    const res = await safeExec("claude", args, execOpts);
    return { res, label: `claude${model && /^(sonnet|opus|haiku|claude-)/i.test(model) ? ` · ${model}` : ""}` };
  }
  if (engineName === "codex") {
    const res = await safeExec("codex", ["exec", prompt], execOpts);
    return { res, label: "codex" };
  }
  const agyModel = model && !/^(sonnet|opus|haiku)$/i.test(model) ? model : "gemini-4-hydrogen-medium";
  const res = await safeExec(
    "agy",
    [
      "--model", agyModel,
      "--output-format", "json",
      "--disable-slash-commands",
      "--print-timeout", `${timeoutSec}s`,
      "-p", prompt
    ],
    execOpts
  );
  return { res, label: `agy · ${agyModel}` };
}

export async function askArtifactNative({ artifact, manifestPath, terminal, machine, cwd, history, question, lang = "tr" }) {
  const cfg = await loadChatConfig();
  const prompt = buildXmlAskPrompt({
    artifact,
    manifestPath,
    terminal,
    machine,
    cwd,
    history,
    question,
    lang,
    maxContextChars: cfg.max_context_chars,
    maxHistoryTurns: cfg.max_history_turns
  });
  const execOpts = { on: machine || null, cwd: cwd || undefined, timeout: (cfg.timeout_sec + 15) * 1000 };

  // Primary engine configured via ~/.config/herdr-artifact/config.json (live-reloaded, zero restart!)
  const primary = await runAskEngine(cfg.engine, cfg.model, prompt, cfg.timeout_sec, execOpts);
  if (primary.res.code === 0 && (primary.res.stdout || "").trim()) {
    const out = extractAssistantReply(primary.res.stdout);
    if (out.proposal && !out.proposal.target && terminal) out.proposal.target = terminal;
    return { ok: true, engine: primary.label, ...out };
  }

  // Automatic fallback engine when primary CLI is missing, rejected, or fails to launch
  if (cfg.fallback_engine && cfg.fallback_engine !== "none" && cfg.fallback_engine !== cfg.engine) {
    const stderrLower = String(primary.res.stderr || "").toLowerCase();
    const missingBin = Boolean(primary.res.rejected) || primary.res.code === 127 || stderrLower.includes("not found") || stderrLower.includes("no such file");
    if (missingBin) {
      const fb = await runAskEngine(cfg.fallback_engine, null, prompt, cfg.timeout_sec, execOpts);
      if (fb.res.code === 0 && (fb.res.stdout || "").trim()) {
        const out = extractAssistantReply(fb.res.stdout);
        if (out.proposal && !out.proposal.target && terminal) out.proposal.target = terminal;
        return { ok: true, engine: `${fb.label} (fallback)`, ...out };
      }
    }
  }

  return {
    ok: false,
    engine: primary.label,
    error: (primary.res.stderr || primary.res.stdout || `Exit ${primary.res.code}`).trim().slice(0, 400)
  };
}

export async function sendToTerminal(terminalAddr, text) {
  if (!terminalAddr || !String(text || "").trim()) {
    return { ok: false, error: "Hedef terminal veya mesaj boş." };
  }
  try {
    const res = await hc(["send", terminalAddr, text]);
    if (res.code === 0) return { ok: true };
    return { ok: false, error: (res.stderr || res.stdout || `hc send exit ${res.code}`).trim() };
  } catch (err) {
    return { ok: false, error: String(err?.message || err).slice(0, 200) };
  }
}
