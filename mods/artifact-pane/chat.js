// Herdr-native dual-mode interaction engine:
// 1) Direct send to left agent via `hc send <terminal> <msg>`
// 2) Repo-aware & session-aware multi-turn Q&A via:
//    `agy -p --model gemini-4-hydrogen-medium --output-format json --disable-slash-commands`
//    with full XML <artifact_context> + <session_info> + <conversation_history> + Power Mode approval/revision.

import { exec, hc } from "herdr";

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

export function buildXmlAskPrompt({ artifact, manifestPath, terminal, machine, cwd, history, question, powerMode, lang = "tr" }) {
  // Trim oversized base64/noise while keeping full semantic content
  const compactArtifact = JSON.stringify(artifact, null, 2).slice(0, 24000);
  const turnsXml = (history || [])
    .map((m, i) => {
      const tag = m.role === "user" ? "user" : "assistant";
      const prop = m.proposal ? `\n    <proposed_hc_send status="${escXml(m.proposal.status)}" target="${escXml(m.proposal.target)}">${escXml(m.proposal.text)}</proposed_hc_send>` : "";
      return `  <turn index="${i + 1}" role="${tag}">${escXml(m.text)}${prop}</turn>`;
    })
    .join("\n");

  const replyLang = lang === "en" ? "English" : "Türkçe (yalın, net, gereksiz jargondan uzak)";
  const powerRules = powerMode
    ? `GÜÇ MODU AÇIK:
- Kullanıcı soldaki ana oturuma bir talimat, düzeltme veya takip işi göndermeni isterse (veya bir taslağı revize etmeni isterse), ASLA kendin \`hc send\` çalıştırma.
- Kısa açıklamanı yazdıktan sonra yanıtının EN SONUNA şu XML bloğunu ekle:
<proposed_hc_send target="${terminal || ""}">
Soldaki agent'a gönderilecek eksiksiz, net talimat
</proposed_hc_send>
- Kullanıcı bu taslağı ekranda görüp onayladığında veya revize ettiğinde Herdr gönderecektir.`
    : `GÜÇ MODU KAPALI (Salt Okunur Mod):
- ASLA dosya değiştirme, commit atma veya \`hc send\` çalıştırma. Yalnızca oku ve soruyu yanıtla.`;

  return `<system_instructions>
Sen Herdr Artifact yan panelinde çalışan uzman soru-cevap asistanısın.
- Yanıt dili: ${replyLang}. Kısa, doğrudan ve taranabilir cevap ver (duvar gibi uzun metin yazma).
- İhtiyaç duyarsan bulunduğun çalışma dizinindeki (${cwd || "."}) dosyaları / git diff'i okuyabilirsin.
- Ana oturumun detaylı geçmişine bakman gerekirse \`hc read ${terminal || "<terminal>"}\` komutunu çalıştırıp okuyabilirsin.
- ${powerRules}
</system_instructions>

<session_info terminal="${escXml(terminal || "")}" machine="${escXml(machine || "local")}" cwd="${escXml(cwd || "")}" manifest="${escXml(manifestPath || "")}" />

<artifact_context>
${escXml(compactArtifact)}
</artifact_context>

<conversation_history>
${turnsXml || "  <!-- İlk soru -->"}
</conversation_history>

<power_mode enabled="${powerMode ? "true" : "false"}" />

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

export async function askArtifactNative({ artifact, manifestPath, terminal, machine, cwd, history, question, powerMode, lang = "tr" }) {
  const prompt = buildXmlAskPrompt({ artifact, manifestPath, terminal, machine, cwd, history, question, powerMode, lang });
  const execOpts = { on: machine || null, cwd: cwd || undefined, timeout: 90000 };

  // Primary engine: exact user-specified Gemini 4 Hydrogen Medium print mode
  const res = await exec(
    "agy",
    [
      "--model", "gemini-4-hydrogen-medium",
      "--output-format", "json",
      "--disable-slash-commands",
      "--print-timeout", "75s",
      "-p", prompt
    ],
    execOpts
  );

  if (res.code === 0 && (res.stdout || "").trim()) {
    const out = extractAssistantReply(res.stdout);
    if (out.proposal && !out.proposal.target && terminal) out.proposal.target = terminal;
    return { ok: true, engine: "agy · gemini-4-hydrogen-medium", ...out };
  }

  // Automatic fallback for external repo users who only have claude or codex installed
  const stderrLower = String(res.stderr || "").toLowerCase();
  const missingAgy = res.code === 127 || stderrLower.includes("not found") || stderrLower.includes("no such file");
  if (missingAgy) {
    const claudeRes = await exec("claude", ["-p", "--output-format", "json", prompt], execOpts);
    if (claudeRes.code === 0 && (claudeRes.stdout || "").trim()) {
      const out = extractAssistantReply(claudeRes.stdout);
      if (out.proposal && !out.proposal.target && terminal) out.proposal.target = terminal;
      return { ok: true, engine: "claude -p (fallback)", ...out };
    }
  }

  return {
    ok: false,
    engine: "agy",
    error: (res.stderr || res.stdout || `Exit ${res.code}`).trim().slice(0, 400)
  };
}

export async function sendToTerminal(terminalAddr, text) {
  if (!terminalAddr || !String(text || "").trim()) {
    return { ok: false, error: "Hedef terminal veya mesaj boş." };
  }
  const res = await hc(["send", terminalAddr, text]);
  if (res.code === 0) return { ok: true };
  return { ok: false, error: (res.stderr || res.stdout || `hc send exit ${res.code}`).trim() };
}
