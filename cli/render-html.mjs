// Authentic ui-sdk.dev Sepia Editorial Story Deck HTML compiler (v2 — 42 Components + Lucide SVG + Custom Canvas).
// Shared centralized CSS/JS runtime: coding & crafter agents write 0 lines of CSS boilerplate.
// Supports all 42 structured components + arbitrary `custom_html` using shared `.cx-*` classes,
// `<i data-icon="...">` Lucide SVG hydration, and `<ui-*>` web components from ui-sdk.dev.

import fs from "node:fs";
import path from "node:path";

const LUCIDE = {
  "check": `<path d="M20 6 9 17l-5-5"/>`,
  "circle-check": `<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>`,
  "alert-triangle": `<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>`,
  "x-circle": `<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>`,
  "git-branch": `<line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>`,
  "git-commit": `<circle cx="12" cy="12" r="3"/><line x1="3" x2="9" y1="12" y2="12"/><line x1="15" x2="21" y1="12" y2="12"/>`,
  "external-link": `<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>`,
  "clock": `<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>`,
  "layers": `<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>`,
  "globe": `<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>`,
  "share-2": `<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>`,
  "copy": `<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>`,
  "send": `<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>`,
  "sparkles": `<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>`,
  "chevron-left": `<path d="m15 18-6-6 6-6"/>`,
  "chevron-right": `<path d="m9 18 6-6-6-6"/>`,
  "maximize-2": `<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/>`,
  "columns": `<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 3v18"/>`,
  "shield-check": `<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>`,
  "terminal": `<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>`,
  "file-code": `<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m10 13-2 2 2 2"/><path d="m14 17 2-2-2-2"/>`,
  "arrow-right": `<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>`,
  "sliders": `<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>`,
  "help-circle": `<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>`,
  "folder": `<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>`,
  "server": `<rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>`,
  "zap": `<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>`,
  "bar-chart": `<line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/>`,
  "table": `<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>`,
  "quote": `<path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>`,
  "map-pin": `<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>`,
  "list-checks": `<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>`,
  "message-circle": `<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>`,
  "eye": `<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>`,
  "sun": `<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>`,
  "moon": `<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>`
};

function svgIcon(name, size = 15, cls = "") {
  const body = LUCIDE[name] || LUCIDE["sparkles"];
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function mimeOf(p) {
  const ext = path.extname(String(p || "")).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  if (ext === ".svg") return "image/svg+xml";
  if (ext === ".mp4") return "video/mp4";
  return "application/octet-stream";
}

function resolveImgSrc(relPath, { baseDir, mode }) {
  if (!relPath) return "";
  if (/^(https?:|data:)/i.test(relPath)) return relPath;
  if (mode === "inline" && baseDir) {
    const abs = path.isAbsolute(relPath) ? relPath : path.resolve(baseDir, relPath);
    if (fs.existsSync(abs)) {
      return `data:${mimeOf(abs)};base64,${fs.readFileSync(abs).toString("base64")}`;
    }
  }
  return relPath.replace(/^\/+/, "");
}

function relativeTimeTr(iso) {
  if (!iso) return "Az önce";
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return "Az önce";
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min} dk önce`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} sa önce`;
  return `${Math.floor(hr / 24)} gün önce`;
}

function statusMeta(status) {
  if (status === "TAMAMLANDI") return { label: "Tamamlandı", cls: "tone-ok", icon: "circle-check" };
  if (status === "KARAR HAZIR") return { label: "Karar hazır", cls: "tone-warn", icon: "help-circle" };
  return { label: "Dış engel", cls: "tone-danger", icon: "alert-triangle" };
}

function normRes(v) {
  const s = String(v ?? "PASS").trim().toLowerCase();
  if (["pass", "ok", "geçti", "gecti", "hazır", "hazir", "tamam", "✓"].includes(s)) return "PASS";
  if (["fail", "error", "hata", "kaldı", "kaldi", "✕"].includes(s)) return "FAIL";
  if (["partial", "warn", "warning", "kısmi", "kismi", "uyarı", "uyari", "geride", "eski"].includes(s)) return "WARN";
  return "SKIP";
}

function toneClass(tone) {
  const t = String(tone || "").trim().toLowerCase();
  if (["ok", "pass", "kapandı", "kapandi", "düşük", "dusuk", "geçti", "gecti"].includes(t)) return "tone-ok";
  if (["warn", "warning", "partial", "orta", "açık", "acik", "geride"].includes(t)) return "tone-warn";
  if (["danger", "fail", "error", "kritik", "yüksek", "yuksek", "hata"].includes(t)) return "tone-danger";
  if (t === "accent") return "tone-accent";
  return "stone";
}

function renderQuietGit(git) {
  if (!git) return "";
  const parts = [];
  if (git.branch) parts.push(`<span class="meta-chip mono">${svgIcon("git-branch", 13)}${esc(git.branch)}</span>`);
  if (git.commit) parts.push(`<span class="meta-chip mono stone">${svgIcon("git-commit", 13)}${esc(git.commit)}</span>`);
  if (git.main_merged === true) parts.push(`<span class="meta-chip tone-ok strong">${svgIcon("check", 13)}Main'de</span>`);
  else if (git.main_merged === false) parts.push(`<span class="meta-chip tone-warn strong">${svgIcon("alert-triangle", 13)}Main'de değil</span>`);
  if (git.pushed === true) parts.push(`<span class="stone">Gönderildi</span>`);
  else if (git.pushed === false) parts.push(`<span class="tone-warn">Sadece yerel</span>`);
  if (git.clean === false) parts.push(`<span class="tone-warn">Commit bekleyen dosya var</span>`);
  if (git.pr_url) parts.push(`<a class="link meta-chip" href="${esc(git.pr_url)}" target="_blank" rel="noreferrer">PR'ı aç ${svgIcon("external-link", 12)}</a>`);
  if (git.deploy_url) parts.push(`<a class="link meta-chip" href="${esc(git.deploy_url)}" target="_blank" rel="noreferrer">${esc(git.deploy_url.replace(/^https?:\/\//, ""))} ${svgIcon("external-link", 12)}</a>`);
  const warn = git.cli_warning ? `<div class="callout callout-danger">${svgIcon("alert-triangle", 15)}<div>${esc(git.cli_warning)}</div></div>` : "";
  return `<div class="git-line">${parts.join('<span class="sep">/</span>')}</div>${warn}`;
}

function capFirstTr(str) {
  const s = String(str || "");
  if (!s) return s;
  const firstWord = s.split(/\s+/)[0] || "";
  if (!/^[a-zçğıiöşü]+$/u.test(firstWord)) return s;
  const ch = s[0];
  const upper = ch === "i" ? "İ" : ch === "ı" ? "I" : ch.toLocaleUpperCase("tr-TR");
  return upper + s.slice(1);
}

function isTechnicalErrorQuote(str) {
  const s = String(str || "").trim();
  if (!s) return false;
  return /\b(os error|herdr\.exec|ENOENT|E2BIG|EACCES|ECONNREFUSED|ETIMEDOUT|ERR_[A-Z_]+|TypeError|ReferenceError|SyntaxError|RangeError|Error:|Exception:|cannot run|command not found|exit code|exit \d+|status 5\d\d|Argument list too long|Segmentation fault|panicked at)\b/i.test(s)
    || /^\$\s+/.test(s);
}

function looksLikeCommandOrCode(str) {
  const s = String(str || "").trim();
  if (!s) return false;
  if (/^\$\s+/.test(s)) return true;
  if (/^(GET|POST|PUT|PATCH|DELETE|HEAD|HTTP\/\d)\s+/i.test(s)) return true;
  if (/^https?:\/\/\S+$/i.test(s)) return true;
  if (/^exit\s+\d+\b/i.test(s)) return true;
  if (/^[a-z0-9_./~-]+\.[a-z0-9]{1,5}(:\d+)?$/i.test(s)) return true;
  if (/^[a-z0-9_./-]+\s+--[a-z0-9-]+/i.test(s) && s.length < 110 && !/[çğıöşüÇĞİÖŞÜ]/.test(s)) return true;
  return false;
}

function boldLeadHtml(text) {
  const s = String(text || "");
  const idx = s.indexOf(":");
  if (idx > 1 && idx <= 56 && !s.slice(0, idx).includes("http")) {
    return `<strong class="lead-anchor">${esc(s.slice(0, idx + 1))}</strong> ${esc(capFirstTr(s.slice(idx + 1).trim()))}`;
  }
  return esc(capFirstTr(s));
}

function renderColoredDiff(diffText) {
  return String(diffText || "")
    .split("\n")
    .map((line) => {
      if (line.startsWith("+") && !line.startsWith("+++")) return `<span class="diff-add">${esc(line)}</span>`;
      if (line.startsWith("-") && !line.startsWith("---")) return `<span class="diff-del">${esc(line)}</span>`;
      if (line.startsWith("@@")) return `<span class="diff-hunk">${esc(line)}</span>`;
      return `<span class="diff-ctx">${esc(line)}</span>`;
    })
    .join("\n");
}

function renderTreeNodes(nodes, depth = 0) {
  if (!Array.isArray(nodes) || !nodes.length) return "";
  return `<ul class="tree-ul${depth === 0 ? " root" : ""}">${nodes.map((n) => {
    const isDir = n.kind === "dir" || (Array.isArray(n.children) && n.children.length > 0);
    return `<li>
      <div class="tree-row">
        <span class="tree-ic ${isDir ? "accent" : "stone"}">${svgIcon(isDir ? "folder" : "file-code", 14)}</span>
        <span class="mono small strong">${esc(n.name || "")}</span>
        ${n.note ? `<span class="stone small tree-note">${esc(n.note)}</span>` : ""}
      </div>
      ${isDir && n.children?.length ? renderTreeNodes(n.children, depth + 1) : ""}
    </li>`;
  }).join("")}</ul>`;
}

function formatTableCell(val) {
  const s = String(val ?? "").trim();
  if (s === "✓" || s === "PASS" || s === "Evet") return `<span class="tone-ok inline-ic">${svgIcon("circle-check", 15)}${s === "Evet" ? " Evet" : ""}</span>`;
  if (s === "✕" || s === "FAIL" || s === "Hayır") return `<span class="tone-danger inline-ic">${svgIcon("x-circle", 15)}${s === "Hayır" ? " Hayır" : ""}</span>`;
  if (s === "—" || s === "-") return `<span class="stone">—</span>`;
  if (s === "◐" || s === "PARTIAL" || s === "Kısmi") return `<span class="tone-warn inline-ic">${svgIcon("alert-triangle", 14)}${s === "Kısmi" ? " Kısmi" : ""}</span>`;
  return esc(s);
}

function renderBlock(b, ctx, opts = {}) {
  switch (b.type) {
    case "verdict_hero":
      return `<section class="block"><h2 class="serif-h1">${esc(b.headline)}</h2>${b.subtitle ? `<p class="lead">${esc(b.subtitle)}</p>` : ""}</section>`;

    case "git_delivery":
      return `<section class="block">${renderQuietGit(b)}</section>`;

    case "bluf_summary": {
      const bullets = (b.bullets || b.items || b.points || []).map((v) => typeof v === "string" ? v : (v?.title || v?.text || "")).filter(Boolean);
      const headline = b.headline || b.summary || b.text || "";
      return `<section class="block">
        ${headline && !opts.hideHeadline ? `<p class="lead-strong">${esc(headline)}</p>` : ""}
        ${bullets.length ? `<ul class="dash-list">${bullets.slice(0, 5).map((x) => `<li><span class="dash-ic">${svgIcon("arrow-right", 13)}</span><span>${boldLeadHtml(x)}</span></li>`).join("")}</ul>` : ""}
      </section>`;
    }

    case "kpi_strip": {
      const items = b.items || b.metrics || b.kpis || [];
      return `<section class="block kpi-card">${items.map((k) => `
        <div class="kpi-item">
          <div class="kpi-num ${toneClass(k.tone || "ink")}">${esc(k.value ?? k.number ?? "")}</div>
          <div class="kpi-label">${esc(k.label || k.title || "")}</div>
          ${k.hint || k.detail ? `<div class="kpi-hint">${esc(k.hint || k.detail)}</div>` : ""}
        </div>`).join("")}</section>`;
    }

    case "proof_matrix": {
      const rows = b.rows || b.items || [];
      const pass = rows.filter((r) => normRes(r.result || r.status) === "PASS").length;
      const fail = rows.filter((r) => normRes(r.result || r.status) === "FAIL").length;
      const open = rows.length - pass;
      const allPass = pass === rows.length;
      const badgeCls = allPass ? "badge-ok" : fail > 0 ? "badge-danger" : "badge-warn";
      const badgeTxt = allPass
        ? `${pass} / ${rows.length} geçti`
        : fail > 0
          ? `${pass} geçti · ${fail} hata`
          : `${pass} geçti · ${open} açık`;
      return `<section class="block surface-card">
        <div class="sec-head">
          <h2 class="serif-h2 with-ic">${svgIcon("shield-check", 18, "tone-ok")}${esc(b.title || "Kanıtlananlar")}</h2>
          <span class="badge ${badgeCls}">${badgeTxt}</span>
        </div>
        <div class="hairline-list">${rows.map((r) => {
          const res = normRes(r.result || r.status);
          const ic = res === "PASS" ? "circle-check" : res === "FAIL" ? "x-circle" : "alert-triangle";
          const cls = res === "PASS" ? "tone-ok" : res === "FAIL" ? "tone-danger" : "tone-warn";
          const claim = r.claim || r.title || r.label || r.check || "";
          const evidence = r.evidence || r.detail || r.proof || "";
          const evCls = looksLikeCommandOrCode(evidence) ? "row-sub mono-hint" : "row-sub";
          return `<div class="row-item">
            <span class="row-mark ${cls}">${svgIcon(ic, 16)}</span>
            <div class="grow">
              <div class="row-title">${esc(claim)}</div>
              ${evidence ? `<div class="${evCls}">${esc(evidence)}</div>` : ""}
            </div>
          </div>`;
        }).join("")}</div>
      </section>`;
    }

    case "unverified_gaps": {
      const items = (b.items || b.gaps || []).map((v) => {
        if (typeof v === "string") return v;
        if (v && typeof v === "object") {
          const h = v.title || v.item || v.label || "";
          const t = v.detail || v.reason || v.text || "";
          return h && t ? `${h}: ${t}` : (h || t);
        }
        return "";
      }).filter(Boolean);
      if (!items.length) {
        return `<section class="block callout callout-ok">
          <div class="callout-head"><span class="with-ic strong">${svgIcon("circle-check", 16, "tone-ok")}${esc(b.title || "Kanıtlanamayanlar")}</span><span class="badge badge-ok">Açık nokta yok</span></div>
          <p>Her şey canlı doğrulandı, açıkta kalan nokta yok.</p>
        </section>`;
      }
      return `<section class="block callout callout-warn">
        <div class="callout-head"><span class="with-ic strong">${svgIcon("alert-triangle", 16, "tone-warn")}${esc(b.title || "Kanıtlanamayanlar")}</span><span class="badge badge-warn">${items.length} açık nokta</span></div>
        <ul class="dash-list">${items.map((x) => `<li><span class="dash-ic tone-warn">${svgIcon("arrow-right", 13)}</span><span>${boldLeadHtml(x)}</span></li>`).join("")}</ul>
      </section>`;
    }

    case "check_suite": {
      const checks = b.checks || b.items || b.tests || [];
      return `<section class="block surface-card">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("list-checks", 18, "accent")}${esc(b.title || "Otomatik kontroller")}</h2></div>
        <div class="details-stack">
          ${checks.map((c, idx) => {
            const st = normRes(c.result || c.status);
            const hasDetail = Boolean(c.command || c.output);
            const openAttr = hasDetail && (st !== "PASS" || (checks.length <= 2 && idx === 0)) ? " open" : "";
            if (!hasDetail) {
              return `<div class="ui-acc-btn" style="cursor:default">
                <span class="${st === "PASS" ? "tone-ok" : "tone-danger"}">${svgIcon(st === "PASS" ? "circle-check" : "x-circle", 15)}</span>
                <span class="grow strong">${esc(c.name || c.title || c.label || "")}</span>
                <span class="stone mono small">${esc(c.duration || "")}</span>
              </div>`;
            }
            return `<details class="ui-details"${openAttr}>
              <summary class="ui-acc-btn">
                <span class="${st === "PASS" ? "tone-ok" : "tone-danger"}">${svgIcon(st === "PASS" ? "circle-check" : "x-circle", 15)}</span>
                <span class="grow strong">${esc(c.name || c.title || c.label || "")}</span>
                <span class="stone mono small">${esc(c.duration || "")}</span>
              </summary>
              <div class="ui-acc-panel">
                ${c.command ? `<div class="mono small stone">$ ${esc(c.command)}</div>` : ""}
                ${c.output ? `<pre class="code-strip">${esc(c.output)}</pre>` : ""}
              </div>
            </details>`;
          }).join("")}
        </div>
      </section>`;
    }

    case "command_receipt":
      return `<section class="block surface-card">
        <div class="sec-head">
          <h2 class="serif-h2 with-ic">${svgIcon("terminal", 17, "stone")}${esc(b.title || "Komut kanıtı")}</h2>
          <span class="badge ${(b.exit_code ?? 0) === 0 ? "badge-ok" : "badge-danger"} mono">exit ${esc(b.exit_code ?? 0)}</span>
        </div>
        <pre class="code-strip">$ ${esc(b.command)}${b.output ? `\n${esc(b.output)}` : ""}</pre>
      </section>`;

    case "api_probe":
      return `<section class="block surface-card">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("globe", 17, "accent")}${esc(b.title || "Canlı uç nokta doğrulamaları")}</h2></div>
        <div class="hairline-list">${(b.probes || []).map((p) => `
          <div class="row-item">
            <span class="badge mono ${p.pass !== false ? "badge-ok" : "badge-danger"}">${esc(p.status)}</span>
            <div class="grow">
              <div class="mono small strong">${esc(p.method)} ${esc(p.path)}</div>
              ${p.expected ? `<div class="row-sub">${esc(p.expected)}</div>` : ""}
            </div>
          </div>`).join("")}</div>
      </section>`;

    case "mcp_tool_matrix":
      return `<section class="block surface-card">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("zap", 17, "accent")}${esc(b.title || "MCP araç doğrulamaları")}</h2></div>
        <div class="hairline-list">${(b.tools || []).map((m) => `
          <div class="row-item">
            <span class="${m.status === "PASS" ? "tone-ok" : "tone-danger"}">${svgIcon(m.status === "PASS" ? "circle-check" : "x-circle", 15)}</span>
            <div class="grow">
              <div class="mono small strong">${esc(m.name)} ${m.latency_ms != null ? `<span class="stone">(${esc(m.latency_ms)} ms)</span>` : ""}</div>
              ${m.sample ? `<div class="row-sub">${esc(m.sample)}</div>` : ""}
            </div>
          </div>`).join("")}</div>
      </section>`;

    case "screenshot_scrub": {
      const frames = (b.frames || []).map((f, i) => {
        const src = resolveImgSrc(f.path, ctx);
        ctx.preloadUrls.push(src);
        ctx.lightboxImages.push({ src, caption: f.caption || `Kare ${i + 1}`, tag: f.tag || "" });
        return { src, caption: f.caption || `Kare ${i + 1}`, tag: f.tag || "", lbIdx: ctx.lightboxImages.length - 1 };
      });
      if (!frames.length) return "";
      const first = frames[0];
      return `<section class="block wide-stage scrub-block" data-frames='${esc(JSON.stringify(frames))}'>
        <div class="sec-head">
          <h2 class="serif-h2 with-ic">${svgIcon("eye", 18, "accent")}${esc(b.title || "Görsel tur")}</h2>
          <span class="stone small mono"><strong class="scrub-idx">1</strong> / ${frames.length} · <span class="preload-status">Hazırlanıyor…</span></span>
        </div>
        <div class="scrub-stage">
          <img class="scrub-img" src="${esc(first.src)}" alt="${esc(first.caption)}" />
          <span class="zoom-pill">${svgIcon("maximize-2", 12)} Büyüt</span>
        </div>
        <div class="scrub-caption">
          <span class="scrub-tag">${esc(first.tag)}</span>
          <span class="scrub-cap grow">${esc(first.caption)}</span>
          <button type="button" class="text-btn scrub-zoom with-ic">${svgIcon("maximize-2", 13)}Büyüt</button>
        </div>
        <div class="scrub-track">${frames.map((_, i) => `<span class="scrub-seg${i === 0 ? " active" : ""}"></span>`).join("")}</div>
        <div class="filmstrip">${frames.map((f, i) => `<img class="film-thumb${i === 0 ? " active" : ""}" data-i="${i}" src="${esc(f.src)}" alt="" />`).join("")}</div>
      </section>`;
    }

    case "before_after": {
      const bSrc = resolveImgSrc(b.before?.path, ctx);
      const aSrc = resolveImgSrc(b.after?.path, ctx);
      if (bSrc) { ctx.preloadUrls.push(bSrc); ctx.lightboxImages.push({ src: bSrc, caption: `Önce: ${b.before?.caption || ""}` }); }
      const bLb = ctx.lightboxImages.length - 1;
      if (aSrc) { ctx.preloadUrls.push(aSrc); ctx.lightboxImages.push({ src: aSrc, caption: `Sonra: ${b.after?.caption || ""}` }); }
      const aLb = ctx.lightboxImages.length - 1;
      const notes = Array.isArray(b.notes) ? b.notes.filter(Boolean) : [];
      return `<section class="block wide-stage ba-block" data-ba-mode="curtain">
        <div class="sec-head">
          <h2 class="serif-h2 with-ic">${svgIcon("columns", 18, "accent")}${esc(b.title || "Önce ve sonra")}</h2>
          <div class="seg-row" role="tablist">
            <button type="button" class="seg-btn active" data-mode="curtain">${svgIcon("sliders", 13)}Perde</button>
            <button type="button" class="seg-btn" data-mode="both">${svgIcon("columns", 13)}Yan yana</button>
            <button type="button" class="seg-btn" data-mode="before">Önce</button>
            <button type="button" class="seg-btn" data-mode="after">Sonra</button>
          </div>
        </div>

        <div class="ba-view ba-curtain-view">
          <div class="curtain-stage" style="--split:50%">
            <img class="curtain-img curtain-after" src="${esc(aSrc)}" alt="Sonra" />
            <div class="curtain-before-wrap">
              <img class="curtain-img curtain-before" src="${esc(bSrc)}" alt="Önce" />
            </div>
            <div class="curtain-line"><div class="curtain-knob">${svgIcon("sliders", 14)}</div></div>
            <span class="curtain-badge left">Önce</span>
            <span class="curtain-badge right">Sonra</span>
            <input type="range" class="curtain-range" min="0" max="100" value="50" aria-label="Önce ve sonra karşılaştırma perdesi" />
          </div>
          <div class="curtain-foot">
            <span class="stone small">${esc(b.before?.caption || "Önce")} → <strong class="tone-ok">${esc(b.after?.caption || "Sonra")}</strong></span>
            <button type="button" class="text-btn with-ic" data-lb="${aLb}">${svgIcon("maximize-2", 13)}Büyüt</button>
          </div>
        </div>

        <div class="ba-view ba-both-view" hidden>
          <div class="ba-grid">
            <figure class="ba-col" data-lb="${bLb}">
              <div class="ba-label stone">Önce</div>
              <div class="img-frame"><img src="${esc(bSrc)}" alt="Önce" /><span class="zoom-pill">${svgIcon("maximize-2", 12)} Büyüt</span></div>
              <figcaption>${esc(b.before?.caption || "")}</figcaption>
            </figure>
            <figure class="ba-col" data-lb="${aLb}">
              <div class="ba-label tone-ok">Sonra</div>
              <div class="img-frame ok"><img src="${esc(aSrc)}" alt="Sonra" /><span class="zoom-pill">${svgIcon("maximize-2", 12)} Büyüt</span></div>
              <figcaption>${esc(b.after?.caption || "")}</figcaption>
            </figure>
          </div>
        </div>

        <div class="ba-view ba-before-view" hidden>
          <figure class="ba-col solo" data-lb="${bLb}">
            <div class="img-frame"><img src="${esc(bSrc)}" alt="Önce" /><span class="zoom-pill">${svgIcon("maximize-2", 12)} Büyüt</span></div>
            <figcaption>${esc(b.before?.caption || "")}</figcaption>
          </figure>
        </div>

        <div class="ba-view ba-after-view" hidden>
          <figure class="ba-col solo" data-lb="${aLb}">
            <div class="img-frame ok"><img src="${esc(aSrc)}" alt="Sonra" /><span class="zoom-pill">${svgIcon("maximize-2", 12)} Büyüt</span></div>
            <figcaption>${esc(b.after?.caption || "")}</figcaption>
          </figure>
        </div>

        ${notes.length ? `<div class="ba-notes surface-card prose-measure"><div class="small stone strong with-ic">${svgIcon("sparkles", 14, "accent")}Görselde ne değişti?</div><ul class="dash-list">${notes.map((n) => `<li><span class="dash-ic">${svgIcon("arrow-right", 13)}</span><span>${boldLeadHtml(n)}</span></li>`).join("")}</ul></div>` : ""}
      </section>`;
    }

    case "annotated_shot": {
      const src = resolveImgSrc(b.path, ctx);
      if (src) { ctx.preloadUrls.push(src); ctx.lightboxImages.push({ src, caption: b.caption || b.title || "" }); }
      const lbIdx = ctx.lightboxImages.length - 1;
      const pins = Array.isArray(b.pins) ? b.pins : [];
      return `<section class="block wide-stage annot-block">
        <div class="sec-head">
          <h2 class="serif-h2 with-ic">${svgIcon("map-pin", 18, "accent")}${esc(b.title || "İşaretli ekran görüntüsü")}</h2>
          <button type="button" class="text-btn with-ic" data-lb="${lbIdx}">${svgIcon("maximize-2", 13)}Büyüt</button>
        </div>
        <div class="annot-stage">
          <img src="${esc(src)}" alt="${esc(b.caption || "")}" data-lb="${lbIdx}" />
          ${pins.map((p, idx) => `<button type="button" class="annot-pin" data-pin="${idx}" style="left:${Math.max(2, Math.min(98, Number(p.x ?? 50)))}%;top:${Math.max(2, Math.min(98, Number(p.y ?? 50)))}%" title="${esc(p.label || "")}">${idx + 1}</button>`).join("")}
        </div>
        ${b.caption ? `<div class="stone small">${esc(b.caption)}</div>` : ""}
        ${pins.length ? `<div class="annot-legend">${pins.map((p, idx) => `
          <div class="annot-card" data-pin="${idx}">
            <span class="annot-num">${idx + 1}</span>
            <div>
              <div class="strong small">${esc(p.label || "")}</div>
              ${p.detail ? `<div class="row-sub">${esc(p.detail)}</div>` : ""}
            </div>
          </div>`).join("")}</div>` : ""}
      </section>`;
    }

    case "story_steps":
      return `<section class="block surface-card">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("layers", 17, "accent")}${esc(b.title || "Adım adım akış")}</h2></div>
        <div class="hairline-list">${(b.steps || []).map((st, idx) => {
          const src = st.image ? resolveImgSrc(st.image, ctx) : "";
          let lb = -1;
          if (src) { ctx.preloadUrls.push(src); ctx.lightboxImages.push({ src, caption: `${st.step ?? idx + 1}. ${st.title}` }); lb = ctx.lightboxImages.length - 1; }
          return `<div class="step-row">
            <div class="row-title"><span class="accent strong">${esc(st.step ?? idx + 1)}.</span> ${esc(st.title)}</div>
            ${st.summary ? `<div class="row-sub">${esc(st.summary)}</div>` : ""}
            ${src ? `<img class="step-img" data-lb="${lb}" src="${esc(src)}" alt="" />` : ""}
          </div>`;
        }).join("")}</div>
      </section>`;

    case "media_gallery":
      return `<section class="block wide-stage">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("eye", 18, "accent")}${esc(b.title || "Görsel seçkisi")}</h2><span class="stone small">${(b.items || []).length} görsel</span></div>
        <div class="gal-grid">${(b.items || []).map((it, i) => {
          const src = resolveImgSrc(it.path, ctx);
          ctx.preloadUrls.push(src);
          ctx.lightboxImages.push({ src, caption: it.caption || `Görsel ${i + 1}` });
          return `<figure class="gal-col${it.recommended ? " rec" : ""}" data-lb="${ctx.lightboxImages.length - 1}">
            <div class="img-frame${it.recommended ? " accent-frame" : ""}"><img src="${esc(src)}" alt="" /><span class="zoom-pill">${svgIcon("maximize-2", 12)}</span></div>
            <figcaption>${esc(it.caption || "")}${it.recommended ? ` <span class="badge badge-accent">Önerilen</span>` : ""}</figcaption>
          </figure>`;
        }).join("")}</div>
      </section>`;

    case "media_clip": {
      const src = resolveImgSrc(b.path, ctx);
      const poster = b.poster ? resolveImgSrc(b.poster, ctx) : "";
      return `<section class="block wide-stage">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Video kaydı")}</h2></div>
        <video controls playsinline preload="metadata" ${poster ? `poster="${esc(poster)}"` : ""} class="clip-video"><source src="${esc(src)}" type="video/mp4" /></video>
      </section>`;
    }

    // === NEW RICH VISUALIZATION & CREATIVE COMPONENTS ===
    case "comparison_table": {
      const headers = b.headers || [];
      const rows = b.rows || [];
      const recCol = typeof b.recommended_col === "number" ? b.recommended_col : -1;
      const col0MaxLen = Math.max(
        String(headers[0] || "").length,
        ...rows.map((r) => String(Array.isArray(r) ? (r[0] ?? "") : "").length)
      );
      const compactCol0 = headers.length === 3 && col0MaxLen <= 28;
      return `<section class="block wide-stage surface-card">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("table", 18, "accent")}${esc(b.title || "Karşılaştırma")}</h2></div>
        <div class="tbl-wrap">
          <table class="cmp-table">
            <thead><tr>${headers.map((h, i) => `<th class="${i === 0 && compactCol0 ? "col-compact " : ""}${i === recCol ? "rec-col rec-head" : ""}">${esc(h)}${i === recCol ? ` <span class="rec-chk">${svgIcon("check", 13)}</span>` : ""}</th>`).join("")}</tr></thead>
            <tbody>${rows.map((r) => `<tr>${(Array.isArray(r) ? r : []).map((cell, i) => `<td class="${i === 0 ? (compactCol0 ? "strong col-compact" : "strong") : ""} ${i === recCol ? "rec-col" : ""}">${formatTableCell(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
          </table>
        </div>
      </section>`;
    }

    case "flow_diagram": {
      const steps = b.steps || b.nodes || [];
      return `<section class="block wide-stage surface-card">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("git-branch", 18, "accent")}${esc(b.title || "Akış şeması")}</h2></div>
        <div class="flow-row">${steps.map((st, idx) => `
          ${idx > 0 ? `<div class="flow-arrow">${svgIcon("arrow-right", 18)}</div>` : ""}
          <div class="flow-node ${st.tone ? `tone-border-${esc(st.tone)}` : ""}">
            <div class="flow-ic ${toneClass(st.tone || "accent")}">${svgIcon(st.icon || "zap", 16)}</div>
            <div class="strong small">${esc(st.title || st.label || "")}</div>
            ${st.sub || st.detail ? `<div class="flow-sub">${esc(st.sub || st.detail)}</div>` : ""}
          </div>`).join("")}</div>
      </section>`;
    }

    case "metric_delta": {
      const items = b.items || [];
      return `<section class="block wide-stage surface-card">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("bar-chart", 18, "accent")}${esc(b.title || "Önce → Sonra değişim")}</h2></div>
        <div class="delta-list">${items.map((m) => {
          const pct = typeof m.pct === "number" ? Math.max(0, Math.min(100, m.pct)) : null;
          const cls = toneClass(m.tone || "ok");
          return `<div class="delta-row">
            <div class="delta-top">
              <span class="strong">${esc(m.label || "")}</span>
              <span class="delta-nums mono">
                <span class="stone">${esc(m.before ?? "")}</span>
                <span class="stone">${svgIcon("arrow-right", 13)}</span>
                <strong class="${cls}">${esc(m.after ?? "")}</strong>
                ${m.delta ? `<span class="badge ${m.tone === "danger" ? "badge-danger" : m.tone === "warn" ? "badge-warn" : "badge-ok"}">${esc(m.delta)}</span>` : ""}
              </span>
            </div>
            ${pct !== null ? `<ui-meter value="${pct}" min="0" max="100" class="delta-meter"><div class="meter-track"><div class="meter-fill ${cls}" style="width:${pct}%"></div></div></ui-meter>` : ""}
            ${m.hint ? `<div class="row-sub">${esc(m.hint)}</div>` : ""}
          </div>`;
        }).join("")}</div>
      </section>`;
    }

    case "bar_chart": {
      const items = b.items || [];
      const maxVal = Math.max(1, ...items.map((x) => Number(x.max || x.value || 0)));
      const unit = b.unit ? ` ${b.unit}` : "";
      return `<section class="block surface-card">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("bar-chart", 18, "accent")}${esc(b.title || "Dağılım")}</h2></div>
        <div class="wf-list">${items.map((it) => {
          const pct = Math.max(3, Math.min(100, Math.round((Number(it.value || 0) / maxVal) * 100)));
          const cls = it.tone === "ok" ? "bg-ok" : it.tone === "warn" ? "bg-warn" : it.tone === "danger" ? "bg-danger" : "bg-accent";
          return `<div class="wf-row">
            <span class="small strong">${esc(it.label || "")}</span>
            <div class="wf-track"><div class="wf-bar ${cls}" style="width:${pct}%"></div></div>
            <span class="mono small stone" style="text-align:right">${esc(it.value ?? 0)}${esc(unit)}</span>
          </div>`;
        }).join("")}</div>
      </section>`;
    }

    case "env_matrix": {
      const envs = b.envs || b.items || [];
      return `<section class="block surface-card">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("server", 18, "accent")}${esc(b.title || "Ortam ve makine durumu")}</h2></div>
        <div class="env-grid">${envs.map((e) => {
          const st = normRes(e.status);
          const ic = st === "PASS" ? "circle-check" : st === "FAIL" ? "x-circle" : st === "WARN" ? "alert-triangle" : "clock";
          const cls = toneClass(st);
          return `<div class="env-card">
            <div class="env-top">
              <span class="with-ic strong">${svgIcon("server", 14, "stone")}${esc(e.name || "")}</span>
              <span class="${cls} with-ic small strong">${svgIcon(ic, 14)}${esc(st === "PASS" ? "Hazır" : st === "FAIL" ? "Hata" : st === "WARN" ? "Uyarı" : "Bekliyor")}</span>
            </div>
            ${e.version ? `<div class="mono small stone">${esc(e.version)}</div>` : ""}
            ${e.detail ? `<div class="row-sub">${esc(e.detail)}</div>` : ""}
            ${e.url ? `<a class="link small meta-chip" href="${esc(e.url)}" target="_blank" rel="noreferrer">${esc(e.url.replace(/^https?:\/\//, ""))} ${svgIcon("external-link", 11)}</a>` : ""}
          </div>`;
        }).join("")}</div>
      </section>`;
    }

    case "milestone_progress": {
      const phases = b.phases || b.items || [];
      const done = phases.filter((p) => p.status === "done").length;
      return `<section class="block surface-card">
        <div class="sec-head">
          <h2 class="serif-h2 with-ic">${svgIcon("list-checks", 18, "accent")}${esc(b.title || "İlerleme durumu")}</h2>
          <span class="badge badge-ok">${done} / ${phases.length} tamam</span>
        </div>
        <div class="ms-bar">${phases.map((p) => `<div class="ms-seg ms-${esc(p.status || "todo")}" title="${esc(p.label || "")}"></div>`).join("")}</div>
        <div class="ms-grid">${phases.map((p, idx) => {
          const st = p.status || "todo";
          const ic = st === "done" ? "circle-check" : st === "active" ? "zap" : "clock";
          const cls = st === "done" ? "tone-ok" : st === "active" ? "accent" : "stone";
          return `<div class="ms-item">
            <div class="with-ic small strong ${cls}">${svgIcon(ic, 14)}${idx + 1}. ${esc(p.label || "")}</div>
            ${p.note ? `<div class="row-sub">${esc(p.note)}</div>` : ""}
          </div>`;
        }).join("")}</div>
      </section>`;
    }

    case "impact_strip": {
      const items = b.items || [];
      return `<section class="block impact-grid${items.length === 4 ? " cols-2x2" : ""}">${items.map((it) => `
        <div class="surface-card impact-card">
          <div class="with-ic small stone strong">${svgIcon(it.icon || "sparkles", 15, toneClass(it.tone || "accent"))}${esc(it.label || "")}</div>
          <div class="serif-h2 ${toneClass(it.tone || "ink")}" style="font-size:18px;margin-top:4px">${esc(it.verdict || "")}</div>
          ${it.detail ? `<div class="row-sub">${esc(it.detail)}</div>` : ""}
        </div>`).join("")}</section>`;
    }

    case "bento_cards": {
      const items = b.items || [];
      const cols = items.length === 4 ? "2x2" : (b.columns === 3 ? "3" : "2");
      return `<section class="block wide-stage">
        ${b.title ? `<div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("layers", 18, "accent")}${esc(b.title)}</h2></div>` : ""}
        <div class="bento-grid cols-${cols}">${items.map((it) => `
          <div class="surface-card bento-item">
            <div class="bento-top">
              <span class="with-ic small stone">${svgIcon(it.icon || "sparkles", 15, toneClass(it.tone || "accent"))}${esc(it.eyebrow || "")}</span>
              ${it.tag ? `<span class="badge ${it.tone === "ok" ? "badge-ok" : it.tone === "warn" ? "badge-warn" : "badge-accent"}">${esc(it.tag)}</span>` : ""}
            </div>
            <div class="strong" style="font-size:15px">${esc(it.title || "")}</div>
            ${it.value != null ? `<div class="kpi-num ${toneClass(it.tone || "ink")}" style="font-size:24px">${esc(it.value)}</div>` : ""}
            ${it.body ? `<div class="row-sub">${esc(it.body)}</div>` : ""}
            ${typeof it.meter_pct === "number" ? `<div class="meter-track" style="margin-top:6px"><div class="meter-fill ${toneClass(it.tone || "accent")}" style="width:${Math.max(0, Math.min(100, it.meter_pct))}%"></div></div>` : ""}
          </div>`).join("")}</div>
      </section>`;
    }

    case "link_cards":
      return `<section class="block">
        ${b.title ? `<div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("external-link", 17, "accent")}${esc(b.title)}</h2></div>` : ""}
        <div class="link-grid">${(b.items || []).map((l) => {
          const host = l.host || String(l.url || "").replace(/^https?:\/\//, "").split("/")[0];
          return `<a class="surface-card link-card" href="${esc(l.url || "#")}" target="_blank" rel="noreferrer">
            <div class="link-card-ic">${svgIcon(l.icon || "globe", 16, "accent")}</div>
            <div class="grow">
              <div class="strong small">${esc(l.label || host)}</div>
              ${l.desc ? `<div class="row-sub">${esc(l.desc)}</div>` : `<div class="row-sub mono">${esc(host)}</div>`}
            </div>
            <span class="stone">${svgIcon("external-link", 14)}</span>
          </a>`;
        }).join("")}</div>
      </section>`;

    case "callout_quote": {
      const isTech = Boolean(b.mono) || isTechnicalErrorQuote(b.quote);
      const toneCls = b.tone === "warn" ? "quote-warn" : b.tone === "ok" ? "quote-ok" : b.tone === "danger" ? "quote-danger" : "";
      return `<section class="block quote-card ${toneCls}${isTech ? " quote-tech" : ""}">
        <div class="quote-ic">${svgIcon(b.icon || (isTech ? "terminal" : "quote"), 18)}</div>
        <div class="grow">
          ${b.label ? `<div class="small strong ${b.tone ? toneClass(b.tone) : "stone"}" style="margin-bottom:4px">${esc(b.label)}</div>` : ""}
          <blockquote class="${isTech ? "mono-quote" : "serif-quote"}">${esc(b.quote || "")}</blockquote>
          ${b.author ? `<div class="small stone" style="margin-top:6px">— ${esc(b.author)}</div>` : ""}
        </div>
      </section>`;
    }

    case "tree_map":
      return `<section class="block surface-card">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("folder", 18, "accent")}${esc(b.title || "Yapı ağacı")}</h2></div>
        ${renderTreeNodes(b.nodes || [])}
      </section>`;

    case "qa_accordion": {
      const qaItems = b.items || b.questions || [];
      return `<section class="block surface-card">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("help-circle", 18, "accent")}${esc(b.title || "Akla takılanlar")}</h2></div>
        <div class="details-stack">
          ${qaItems.map((qa, idx) => {
            const openAttr = qaItems.length <= 3 || idx === 0 ? " open" : "";
            return `<details class="ui-details"${openAttr}>
              <summary class="ui-acc-btn">
                <span class="accent">${svgIcon("message-circle", 15)}</span>
                <span class="grow strong">${esc(qa.q || qa.question || "")}</span>
              </summary>
              <div class="ui-acc-panel"><div class="qa-ans">${esc(qa.a || qa.answer || "")}</div></div>
            </details>`;
          }).join("")}
        </div>
      </section>`;
    }

    case "custom_html":
      return `<section class="block wide-stage custom-stage">
        ${b.title ? `<div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("sparkles", 18, "accent")}${esc(b.title)}</h2></div>` : ""}
        ${b.css ? `<style>${b.css}</style>` : ""}
        <div class="custom-html-body">${String(b.html || "")}</div>
      </section>`;

    case "file_changes": {
      const files = b.files || b.items || b.changes || [];
      const totalAdd = files.reduce((acc, f) => acc + (Number(f.added) || 0), 0);
      const totalDel = files.reduce((acc, f) => acc + (Number(f.removed) || 0), 0);
      const listHtml = `<div class="hairline-list">${files.map((f) => {
        const fPath = typeof f === "string" ? f : (f.path || f.file || f.name || "");
        const fWhy = typeof f === "object" ? (f.why || f.reason || f.summary || f.note || "") : "";
        const addN = typeof f === "object" ? (Number(f.added) || 0) : 0;
        const delN = typeof f === "object" ? (Number(f.removed) || 0) : 0;
        const statsHtml = addN > 0 || delN > 0
          ? `<span class="mono small tone-ok">+${esc(addN)}</span><span class="mono small tone-danger">-${esc(delN)}</span>`
          : "";
        return `<div class="file-line">
          <span class="mono small strong grow">${esc(fPath)}</span>
          ${statsHtml}
          ${fWhy ? `<div class="row-sub full">${esc(fWhy)}</div>` : ""}
        </div>`;
      }).join("")}</div>`;
      const statsBadge = totalAdd > 0 || totalDel > 0
        ? `<span class="badge mono"><span class="tone-ok">+${totalAdd}</span> <span class="tone-danger">-${totalDel}</span></span>`
        : "";
      if (files.length <= 5) {
        return `<section class="block surface-card">
          <div class="sec-head">
            <h2 class="serif-h2 with-ic">${svgIcon("file-code", 16, "accent")}${esc(b.title || `Değişen dosyalar (${files.length})`)}</h2>
            ${statsBadge}
          </div>
          ${listHtml}
        </section>`;
      }
      return `<section class="block surface-card">
        <details class="ui-details" open>
          <summary class="ui-acc-btn">
            <span class="accent">${svgIcon("file-code", 16)}</span>
            <span class="serif-h2 grow" style="font-size:18px">${esc(b.title || `Değişen dosyalar (${files.length})`)}</span>
            ${statsBadge}
          </summary>
          <div class="ui-acc-panel">${listHtml}</div>
        </details>
      </section>`;
    }

    case "key_diff": {
      const diffText = String(b.diff || b.patch || b.code || b.content || "");
      const diffFile = b.file || b.path || "";
      const lineCount = diffText.split("\n").length;
      const bodyHtml = `<div class="diff-wrap">
        <button type="button" class="text-btn diff-copy with-ic" data-copy="${esc(diffText)}">${svgIcon("copy", 12)}Kopyala</button>
        <pre class="code-strip diff-code">${renderColoredDiff(diffText)}</pre>
      </div>`;
      if (lineCount <= 14) {
        return `<section class="block surface-card">
          <div class="sec-head" style="align-items:flex-start">
            <div class="grow">
              <h2 class="serif-h2 with-ic">${svgIcon("file-code", 16, "accent")}${esc(b.title || "Kritik fark")}</h2>
              ${diffFile ? `<div class="mono small stone" style="margin-top:2px;padding-left:22px">${esc(diffFile)}</div>` : ""}
            </div>
          </div>
          ${bodyHtml}
        </section>`;
      }
      return `<section class="block surface-card">
        <details class="ui-details" open>
          <summary class="ui-acc-btn">
            <span class="accent">${svgIcon("file-code", 16)}</span>
            <div class="grow">
              <div class="serif-h2" style="font-size:18px">${esc(b.title || "Kritik fark")}</div>
              ${diffFile ? `<div class="mono small stone">${esc(diffFile)}</div>` : ""}
            </div>
          </summary>
          <div class="ui-acc-panel">${bodyHtml}</div>
        </details>
      </section>`;
    }

    case "audit_findings":
      return `<section class="block surface-card">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("shield-check", 18, "accent")}${esc(b.title || "Bulgular")}</h2><span class="stone small">${(b.findings || []).length} bulgu</span></div>
        <div class="hairline-list">${(b.findings || []).map((f) => `
          <div class="row-item">
            <span class="mono small stone">${esc(f.id || "")}</span>
            <div class="grow">
              <div class="row-title"><strong>${esc(f.title)}</strong> <span class="badge ${f.status === "KAPANDI" ? "badge-ok" : "badge-warn"}">${esc(f.status || "")}</span></div>
              ${f.fix ? `<div class="row-sub">${esc(f.fix)}</div>` : ""}
            </div>
          </div>`).join("")}</div>
      </section>`;

    case "security_scorecard":
      return `<section class="block kpi-card">
        <div class="kpi-item"><div class="kpi-num tone-ok">${esc(b.closed ?? 0)}</div><div class="kpi-label">Kapanan</div></div>
        <div class="kpi-item"><div class="kpi-num ${(b.open ?? 0) > 0 ? "tone-warn" : "tone-ok"}">${esc(b.open ?? 0)}</div><div class="kpi-label">Açık</div></div>
        <div class="kpi-item"><div class="kpi-num ${(b.secrets_leaked ?? 0) > 0 ? "tone-danger" : "tone-ok"}">${esc(b.secrets_leaked ?? 0)}</div><div class="kpi-label">Sır sızıntısı</div></div>
        <div class="kpi-item"><div class="kpi-num tone-ok">${esc(b.risk_level || "Düşük")}</div><div class="kpi-label">Kalan risk</div></div>
      </section>`;

    case "perf_waterfall": {
      const spans = b.spans || [];
      const maxEnd = Math.max(1, ...spans.map((s) => (s.start || 0) + (s.duration || 0)));
      return `<section class="block surface-card">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("zap", 18, "accent")}${esc(b.title || "Süre dağılımı")}</h2><span class="stone mono small">${maxEnd} ${esc(b.unit || "ms")}</span></div>
        <div class="wf-list">${spans.map((s) => `
          <div class="wf-row">
            <span class="small">${esc(s.label)}</span>
            <div class="wf-track"><div class="wf-bar bg-accent" style="width:${Math.max(4, Math.round(((s.duration || 0) / maxEnd) * 100))}%"></div></div>
            <span class="mono small stone">${esc(s.duration)} ${esc(b.unit || "ms")}</span>
          </div>`).join("")}</div>
      </section>`;
    }

    case "decision_card":
      return `<section class="block">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("help-circle", 18, "accent")}${esc(b.question || "Karar seçenekleri")}</h2></div>
        <div class="dec-stack">${(b.options || []).map((o) => `
          <div class="surface-card dec-opt${o.recommended ? " rec" : ""}">
            <div class="dec-head"><strong>${esc(o.title)}</strong>${o.recommended ? `<span class="badge badge-accent">Önerilen</span>` : ""}</div>
            ${o.impact ? `<p class="dec-impact">${esc(o.impact)}</p>` : ""}
            ${Array.isArray(o.pros) && o.pros.length ? `<ul class="mini-list tone-ok">${o.pros.map((p) => `<li>+ ${esc(p)}</li>`).join("")}</ul>` : ""}
            ${Array.isArray(o.cons) && o.cons.length ? `<ul class="mini-list stone">${o.cons.map((c) => `<li>− ${esc(c)}</li>`).join("")}</ul>` : ""}
          </div>`).join("")}</div>
      </section>`;

    case "assumptions_list":
      return `<section class="block surface-card">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Sormadan yapılan varsayımlar")}</h2></div>
        <div class="hairline-list">${(b.items || []).map((a) => `<div class="step-row"><div class="row-title">${esc(a.assumption)}</div>${a.revert ? `<div class="row-sub">Geri almak için: ${esc(a.revert)}</div>` : ""}</div>`).join("")}</div>
      </section>`;

    case "risk_callout":
      return `<section class="block callout ${b.level === "YÜKSEK" ? "callout-danger" : "callout-warn"}"><div class="with-ic strong">${svgIcon("alert-triangle", 16)}${esc(b.title)}</div><p>${esc(b.body)}</p></section>`;

    case "deploy_status":
      return `<section class="block" style="flex-direction:row;flex-wrap:wrap;align-items:center;gap:8px;font-size:12.5px"><span class="with-ic ${b.healthy !== false ? "tone-ok" : "tone-danger"} strong">${svgIcon(b.healthy !== false ? "circle-check" : "x-circle", 14)}${esc(b.env || "Canlı")}: ${b.healthy !== false ? "sağlıklı" : "sorunlu"}</span>${b.url ? `<span class="sep">·</span><a class="link meta-chip" href="${esc(b.url)}" target="_blank" rel="noreferrer">${esc(b.url.replace(/^https?:\/\//, ""))} ${svgIcon("external-link", 11)}</a>` : ""}</section>`;

    case "timeline":
      return `<section class="block surface-card">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("clock", 17, "accent")}${esc(b.title || "Zaman çizelgesi")}</h2></div>
        <ui-timeline class="hairline-list">${(b.events || []).map((ev) => `<div class="row-item"><span class="mono small stone">${esc(ev.time || "")}</span><div class="grow"><div class="row-title">${esc(ev.title)}</div>${ev.detail ? `<div class="row-sub">${esc(ev.detail)}</div>` : ""}</div></div>`).join("")}</ui-timeline>
      </section>`;

    case "live_links":
      return `<section class="block"><ui-toolbar class="git-line">${(b.links || []).map((l) => `<a class="link meta-chip" href="${esc(l.url)}" target="_blank" rel="noreferrer">${esc(l.label)} ${svgIcon("external-link", 12)}</a>`).join('<span class="sep">/</span>')}</ui-toolbar></section>`;

    case "next_actions_picker": {
      const items = b.items || [];
      const def = items.find((x) => x.recommended) || items[0] || null;
      const recCount = items.filter((x) => x.recommended).length;
      return `<section class="block picker-block">
        <div class="sec-head">
          <h2 class="serif-h2 with-ic">${svgIcon("send", 17, "accent")}${esc(b.title || "Buradan sonra ne yapalım?")}</h2>
          <span class="badge badge-accent"><span class="pick-count">0</span> seçili</span>
        </div>
        <div class="surface-card pick-card">
          ${items.map((it, idx) => `
          <label class="pick-row${idx === 0 ? " is-preview" : ""}" data-prompt="${esc(it.prompt || it.title)}" data-title="${esc(it.title || "")}" data-detail="${esc(it.detail || it.prompt || "")}" data-rec="${it.recommended ? "1" : "0"}">
            <span class="pick-rail"></span>
            <input type="checkbox" class="pick-chk" />
            <span class="pick-title grow">${esc(it.title)}</span>
            ${it.recommended ? `<span class="badge badge-accent">Önerilen</span>` : ""}
          </label>`).join("")}
        </div>
        ${def ? `<div class="surface-card pick-inspector">
          <div class="pick-insp-top">
            <span class="with-ic strong small">${svgIcon("sparkles", 14, "accent")}<span class="insp-title">${esc(def.title || "")}</span></span>
            <span class="small stone insp-hint">Tıkla: seç</span>
          </div>
          <div class="insp-detail">${esc(def.detail || def.prompt || "")}</div>
        </div>` : ""}
        <div class="surface-card picker-empty-bar">
          <span class="with-ic small stone">${svgIcon("terminal", 14)}Madde seçince talimat burada hazırlanır</span>
          ${items.length ? `<button type="button" class="rec-pick-btn with-ic">${svgIcon("sparkles", 12)}${recCount > 0 ? `Önerilenleri seç (${recCount})` : "İlkini seç"}</button>` : ""}
        </div>
        <div class="picker-out" hidden>
          <textarea class="picker-text" readonly placeholder="Yukarıdan seçenek işaretle; talimat burada birleşir…"></textarea>
          <div class="picker-btns">
            <button type="button" class="ink-btn picker-copy with-ic">${svgIcon("copy", 13)}Talimatı kopyala</button>
            <button type="button" class="text-btn picker-clear">Temizle</button>
          </div>
        </div>
      </section>`;
    }

    case "artifact_notes":
      return `<section class="block surface-card"><div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Ek gözlemler")}</h2></div><ul class="dash-list">${(b.items || []).map((n) => `<li><span class="dash-ic">${svgIcon("arrow-right", 13)}</span><span>${esc(n)}</span></li>`).join("")}</ul></section>`;

    default: {
      // Universal Graceful Fallback Card — never leave a blank slide on unknown block types!
      const title = b.title || b.headline || b.name || String(b.type || "İçerik").replace(/_/g, " ");
      const summary = b.summary || b.body || b.text || b.detail || b.quote || "";
      const rawArr = b.items || b.rows || b.bullets || b.files || b.entries || b.lines || [];
      const lines = Array.isArray(rawArr) ? rawArr.map((v) => typeof v === "string" ? v : (v?.title || v?.label || v?.claim || v?.path || JSON.stringify(v))).filter(Boolean).slice(0, 12) : [];
      return `<section class="block surface-card">
        <div class="sec-head"><h2 class="serif-h2 with-ic">${svgIcon("layers", 17, "accent")}${esc(title)}</h2></div>
        ${summary ? `<p class="row-sub" style="font-size:13.5px;color:var(--ui-foreground)">${esc(summary)}</p>` : ""}
        ${lines.length ? `<ul class="dash-list">${lines.map((ln) => `<li><span class="dash-ic">${svgIcon("arrow-right", 13)}</span><span>${boldLeadHtml(ln)}</span></li>`).join("")}</ul>` : ""}
      </section>`;
    }
  }
}

const BLOCK_TYPE_ALIASES = {
  code_diff: "key_diff", diff: "key_diff", files: "file_changes", changed_files: "file_changes",
  summary: "bluf_summary", bullets: "bluf_summary", kpis: "kpi_strip", metrics: "kpi_strip",
  table: "comparison_table", cards: "bento_cards", steps: "flow_diagram", flow: "flow_diagram",
  links: "link_cards", notes: "artifact_notes", quote: "callout_quote", callout: "callout_quote",
  faq: "qa_accordion", qa: "qa_accordion", next_actions: "next_actions_picker", actions: "next_actions_picker",
  gaps: "unverified_gaps", proof: "proof_matrix", checks: "check_suite", checklist: "check_suite"
};

function normalizeBlockAlias(b) {
  if (!b || typeof b !== "object" || typeof b.type !== "string") return b;
  const mapped = BLOCK_TYPE_ALIASES[b.type.trim().toLowerCase()];
  return mapped ? { ...b, type: mapped } : b;
}

function autoBucketFlatBlocks(blocks) {
  const buckets = {
    ozet: { id: "ozet", label: "Özet", blocks: [] },
    gorsel: { id: "gorsel", label: "Görsel Kanıt", blocks: [] },
    kanit: { id: "kanit", label: "Kanıt & Eksik", blocks: [] },
    sonraki: { id: "sonraki", label: "Sonraki Adımlar", blocks: [] }
  };
  const visual = new Set(["screenshot_scrub", "before_after", "annotated_shot", "story_steps", "media_gallery", "media_clip"]);
  const proof = new Set([
    "proof_matrix", "unverified_gaps", "check_suite", "command_receipt",
    "api_probe", "mcp_tool_matrix", "file_changes", "key_diff",
    "audit_findings", "security_scorecard", "perf_waterfall", "env_matrix"
  ]);
  for (const b of blocks || []) {
    if (!b?.type) continue;
    if (b.type === "next_actions_picker") buckets.sonraki.blocks.push(b);
    else if (visual.has(b.type)) buckets.gorsel.blocks.push(b);
    else if (proof.has(b.type)) buckets.kanit.blocks.push(b);
    else buckets.ozet.blocks.push(b);
  }
  return Object.values(buckets).filter((c) => c.blocks.length > 0);
}

function normalizeCardsForRender(artifact) {
  const raw = Array.isArray(artifact?.cards) ? artifact.cards : [];
  if (raw.length === 0 && Array.isArray(artifact?.blocks) && artifact.blocks.length > 0) {
    return autoBucketFlatBlocks(artifact.blocks.map(normalizeBlockAlias));
  }
  const hasFlat = raw.some((c) => c && typeof c === "object" && typeof c.type === "string" && !Array.isArray(c.blocks));
  if (!hasFlat) {
    return raw
      .filter((c) => c && Array.isArray(c.blocks) && c.blocks.length > 0)
      .map((c, i) => ({ id: c.id || `card-${i + 1}`, label: c.label || (i === 0 ? "Özet" : `Kart ${i + 1}`), blocks: c.blocks.map(normalizeBlockAlias) }));
  }
  const proper = [];
  const flat = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    if (Array.isArray(item.blocks)) proper.push({ ...item, blocks: item.blocks.map(normalizeBlockAlias) });
    else if (typeof item.type === "string") {
      if (item.type === "git_delivery") {
        const { type: _t, ...g } = item;
        artifact.git = artifact.git ? { ...g, ...artifact.git, pr_url: artifact.git.pr_url || g.pr_url || null, deploy_url: artifact.git.deploy_url || g.deploy_url || null } : g;
        continue;
      }
      flat.push(normalizeBlockAlias(item));
    }
  }
  return [...proper, ...autoBucketFlatBlocks(flat)];
}

function expandStorySlides(artifact) {
  const solo = new Set(["before_after", "screenshot_scrub", "annotated_shot", "media_gallery", "media_clip"]);
  const normalizedCards = normalizeCardsForRender(artifact);
  const slides = [];
  for (const card of normalizedCards) {
    const blocks = card.blocks || [];
    const heavy = blocks.filter((b) => solo.has(b?.type)).length;
    if (heavy <= 1 && !(heavy === 1 && blocks.length > 1)) {
      slides.push({ id: card.id, label: card.label, blocks, isCover: slides.length === 0 });
      continue;
    }
    let acc = [];
    const flush = (s) => { if (acc.length) { slides.push({ id: `${card.id}-${s}`, label: card.label, blocks: acc, isCover: slides.length === 0 }); acc = []; } };
    blocks.forEach((b, idx) => {
      if (solo.has(b?.type)) {
        flush(`pre-${idx}`);
        const lbl = b.type === "before_after" ? "Önce / Sonra"
          : b.type === "screenshot_scrub" ? `Görsel tur (${(b.frames || []).length})`
          : b.type === "annotated_shot" ? "Ekran notları"
          : (b.title || card.label);
        slides.push({ id: `${card.id}-solo-${idx}`, label: lbl, blocks: [b], isCover: false });
      } else acc.push(b);
    });
    flush("post");
  }
  return slides;
}

function summarizeTrust(slides) {
  let proofTotal = 0, proofPass = 0, proofIdx = -1, nextIdx = -1, nextRec = 0;
  let gaps = [];
  slides.forEach((sl, sIdx) => {
    for (const b of sl.blocks || []) {
      if (b.type === "proof_matrix") {
        proofIdx = sIdx;
        for (const r of b.rows || []) { proofTotal++; if (normRes(r.result) === "PASS") proofPass++; }
      } else if (b.type === "unverified_gaps") {
        if (proofIdx < 0) proofIdx = sIdx;
        gaps = gaps.concat((b.items || []).filter(Boolean));
      } else if (b.type === "next_actions_picker") {
        nextIdx = sIdx;
        nextRec += (b.items || []).filter((x) => x.recommended).length;
      }
    }
  });
  return { proofTotal, proofPass, gapCount: gaps.length, proofIdx, nextIdx, nextRec };
}

export function renderArtifactHtml(artifact, opts = {}) {
  const ctx = { baseDir: opts.baseDir || "", mode: opts.mode || "inline", preloadUrls: [], lightboxImages: [] };
  const cards = expandStorySlides(artifact);
  const st = statusMeta(artifact.status);
  const cue = summarizeTrust(cards);

  const renderedCards = cards.map((card, i) => {
    const coverHtml = i === 0
      ? `<header class="cover-head">
          <h1 class="serif-cover">${esc(artifact.title)}</h1>
          <p class="lead">${esc(artifact.bluf)}</p>
          ${renderQuietGit(artifact.git)}
        </header>`
      : "";
    const blocks = [...(card.blocks || [])];
    if (i === 0) {
      const kpiIdx = blocks.findIndex((x) => x.type === "kpi_strip");
      const blufIdx = blocks.findIndex((x) => x.type === "bluf_summary");
      if (kpiIdx > blufIdx && blufIdx >= 0) {
        const [k] = blocks.splice(kpiIdx, 1);
        blocks.splice(blufIdx, 0, k);
      }
    } else {
      const gapIdx = blocks.findIndex((x) => x.type === "unverified_gaps" && (x.items || []).filter(Boolean).length > 0);
      const proofIdx = blocks.findIndex((x) => x.type === "proof_matrix");
      if (gapIdx > proofIdx && proofIdx >= 0) {
        const [g] = blocks.splice(gapIdx, 1);
        blocks.splice(proofIdx, 0, g);
      }
    }
    const inner = blocks
      .filter((x) => !(i === 0 && artifact.git?.deploy_url && x.type === "deploy_status"))
      .map((b) => renderBlock(b, ctx, { hideHeadline: i === 0 }))
      .join("\n");
    const trustBar = i === 0 && (cue.proofTotal > 0 || cue.gapCount > 0)
      ? `<section class="trust-cue ${cue.gapCount > 0 ? "callout-warn" : "callout-ok"}">
          <div class="trust-row">
            <span class="with-ic strong small tone-ok">${svgIcon("circle-check", 15)}${cue.proofPass}/${cue.proofTotal} kanıtlandı</span>
            ${cue.gapCount > 0 ? `<span class="with-ic strong small tone-warn">${svgIcon("alert-triangle", 15)}${cue.gapCount} açık nokta</span>` : `<span class="small stone">Açıkta kalan yok</span>`}
            <span class="grow"></span>
            ${cue.proofIdx > 0 ? `<button type="button" class="text-btn small strong ${cue.gapCount > 0 ? "tone-warn" : "tone-ok"}" data-jump="${cue.proofIdx}">Kanıta git ›</button>` : ""}
            ${cue.nextIdx > 0 ? `<button type="button" class="text-btn small strong accent" data-jump="${cue.nextIdx}">Sıradaki adımlar ›</button>` : ""}
          </div>
        </section>`
      : "";
    return `<article class="story-card${i === 0 ? " active" : ""}" data-idx="${i}" data-label="${esc(card.label)}">${coverHtml}${inner}${trustBar}</article>`;
  }).join("\n");

  return `<!doctype html>
<html lang="${esc(artifact.lang || "tr")}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>${esc(artifact.title)}</title>
  <script type="module" src="https://ui-sdk.dev/web@0.js"></script>
  <link rel="stylesheet" href="https://ui-sdk.dev/web@0.css" />
  <style>
    :root {
      color-scheme: light;
      --ui-background: #f4efe6;
      --ui-surface: #faf7f2;
      --ui-foreground: #1b1814;
      --ui-muted: #ece5d8;
      --ui-muted-foreground: #72685b;
      --ui-border: #ddd4c4;
      --ui-input: #c8bca8;
      --ui-primary: #1b1814;
      --ui-primary-foreground: #f4efe6;
      --ui-radius: 6px;
      --accent: #b8502c;
      --accent-tint: #f3e4dc;
      --ok: #245c42;
      --ok-tint: #e6efea;
      --warn: #9a5b13;
      --warn-tint: #f4ead9;
      --danger: #a32a2a;
      --danger-tint: #f5e4e4;
      --shadow-sm: 0 1px 2px rgba(27, 24, 20, 0.04);
      --shadow-md: 0 6px 20px rgba(27, 24, 20, 0.08);
      --serif: "Charter", "New York", Georgia, serif;
      --sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif;
      --mono: "SF Mono", ui-monospace, Menlo, monospace;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--ui-background);
      color: var(--ui-foreground);
      font-family: var(--sans);
      font-size: 14.5px;
      line-height: 1.62;
      -webkit-font-smoothing: antialiased;
    }
    .ic { display: inline-block; flex: none; vertical-align: -2px; }
    .with-ic { display: inline-flex; align-items: center; gap: 6px; }
    .inline-ic { display: inline-flex; align-items: center; gap: 4px; }
    .top-chrome {
      position: sticky; top: 0; z-index: 25;
      background: rgba(244, 239, 230, 0.94);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--ui-border);
    }
    .prog-bar { max-width: 960px; margin: 0 auto; padding: 10px 28px 0; display: grid; gap: 6px; }
    .prog-seg { height: 3px; border-radius: 2px; background: var(--ui-border); cursor: pointer; transition: background .16s; }
    .prog-seg.done { background: #5a5248; }
    .prog-seg.active { background: var(--accent); }
    .top-line {
      max-width: 960px; margin: 0 auto; padding: 8px 28px 10px;
      display: flex; align-items: center; gap: 12px; font-size: 12.5px;
    }
    .slide-pill {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 2px 9px; border-radius: 99px; background: var(--ui-muted);
      color: var(--ui-muted-foreground); font-size: 12px;
    }
    .grow { flex: 1; }
    .shell { max-width: 760px; margin: 0 auto; padding: 32px 28px 104px; position: relative; }
    .wide-stage { width: min(940px, calc(100vw - 56px)); margin-left: 50%; transform: translateX(-50%); }
    .prose-measure { max-width: 720px; }
    .story-card { display: none; flex-direction: column; gap: 22px; }
    .story-card.active { display: flex; }
    .story-card.anim-next { animation: slideNext .2s cubic-bezier(.22,1,.36,1); }
    .story-card.anim-prev { animation: slidePrev .2s cubic-bezier(.22,1,.36,1); }
    @keyframes slideNext { from { opacity: 0; transform: translateX(16px); } to { opacity: 1; transform: translateX(0); } }
    @keyframes slidePrev { from { opacity: 0; transform: translateX(-16px); } to { opacity: 1; transform: translateX(0); } }
    @media (prefers-reduced-motion: reduce) { .story-card.anim-next, .story-card.anim-prev { animation: none; } }
    body.all-mode .story-card { display: flex; padding-bottom: 38px; margin-bottom: 38px; border-bottom: 1px solid var(--ui-border); }
    body.all-mode .side-arrow, body.all-mode .pager { display: none; }

    /* Floating Side Navigation Arrows */
    .side-arrow {
      position: fixed; top: 50%; transform: translateY(-50%); z-index: 30;
      width: 44px; height: 44px; border-radius: 99px;
      background: var(--ui-surface); color: var(--ui-foreground);
      border: 1px solid var(--ui-input); box-shadow: var(--shadow-md);
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; transition: transform .14s, background .14s, opacity .14s, border-color .14s;
    }
    .side-arrow:hover:not(:disabled) { background: #fff; border-color: var(--accent); color: var(--accent); transform: translateY(-50%) scale(1.06); }
    .side-arrow:disabled { opacity: 0.25; cursor: default; pointer-events: none; }
    .side-arrow.prev { left: max(16px, calc(50vw - 535px)); }
    .side-arrow.next { right: max(16px, calc(50vw - 535px)); }
    @media (max-width: 1080px) { .side-arrow { display: none; } }

    .serif-cover { font-family: var(--serif); font-size: 32px; font-weight: 700; line-height: 1.18; margin: 0 0 10px; letter-spacing: -0.02em; }
    .serif-h1 { font-family: var(--serif); font-size: 24px; font-weight: 700; margin: 0; }
    .serif-h2 { font-family: var(--serif); font-size: 19px; font-weight: 700; margin: 0; letter-spacing: -0.01em; }
    .lead { margin: 0 0 12px; color: #3e3830; font-size: 15.5px; max-width: 66ch; }
    .lead-strong { margin: 0 0 10px; font-size: 15.5px; font-weight: 500; }
    .lead-anchor { color: var(--ui-foreground); font-weight: 600; }
    .git-line { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 12.5px; }
    .meta-chip { display: inline-flex; align-items: center; gap: 4px; }
    .sep { color: #c6baa6; }
    .mono { font-family: var(--mono); }
    .mono-hint { font-family: var(--mono); font-size: 11.5px; }
    .stone { color: var(--ui-muted-foreground); }
    .small { font-size: 12.5px; }
    .strong { font-weight: 600; }
    .accent { color: var(--accent); }
    .tone-ok { color: var(--ok); }
    .tone-warn { color: var(--warn); }
    .tone-danger { color: var(--danger); }
    .tone-accent { color: var(--accent); }
    .bg-ok { background: var(--ok); }
    .bg-warn { background: var(--warn); }
    .bg-danger { background: var(--danger); }
    .bg-accent { background: var(--accent); }
    .link { color: var(--accent); text-decoration: underline; text-underline-offset: 3px; }

    .surface-card {
      background: var(--ui-surface);
      border: 1px solid var(--ui-border);
      border-radius: 8px;
      padding: 16px 18px;
      box-shadow: var(--shadow-sm);
    }
    .badge {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 2px 8px; border-radius: 99px; font-size: 11.5px; font-weight: 600;
    }
    .badge-ok { background: var(--ok-tint); color: var(--ok); }
    .badge-warn { background: var(--warn-tint); color: var(--warn); }
    .badge-danger { background: var(--danger-tint); color: var(--danger); }
    .badge-accent { background: var(--accent-tint); color: var(--accent); }

    .block { display: flex; flex-direction: column; gap: 11px; }
    .sec-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
    .dash-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 9px; max-width: 68ch; }
    .dash-list li { display: flex; align-items: flex-start; gap: 9px; }
    .dash-ic { color: var(--accent); margin-top: 3px; flex: none; }

    .kpi-card {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 16px; align-items: start;
      background: var(--ui-surface); border: 1px solid var(--ui-border); border-radius: 8px;
      padding: 16px 18px; box-shadow: var(--shadow-sm);
    }
    .kpi-num { font-family: var(--serif); font-size: 27px; font-weight: 700; line-height: 1.1; }
    .kpi-label { font-size: 12.5px; font-weight: 600; margin-top: 3px; }
    .kpi-hint { font-size: 11.5px; color: var(--ui-muted-foreground); }

    .hairline-list { border-top: 1px solid var(--ui-border); }
    .row-item, .step-row, .file-line { display: flex; gap: 12px; align-items: flex-start; padding: 11px 0; border-bottom: 1px solid var(--ui-border); }
    .row-item:last-child, .step-row:last-child, .file-line:last-child { border-bottom: 0; padding-bottom: 2px; }
    .row-mark { margin-top: 2px; flex: none; }
    .step-row { flex-direction: column; gap: 4px; }
    .file-line { flex-wrap: wrap; }
    .full { width: 100%; }
    .row-title { font-weight: 500; }
    .row-sub { font-size: 12.5px; color: var(--ui-muted-foreground); margin-top: 2px; }

    .callout, .trust-cue {
      position: relative; padding: 13px 16px 13px 20px; border-radius: 8px; border: 1px solid var(--ui-border); background: var(--warn-tint);
    }
    .callout::before, .trust-cue::before {
      content: ""; position: absolute; left: 8px; top: 10px; bottom: 10px; width: 3px; border-radius: 2px; background: var(--warn);
    }
    .callout-ok { background: var(--ok-tint); }
    .callout-ok::before { background: var(--ok); }
    .callout-danger { background: var(--danger-tint); color: var(--danger); display: flex; gap: 8px; align-items: flex-start; }
    .callout-danger::before { background: var(--danger); }
    .callout-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; gap: 10px; }
    .callout p { margin: 4px 0 0; }
    .trust-row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }

    /* Segmented Control & Curtain Compare */
    .seg-row { display: inline-flex; gap: 2px; padding: 3px; border-radius: 7px; background: var(--ui-muted); border: 1px solid var(--ui-border); }
    .seg-btn {
      display: inline-flex; align-items: center; gap: 5px; font: inherit; font-size: 12px; font-weight: 500;
      padding: 4px 10px; border-radius: 5px; border: 0; background: transparent; color: var(--ui-muted-foreground); cursor: pointer;
    }
    .seg-btn.active { background: var(--ui-surface); color: var(--ui-foreground); box-shadow: var(--shadow-sm); }
    .curtain-stage {
      position: relative; aspect-ratio: 16 / 10; background: var(--ui-surface);
      border: 1px solid var(--ui-input); border-radius: 8px; overflow: hidden; user-select: none; box-shadow: var(--shadow-sm);
    }
    .curtain-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; display: block; pointer-events: none; }
    .curtain-before-wrap { position: absolute; inset: 0; clip-path: inset(0 calc(100% - var(--split)) 0 0); pointer-events: none; }
    .curtain-line {
      position: absolute; top: 0; bottom: 0; left: var(--split); width: 2px; background: var(--accent);
      transform: translateX(-1px); pointer-events: none; z-index: 4;
    }
    .curtain-knob {
      position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
      width: 34px; height: 34px; border-radius: 99px; background: var(--ui-surface);
      border: 2px solid var(--accent); color: var(--accent); display: flex; align-items: center; justify-content: center;
      box-shadow: var(--shadow-md);
    }
    .curtain-range {
      position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: ew-resize; z-index: 6;
    }
    .curtain-badge {
      position: absolute; top: 12px; z-index: 5; padding: 3px 9px; border-radius: 99px;
      font-size: 11.5px; font-weight: 600; background: rgba(27,24,20,0.74); color: #faf7f2; pointer-events: none;
    }
    .curtain-badge.left { left: 12px; }
    .curtain-badge.right { right: 12px; background: rgba(36,92,66,0.88); }
    .curtain-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 8px; }

    .img-frame {
      position: relative; border: 1px solid var(--ui-input); border-radius: 7px;
      background: var(--ui-surface); overflow: hidden; box-shadow: var(--shadow-sm);
    }
    .img-frame.ok { border-color: var(--ok); }
    .img-frame.accent-frame { border-color: var(--accent); }
    .img-frame img { width: 100%; display: block; }
    .img-frame img.is-tall, .scrub-img.is-tall, .annot-stage img.is-tall {
      aspect-ratio: 4 / 3; object-fit: cover; object-position: top center;
    }
    .tall-pill {
      position: absolute; left: 8px; bottom: 8px; display: inline-flex; align-items: center; gap: 4px;
      padding: 2px 7px; border-radius: 5px; font-family: var(--mono); font-size: 10.5px; font-weight: 600;
      background: rgba(243, 228, 220, 0.95); color: var(--accent); border: 1px solid rgba(184, 80, 44, 0.35);
      pointer-events: none;
    }
    .zoom-pill {
      position: absolute; right: 10px; bottom: 10px; display: inline-flex; align-items: center; gap: 4px;
      padding: 4px 8px; border-radius: 6px; font-size: 11.5px; font-weight: 500;
      background: rgba(27,24,20,0.78); color: #faf7f2; opacity: 0; transition: opacity .15s; pointer-events: none;
    }
    .img-frame:hover .zoom-pill, .scrub-stage:hover .zoom-pill { opacity: 1; }

    .scrub-stage {
      position: relative; aspect-ratio: 16 / 10; background: var(--ui-surface);
      border: 1px solid var(--ui-input); border-radius: 8px;
      display: flex; align-items: center; justify-content: center; cursor: ew-resize; overflow: hidden; box-shadow: var(--shadow-sm);
    }
    .scrub-img { width: 100%; height: 100%; object-fit: contain; display: block; user-select: none; }
    .scrub-caption { display: flex; align-items: baseline; gap: 10px; font-size: 13.5px; }
    .scrub-tag { font-size: 12px; font-weight: 600; color: var(--accent); }
    .scrub-track { display: flex; gap: 2px; align-items: center; height: 12px; cursor: ew-resize; }
    .scrub-seg { flex: 1; height: 2px; background: var(--ui-border); }
    .scrub-seg.active { height: 5px; background: var(--accent); }
    .filmstrip { display: flex; gap: 5px; overflow-x: auto; padding-bottom: 4px; }
    .film-thumb { width: 48px; height: 30px; object-fit: cover; border-radius: 4px; border: 1px solid var(--ui-border); cursor: pointer; flex: none; opacity: 0.72; }
    .film-thumb.active { border-color: var(--accent); opacity: 1; }

    .ba-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    @media (max-width: 700px) { .ba-grid { grid-template-columns: 1fr; } }
    .ba-col, .gal-col { margin: 0; cursor: zoom-in; }
    .ba-label { font-size: 12px; font-weight: 600; margin-bottom: 6px; }
    .ba-col figcaption, .gal-col figcaption { font-size: 12.5px; color: var(--ui-muted-foreground); margin-top: 7px; }
    .gal-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px; }
    .step-img { width: 100%; border-radius: 6px; border: 1px solid var(--ui-input); margin-top: 6px; cursor: zoom-in; }

    /* Annotated Shot */
    .annot-stage { position: relative; border: 1px solid var(--ui-input); border-radius: 8px; overflow: hidden; background: var(--ui-surface); }
    .annot-stage img { width: 100%; display: block; cursor: zoom-in; }
    .annot-pin {
      position: absolute; transform: translate(-50%, -50%); width: 26px; height: 26px; border-radius: 99px;
      background: var(--accent); color: #faf7f2; border: 2px solid #faf7f2; font: inherit; font-size: 12px; font-weight: 700;
      cursor: pointer; box-shadow: var(--shadow-md); transition: transform .14s;
    }
    .annot-pin:hover, .annot-pin.active { transform: translate(-50%, -50%) scale(1.18); background: var(--ui-foreground); }
    .annot-legend { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
    .annot-card { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border-radius: 7px; background: var(--ui-surface); border: 1px solid var(--ui-border); transition: border-color .14s; }
    .annot-card.active { border-color: var(--accent); background: var(--accent-tint); }
    .annot-num { width: 22px; height: 22px; border-radius: 99px; flex: none; background: var(--accent); color: #faf7f2; font-size: 11.5px; font-weight: 700; display: flex; align-items: center; justify-content: center; }

    /* New Rich Blocks */
    .tbl-wrap { overflow-x: auto; }
    .cmp-table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
    .cmp-table th, .cmp-table td { text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--ui-border); vertical-align: middle; }
    .cmp-table th { font-size: 12px; font-weight: 600; color: var(--ui-muted-foreground); border-bottom-width: 1.5px; }
    .cmp-table .col-compact { width: 150px; white-space: nowrap; }
    .cmp-table .rec-col { background: var(--accent-tint); }
    .cmp-table .rec-head { color: var(--accent); }
    .cmp-table .rec-chk { display: inline-flex; vertical-align: -2px; color: var(--accent); }
    .cmp-table tbody tr:last-child td { border-bottom: 0; }

    .flow-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 6px 0; }
    .flow-node {
      flex: 1 1 130px; min-width: 130px; padding: 12px 13px; border-radius: 7px;
      background: var(--ui-background); border: 1px solid var(--ui-border); display: flex; flex-direction: column; gap: 4px;
    }
    .flow-node.tone-border-ok { border-color: var(--ok); }
    .flow-node.tone-border-warn { border-color: var(--warn); }
    .flow-node.tone-border-accent { border-color: var(--accent); }
    .flow-ic { margin-bottom: 2px; }
    .flow-sub { font-size: 11.5px; color: var(--ui-muted-foreground); line-height: 1.4; }
    .flow-arrow { color: var(--ui-input); flex: none; }

    .delta-list { display: flex; flex-direction: column; gap: 14px; }
    .delta-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
    .delta-nums { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; }
    .meter-track { height: 7px; border-radius: 99px; background: var(--ui-muted); overflow: hidden; margin-top: 6px; }
    .meter-fill { height: 100%; border-radius: 99px; background: var(--accent); }
    .meter-fill.tone-ok { background: var(--ok); }
    .meter-fill.tone-warn { background: var(--warn); }
    .meter-fill.tone-danger { background: var(--danger); }

    .env-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 10px; }
    .env-card { padding: 11px 13px; border-radius: 7px; background: var(--ui-background); border: 1px solid var(--ui-border); display: flex; flex-direction: column; gap: 4px; }
    .env-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }

    .ms-bar { display: flex; gap: 4px; height: 7px; }
    .ms-seg { flex: 1; border-radius: 3px; background: var(--ui-muted); }
    .ms-seg.ms-done { background: var(--ok); }
    .ms-seg.ms-active { background: var(--accent); }
    .ms-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-top: 4px; }
    .ms-item { padding: 8px 10px; border-radius: 6px; background: var(--ui-background); border: 1px solid var(--ui-border); }

    .impact-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 12px; }
    .impact-grid.cols-2x2 { grid-template-columns: repeat(2, 1fr); }
    @media (max-width: 560px) { .impact-grid.cols-2x2 { grid-template-columns: 1fr; } }
    .impact-card { gap: 4px; }

    .bento-grid { display: grid; gap: 12px; }
    .bento-grid.cols-2 { grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
    .bento-grid.cols-2x2 { grid-template-columns: repeat(2, 1fr); }
    @media (max-width: 600px) { .bento-grid.cols-2x2 { grid-template-columns: 1fr; } }
    .bento-grid.cols-3 { grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
    .bento-item { display: flex; flex-direction: column; gap: 5px; }
    .bento-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }

    .link-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; }
    .link-card { display: flex; align-items: center; gap: 12px; text-decoration: none; color: inherit; transition: border-color .14s, transform .14s; }
    .link-card:hover { border-color: var(--accent); transform: translateY(-1px); }
    .link-card-ic { width: 34px; height: 34px; border-radius: 7px; background: var(--accent-tint); display: flex; align-items: center; justify-content: center; flex: none; }

    .quote-card { position: relative; display: flex; flex-direction: row; gap: 14px; align-items: flex-start; padding: 15px 18px 15px 20px; border-radius: 8px; background: var(--ui-surface); border: 1px solid var(--ui-border); }
    .quote-card::before { content: ""; position: absolute; left: 8px; top: 10px; bottom: 10px; width: 3px; border-radius: 2px; background: var(--accent); }
    .quote-card.quote-ok::before { background: var(--ok); }
    .quote-card.quote-warn::before { background: var(--warn); }
    .quote-card.quote-danger { background: var(--danger-tint); }
    .quote-card.quote-danger::before { background: var(--danger); }
    .quote-ic { color: var(--accent); margin-top: 2px; flex: none; }
    .quote-card.quote-warn .quote-ic { color: var(--warn); }
    .quote-card.quote-ok .quote-ic { color: var(--ok); }
    .quote-card.quote-danger .quote-ic { color: var(--danger); }
    .serif-quote { margin: 0; font-family: var(--serif); font-size: 17px; line-height: 1.5; color: var(--ui-foreground); }
    .mono-quote { margin: 0; font-family: var(--mono); font-size: 13px; line-height: 1.55; color: var(--ui-foreground); word-break: break-word; }

    .tree-ul { list-style: none; margin: 0; padding-left: 18px; border-left: 1px solid var(--ui-border); }
    .tree-ul.root { padding-left: 0; border-left: 0; }
    .tree-row { display: flex; align-items: baseline; gap: 7px; padding: 4px 0; }
    .tree-note { margin-left: 6px; }

    /* Shared Zero-Boilerplate Helpers for custom_html */
    .custom-html-body .cx-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; }
    .custom-html-body .cx-grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
    .custom-html-body .cx-card { background: var(--ui-surface); border: 1px solid var(--ui-border); border-radius: 8px; padding: 14px 16px; box-shadow: var(--shadow-sm); }
    .custom-html-body .cx-row { display: flex; align-items: center; gap: 8px; }
    .custom-html-body .cx-pill { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 99px; font-size: 11.5px; font-weight: 600; background: var(--ui-muted); color: var(--ui-muted-foreground); }
    .custom-html-body .cx-pill-ok { background: var(--ok-tint); color: var(--ok); }
    .custom-html-body .cx-pill-warn { background: var(--warn-tint); color: var(--warn); }
    .custom-html-body .cx-pill-accent { background: var(--accent-tint); color: var(--accent); }
    .custom-html-body .cx-bar { height: 7px; border-radius: 99px; background: var(--ui-muted); overflow: hidden; margin-top: 6px; }
    .custom-html-body .cx-bar > span { display: block; height: 100%; border-radius: 99px; background: var(--accent); }
    .custom-html-body .serif { font-family: var(--serif); }

    .details-stack { display: flex; flex-direction: column; gap: 2px; }
    .ui-details > summary { list-style: none; }
    .ui-details > summary::-webkit-details-marker { display: none; }
    .ui-acc-btn {
      width: 100%; display: flex; align-items: center; gap: 10px; padding: 10px 4px;
      background: transparent; border: 0; border-bottom: 1px solid var(--ui-border);
      cursor: pointer; font: inherit; color: inherit; text-align: left;
    }
    .ui-details[open] > .ui-acc-btn { border-bottom-color: var(--ui-border); }
    .ui-details:not([open]) > .ui-acc-btn::after { content: "Göster"; font-size: 11.5px; color: var(--ui-muted-foreground); margin-left: auto; }
    .ui-details[open] > .ui-acc-btn::after { content: "Gizle"; font-size: 11.5px; color: var(--ui-muted-foreground); margin-left: auto; }
    .ui-acc-panel { padding: 10px 4px; }
    .qa-ans { font-size: 13.5px; color: #3e3830; line-height: 1.6; }

    .diff-wrap { position: relative; }
    .diff-copy { position: absolute; top: 8px; right: 8px; background: var(--ui-surface); border: 1px solid var(--ui-border); border-radius: 5px; }
    .code-strip {
      margin: 6px 0 0; padding: 11px 13px; background: var(--ui-background); border: 1px solid var(--ui-border); border-radius: 6px;
      font-family: var(--mono); font-size: 12px; overflow-x: auto; line-height: 1.55;
    }
    .diff-code span { display: block; padding: 0 4px; }
    .diff-add { background: rgba(36, 92, 66, 0.12); color: #194731; }
    .diff-del { background: rgba(163, 42, 42, 0.11); color: #7e1e1e; }
    .diff-hunk { color: var(--accent); font-weight: 600; margin-top: 4px; }

    .wf-row { display: grid; grid-template-columns: 150px 1fr 76px; gap: 10px; align-items: center; padding: 5px 0; }
    .wf-track { height: 7px; border-radius: 99px; background: var(--ui-muted); overflow: hidden; }
    .wf-bar { height: 100%; border-radius: 99px; }

    .dec-stack { display: flex; flex-direction: column; gap: 12px; }
    .dec-opt { border-left: 3px solid var(--ui-input); }
    .dec-opt.rec { border-left-color: var(--accent); }
    .dec-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .dec-impact { margin: 6px 0; color: #3e3830; }
    .mini-list { margin: 4px 0 0; padding-left: 16px; font-size: 13px; }

    .pick-card { padding: 0; overflow: hidden; }
    .pick-row {
      display: flex; gap: 11px; align-items: center; padding: 12px 14px 12px 8px;
      border-bottom: 1px solid var(--ui-border); cursor: pointer;
      transition: background .16s ease;
    }
    .pick-row:last-child { border-bottom: 0; }
    .pick-rail { width: 3px; height: 18px; border-radius: 2px; background: var(--accent); opacity: 0; transition: opacity .16s ease; flex: none; }
    .pick-row:hover { background: var(--ui-muted); }
    .pick-row:hover .pick-rail, .pick-row.is-preview .pick-rail { opacity: 1; }
    .pick-row.checked { background: var(--accent-tint); }
    .pick-row.checked .pick-rail { background: var(--ui-foreground); opacity: 1; }
    .pick-chk { width: 16px; height: 16px; accent-color: var(--ui-foreground); flex: none; cursor: pointer; }
    .pick-title { font-weight: 500; font-size: 14px; }
    .pick-inspector { position: relative; padding-left: 20px; min-height: 78px; display: flex; flex-direction: column; gap: 5px; }
    .pick-inspector::before { content: ""; position: absolute; left: 8px; top: 10px; bottom: 10px; width: 3px; border-radius: 2px; background: var(--accent); }
    .pick-insp-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .insp-detail { font-size: 13px; color: #3e3830; padding-left: 20px; transition: opacity .16s ease; }
    .insp-detail.swap { animation: inspFade .18s cubic-bezier(.22,1,.36,1); }
    @keyframes inspFade { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: translateY(0); } }
    .picker-empty-bar {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 11px 14px;
    }
    .rec-pick-btn {
      font: inherit; font-size: 12px; font-weight: 600; cursor: pointer;
      padding: 5px 11px; border-radius: 6px; border: 1px solid var(--accent);
      background: var(--accent-tint); color: var(--accent);
    }
    .rec-pick-btn:hover { background: var(--ui-muted); }
    .picker-out { margin-top: 6px; display: flex; flex-direction: column; gap: 8px; }
    .picker-out[hidden], .picker-empty-bar[hidden] { display: none; }
    .picker-text {
      width: 100%; min-height: 76px; padding: 10px 12px; font: inherit; font-size: 13px; border-radius: 6px;
      background: var(--ui-background); color: var(--ui-foreground); border: 1px solid var(--ui-input);
    }
    .picker-btns { display: flex; gap: 10px; align-items: center; }
    .ink-btn {
      font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer;
      background: var(--ui-foreground); color: var(--ui-background); border: 0; padding: 7px 14px; border-radius: 6px;
    }
    .text-btn {
      font: inherit; font-size: 12.5px; cursor: pointer; background: transparent;
      color: var(--ui-muted-foreground); border: 0; padding: 5px 9px; border-radius: 6px;
    }
    .text-btn:hover { color: var(--ui-foreground); background: var(--ui-muted); }

    .pager {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 25;
      background: rgba(244, 239, 230, 0.95); backdrop-filter: blur(12px);
      border-top: 1px solid var(--ui-border);
    }
    .pager-in { max-width: 960px; margin: 0 auto; padding: 10px 28px; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 12px; }
    #prev-btn { justify-self: start; }
    #next-btn { justify-self: end; }
    .pager-dots { display: flex; flex-wrap: wrap; justify-content: center; gap: 14px; font-size: 12.5px; }
    .pager-dot { cursor: pointer; color: #998f80; transition: color .14s; }
    .pager-dot:hover { color: var(--ui-foreground); }
    .pager-dot.active { color: var(--ui-foreground); font-weight: 600; }
    .kbd { font-family: var(--mono); font-size: 10.5px; padding: 1px 5px; border-radius: 4px; border: 1px solid var(--ui-input); background: var(--ui-surface); color: var(--ui-muted-foreground); }

    #lb {
      position: fixed; inset: 0; z-index: 60; background: rgba(22, 20, 17, 0.96);
      display: none; flex-direction: column; align-items: center; justify-content: center; padding: 24px; color: #f4efe6;
    }
    #lb.open { display: flex; }
    #lb.tall-mode { justify-content: flex-start; overflow-y: auto; }
    #lb img { max-width: 92vw; max-height: 82vh; object-fit: contain; border-radius: 4px; }
    #lb.tall-mode img { max-height: none; width: min(920px, 92vw); height: auto; }
    #lb-bar { margin-top: 12px; display: flex; align-items: center; gap: 16px; font-size: 13px; flex: none; }
    #toast {
      position: fixed; bottom: 62px; right: 24px; z-index: 70; background: var(--ui-foreground); color: var(--ui-background);
      font-size: 12.5px; padding: 8px 14px; border-radius: 7px; opacity: 0; pointer-events: none; transition: opacity .15s; box-shadow: var(--shadow-md);
    }
    #toast.show { opacity: 1; }
  </style>
</head>
<body>
  <div class="top-chrome">
    <div class="prog-bar" style="grid-template-columns: repeat(${Math.max(1, cards.length)}, 1fr)">
      ${cards.map((c, i) => `<div class="prog-seg${i === 0 ? " active" : ""}" data-jump="${i}" title="${esc(c.label)}"></div>`).join("")}
    </div>
    <div class="top-line">
      <span class="${st.cls} with-ic" title="${esc(st.label)}">${svgIcon(st.icon, 15)}</span>
      <span class="stone with-ic">${svgIcon("clock", 13)}${esc(relativeTimeTr(artifact.created_at))}</span>
      <span class="slide-pill" id="slide-pill"><strong id="slide-num">1</strong> / ${cards.length} · <span id="slide-lbl">${esc(cards[0]?.label || "Özet")}</span></span>
      <span class="grow"></span>
      ${cards.length > 1 ? `<div class="seg-row" role="tablist">
        <button type="button" class="seg-btn active" id="mode-cards-btn" title="Kart görünümü (V)">${svgIcon("columns", 13)}Kartlar</button>
        <button type="button" class="seg-btn" id="mode-full-btn" title="Tam sayfa görünümü (V)">${svgIcon("layers", 13)}Tam sayfa</button>
      </div>` : ""}
    </div>
  </div>

  ${cards.length > 1 ? `
  <button type="button" class="side-arrow prev" id="side-prev" title="Önceki kart (←)" aria-label="Önceki kart" disabled>${svgIcon("chevron-left", 22)}</button>
  <button type="button" class="side-arrow next" id="side-next" title="Sonraki kart (→)" aria-label="Sonraki kart">${svgIcon("chevron-right", 22)}</button>
  ` : ""}

  <main class="shell" id="deck-shell">${renderedCards}</main>

  ${cards.length > 1 ? `
  <nav class="pager">
    <div class="pager-in">
      <button type="button" class="text-btn with-ic" id="prev-btn">${svgIcon("chevron-left", 15)}<span>Önceki</span> <span class="kbd">←</span></button>
      <div class="pager-dots">${cards.map((c, i) => `<span class="pager-dot${i === 0 ? " active" : ""}" data-jump="${i}">${esc(c.label)}</span>`).join("")}</div>
      <button type="button" class="text-btn accent strong with-ic" id="next-btn"><span>Sonraki</span> ${svgIcon("chevron-right", 15)} <span class="kbd">→</span></button>
    </div>
  </nav>
  ` : ""}

  <div id="lb">
    <img id="lb-img" src="" alt="" />
    <div id="lb-bar">
      <button type="button" class="text-btn with-ic" style="color:#d6cfc3" id="lb-prev">${svgIcon("chevron-left", 15)}Önceki</button>
      <span id="lb-cap"></span>
      <button type="button" class="text-btn with-ic" style="color:#d6cfc3" id="lb-next">Sonraki${svgIcon("chevron-right", 15)}</button>
      <button type="button" class="text-btn" style="color:#d6cfc3" id="lb-close">Kapat (Esc)</button>
    </div>
  </div>
  <div id="toast">Panoya kopyalandı</div>

  <script>
    const LUCIDE_MAP = ${JSON.stringify(LUCIDE)};
    const PRELOAD = ${JSON.stringify(ctx.preloadUrls)};
    const LB = ${JSON.stringify(ctx.lightboxImages)};
    const cards = [...document.querySelectorAll(".story-card")];
    const segs = [...document.querySelectorAll(".prog-seg")];
    const dots = [...document.querySelectorAll(".pager-dot")];
    const slideNum = document.getElementById("slide-num");
    const slideLbl = document.getElementById("slide-lbl");
    const sidePrev = document.getElementById("side-prev");
    const sideNext = document.getElementById("side-next");
    const prevBtn = document.getElementById("prev-btn");
    const nextBtn = document.getElementById("next-btn");
    let curCard = 0, lbIdx = -1;

    // Hydrate <i data-icon="..."> inside custom_html blocks automatically!
    document.querySelectorAll("[data-icon]").forEach((el) => {
      const name = el.getAttribute("data-icon");
      const body = LUCIDE_MAP[name] || LUCIDE_MAP["sparkles"];
      const sz = Number(el.getAttribute("data-size") || 15);
      el.innerHTML = '<svg class="ic" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
    });

    function toast(msg) {
      const t = document.getElementById("toast");
      t.textContent = msg; t.classList.add("show");
      clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 1800);
    }

    function showCard(i) {
      const next = Math.max(0, Math.min(cards.length - 1, i));
      const dir = next >= curCard ? "anim-next" : "anim-prev";
      curCard = next;
      cards.forEach((el, k) => {
        el.classList.remove("anim-next", "anim-prev");
        const on = k === curCard;
        el.classList.toggle("active", on);
        if (on) { void el.offsetWidth; el.classList.add(dir); }
      });
      segs.forEach((el, k) => { el.classList.toggle("active", k === curCard); el.classList.toggle("done", k < curCard); });
      dots.forEach((el, k) => el.classList.toggle("active", k === curCard));
      if (slideNum) slideNum.textContent = String(curCard + 1);
      if (slideLbl && cards[curCard]) slideLbl.textContent = cards[curCard].dataset.label || "";
      if (sidePrev) sidePrev.disabled = curCard <= 0;
      if (sideNext) sideNext.disabled = curCard >= cards.length - 1;
      if (prevBtn) prevBtn.style.visibility = curCard <= 0 ? "hidden" : "visible";
      if (nextBtn) nextBtn.style.visibility = curCard >= cards.length - 1 ? "hidden" : "visible";
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    const initSlide = Number(new URLSearchParams(location.search).get("slide") || (location.hash.match(/slide=(\d+)/)?.[1]) || 0);
    showCard(Number.isFinite(initSlide) ? initSlide : 0);

    document.querySelectorAll("[data-jump]").forEach((el) => el.addEventListener("click", () => showCard(Number(el.dataset.jump))));
    if (prevBtn) prevBtn.addEventListener("click", () => showCard(curCard - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => showCard(curCard + 1));
    if (sidePrev) sidePrev.addEventListener("click", () => showCard(curCard - 1));
    if (sideNext) sideNext.addEventListener("click", () => showCard(curCard + 1));

    const modeCardsBtn = document.getElementById("mode-cards-btn");
    const modeFullBtn = document.getElementById("mode-full-btn");
    function setAllMode(all) {
      document.body.classList.toggle("all-mode", all);
      if (modeCardsBtn) modeCardsBtn.classList.toggle("active", !all);
      if (modeFullBtn) modeFullBtn.classList.toggle("active", all);
    }
    if (modeCardsBtn) modeCardsBtn.addEventListener("click", () => setAllMode(false));
    if (modeFullBtn) modeFullBtn.addEventListener("click", () => setAllMode(true));

    // Touch swipe for mobile / narrow screens
    let touchX = null, touchY = null;
    document.getElementById("deck-shell").addEventListener("touchstart", (e) => {
      if (e.target.closest(".curtain-stage, .scrub-stage")) return;
      touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
    }, { passive: true });
    document.getElementById("deck-shell").addEventListener("touchend", (e) => {
      if (touchX === null || document.body.classList.contains("all-mode")) return;
      const dx = e.changedTouches[0].clientX - touchX;
      const dy = e.changedTouches[0].clientY - touchY;
      touchX = touchY = null;
      if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        showCard(curCard + (dx < 0 ? 1 : -1));
      }
    }, { passive: true });

    // Preload media
    let loaded = 0;
    PRELOAD.forEach((src) => {
      const im = new Image();
      im.onload = im.onerror = () => {
        if (++loaded === PRELOAD.length) document.querySelectorAll(".preload-status").forEach((s) => (s.textContent = "Hazır"));
      };
      im.src = src;
    });

    // Before/After Curtain + Mode Switcher
    document.querySelectorAll(".ba-block").forEach((blk) => {
      const btns = [...blk.querySelectorAll(".seg-btn")];
      const views = {
        curtain: blk.querySelector(".ba-curtain-view"),
        both: blk.querySelector(".ba-both-view"),
        before: blk.querySelector(".ba-before-view"),
        after: blk.querySelector(".ba-after-view")
      };
      btns.forEach((btn) => btn.addEventListener("click", () => {
        const m = btn.dataset.mode;
        btns.forEach((b) => b.classList.toggle("active", b === btn));
        Object.entries(views).forEach(([k, v]) => { if (v) v.hidden = k !== m; });
      }));
      const stage = blk.querySelector(".curtain-stage");
      const range = blk.querySelector(".curtain-range");
      if (stage && range) {
        const update = (v) => stage.style.setProperty("--split", v + "%");
        range.addEventListener("input", () => update(range.value));
      }
    });

    // Annotated Shot Pin Sync
    document.querySelectorAll(".annot-block").forEach((blk) => {
      const pins = [...blk.querySelectorAll(".annot-pin")];
      const cardsEl = [...blk.querySelectorAll(".annot-card")];
      const hi = (idx) => {
        pins.forEach((p, i) => p.classList.toggle("active", i === idx));
        cardsEl.forEach((c, i) => c.classList.toggle("active", i === idx));
      };
      pins.forEach((p, i) => { p.addEventListener("mouseenter", () => hi(i)); p.addEventListener("click", () => hi(i)); });
      cardsEl.forEach((c, i) => { c.addEventListener("mouseenter", () => hi(i)); });
    });

    // Hover Scrub
    document.querySelectorAll(".scrub-block").forEach((el) => {
      const frames = JSON.parse(el.dataset.frames || "[]");
      let cur = 0;
      const img = el.querySelector(".scrub-img");
      const cap = el.querySelector(".scrub-cap");
      const tag = el.querySelector(".scrub-tag");
      const idxEl = el.querySelector(".scrub-idx");
      const sSegs = [...el.querySelectorAll(".scrub-seg")];
      const thumbs = [...el.querySelectorAll(".film-thumb")];
      function setFrame(n) {
        if (!frames.length) return;
        cur = Math.max(0, Math.min(frames.length - 1, n));
        const f = frames[cur];
        if (img.getAttribute("src") !== f.src) img.src = f.src;
        cap.textContent = f.caption || "";
        tag.textContent = f.tag || "";
        idxEl.textContent = String(cur + 1);
        sSegs.forEach((s, i) => s.classList.toggle("active", i === cur));
        thumbs.forEach((t, i) => t.classList.toggle("active", i === cur));
      }
      function scrub(ev) {
        const r = ev.currentTarget.getBoundingClientRect();
        const pct = Math.max(0, Math.min(0.9999, (ev.clientX - r.left) / Math.max(1, r.width)));
        setFrame(Math.floor(pct * frames.length));
      }
      el.querySelector(".scrub-stage").addEventListener("mousemove", scrub);
      el.querySelector(".scrub-track").addEventListener("mousemove", scrub);
      el.querySelector(".scrub-stage").addEventListener("click", () => openLb(frames[cur].lbIdx));
      el.querySelector(".scrub-zoom").addEventListener("click", () => openLb(frames[cur].lbIdx));
      thumbs.forEach((t) => {
        t.addEventListener("mouseenter", () => setFrame(Number(t.dataset.i)));
        t.addEventListener("click", () => setFrame(Number(t.dataset.i)));
      });
    });

    // Diff copy buttons
    document.querySelectorAll(".diff-copy").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigator.clipboard?.writeText(btn.dataset.copy || "");
        toast("Fark kopyalandı");
      });
    });

    // Auto-detect tall full-page screenshots (h/w > 2.2) and show crisp top hero crop + badge!
    function markTallImage(img) {
      if (!img || !img.naturalWidth || !img.naturalHeight) return;
      if (img.naturalHeight / img.naturalWidth > 2.2) {
        img.classList.add("is-tall");
        const host = img.closest(".img-frame, .scrub-stage, .annot-stage");
        if (host && !host.querySelector(".tall-pill")) {
          const pill = document.createElement("span");
          pill.className = "tall-pill";
          pill.textContent = "Tam boy " + img.naturalWidth + "×" + img.naturalHeight;
          host.appendChild(pill);
        }
      }
    }
    document.querySelectorAll(".img-frame img, .scrub-img, .annot-stage img").forEach((img) => {
      if (img.complete) markTallImage(img);
      else img.addEventListener("load", () => markTallImage(img));
    });

    // Lightbox (auto-switches to vertical scroll mode for tall full-page screenshots!)
    const lb = document.getElementById("lb");
    const lbImg = document.getElementById("lb-img");
    const lbCap = document.getElementById("lb-cap");
    function updateLbTallMode() {
      const tall = lbImg.naturalWidth > 0 && (lbImg.naturalHeight / lbImg.naturalWidth) > 2.2;
      lb.classList.toggle("tall-mode", tall);
      if (tall) lb.scrollTop = 0;
    }
    lbImg.addEventListener("load", updateLbTallMode);
    function openLb(i) {
      if (!LB.length || i < 0 || i >= LB.length) return;
      lbIdx = i; lb.classList.remove("tall-mode"); lbImg.src = LB[lbIdx].src;
      lbCap.textContent = (lbIdx + 1) + " / " + LB.length + "  " + (LB[lbIdx].caption || "");
      lb.classList.add("open");
      if (lbImg.complete) updateLbTallMode();
    }
    function closeLb() { lb.classList.remove("open", "tall-mode"); lbIdx = -1; }
    document.querySelectorAll("[data-lb]").forEach((el) => el.addEventListener("click", () => openLb(Number(el.dataset.lb))));
    document.getElementById("lb-prev").addEventListener("click", () => openLb((lbIdx - 1 + LB.length) % LB.length));
    document.getElementById("lb-next").addEventListener("click", () => openLb((lbIdx + 1) % LB.length));
    document.getElementById("lb-close").addEventListener("click", closeLb);
    lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });

    // Next Actions Picker (zero layout shift + smooth Inspector preview + calm 0-select bar!)
    document.querySelectorAll(".picker-block").forEach((box) => {
      const rows = [...box.querySelectorAll(".pick-row")];
      const out = box.querySelector(".picker-text");
      const outWrap = box.querySelector(".picker-out");
      const emptyBar = box.querySelector(".picker-empty-bar");
      const recBtn = box.querySelector(".rec-pick-btn");
      const cnt = box.querySelector(".pick-count");
      const inspTitle = box.querySelector(".insp-title");
      const inspDetail = box.querySelector(".insp-detail");
      const inspHint = box.querySelector(".insp-hint");
      function previewRow(r) {
        if (!r || !inspTitle || !inspDetail) return;
        rows.forEach((x) => x.classList.toggle("is-preview", x === r));
        inspTitle.textContent = r.dataset.title || "";
        inspDetail.textContent = r.dataset.detail || "";
        inspDetail.classList.remove("swap");
        void inspDetail.offsetWidth;
        inspDetail.classList.add("swap");
        if (inspHint) inspHint.textContent = r.querySelector(".pick-chk")?.checked ? "Seçili · Kopyalamaya hazır" : "Tıkla: seç";
      }
      function rebuild() {
        const picked = [];
        rows.forEach((r) => {
          const chk = r.querySelector(".pick-chk");
          r.classList.toggle("checked", chk.checked);
          if (chk.checked) picked.push(r.dataset.prompt);
        });
        cnt.textContent = String(picked.length);
        out.value = picked.length ? picked.map((p, i) => (i + 1) + ". " + p).join("\\n") : "";
        if (emptyBar) emptyBar.hidden = picked.length > 0;
        if (outWrap) outWrap.hidden = picked.length === 0;
      }
      rows.forEach((r) => {
        r.addEventListener("mouseenter", () => previewRow(r));
        r.querySelector(".pick-chk").addEventListener("change", () => { rebuild(); previewRow(r); });
      });
      if (recBtn) {
        recBtn.addEventListener("click", () => {
          const recs = rows.filter((r) => r.dataset.rec === "1");
          const targets = recs.length ? recs : rows.slice(0, 1);
          targets.forEach((r) => { r.querySelector(".pick-chk").checked = true; });
          rebuild();
          if (targets[0]) previewRow(targets[0]);
        });
      }
      box.querySelector(".picker-copy").addEventListener("click", () => {
        if (!out.value) return;
        navigator.clipboard?.writeText(out.value);
        toast("Talimat panoya kopyalandı");
      });
      box.querySelector(".picker-clear").addEventListener("click", () => {
        rows.forEach((r) => (r.querySelector(".pick-chk").checked = false));
        rebuild();
      });
    });

    // Keyboard navigation
    document.addEventListener("keydown", (e) => {
      if (e.target && ["INPUT", "TEXTAREA"].includes(e.target.tagName) && e.target.type !== "range") return;
      if (lb.classList.contains("open")) {
        if (e.key === "Escape") closeLb();
        else if (e.key === "ArrowRight") openLb((lbIdx + 1) % LB.length);
        else if (e.key === "ArrowLeft") openLb((lbIdx - 1 + LB.length) % LB.length);
        return;
      }
      if (e.key === "ArrowRight") showCard(curCard + 1);
      else if (e.key === "ArrowLeft") showCard(curCard - 1);
      else if (e.key >= "1" && e.key <= "9" && Number(e.key) <= cards.length) showCard(Number(e.key) - 1);
      else if (e.key === "v" || e.key === "V") setAllMode(!document.body.classList.contains("all-mode"));
    });
  </script>
</body>
</html>`;
}
