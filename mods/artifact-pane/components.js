// Editorial Sepia Native GPUI Component Library (28 Catalog Components).
// Craft standards:
// - Real Charter editorial serif headlines + calm SF Pro body + SF Mono technical metadata
// - Warm cotton sepia paper (#F4EFE6), deep espresso ink (#1C1915), single burnt terracotta accent (#B8502C)
// - Every Story slide fits cleanly on ONE screen with framed museum-mat imagery and zero clutter

import { div, image, svg } from "gpui-kit";
import { v_flex, h_flex, Input } from "gpui-base";
import { exec, notify } from "herdr";
import { composeSelectedActionsPrompt } from "./chat.js";
import { tr } from "./i18n.js";

export function isSafeHttpUrl(raw) {
  const s = String(raw || "").trim();
  if (!s || /[\x00-\x1f]/.test(s)) return false;
  return /^https?:\/\/[^\s]+$/i.test(s);
}

export function safeOpenExternal(raw) {
  const s = String(raw || "").trim();
  if (!isSafeHttpUrl(s)) {
    notify({ title: "Bağlantı engellendi", body: "Yalnızca http:// veya https:// bağlantıları açılabilir.", level: "warning" });
    return false;
  }
  exec("open", [s]).catch(() => {});
  return true;
}

function safeOpenLocalMedia(absPath, baseDir) {
  const p = String(absPath || "").trim();
  if (!p || /[\x00-\x1f]/.test(p) || p.includes("..")) return false;
  if (baseDir && !p.startsWith(baseDir + "/")) return false;
  exec("open", [p]).catch(() => {});
  return true;
}

const VALID_ICONS = new Set([
  "check", "circle-check", "alert-triangle", "x-circle", "git-branch", "git-commit",
  "external-link", "clock", "layers", "globe", "share-2", "copy", "send", "sparkles",
  "chevron-left", "chevron-right", "maximize-2", "columns", "shield-check", "terminal",
  "file-code", "arrow-right", "sliders", "help-circle", "folder", "server", "zap",
  "bar-chart", "table", "quote", "map-pin", "list-checks", "message-circle", "eye",
  "sun", "moon"
]);

export function ic(name, size = 14, color = null) {
  const safe = VALID_ICONS.has(name) ? name : "sparkles";
  const el = svg(`mods/artifact-pane/icons/${safe}.svg`).size(size).flex_none();
  return color ? el.text_color(color) : el;
}

export const SERIF = "Charter";
export const SANS = ".SystemUIFont";
export const MONO = "SF Mono";

export const PAPER = {
  bg: "#F4EFE6",
  surface: "#ECE5D8",
  surfaceHigh: "#FAF7F2",
  mat: "#FDFBF7",
  hover: "#E6DEC9",
  rule: "#DDD4C4",
  ruleStrong: "#C8BCA8",
  ink: "#1B1814",
  inkSoft: "#3E3830",
  stone: "#72685B",
  faint: "#998F80",
  accent: "#B8502C",
  accentTint: "#F3E4DC",
  ok: "#245C42",
  okTint: "#E6EFEA",
  warn: "#9A5B13",
  warnTint: "#F4EAD9",
  danger: "#A32A2A",
  dangerTint: "#F5E4E4"
};

function normStatus(v) {
  const s = String(v ?? "PASS").trim().toLowerCase();
  if (["pass", "ok", "geçti", "gecti", "hazır", "hazir", "tamam", "✓"].includes(s)) return "PASS";
  if (["fail", "error", "hata", "kaldı", "kaldi", "✕"].includes(s)) return "FAIL";
  if (["partial", "warn", "warning", "kısmi", "kismi", "uyarı", "uyari", "geride", "eski"].includes(s)) return "WARN";
  return "SKIP";
}

export function semanticInk(tone) {
  const t = String(tone || "").trim().toLowerCase();
  if (["ok", "pass", "tamamlandı", "tamamlandi", "kapandı", "kapandi", "düşük", "dusuk", "geçti", "gecti", "hazır"].includes(t)) return PAPER.ok;
  if (["danger", "fail", "dış engel", "dis engel", "kritik", "hata", "error"].includes(t)) return PAPER.danger;
  if (["warn", "warning", "partial", "karar hazır", "karar hazir", "yüksek", "yuksek", "açık", "acik", "orta", "geride"].includes(t)) return PAPER.warn;
  if (t === "accent") return PAPER.accent;
  return PAPER.stone;
}

export function hairline() {
  return div().w_full().h(1).flex_none().bg(PAPER.rule);
}

// Clean inset vertical pill accent rail — avoids GPUI border_l_2() + rounded() corner crescent artifacts!
export function insetAccentCard(accentColor, bg, borderColor, contentNode, opts = {}) {
  const el = h_flex()
    .w_full()
    .rounded(opts.rounded ?? 8)
    .bg(bg)
    .border_1()
    .border_color(borderColor)
    .pl(opts.pl ?? 8)
    .pr(opts.pr ?? 12)
    .py(opts.py ?? 10)
    .gap(opts.gap ?? 10)
    .items_stretch()
    .child(div().w(3).rounded(2).flex_none().bg(accentColor))
    .child(contentNode);
  if (opts.minH) el.min_h(opts.minH);
  return el;
}

function capFirstTr(str) {
  const s = String(str || "");
  if (!s) return s;
  const firstWord = s.split(/\s+/)[0] || "";
  // Don't capitalize code identifiers, paths, flags, URLs, or version tokens (e.g. main.js, --flag, v11, cx.spawn)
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
  // Pure CLI invocation without Turkish sentence prose
  if (/^[a-z0-9_./-]+\s+--[a-z0-9-]+/i.test(s) && s.length < 110 && !/[çğıöşüÇĞİÖŞÜ]/.test(s)) return true;
  return false;
}

function mediaEntry(view, path) {
  if (!path) return null;
  if (typeof view.getMedia === "function") return view.getMedia(path);
  const rel = view.mediaMap?.get(path) || null;
  return rel ? { rel, thumbRel: null, fullAbs: null, w: 0, h: 0, tall: false } : null;
}

function tallBadge(m) {
  if (!m?.tall) return null;
  return h_flex()
    .flex_none()
    .px(6)
    .py(1)
    .rounded(5)
    .gap(4)
    .items_center()
    .bg(PAPER.accentTint)
    .child(ic("maximize-2", 10, PAPER.accent))
    .child(div().font_family(MONO).text_size(10.5).font_semibold().text_color(PAPER.accent).child(`Tam boy ${m.w}×${m.h}`));
}

function itemText(val) {
  if (val == null) return "";
  if (typeof val === "string" || typeof val === "number") return String(val);
  if (typeof val === "object") {
    const head = val.title || val.label || val.name || val.item || val.assumption || val.claim || "";
    const tail = val.detail || val.reason || val.body || val.description || val.why || val.evidence || val.text || "";
    if (head && tail && head !== tail) return `${head}: ${tail}`;
    return String(head || tail || "");
  }
  return String(val);
}

function mediaPlaceholder(view, pathHint, s) {
  if (view.mediaLoading) {
    return h_flex()
      .gap(8)
      .items_center()
      .child(svg("mods/workspace-chrome/spinner.svg").size(13).flex_none().text_color(PAPER.accent).spin(850))
      .child(div().text_size(12).text_color(PAPER.stone).child(s.preloading));
  }
  const base = pathHint ? String(pathHint).split("/").pop() : "";
  return v_flex()
    .items_center()
    .gap(5)
    .px(16)
    .child(ic("alert-triangle", 16, PAPER.warn))
    .child(div().text_size(12.5).font_medium().text_color(PAPER.stone).child("Görsel dosyasına ulaşılamadı"))
    .when(Boolean(base), (e) => e.child(div().font_family(MONO).text_size(11).text_color(PAPER.faint).child(base)));
}

function stripHtmlPreview(html) {
  return String(html || "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 360);
}

// Balanced responsive multi-row card grid: eliminates 3+1 orphan wraps AND squeezes on narrow panes!
function cardGrid(nodes, preferredCols = null, gap = 10, paneWidth = 640) {
  const list = (nodes || []).filter(Boolean);
  const n = list.length;
  if (n === 0) return v_flex().w_full();
  let cols = preferredCols;
  if (!cols) {
    if (n <= 3) cols = n;
    else if (n === 4) cols = 2;
    else if (n === 5 || n === 6) cols = 3;
    else cols = 2;
  }
  const w = paneWidth || 640;
  if (w < 410) cols = 1;
  else if (w < 560) cols = Math.min(cols, 2);
  const rows = [];
  for (let i = 0; i < n; i += cols) {
    rows.push(
      h_flex()
        .w_full()
        .gap(gap)
        .items_stretch()
        .children(list.slice(i, i + cols))
    );
  }
  return v_flex().w_full().gap(gap).children(rows);
}

// Pure GPUI Sepia Markdown Renderer — guaranteed #1B1814 espresso ink on warm paper even when Herdr runs Dark Theme!
function renderMdInlineText(rawText, keyPrefix, idx, textSize = 13) {
  let text = String(rawText || "");
  const links = [];
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_m, label, url) => {
    links.push({ label: label.trim(), url: url.trim() });
    return label.trim();
  });
  const bareUrls = text.match(/https?:\/\/[^\s<>)\]]+/g) || [];
  for (const u of bareUrls) {
    const cleanU = u.replace(/[.,;:!?]+$/, "");
    if (!links.some((l) => l.url === cleanU)) {
      links.push({ label: cleanU.replace(/^https?:\/\//, "").slice(0, 42), url: cleanU });
    }
  }

  const stripInlineSyntax = (s) =>
    s
      .replace(/\*\*([^*]+?)\*\*/g, "$1")
      .replace(/__([^_]+?)__/g, "$1")
      .replace(/`([^`]+?)`/g, "$1")
      .replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,;:!?]|$)/g, "$1$2");

  const leadMatch = text.match(/^\*\*([^*]{2,64}?)\*\*\s*([:—–-])?\s*(.*)$/);
  let contentNode;
  if (leadMatch) {
    const head = stripInlineSyntax(leadMatch[1].trim());
    const tail = stripInlineSyntax((leadMatch[3] || "").trim());
    contentNode = v_flex()
      .flex_1()
      .min_w(0)
      .gap(2)
      .child(div().text_size(textSize).font_semibold().text_color(PAPER.ink).child(head))
      .when(Boolean(tail), (e) => e.child(div().text_size(textSize).line_height("19px").text_color(PAPER.inkSoft).child(tail)));
  } else {
    contentNode = div()
      .flex_1()
      .min_w(0)
      .text_size(textSize)
      .line_height("19px")
      .text_color(PAPER.ink)
      .child(stripInlineSyntax(text));
  }

  if (links.length === 0) return contentNode;
  return v_flex()
    .flex_1()
    .min_w(0)
    .gap(5)
    .child(contentNode)
    .child(
      h_flex()
        .w_full()
        .flex_wrap()
        .gap(6)
        .children(
          links.slice(0, 4).map((l, lIdx) =>
            h_flex()
              .id(`${keyPrefix}-lnk-${idx}-${lIdx}`)
              .px(7)
              .py(2)
              .gap(4)
              .rounded(5)
              .items_center()
              .bg(PAPER.accentTint)
              .cursor_pointer()
              .hover((st) => st.bg(PAPER.hover))
              .on_mouse_down("left", (_e, c2) => c2.stop_propagation())
              .on_click((_e, c2) => { c2.stop_propagation(); safeOpenExternal(l.url); })
              .child(div().text_size(11.5).font_medium().text_color(PAPER.accent).child(l.label))
              .child(ic("external-link", 11, PAPER.accent))
          )
        )
    );
}

export function renderSepiaMarkdown(markdown, keyPrefix = "md") {
  const src = String(markdown || "").replace(/\r\n/g, "\n").trim();
  if (!src) return div().text_size(13).text_color(PAPER.stone).child("(Yanıt boş)");

  const lines = src.split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed) { i++; continue; }

    const fenceMatch = trimmed.match(/^```([\w+-]*)/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || "";
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      const codeText = codeLines.join("\n");
      const bIdx = blocks.length;
      blocks.push(
        v_flex()
          .w_full()
          .rounded(6)
          .bg(PAPER.surface)
          .border_1()
          .border_color(PAPER.rule)
          .overflow_hidden()
          .child(
            h_flex()
              .w_full()
              .px(10)
              .py(4)
              .items_center()
              .justify_between()
              .border_b_1()
              .border_color(PAPER.rule)
              .child(div().font_family(MONO).text_size(10.5).text_color(PAPER.stone).child(lang || "kod"))
              .child(
                h_flex()
                  .id(`${keyPrefix}-cp-${bIdx}`)
                  .px(5)
                  .py(1)
                  .gap(4)
                  .rounded(4)
                  .items_center()
                  .cursor_pointer()
                  .hover((st) => st.bg(PAPER.hover))
                  .on_mouse_down("left", (_e, c2) => c2.stop_propagation())
                  .on_click((_e, c2) => {
                    c2.stop_propagation();
                    c2.write_to_clipboard(codeText);
                    notify({ title: "Kod kopyalandı", level: "success" });
                  })
                  .child(ic("copy", 11, PAPER.stone))
                  .child(div().text_size(10.5).text_color(PAPER.stone).child("Kopyala"))
              )
          )
          .child(
            div()
              .w_full()
              .px(10)
              .py(8)
              .font_family(MONO)
              .text_size(11.5)
              .line_height("17px")
              .text_color(PAPER.ink)
              .child(codeText)
          )
      );
      continue;
    }

    const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      const lvl = hMatch[1].length;
      blocks.push(
        div()
          .w_full()
          .pt(blocks.length > 0 ? 4 : 0)
          .font_family(lvl <= 2 ? SERIF : SANS)
          .text_size(lvl === 1 ? 16 : lvl === 2 ? 14.5 : 13.5)
          .font_bold()
          .text_color(PAPER.ink)
          .child(hMatch[2].replace(/\*\*/g, "").trim())
      );
      i++;
      continue;
    }

    if (/^[-*_]{3,}$/.test(trimmed)) {
      blocks.push(div().py(3).child(hairline()));
      i++;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const qLines = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push(
        insetAccentCard(
          PAPER.accent,
          PAPER.surface,
          PAPER.rule,
          div().flex_1().min_w(0).text_size(12.5).line_height("18px").text_color(PAPER.inkSoft).child(qLines.join("\n")),
          { rounded: 6, py: 7, pl: 7, pr: 10, gap: 9 }
        )
      );
      continue;
    }

    const numMatch = raw.match(/^\s*(\d+)[.)]\s+(.+)$/);
    if (numMatch) {
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*(\d+)[.)]\s+(.+)$/);
        if (!m) break;
        items.push({ num: m[1], text: m[2] });
        i++;
      }
      const bIdx = blocks.length;
      blocks.push(
        v_flex()
          .w_full()
          .gap(6)
          .children(
            items.map((it, lIdx) =>
              h_flex()
                .w_full()
                .gap(8)
                .items_start()
                .child(div().w(18).flex_none().pt(1).font_family(MONO).text_size(12).font_semibold().text_color(PAPER.accent).child(`${it.num}.`))
                .child(renderMdInlineText(it.text, `${keyPrefix}-ol-${bIdx}`, lIdx, 13))
            )
          )
      );
      continue;
    }

    const bulMatch = raw.match(/^\s*[-*•]\s+(.+)$/);
    if (bulMatch) {
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*[-*•]\s+(.+)$/);
        if (!m) break;
        items.push(m[1]);
        i++;
      }
      const bIdx = blocks.length;
      blocks.push(
        v_flex()
          .w_full()
          .gap(5)
          .children(
            items.map((txt, lIdx) =>
              h_flex()
                .w_full()
                .gap(8)
                .items_start()
                .child(div().mt(6).size(5).rounded(3).flex_none().bg(PAPER.accent))
                .child(renderMdInlineText(txt, `${keyPrefix}-ul-${bIdx}`, lIdx, 13))
            )
          )
      );
      continue;
    }

    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("```") &&
      !/^#{1,3}\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith(">") &&
      !/^\s*(\d+)[.)]\s+/.test(lines[i]) &&
      !/^\s*[-*•]\s+/.test(lines[i]) &&
      !/^[-*_]{3,}$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    const bIdx = blocks.length;
    blocks.push(renderMdInlineText(paraLines.join(" "), `${keyPrefix}-p`, bIdx, 13));
  }

  return v_flex().w_full().gap(8).children(blocks);
}

export function textAction(label, id, onClick, opts = {}) {
  const active = Boolean(opts.active);
  const primary = Boolean(opts.primary);
  const color = primary ? PAPER.bg : active ? PAPER.accent : (opts.color || PAPER.stone);
  const el = h_flex()
    .id(id)
    .flex_none()
    .gap(5)
    .items_center()
    .px(primary ? 11 : 8)
    .py(primary ? 4 : 3)
    .rounded(5)
    .cursor_pointer()
    .text_size(12)
    .font_medium()
    .text_color(color)
    .when(primary, (e) => e.bg(PAPER.ink).hover((s) => s.bg("#332E27")))
    .when(!primary && active, (e) => e.bg(PAPER.accentTint))
    .when(!primary && !active, (e) => e.hover((s) => s.bg(PAPER.surface).text_color(PAPER.ink)))
    .on_mouse_down("left", (_e, c2) => c2.stop_propagation())
    .on_click(onClick)
    .when(Boolean(opts.icon), (e) => e.child(ic(opts.icon, opts.iconSize || 13, color)))
    .when(Boolean(label), (e) => e.child(String(label)))
    .when(Boolean(opts.iconRight), (e) => e.child(ic(opts.iconRight, opts.iconSize || 13, color)));
  if (opts.tooltip) el.tooltip(opts.tooltip);
  return el;
}

function slideHeading(title, rightNode = null, iconName = null, iconTone = null) {
  return h_flex()
    .w_full()
    .flex_wrap()
    .items_center()
    .justify_between()
    .gap(10)
    .child(
      h_flex()
        .flex_1()
        .min_w(140)
        .gap(7)
        .items_center()
        .when(Boolean(iconName), (e) => e.child(ic(iconName, 17, iconTone ? semanticInk(iconTone) : PAPER.accent)))
        .child(div().flex_1().min_w(0).font_family(SERIF).text_size(20).font_bold().text_color(PAPER.ink).child(String(title)))
    )
    .when(Boolean(rightNode), (el) => el.child(rightNode));
}

function surfaceCard() {
  return v_flex()
    .w_full()
    .p(14)
    .rounded(8)
    .bg(PAPER.surfaceHigh)
    .border_1()
    .border_color(PAPER.rule)
    .gap(10);
}

function subHeading(title, rightText = null, rightTone = null) {
  return h_flex()
    .w_full()
    .items_baseline()
    .justify_between()
    .gap(12)
    .child(div().font_family(SERIF).text_size(17).font_bold().text_color(PAPER.ink).child(String(title)))
    .when(Boolean(rightText), (el) =>
      el.child(div().text_size(12).font_medium().text_color(rightTone ? semanticInk(rightTone) : PAPER.stone).child(String(rightText)))
    );
}

export function renderQuietGitLine(git, lang = "tr") {
  if (!git) return null;
  const s = tr(lang);
  const parts = [];
  if (git.branch) parts.push({ text: git.branch, mono: true, color: PAPER.inkSoft, icon: "git-branch" });
  if (git.commit) parts.push({ text: git.commit, mono: true, color: PAPER.stone, icon: "git-commit" });
  if (git.main_merged === true) parts.push({ text: s.onMain, color: PAPER.ok, bold: true, icon: "check" });
  else if (git.main_merged === false) parts.push({ text: s.notOnMain, color: PAPER.warn, bold: true, icon: "alert-triangle" });
  if (git.pushed === true) parts.push({ text: s.pushed, color: PAPER.stone });
  else if (git.pushed === false) parts.push({ text: s.localOnly, color: PAPER.warn });
  if (git.clean === false) parts.push({ text: s.dirtyTree, color: PAPER.warn });

  const children = [];
  parts.forEach((p, idx) => {
    if (idx > 0) children.push(div().text_size(11).text_color(PAPER.ruleStrong).child("/"));
    children.push(
      h_flex()
        .gap(4)
        .items_center()
        .when(Boolean(p.icon), (e) => e.child(ic(p.icon, 12, p.color)))
        .child(
          div()
            .text_size(12)
            .when(Boolean(p.mono), (e) => e.font_family(MONO).text_size(11.5))
            .when(Boolean(p.bold), (e) => e.font_semibold())
            .text_color(p.color)
            .child(p.text)
        )
    );
  });
  if (git.pr_url) {
    children.push(div().text_size(11).text_color(PAPER.ruleStrong).child("/"));
    children.push(textAction("PR'ı aç", "git-pr-open", () => { safeOpenExternal(git.pr_url); }, { color: PAPER.accent, iconRight: "external-link", iconSize: 11 }));
  }
  if (git.deploy_url) {
    children.push(div().text_size(11).text_color(PAPER.ruleStrong).child("/"));
    children.push(textAction(git.deploy_url.replace(/^https?:\/\//, ""), "git-dep-open", () => { safeOpenExternal(git.deploy_url); }, { color: PAPER.accent, iconRight: "external-link", iconSize: 11 }));
  }

  return v_flex()
    .w_full()
    .gap(6)
    .child(h_flex().w_full().flex_wrap().items_center().gap(7).children(children))
    .when(Boolean(git.cli_warning), (el) =>
      el.child(
        insetAccentCard(
          PAPER.danger,
          PAPER.dangerTint,
          PAPER.rule,
          div().flex_1().min_w(0).text_size(12).line_height("17px").text_color(PAPER.danger).child(git.cli_warning),
          { rounded: 6, py: 6, pl: 7, pr: 10, gap: 8 }
        )
      )
    );
}

function boldLeadText(text, textColor = PAPER.inkSoft, size = 13.5) {
  const s = String(text || "");
  const idx = s.indexOf(":");
  if (idx > 1 && idx <= 56 && !s.slice(0, idx).includes("http")) {
    const head = s.slice(0, idx);
    const tail = capFirstTr(s.slice(idx + 1).trim());
    return v_flex()
      .flex_1()
      .min_w(0)
      .gap(1)
      .child(div().text_size(size).line_height("17px").font_semibold().text_color(PAPER.ink).child(head))
      .when(Boolean(tail), (el) => el.child(div().text_size(size - 0.5).line_height("18px").text_color(textColor).child(tail)));
  }
  return div().flex_1().min_w(0).text_size(size).line_height("18px").text_color(textColor).child(capFirstTr(s));
}

export function renderBlock(block, keyPrefix, view, cx, opts = {}) {
  const s = tr(view.lang);
  const t = block?.type;
  if (!t) return null;

  switch (t) {
    case "verdict_hero":
      return v_flex()
        .w_full()
        .gap(8)
        .child(div().font_family(SERIF).text_size(24).font_bold().text_color(PAPER.ink).child(String(block.headline || "")))
        .when(Boolean(block.subtitle), (el) => el.child(div().text_size(14).text_color(PAPER.inkSoft).child(String(block.subtitle))));

    case "git_delivery":
      return v_flex().w_full().py(4).child(renderQuietGitLine(block, view.lang));

    case "bluf_summary": {
      const bullets = (block.bullets || block.items || block.points || []).map(itemText).filter(Boolean);
      const headline = block.headline || block.summary || block.text || "";
      return v_flex()
        .w_full()
        .gap(10)
        .when(Boolean(headline) && !opts.hideHeadline, (el) =>
          el.child(div().text_size(14.5).font_medium().text_color(PAPER.ink).child(String(headline)))
        )
        .when(bullets.length > 0, (el) =>
          el.child(
            v_flex()
              .gap(9)
              .children(
                bullets.slice(0, 5).map((line) =>
                  h_flex()
                    .gap(9)
                    .items_start()
                    .child(div().mt(3).child(ic("arrow-right", 12, PAPER.accent)))
                    .child(boldLeadText(line, PAPER.inkSoft, 13))
                )
              )
          )
        );
    }

    case "kpi_strip": {
      const items = block.items || block.metrics || block.kpis || [];
      return surfaceCard()
        .py(12)
        .px(14)
        .child(
          h_flex()
            .w_full()
            .flex_wrap()
            .items_start()
            .gap(18)
            .children(
              items.map((k) =>
                v_flex()
                  .flex_1()
                  .min_w(88)
                  .gap(2)
                  .child(
                    div()
                      .font_family(SERIF)
                      .text_size(25)
                      .line_height("28px")
                      .font_bold()
                      .text_color(k.tone && k.tone !== "neutral" ? semanticInk(k.tone) : PAPER.ink)
                      .child(String(k.value ?? k.number ?? ""))
                  )
                  .child(div().text_size(12).line_height("16px").font_semibold().text_color(PAPER.inkSoft).child(String(k.label || k.title || "")))
                  .when(Boolean(k.hint || k.detail), (el) => el.child(div().text_size(11).line_height("15px").text_color(PAPER.stone).child(String(k.hint || k.detail))))
              )
            )
        );
    }

    case "proof_matrix": {
      const rows = block.rows || block.items || [];
      const passCount = rows.filter((r) => normStatus(r.result || r.status) === "PASS").length;
      const failCount = rows.filter((r) => normStatus(r.result || r.status) === "FAIL").length;
      const openCount = rows.length - passCount;
      const allPass = passCount === rows.length;
      const pillBg = allPass ? PAPER.okTint : failCount > 0 ? PAPER.dangerTint : PAPER.warnTint;
      const pillColor = allPass ? PAPER.ok : failCount > 0 ? PAPER.danger : PAPER.warn;
      const pillLabel = allPass
        ? `${passCount} / ${rows.length} geçti`
        : failCount > 0
          ? `${passCount} geçti · ${failCount} hata`
          : `${passCount} geçti · ${openCount} açık`;
      return surfaceCard()
        .child(slideHeading(block.title || s.proofTitle, div().px(8).py(2).rounded(10).bg(pillBg).text_size(11.5).font_semibold().text_color(pillColor).child(pillLabel), "shield-check", "ok"))
        .child(hairline())
        .child(
          v_flex()
            .gap(0)
            .children(
              rows.map((r, idx) => {
                const res = normStatus(r.result || r.status);
                const icName = res === "PASS" ? "circle-check" : res === "FAIL" ? "x-circle" : "alert-triangle";
                const claim = r.claim || r.title || r.label || r.check || itemText(r);
                const evidence = r.evidence || r.detail || r.proof || "";
                const evMono = looksLikeCommandOrCode(evidence);
                return v_flex()
                  .w_full()
                  .child(
                    h_flex()
                      .w_full()
                      .py(8)
                      .gap(10)
                      .items_start()
                      .child(div().mt(2).child(ic(icName, 15, semanticInk(res))))
                      .child(
                        v_flex()
                          .flex_1()
                          .min_w(0)
                          .gap(2)
                          .child(div().text_size(13.5).font_medium().text_color(PAPER.ink).child(String(claim)))
                          .when(Boolean(evidence), (el) =>
                            el.child(
                              evMono
                                ? div().font_family(MONO).text_size(11.5).line_height("17px").text_color(PAPER.stone).child(String(evidence))
                                : div().text_size(12.5).line_height("18px").text_color(PAPER.stone).child(String(evidence))
                            )
                          )
                      )
                  )
                  .when(idx < rows.length - 1, (el) => el.child(hairline()));
              })
            )
        );
    }

    case "unverified_gaps": {
      const items = (block.items || block.gaps || []).map(itemText).filter(Boolean);
      const isClear = items.length === 0;
      return insetAccentCard(
        isClear ? PAPER.ok : PAPER.warn,
        isClear ? PAPER.okTint : PAPER.warnTint,
        PAPER.rule,
        v_flex()
          .flex_1()
          .min_w(0)
          .gap(6)
          .child(
            h_flex()
              .justify_between()
              .items_center()
              .child(
                h_flex()
                  .gap(6)
                  .items_center()
                  .child(ic(isClear ? "circle-check" : "alert-triangle", 15, isClear ? PAPER.ok : PAPER.warn))
                  .child(div().text_size(13).font_semibold().text_color(isClear ? PAPER.ok : PAPER.warn).child(block.title || s.gapsTitle))
              )
              .child(div().text_size(11.5).font_medium().text_color(PAPER.stone).child(isClear ? "Açık nokta yok" : `${items.length} açık nokta`))
          )
          .when(isClear, (el) => el.child(div().text_size(13).text_color(PAPER.inkSoft).child(s.gapsNone)))
          .when(!isClear, (el) =>
            el.child(
              v_flex()
                .gap(6)
                .children(
                  items.map((x) =>
                    h_flex()
                      .gap(8)
                      .items_start()
                      .child(div().mt(3).child(ic("arrow-right", 12, PAPER.warn)))
                      .child(boldLeadText(x, PAPER.ink, 13))
                  )
                )
            )
          ),
        { rounded: 8, py: 11, pl: 8, pr: 12, gap: 10 }
      );
    }

    case "check_suite": {
      const checks = block.checks || block.items || block.tests || [];
      const passCount = checks.filter((c) => normStatus(c.result || c.status) === "PASS").length;
      const failCount = checks.filter((c) => normStatus(c.result || c.status) === "FAIL").length;
      const allPass = passCount === checks.length;
      const chkBg = allPass ? PAPER.okTint : failCount > 0 ? PAPER.dangerTint : PAPER.warnTint;
      const chkCol = allPass ? PAPER.ok : failCount > 0 ? PAPER.danger : PAPER.warn;
      const chkLabel = allPass
        ? `${passCount} / ${checks.length} geçti`
        : failCount > 0
          ? `${passCount} geçti · ${failCount} hata`
          : `${passCount} geçti · ${checks.length - passCount} açık`;
      return surfaceCard()
        .child(
          slideHeading(
            block.title || s.checksTitle,
            div()
              .px(8)
              .py(2)
              .rounded(10)
              .bg(chkBg)
              .text_size(11.5)
              .font_semibold()
              .text_color(chkCol)
              .child(chkLabel),
            "list-checks"
          )
        )
        .child(hairline())
        .children(
          checks.map((c, idx) => {
            const cid = `${keyPrefix}-chk-${idx}`;
            const res = normStatus(c.result || c.status);
            const hasDetail = Boolean(c.command || c.output);
            const defaultOpen = hasDetail && (res !== "PASS" || (checks.length <= 2 && idx === 0));
            const expanded = hasDetail && view.isExpanded(cid, defaultOpen);
            return v_flex()
              .w_full()
              .child(
                h_flex()
                  .id(cid)
                  .w_full()
                  .py(7)
                  .px(4)
                  .gap(10)
                  .items_center()
                  .when(hasDetail, (el) => el.cursor_pointer().hover((st) => st.bg(PAPER.surface)).on_click((_e, c2) => { view.toggleExpand(cid, defaultOpen); c2.notify(); }))
                  .child(ic(res === "PASS" ? "circle-check" : res === "WARN" ? "alert-triangle" : "x-circle", 14, semanticInk(res)))
                  .child(div().flex_1().min_w(0).text_size(13).font_medium().text_color(PAPER.ink).child(String(c.name || c.title || c.label || "")))
                  .when(Boolean(c.duration), (el) => el.child(div().font_family(MONO).text_size(11.5).text_color(PAPER.stone).child(String(c.duration))))
                  .when(hasDetail, (el) => el.child(div().text_size(11.5).text_color(PAPER.accent).child(expanded ? "Gizle" : "Çıktı")))
              )
              .when(expanded, (el) =>
                el.child(
                  div()
                    .mb(8)
                    .child(
                      insetAccentCard(
                        res === "PASS" ? PAPER.ruleStrong : PAPER.danger,
                        PAPER.bg,
                        PAPER.rule,
                        v_flex()
                          .flex_1()
                          .min_w(0)
                          .gap(5)
                          .when(Boolean(c.command), (e2) => e2.child(div().font_family(MONO).text_size(11.5).text_color(PAPER.ink).child(`$ ${c.command}`)))
                          .when(Boolean(c.output), (e2) => e2.child(div().font_family(MONO).text_size(11.5).text_color(PAPER.inkSoft).child(String(c.output).slice(0, 1200)))),
                        { rounded: 6, py: 9, pl: 7, pr: 10, gap: 9 }
                      )
                    )
                )
              )
              .when(idx < checks.length - 1, (el) => el.child(hairline()));
          })
        );
    }

    case "command_receipt":
      return v_flex()
        .w_full()
        .gap(6)
        .child(subHeading(block.title || "Komut kanıtı", `exit ${block.exit_code ?? 0}`, (block.exit_code ?? 0) === 0 ? "ok" : "danger"))
        .child(
          insetAccentCard(
            (block.exit_code ?? 0) === 0 ? PAPER.ok : PAPER.danger,
            PAPER.surface,
            PAPER.rule,
            v_flex()
              .flex_1()
              .min_w(0)
              .gap(5)
              .child(div().font_family(MONO).text_size(11.5).text_color(PAPER.ink).child(`$ ${block.command || ""}`))
              .when(Boolean(block.output), (el) => el.child(div().font_family(MONO).text_size(11.5).text_color(PAPER.inkSoft).child(String(block.output).slice(0, 1400)))),
            { rounded: 6, py: 9, pl: 8, pr: 10, gap: 9 }
          )
        );

    case "api_probe":
      return v_flex()
        .w_full()
        .gap(6)
        .child(subHeading(block.title || "Canlı uç nokta doğrulamaları"))
        .child(hairline())
        .children(
          (block.probes || []).map((p) =>
            v_flex()
              .py(7)
              .gap(4)
              .child(
                h_flex()
                  .gap(10)
                  .items_baseline()
                  .child(div().font_family(MONO).text_size(12).font_bold().text_color(p.pass !== false ? PAPER.ok : PAPER.danger).child(String(p.status ?? 200)))
                  .child(div().font_family(MONO).text_size(12).font_medium().text_color(PAPER.ink).child(`${p.method || "GET"} ${p.path || ""}`))
                  .when(Boolean(p.expected), (el) => el.child(div().flex_1().min_w(0).truncate().text_size(12).text_color(PAPER.stone).child(String(p.expected))))
              )
              .when(Boolean(p.snippet), (el) => el.child(div().font_family(MONO).text_size(11).text_color(PAPER.stone).pl(34).child(String(p.snippet).slice(0, 220))))
              .child(hairline())
          )
        );

    case "mcp_tool_matrix":
      return v_flex()
        .w_full()
        .gap(6)
        .child(subHeading(block.title || "MCP araç doğrulamaları"))
        .child(hairline())
        .children(
          (block.tools || []).map((m) =>
            v_flex()
              .child(
                h_flex()
                  .py(7)
                  .gap(10)
                  .items_baseline()
                  .child(div().text_size(12).font_bold().text_color(semanticInk(m.status || "PASS")).child(m.status === "PASS" ? "✓" : "✕"))
                  .child(div().font_family(MONO).text_size(12).font_medium().text_color(PAPER.ink).child(String(m.name || "")))
                  .when(m.latency_ms != null, (el) => el.child(div().text_size(11.5).text_color(PAPER.faint).child(`${m.latency_ms} ms`)))
                  .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(PAPER.stone).child(String(m.sample || "")))
              )
              .child(hairline())
          )
        );

    case "screenshot_scrub": {
      const frames = block.frames || block.items || [];
      if (frames.length === 0) {
        return surfaceCard()
          .child(slideHeading(block.title || "Görsel tur", null, "eye"))
          .child(div().text_size(13).text_color(PAPER.stone).child("Bu görsel turda gösterilecek kare bulunamadı."));
      }
      const cur = Math.max(0, Math.min(frames.length - 1, view.scrubIndex[keyPrefix] ?? 0));
      const frame = frames[cur];
      const fm = mediaEntry(view, frame.path);
      const rel = fm ? (fm.thumbRel || fm.rel) : null;
      const preloadedCount = frames.filter((f) => view.mediaMap.has(f.path)).length;
      const allReady = preloadedCount === frames.length;

      // Adapt hero height cleanly to available viewport so EVERYTHING fits on 1 Story screen with 0 scroll!
      const stageH = Math.max(240, Math.min(430, Math.round((view.paneHeight || 760) - 295)));

      const onScrubMove = (e, c2) => {
        const w = e?.bounds?.width || 1;
        const x = e?.local_position?.x ?? 0;
        const pct = Math.max(0, Math.min(0.9999, x / Math.max(1, w)));
        const nextIdx = Math.floor(pct * frames.length);
        if (nextIdx !== cur) {
          view.scrubIndex[keyPrefix] = nextIdx;
          c2.notify();
        }
      };

      const openZoom = () => {
        const lbImgs = frames
          .map((f, i) => {
            const m = mediaEntry(view, f.path);
            if (!m) return null;
            return { rel: m.thumbRel || m.rel, fullRel: m.rel, fullAbs: m.fullAbs, w: m.w, h: m.h, tall: m.tall, caption: f.caption || `Kare ${i + 1}`, tag: f.tag || "" };
          })
          .filter(Boolean);
        if (lbImgs.length > 0) view.openLightbox(lbImgs, Math.min(cur, lbImgs.length - 1));
      };

      const filmstrip = frames.slice(0, 48).map((f, idx) => {
        const fmItem = mediaEntry(view, f.path);
        const fRel = fmItem ? (fmItem.thumbRel || fmItem.rel) : null;
        const isCur = idx === cur;
        return div()
          .id(`${keyPrefix}-thumb-${idx}`)
          .flex_none()
          .w(42)
          .h(26)
          .rounded(3)
          .border_1()
          .border_color(isCur ? PAPER.accent : PAPER.rule)
          .bg(PAPER.mat)
          .overflow_hidden()
          .cursor_pointer()
          .on_hover((hovered, c2) => {
            if (hovered && view.scrubIndex[keyPrefix] !== idx) {
              view.scrubIndex[keyPrefix] = idx;
              c2.notify();
            }
          })
          .on_click((_e, c2) => { view.scrubIndex[keyPrefix] = idx; c2.notify(); })
          .when(Boolean(fRel), (el) => el.child(image(fRel).w(42).h(26)));
      });

      return v_flex()
        .w_full()
        .gap(12)
        .child(
          slideHeading(
            block.title || "Görsel tur",
            h_flex()
              .gap(8)
              .items_baseline()
              .child(div().font_family(MONO).text_size(12.5).font_semibold().text_color(PAPER.accent).child(`${cur + 1} / ${frames.length}`))
              .when(!allReady, (el) => el.child(div().text_size(11.5).text_color(PAPER.faint).child(`(${preloadedCount})`)))
          )
        )
        // Museum-mat framed full-width hero stage — hover left/right to scrub smoothly!
        .child(
          div()
            .id(`${keyPrefix}-stage`)
            .w_full()
            .h(stageH)
            .p(8)
            .rounded(6)
            .flex()
            .items_center()
            .justify_center()
            .bg(PAPER.mat)
            .border_1()
            .border_color(PAPER.rule)
            .overflow_hidden()
            .cursor_pointer()
            .on_mouse_move(onScrubMove)
            .on_click(() => openZoom())
            .child(
              rel
                ? image(rel).w_full().h(stageH - 16)
                : mediaPlaceholder(view, frame.path, s)
            )
        )
        // Clean editorial caption + expand
        .child(
          h_flex()
            .w_full()
            .items_center()
            .justify_between()
            .gap(10)
            .child(
              h_flex()
                .flex_1()
                .min_w(0)
                .gap(8)
                .items_center()
                .when(Boolean(frame.tag), (el) => el.child(div().text_size(12).font_semibold().text_color(PAPER.accent).child(String(frame.tag))))
                .child(div().flex_1().min_w(0).truncate().text_size(13.5).font_medium().text_color(PAPER.ink).child(String(frame.caption || `Kare ${cur + 1}`)))
                .when(Boolean(fm?.tall), (el) => el.child(tallBadge(fm)))
            )
            .child(textAction(s.zoom, `${keyPrefix}-zoom`, () => openZoom(), { color: PAPER.inkSoft }))
        )
        // Ultra-crisp segmented scrub bar
        .child(
          h_flex()
            .id(`${keyPrefix}-track`)
            .w_full()
            .h(12)
            .gap(2)
            .items_center()
            .cursor_pointer()
            .on_mouse_move(onScrubMove)
            .children(
              frames.map((_, idx) =>
                div()
                  .flex_1()
                  .h(idx === cur ? 5 : 2)
                  .rounded(1)
                  .bg(idx === cur ? PAPER.accent : idx < cur ? PAPER.inkSoft : PAPER.rule)
              )
            )
        )
        // Preloaded filmstrip
        .child(
          h_flex()
            .id(`${keyPrefix}-film`)
            .w_full()
            .gap(4)
            .overflow_x_scroll()
            .children(filmstrip)
        )
        .child(
          h_flex()
            .w_full()
            .items_center()
            .justify_between()
            .child(textAction(`‹ ${s.prev}`, `${keyPrefix}-prev`, (_e, c2) => {
              view.scrubIndex[keyPrefix] = Math.max(0, cur - 1);
              c2.notify();
            }))
            .child(div().text_size(11.5).text_color(PAPER.faint).child(s.scrubHint))
            .child(textAction(`${s.next} ›`, `${keyPrefix}-next`, (_e, c2) => {
              view.scrubIndex[keyPrefix] = Math.min(frames.length - 1, cur + 1);
              c2.notify();
            }))
        );
    }

    case "before_after": {
      const bm = mediaEntry(view, block.before?.path);
      const am = mediaEntry(view, block.after?.path);
      const bRel = bm ? (bm.thumbRel || bm.rel) : null;
      const aRel = am ? (am.thumbRel || am.rel) : null;
      const lb = [];
      if (bm) lb.push({ rel: bRel, fullRel: bm.rel, fullAbs: bm.fullAbs, w: bm.w, h: bm.h, tall: bm.tall, caption: `${s.before}: ${block.before?.caption || ""}` });
      if (am) lb.push({ rel: aRel, fullRel: am.rel, fullAbs: am.fullAbs, w: am.w, h: am.h, tall: am.tall, caption: `${s.after}: ${block.after?.caption || ""}` });

      const baMode = view.baMode[keyPrefix] || "both"; // "both" | "flip" | "before" | "after"
      const flipAfter = Boolean(view.baFlip[keyPrefix]);
      const stackedPair = (view.paneWidth || 640) < 520;
      const singleH = Math.max(220, Math.min(350, Math.round((view.paneHeight || 760) - 310)));
      const pairH = stackedPair
        ? Math.max(150, Math.min(200, Math.round(((view.paneHeight || 760) - 390) / 2)))
        : Math.max(175, Math.min(225, Math.round((view.paneHeight || 760) - 430)));
      const notes = Array.isArray(block.notes) ? block.notes.filter(Boolean) : [];

      const framedImg = (label, tone, rel, meta, caption, hPx, lbIdx, cid, extraHover = null) =>
        v_flex()
          .id(cid)
          .flex_1()
          .min_w(0)
          .gap(7)
          .cursor_pointer()
          .when(Boolean(extraHover), (el) => el.on_hover(extraHover))
          .on_click((_e, c2) => {
            if (baMode === "flip") {
              view.baFlip[keyPrefix] = !view.baFlip[keyPrefix];
              c2.notify();
            } else if (lb.length) {
              view.openLightbox(lb, Math.min(lbIdx, lb.length - 1));
            }
          })
          .child(
            h_flex()
              .justify_between()
              .items_center()
              .gap(6)
              .child(
                h_flex()
                  .gap(6)
                  .items_center()
                  .child(div().text_size(12.5).font_semibold().text_color(tone === "ok" ? PAPER.ok : PAPER.stone).child(label))
                  .when(Boolean(meta?.tall), (e) => e.child(tallBadge(meta)))
              )
              .child(div().text_size(11).text_color(PAPER.faint).child(baMode === "flip" ? "Üzerine gel veya tıkla: değiştir" : s.zoom))
          )
          .child(
            div()
              .w_full()
              .h(hPx)
              .p(8)
              .rounded(6)
              .flex()
              .items_center()
              .justify_center()
              .bg(PAPER.mat)
              .border_1()
              .border_color(tone === "ok" ? PAPER.ok : PAPER.rule)
              .overflow_hidden()
              .child(rel ? image(rel).w_full().h(hPx - 16) : mediaPlaceholder(view, lbIdx === 0 ? block.before?.path : block.after?.path, s))
          )
          .when(Boolean(caption), (el) => el.child(div().text_size(12.5).text_color(PAPER.stone).child(String(caption))));

      const modeToggle = h_flex()
        .gap(4)
        .child(textAction(s.sideBySide, `${keyPrefix}-m-both`, (_e, c2) => { view.baMode[keyPrefix] = "both"; c2.notify(); }, { active: baMode === "both" }))
        .child(textAction("Üst üste", `${keyPrefix}-m-flip`, (_e, c2) => { view.baMode[keyPrefix] = "flip"; c2.notify(); }, { active: baMode === "flip", tooltip: "Fareyi görselin üzerine getirince Önce ↔ Sonra anında değişir" }))
        .child(textAction(s.before, `${keyPrefix}-m-b`, (_e, c2) => { view.baMode[keyPrefix] = "before"; c2.notify(); }, { active: baMode === "before" }))
        .child(textAction(s.after, `${keyPrefix}-m-a`, (_e, c2) => { view.baMode[keyPrefix] = "after"; c2.notify(); }, { active: baMode === "after" }));

      return v_flex()
        .w_full()
        .gap(14)
        .child(slideHeading(block.title || `${s.before} ve ${s.after}`, modeToggle))
        .when(baMode === "both", (el) =>
          el.child(
            (stackedPair ? v_flex() : h_flex())
              .w_full()
              .gap(14)
              .child(framedImg(s.before, "neutral", bRel, bm, block.before?.caption, pairH, 0, `${keyPrefix}-ba-0`))
              .child(framedImg(s.after, "ok", aRel, am, block.after?.caption, pairH, 1, `${keyPrefix}-ba-1`))
          )
        )
        .when(baMode === "flip", (el) =>
          el.child(
            framedImg(
              flipAfter ? `${s.after} (aktif)` : `${s.before} (aktif)`,
              flipAfter ? "ok" : "neutral",
              flipAfter ? aRel : bRel,
              flipAfter ? am : bm,
              flipAfter ? block.after?.caption : block.before?.caption,
              singleH,
              flipAfter ? 1 : 0,
              `${keyPrefix}-ba-flip`,
              (hov, c2) => { view.baFlip[keyPrefix] = hov; c2.notify(); }
            )
          )
        )
        .when(baMode === "before", (el) =>
          el.child(framedImg(s.before, "neutral", bRel, bm, block.before?.caption, singleH, 0, `${keyPrefix}-ba-solo-0`))
        )
        .when(baMode === "after", (el) =>
          el.child(framedImg(s.after, "ok", aRel, am, block.after?.caption, singleH, 1, `${keyPrefix}-ba-solo-1`))
        )
        .when(notes.length > 0, (el) =>
          el.child(
            v_flex()
              .w_full()
              .pt(6)
              .gap(6)
              .child(hairline())
              .child(div().pt(4).text_size(12).font_semibold().text_color(PAPER.stone).child("Görselde ne değişti?"))
              .children(
                notes.map((n) =>
                  h_flex()
                    .gap(8)
                    .items_start()
                    .child(div().text_size(12).text_color(PAPER.accent).child("—"))
                    .child(boldLeadText(n, PAPER.inkSoft, 13))
                )
              )
          )
        );
    }

    case "story_steps":
      return v_flex()
        .w_full()
        .gap(12)
        .child(slideHeading(block.title || "Adım adım akış"))
        .child(hairline())
        .children(
          (block.steps || []).map((st, idx) => {
            const sm = st.image ? mediaEntry(view, st.image) : null;
            const rel = sm ? (sm.thumbRel || sm.rel) : null;
            return v_flex()
              .gap(6)
              .pb(10)
              .child(
                h_flex()
                  .gap(8)
                  .items_baseline()
                  .child(div().font_family(SERIF).text_size(15).font_bold().text_color(PAPER.accent).child(`${st.step ?? idx + 1}.`))
                  .child(div().flex_1().min_w(0).text_size(14).font_semibold().text_color(PAPER.ink).child(String(st.title || "")))
                  .when(Boolean(sm?.tall), (el) => el.child(tallBadge(sm)))
                  .when(Boolean(st.status), (el) => el.child(div().text_size(11.5).font_medium().text_color(semanticInk(st.status)).child(String(st.status))))
              )
              .when(Boolean(st.summary), (el) => el.child(div().text_size(13).text_color(PAPER.inkSoft).child(String(st.summary))))
              .when(Boolean(rel), (el) =>
                el.child(
                  div()
                    .id(`${keyPrefix}-st-${idx}`)
                    .p(6)
                    .rounded(5)
                    .bg(PAPER.mat)
                    .border_1()
                    .border_color(PAPER.rule)
                    .overflow_hidden()
                    .cursor_pointer()
                    .on_click(() => view.openLightbox([{ rel, fullRel: sm.rel, fullAbs: sm.fullAbs, w: sm.w, h: sm.h, tall: sm.tall, caption: `${st.step ?? idx + 1}. ${st.title || ""}` }], 0))
                    .child(image(rel).w_full().h(180))
                )
              )
              .child(hairline());
          })
        );

    case "media_gallery": {
      const items = block.items || [];
      const lb = items
        .map((it, i) => {
          const m = mediaEntry(view, it.path);
          if (!m) return null;
          return { rel: m.thumbRel || m.rel, fullRel: m.rel, fullAbs: m.fullAbs, w: m.w, h: m.h, tall: m.tall, caption: it.caption || `Görsel ${i + 1}` };
        })
        .filter(Boolean);
      return v_flex()
        .w_full()
        .gap(12)
        .child(slideHeading(block.title || "Görsel seçkisi", div().text_size(12).text_color(PAPER.stone).child(`${items.length} görsel`)))
        .child(
          h_flex()
            .w_full()
            .flex_wrap()
            .gap(12)
            .children(
              items.map((it, idx) => {
                const m = mediaEntry(view, it.path);
                const rel = m ? (m.thumbRel || m.rel) : null;
                return v_flex()
                  .id(`${keyPrefix}-gal-${idx}`)
                  .w(166)
                  .gap(5)
                  .cursor_pointer()
                  .on_click(() => { if (lb.length) view.openLightbox(lb, Math.min(idx, lb.length - 1)); })
                  .child(
                    div()
                      .w(166)
                      .h(106)
                      .p(4)
                      .rounded(5)
                      .border_1()
                      .border_color(it.recommended ? PAPER.accent : PAPER.rule)
                      .bg(PAPER.mat)
                      .overflow_hidden()
                      .child(rel ? image(rel).w(156).h(96) : h_flex().size_full().items_center().justify_center().child(mediaPlaceholder(view, it.path, s)))
                  )
                  .child(
                    h_flex()
                      .justify_between()
                      .items_center()
                      .gap(4)
                      .child(div().flex_1().min_w(0).truncate().text_size(11.5).text_color(PAPER.inkSoft).child(String(it.caption || `#${idx + 1}`)))
                      .when(Boolean(it.recommended), (el) => el.child(div().text_size(11).font_semibold().text_color(PAPER.accent).child(s.recommended)))
                  )
                  .when(Boolean(m?.tall), (el) => el.child(tallBadge(m)));
              })
            )
        );
    }

    case "media_clip": {
      const posterRel = block.poster ? view.mediaMap.get(block.poster) : null;
      const absClip = view.resolveAssetPath(block.path);
      const clipName = block.path ? String(block.path).split("/").pop() : "video";
      return surfaceCard()
        .child(slideHeading(block.title || "Video kaydı", block.duration ? div().font_family(MONO).text_size(12).text_color(PAPER.stone).child(block.duration) : null, "eye"))
        .when(Boolean(posterRel), (el) => el.child(div().p(6).rounded(5).bg(PAPER.mat).border_1().border_color(PAPER.rule).overflow_hidden().child(image(posterRel).w_full().h(220))))
        .when(!posterRel, (el) =>
          el.child(
            h_flex()
              .w_full()
              .p(14)
              .rounded(6)
              .bg(PAPER.bg)
              .border_1()
              .border_color(PAPER.rule)
              .items_center()
              .justify_between()
              .gap(10)
              .child(
                h_flex()
                  .gap(8)
                  .items_center()
                  .child(ic("eye", 16, PAPER.accent))
                  .child(div().font_family(MONO).text_size(12).text_color(PAPER.inkSoft).child(clipName))
              )
              .when(Boolean(block.duration), (e2) => e2.child(div().font_family(MONO).text_size(11.5).text_color(PAPER.stone).child(String(block.duration))))
          )
        )
        .child(h_flex().child(textAction("Kaydı oynat", `${keyPrefix}-play`, () => { if (absClip) safeOpenLocalMedia(absClip, view?.baseDir); }, { primary: true, icon: "external-link" })));
    }

    case "file_changes": {
      const cid = `${keyPrefix}-files`;
      const files = block.files || block.items || block.changes || [];
      const totalAdd = files.reduce((acc, f) => acc + (Number(f.added) || 0), 0);
      const totalDel = files.reduce((acc, f) => acc + (Number(f.removed) || 0), 0);
      const collapsible = files.length > 5;
      // ALWAYS open by default; skip collapse toggle on short lists (<= 5 files) to avoid visual noise
      const expanded = collapsible ? view.isExpanded(cid, true) : true;
      return surfaceCard()
        .child(
          h_flex()
            .id(cid)
            .w_full()
            .items_center()
            .justify_between()
            .gap(10)
            .when(collapsible, (e) => e.cursor_pointer().on_click((_e, c2) => { view.toggleExpand(cid, true); c2.notify(); }))
            .child(
              h_flex()
                .flex_1()
                .min_w(0)
                .gap(7)
                .items_center()
                .child(ic("file-code", 16, PAPER.accent))
                .child(div().font_family(SERIF).text_size(18).font_bold().text_color(PAPER.ink).child(block.title || `${s.filesTitle} (${files.length})`))
            )
            .child(
              h_flex()
                .flex_none()
                .gap(8)
                .items_center()
                .when(totalAdd > 0 || totalDel > 0, (e) =>
                  e.child(
                    h_flex()
                      .gap(5)
                      .px(7)
                      .py(2)
                      .rounded(8)
                      .bg(PAPER.surface)
                      .child(div().font_family(MONO).text_size(11).font_semibold().text_color(PAPER.ok).child(`+${totalAdd}`))
                      .child(div().font_family(MONO).text_size(11).font_semibold().text_color(PAPER.danger).child(`-${totalDel}`))
                  )
                )
                .when(collapsible, (e) => e.child(div().text_size(12).font_medium().text_color(PAPER.stone).child(expanded ? "Gizle" : "Göster")))
            )
        )
        .when(expanded, (el) =>
          el.child(
            files.length === 0
              ? div().text_size(12.5).text_color(PAPER.stone).child("Dosya listesi boş.")
              : v_flex()
                  .gap(0)
                  .child(hairline())
                  .children(
                    files.map((f, idx) => {
                      const fPath = typeof f === "string" ? f : (f.path || f.file || f.name || "");
                      const fWhy = typeof f === "object" ? (f.why || f.reason || f.summary || f.note || "") : "";
                      const addN = typeof f === "object" ? (Number(f.added) || 0) : 0;
                      const delN = typeof f === "object" ? (Number(f.removed) || 0) : 0;
                      const hasStats = addN > 0 || delN > 0;
                      return v_flex()
                        .py(9)
                        .gap(3)
                        .child(
                          h_flex()
                            .justify_between()
                            .items_center()
                            .gap(10)
                            .child(div().flex_1().min_w(0).truncate().font_family(MONO).text_size(12).font_semibold().text_color(PAPER.ink).child(String(fPath)))
                            .when(hasStats, (e2) =>
                              e2.child(
                                h_flex()
                                  .flex_none()
                                  .gap(6)
                                  .child(div().font_family(MONO).text_size(11.5).font_medium().text_color(PAPER.ok).child(`+${f.added ?? 0}`))
                                  .child(div().font_family(MONO).text_size(11.5).font_medium().text_color(PAPER.danger).child(`-${f.removed ?? 0}`))
                              )
                            )
                        )
                        .when(Boolean(fWhy), (e2) => e2.child(div().text_size(12.5).line_height("18px").text_color(PAPER.inkSoft).child(String(fWhy))))
                        .when(idx < files.length - 1, (e2) => e2.child(div().pt(6).child(hairline())));
                    })
                  )
          )
        );
    }

    case "key_diff": {
      const cid = `${keyPrefix}-diff`;
      const diffText = String(block.diff || block.patch || block.code || block.content || "");
      const diffFile = block.file || block.path || "";
      const diffLines = diffText.split("\n").slice(0, 120);
      const collapsible = diffLines.length > 14;
      // ALWAYS open by default; skip collapse toggle on short diffs (<= 14 lines)
      const expanded = collapsible ? view.isExpanded(cid, true) : true;
      return surfaceCard()
        .child(
          h_flex()
            .id(cid)
            .w_full()
            .items_start()
            .justify_between()
            .gap(10)
            .when(collapsible, (e) => e.cursor_pointer().on_click((_e, c2) => { view.toggleExpand(cid, true); c2.notify(); }))
            .child(
              h_flex()
                .flex_1()
                .min_w(0)
                .gap(8)
                .items_start()
                .child(div().mt(3).child(ic("file-code", 15, PAPER.accent)))
                .child(
                  v_flex()
                    .flex_1()
                    .min_w(0)
                    .gap(2)
                    .child(div().w_full().font_family(SERIF).text_size(17).line_height("22px").font_bold().text_color(PAPER.ink).child(String(block.title || s.diffTitle)))
                    .when(Boolean(diffFile), (e) => e.child(div().font_family(MONO).text_size(11.5).text_color(PAPER.stone).child(String(diffFile))))
                )
            )
            .child(
              h_flex()
                .flex_none()
                .gap(6)
                .items_center()
                .child(
                  h_flex()
                    .id(`${cid}-copy`)
                    .px(7)
                    .py(3)
                    .gap(4)
                    .rounded(5)
                    .items_center()
                    .cursor_pointer()
                    .hover((st) => st.bg(PAPER.surface))
                    .on_mouse_down("left", (_e, c2) => c2.stop_propagation())
                    .on_click((_e, c2) => {
                      c2.stop_propagation();
                      c2.write_to_clipboard(diffText);
                      notify({ title: "Fark panoya kopyalandı", level: "success" });
                    })
                    .child(ic("copy", 11.5, PAPER.stone))
                    .child(div().text_size(11.5).font_medium().text_color(PAPER.stone).child("Kopyala"))
                )
                .when(collapsible, (e) => e.child(div().text_size(12).font_medium().text_color(PAPER.stone).child(expanded ? "Gizle" : "Aç")))
            )
        )
        .when(expanded, (el) =>
          el.child(
            diffText.trim()
              ? v_flex()
                  .id(`${cid}-scroll`)
                  .w_full()
                  .max_h(280)
                  .overflow_y_scrollbar()
                  .rounded(6)
                  .border_1()
                  .border_color(PAPER.rule)
                  .bg(PAPER.bg)
                  .py(6)
                  .children(
                    diffLines.map((ln) => {
                      const isAdd = ln.startsWith("+") && !ln.startsWith("+++");
                      const isDel = ln.startsWith("-") && !ln.startsWith("---");
                      const isHunk = ln.startsWith("@@");
                      return div()
                        .w_full()
                        .px(10)
                        .py(1)
                        .when(isAdd, (e) => e.bg(PAPER.okTint))
                        .when(isDel, (e) => e.bg(PAPER.dangerTint))
                        .when(isHunk, (e) => e.bg(PAPER.accentTint))
                        .font_family(MONO)
                        .text_size(11.5)
                        .text_color(isAdd ? PAPER.ok : isDel ? PAPER.danger : isHunk ? PAPER.accent : PAPER.inkSoft)
                        .child(ln || " ");
                    })
                  )
              : div().text_size(12.5).text_color(PAPER.stone).child("Diff içeriği boş.")
          )
        );
    }

    case "audit_findings": {
      const findings = block.findings || block.items || [];
      return surfaceCard()
        .child(slideHeading(block.title || s.findingsTitle, div().text_size(12).text_color(PAPER.stone).child(`${findings.length} bulgu`), "shield-check"))
        .child(hairline())
        .children(
          findings.map((f, idx) =>
            v_flex()
              .py(8)
              .gap(4)
              .child(
                h_flex()
                  .gap(8)
                  .items_baseline()
                  .flex_wrap()
                  .when(Boolean(f.id), (el) => el.child(div().font_family(MONO).text_size(11.5).text_color(PAPER.stone).child(String(f.id))))
                  .child(div().text_size(11.5).font_semibold().text_color(semanticInk(f.severity || "ORTA")).child(String(f.severity || "Orta")))
                  .child(div().text_size(11.5).font_medium().text_color(semanticInk(f.status || "KAPANDI")).child(String(f.status || "Kapandı")))
                  .child(div().flex_1().min_w(160).text_size(13.5).font_semibold().text_color(PAPER.ink).child(String(f.title || f.label || itemText(f))))
              )
              .when(Boolean(f.fix || f.detail), (el) => el.child(div().text_size(12.5).text_color(PAPER.inkSoft).child(String(f.fix || f.detail))))
              .when(idx < findings.length - 1, (el) => el.child(div().pt(6).child(hairline())))
          )
        );
    }

    case "security_scorecard":
      return v_flex()
        .w_full()
        .gap(10)
        .child(hairline())
        .child(
          h_flex()
            .gap(24)
            .py(4)
            .child(v_flex().child(div().font_family(SERIF).text_size(27).font_bold().text_color(PAPER.ok).child(String(block.closed ?? 0))).child(div().text_size(12).text_color(PAPER.stone).child("Kapanan")))
            .child(v_flex().child(div().font_family(SERIF).text_size(27).font_bold().text_color((block.open ?? 0) > 0 ? PAPER.warn : PAPER.ok).child(String(block.open ?? 0))).child(div().text_size(12).text_color(PAPER.stone).child("Açık")))
            .child(v_flex().child(div().font_family(SERIF).text_size(27).font_bold().text_color((block.secrets_leaked ?? 0) > 0 ? PAPER.danger : PAPER.ok).child(String(block.secrets_leaked ?? 0))).child(div().text_size(12).text_color(PAPER.stone).child("Sır sızıntısı")))
            .child(v_flex().child(div().font_family(SERIF).text_size(27).font_bold().text_color(semanticInk(block.risk_level || "DÜŞÜK")).child(String(block.risk_level || "Düşük"))).child(div().text_size(12).text_color(PAPER.stone).child("Kalan risk")))
        )
        .child(hairline())
        .when(Boolean(block.note), (el) => el.child(div().text_size(13).text_color(PAPER.inkSoft).child(String(block.note))));

    case "perf_waterfall": {
      const spans = block.spans || [];
      const maxEnd = Math.max(1, ...spans.map((sp) => (sp.start || 0) + (sp.duration || 0)));
      const unit = block.unit || "ms";
      return v_flex()
        .w_full()
        .gap(8)
        .child(subHeading(block.title || "Süre dağılımı", `${maxEnd} ${unit}`))
        .child(hairline())
        .children(
          spans.map((sp) => {
            const pct = Math.max(5, Math.min(100, Math.round(((sp.duration || 0) / maxEnd) * 100)));
            return h_flex()
              .w_full()
              .gap(10)
              .items_center()
              .py(3)
              .child(div().w(135).flex_none().truncate().text_size(12.5).text_color(PAPER.inkSoft).child(String(sp.label || "")))
              .child(div().flex_1().h(6).bg(PAPER.surface).child(div().h(6).w(`${pct}%`).bg(semanticInk(sp.tone || "accent"))))
              .child(div().w(56).flex_none().font_family(MONO).text_size(11.5).text_color(PAPER.stone).child(`${sp.duration} ${unit}`));
          })
        );
    }

    case "decision_card":
      return v_flex()
        .w_full()
        .gap(12)
        .child(slideHeading(block.question || "Karar seçenekleri"))
        .children(
          (block.options || []).map((o) =>
            insetAccentCard(
              o.recommended ? PAPER.accent : PAPER.ruleStrong,
              o.recommended ? PAPER.surfaceHigh : PAPER.bg,
              o.recommended ? PAPER.ruleStrong : PAPER.rule,
              v_flex()
                .flex_1()
                .min_w(0)
                .gap(6)
                .child(
                  h_flex()
                    .justify_between()
                    .items_baseline()
                    .gap(10)
                    .child(div().text_size(14.5).font_semibold().text_color(PAPER.ink).child(String(o.title || "")))
                    .when(Boolean(o.recommended), (el) => el.child(div().text_size(11.5).font_semibold().text_color(PAPER.accent).child(s.recommended)))
                )
                .when(Boolean(o.impact), (el) => el.child(div().text_size(13.5).text_color(PAPER.inkSoft).child(String(o.impact))))
                .when(Array.isArray(o.pros) && o.pros.length > 0, (el) =>
                  el.child(v_flex().gap(3).children(o.pros.map((p) => div().text_size(12.5).text_color(PAPER.ok).child(`+ ${p}`))))
                )
                .when(Array.isArray(o.cons) && o.cons.length > 0, (el) =>
                  el.child(v_flex().gap(3).children(o.cons.map((c) => div().text_size(12.5).text_color(PAPER.stone).child(`− ${c}`))))
                ),
              { rounded: 8, py: 12, pl: 8, pr: 12, gap: 10 }
            )
          )
        );

    case "assumptions_list": {
      const items = block.items || block.assumptions || [];
      return surfaceCard()
        .child(subHeading(block.title || s.assumpTitle))
        .child(hairline())
        .children(
          items.map((a, idx) => {
            const text = typeof a === "string" ? a : (a.assumption || a.title || itemText(a));
            const revert = typeof a === "object" ? (a.revert || a.undo || "") : "";
            return v_flex()
              .py(7)
              .gap(2)
              .child(div().text_size(13).text_color(PAPER.ink).child(String(text)))
              .when(Boolean(revert), (el) => el.child(div().text_size(12).text_color(PAPER.stone).child(`Geri almak için: ${revert}`)))
              .when(idx < items.length - 1, (el) => el.child(div().pt(5).child(hairline())));
          })
        );
    }

    case "risk_callout":
      return insetAccentCard(
        block.level === "YÜKSEK" ? PAPER.danger : PAPER.warn,
        block.level === "YÜKSEK" ? PAPER.dangerTint : PAPER.warnTint,
        PAPER.rule,
        v_flex()
          .flex_1()
          .min_w(0)
          .gap(4)
          .child(div().text_size(13.5).font_semibold().text_color(block.level === "YÜKSEK" ? PAPER.danger : PAPER.warn).child(String(block.title || "Dikkat")))
          .child(div().text_size(13).text_color(PAPER.ink).child(String(block.body || ""))),
        { rounded: 8, py: 10, pl: 8, pr: 12, gap: 10 }
      );

    case "deploy_status":
      return v_flex()
        .w_full()
        .gap(4)
        .py(4)
        .child(
          h_flex()
            .flex_wrap()
            .gap(10)
            .items_baseline()
            .child(div().text_size(12.5).font_semibold().text_color(block.healthy !== false ? PAPER.ok : PAPER.danger).child(`${block.env || "Canlı"}: ${block.healthy !== false ? "sağlıklı" : "sorunlu"}`))
            .when(Boolean(block.version), (el) => el.child(div().font_family(MONO).text_size(11.5).text_color(PAPER.stone).child(String(block.version))))
            .when(Boolean(block.url), (el) => el.child(textAction(String(block.url).replace(/^https?:\/\//, ""), `${keyPrefix}-dep`, () => { safeOpenExternal(block.url); }, { color: PAPER.accent })))
        )
        .when(Boolean(block.rollback), (el) => el.child(div().font_family(MONO).text_size(11).text_color(PAPER.faint).child(`Geri alma: ${block.rollback}`)));

    case "timeline": {
      const events = block.events || block.items || block.steps || [];
      return surfaceCard()
        .child(slideHeading(block.title || "Zaman çizelgesi", null, "clock"))
        .child(hairline())
        .children(
          events.map((ev) =>
            h_flex()
              .py(6)
              .gap(12)
              .items_baseline()
              .when(Boolean(ev.time), (el) => el.child(div().w(54).flex_none().font_family(MONO).text_size(11.5).text_color(PAPER.stone).child(String(ev.time))))
              .child(
                v_flex()
                  .flex_1()
                  .min_w(0)
                  .gap(2)
                  .child(div().text_size(13.5).font_medium().text_color(PAPER.ink).child(String(ev.title || ev.label || itemText(ev))))
                  .when(Boolean(ev.detail || ev.summary), (el) => el.child(div().text_size(12).text_color(PAPER.stone).child(String(ev.detail || ev.summary))))
              )
          )
        );
    }

    case "live_links": {
      const links = block.links || block.items || [];
      return h_flex()
        .w_full()
        .flex_wrap()
        .gap(12)
        .children(links.map((l, idx) => textAction(l.label || l.title || l.url, `${keyPrefix}-lnk-${idx}`, () => { safeOpenExternal(l.url); }, { color: PAPER.accent, iconRight: "external-link", iconSize: 11 })));
    }

    case "next_actions_picker": {
      const items = block.items || [];
      const selectedCount = items.filter((it) => view.selectedActions.has(it.id || it.title)).length;
      const activeItem = items.find((it) => (it.id || it.title) === view.hoveredAction)
        || items.find((it) => view.selectedActions.has(it.id || it.title))
        || items.find((it) => it.recommended)
        || items[0]
        || null;
      const activeIsChecked = activeItem ? view.selectedActions.has(activeItem.id || activeItem.title) : false;

      return v_flex()
        .w_full()
        .gap(12)
        .child(
          slideHeading(
            block.title || s.nextActionsTitle,
            div()
              .px(8)
              .py(2)
              .rounded(10)
              .when(selectedCount > 0, (e) => e.bg(PAPER.accentTint))
              .when(selectedCount === 0, (e) => e.bg(PAPER.surface))
              .text_size(11.5)
              .font_semibold()
              .text_color(selectedCount > 0 ? PAPER.accent : PAPER.stone)
              .child(selectedCount > 0 ? s.selectedCount(selectedCount) : `${items.length} seçenek`),
            "send"
          )
        )
        // Stationary zero-jump action list card (rows NEVER shift vertically on hover!)
        .child(
          v_flex()
            .w_full()
            .rounded(9)
            .bg(PAPER.surfaceHigh)
            .border_1()
            .border_color(PAPER.rule)
            .overflow_hidden()
            .children(
              items.map((it, idx) => {
                const aid = it.id || it.title;
                const checked = view.selectedActions.has(aid);
                const hovered = view.hoveredAction === aid;
                return v_flex()
                  .id(`${keyPrefix}-act-${idx}`)
                  .w_full()
                  .cursor_pointer()
                  .when(checked, (e) => e.bg(PAPER.accentTint))
                  .when(!checked && hovered, (e) => e.bg(PAPER.surface))
                  .on_hover((isHov, c2) => {
                    if (isHov) { view.hoveredAction = aid; c2.notify(); }
                    else if (view.hoveredAction === aid) { view.hoveredAction = null; c2.notify(); }
                  })
                  .on_click((_e, c2) => {
                    if (view.selectedActions.has(aid)) view.selectedActions.delete(aid);
                    else view.selectedActions.add(aid);
                    c2.notify();
                  })
                  .child(
                    h_flex()
                      .w_full()
                      .pl(6)
                      .pr(12)
                      .py(10)
                      .gap(10)
                      .items_center()
                      // Smooth native GPU opacity + height accent rail (zero layout jump!)
                      .child(
                        div()
                          .id(`${keyPrefix}-act-rail-${idx}`)
                          .w(3)
                          .h(checked || hovered ? 18 : 6)
                          .rounded(2)
                          .flex_none()
                          .bg(PAPER.accent)
                          .opacity(checked || hovered ? 1.0 : 0.0)
                          .transition("opacity", { duration: 150, easing: "ease-out" })
                          .spring("height", { response: 220, damping: 0.86 })
                      )
                      .child(
                        h_flex()
                          .size(17)
                          .flex_none()
                          .items_center()
                          .justify_center()
                          .rounded(4)
                          .border_1()
                          .border_color(checked ? PAPER.accent : hovered ? PAPER.accent : PAPER.ruleStrong)
                          .bg(checked ? PAPER.accent : PAPER.mat)
                          .when(checked, (e) => e.child(ic("check", 11, PAPER.bg)))
                      )
                      .child(
                        div()
                          .flex_1()
                          .min_w(0)
                          .text_size(13.5)
                          .font_medium()
                          .text_color(checked || hovered ? PAPER.ink : PAPER.inkSoft)
                          .child(String(it.title || ""))
                      )
                      .when(Boolean(it.recommended), (el) =>
                        el.child(
                          div()
                            .flex_none()
                            .px(7)
                            .py(1)
                            .rounded(8)
                            .bg(checked ? PAPER.surfaceHigh : PAPER.accentTint)
                            .text_size(11)
                            .font_semibold()
                            .text_color(PAPER.accent)
                            .child(s.recommended)
                        )
                      )
                  )
                  .when(idx < items.length - 1, (el) => el.child(hairline()));
              })
            )
        )
        // Dedicated fixed-position Editorial Detail Inspector (inset vertical pill rail — zero corner pinch!)
        .when(Boolean(activeItem), (el) =>
          el.child(
            insetAccentCard(
              activeIsChecked ? PAPER.ok : PAPER.accent,
              PAPER.surfaceHigh,
              PAPER.ruleStrong,
              v_flex()
                .flex_1()
                .min_w(0)
                .gap(4)
                .child(
                  h_flex()
                    .w_full()
                    .gap(7)
                    .items_center()
                    .justify_between()
                    .child(
                      h_flex()
                        .flex_1()
                        .min_w(0)
                        .gap(6)
                        .items_center()
                        .child(ic(activeIsChecked ? "circle-check" : "sparkles", 13.5, activeIsChecked ? PAPER.ok : PAPER.accent))
                        .child(div().flex_1().min_w(0).truncate().text_size(12.5).font_semibold().text_color(PAPER.ink).child(String(activeItem.title || "")))
                    )
                    .child(
                      div()
                        .flex_none()
                        .text_size(11)
                        .text_color(activeIsChecked ? PAPER.ok : PAPER.faint)
                        .child(activeIsChecked ? "Seçili · aşağıda hazır" : "Tıkla: seç")
                    )
                )
                .child(
                  div()
                    .pl(20)
                    .text_size(12.5)
                    .line_height("18px")
                    .text_color(PAPER.inkSoft)
                    .child(String(activeItem.detail || activeItem.prompt || "Seçtiğinde aşağıdaki talimat kutusu otomatik hazırlanır."))
                ),
              { rounded: 8, minH: 72, py: 11, pl: 8, pr: 13, gap: 10 }
            )
          )
        )
        // Embedded Live Prompt Composer — calm 1-row quick bar at 0 selection; full live composer once ≥1 selected!
        .child((() => {
          const extraNote = view.nextNoteInput ? view.nextNoteInput.value() : "";
          const composed = composeSelectedActionsPrompt(view.artifact, view.selectedActions, extraNote, view.lang);
          const hasContent = Boolean(composed.trim());
          const recItems = items.filter((it) => it.recommended);

          if (!hasContent) {
            return h_flex()
              .w_full()
              .px(12)
              .py(9)
              .rounded(8)
              .bg(PAPER.surfaceHigh)
              .border_1()
              .border_color(PAPER.rule)
              .items_center()
              .justify_between()
              .gap(10)
              .child(
                h_flex()
                  .flex_1()
                  .min_w(0)
                  .gap(7)
                  .items_center()
                  .child(ic("terminal", 13.5, PAPER.stone))
                  .child(div().flex_1().min_w(0).truncate().text_size(12.5).text_color(PAPER.stone).child(s.nextComposerEmpty))
              )
              .when(items.length > 0, (e) =>
                e.child(
                  h_flex()
                    .id(`${keyPrefix}-pick-rec`)
                    .flex_none()
                    .h(26)
                    .px(10)
                    .gap(5)
                    .rounded(6)
                    .items_center()
                    .bg(PAPER.accentTint)
                    .border_1()
                    .border_color(PAPER.accent)
                    .cursor_pointer()
                    .hover((st) => st.bg(PAPER.hover))
                    .on_mouse_down("left", (_ev, c2) => c2.stop_propagation())
                    .on_click((_ev, c2) => {
                      c2.stop_propagation();
                      const targets = recItems.length > 0 ? recItems : items.slice(0, 1);
                      targets.forEach((it) => view.selectedActions.add(it.id || it.title));
                      c2.notify();
                    })
                    .child(ic("sparkles", 11.5, PAPER.accent))
                    .child(div().text_size(11.5).font_semibold().text_color(PAPER.accent).child(recItems.length > 0 ? s.pickRecommended(recItems.length) : s.pickFirst))
                )
              );
          }

          return v_flex()
            .w_full()
            .p(12)
            .rounded(8)
            .bg(PAPER.surfaceHigh)
            .border_1()
            .border_color(PAPER.accent)
            .gap(9)
            .child(
              h_flex()
                .w_full()
                .items_center()
                .justify_between()
                .gap(8)
                .child(
                  h_flex()
                    .gap(6)
                    .items_center()
                    .child(ic("terminal", 13.5, PAPER.accent))
                    .child(div().text_size(12).font_semibold().text_color(PAPER.ink).child(s.nextComposerTitle))
                )
                .child(
                  div()
                    .id(`${keyPrefix}-clear-sel`)
                    .px(6)
                    .py(2)
                    .rounded(4)
                    .cursor_pointer()
                    .text_size(11.5)
                    .text_color(PAPER.stone)
                    .hover((st) => st.bg(PAPER.surface).text_color(PAPER.ink))
                    .on_mouse_down("left", (_ev, c2) => c2.stop_propagation())
                    .on_click((_ev, c2) => {
                      c2.stop_propagation();
                      view.selectedActions.clear();
                      if (view.nextNoteInput) view.nextNoteInput.set_value("");
                      c2.notify();
                    })
                    .child("Temizle")
                )
            )
            .child(
              div()
                .w_full()
                .px(11)
                .py(9)
                .rounded(6)
                .bg(PAPER.bg)
                .border_1()
                .border_color(PAPER.rule)
                .text_size(12.5)
                .line_height("18px")
                .text_color(PAPER.ink)
                .child(composed)
            )
            .child(
              h_flex()
                .w_full()
                .gap(7)
                .items_center()
                .when(Boolean(view.nextNoteInput), (e) =>
                  e.child(
                    Input.new(view.nextNoteInput)
                      .flex_1()
                      .min_w(120)
                      .h(30)
                      .px(9)
                      .rounded(6)
                      .border_1()
                      .border_color(PAPER.ruleStrong)
                      .bg(PAPER.bg)
                      .text_size(12)
                      .text_color(PAPER.ink)
                  )
                )
                .child(
                  h_flex()
                    .id(`${keyPrefix}-copy-prompt`)
                    .h(30)
                    .px(9)
                    .gap(5)
                    .flex_none()
                    .rounded(6)
                    .items_center()
                    .border_1()
                    .border_color(PAPER.rule)
                    .bg(PAPER.bg)
                    .cursor_pointer()
                    .hover((st) => st.bg(PAPER.surface))
                    .on_mouse_down("left", (_ev, c2) => c2.stop_propagation())
                    .on_click((_ev, c2) => {
                      c2.stop_propagation();
                      c2.write_to_clipboard(composed);
                      notify({ title: s.copiedToast, body: composed.slice(0, 80), level: "success" });
                    })
                    .child(ic("copy", 12.5, PAPER.stone))
                    .child(div().text_size(12).font_medium().text_color(PAPER.inkSoft).child(s.copyBtn))
                )
                .child(
                  h_flex()
                    .id(`${keyPrefix}-send-term`)
                    .h(30)
                    .px(12)
                    .gap(5)
                    .flex_none()
                    .rounded(6)
                    .items_center()
                    .cursor_pointer()
                    .bg(PAPER.ink)
                    .hover((st) => st.bg("#332E27"))
                    .on_mouse_down("left", (_ev, c2) => c2.stop_propagation())
                    .on_click((_ev, c2) => {
                      c2.stop_propagation();
                      c2.spawn(async (acx) => view.sendNextActionsToTerminal(acx));
                    })
                    .child(ic("send", 12, PAPER.bg))
                    .child(div().text_size(12).font_medium().text_color(PAPER.bg).child(s.sendBtn))
                )
            );
        })());
    }

    case "artifact_notes":
      return surfaceCard()
        .child(subHeading(block.title || s.notesTitle))
        .children((block.items || []).map((n) => h_flex().gap(7).items_start().child(div().mt(3).child(ic("arrow-right", 12, PAPER.accent))).child(div().flex_1().min_w(0).text_size(13).text_color(PAPER.stone).child(String(n)))));

    // === 14 NEW RICH COMPONENTS (FULL GPUI PARITY!) ===
    case "comparison_table": {
      const headers = block.headers || [];
      const rows = block.rows || [];
      const recCol = typeof block.recommended_col === "number" ? block.recommended_col : -1;
      // Narrow column 1 on 3-column comparison tables when labels are compact so columns 2 & 3 breathe!
      const col0MaxLen = Math.max(
        String(headers[0] || "").length,
        ...rows.map((r) => String(Array.isArray(r) ? (r[0] ?? "") : "").length)
      );
      const compactCol0 = headers.length === 3 && col0MaxLen <= 28;
      const col0W = (view.paneWidth || 640) < 520 ? 104 : 124;

      const cellBox = (isFirst, isRec, isHeader = false, isLastRow = false) => {
        const el = compactCol0 && isFirst
          ? div().w(col0W).flex_none()
          : div().flex_1().min_w(0);
        el.px(9).py(isHeader ? 7 : 6);
        if (isRec) {
          el.bg(PAPER.accentTint);
          if (isHeader) el.rounded_t(6);
          if (isLastRow) el.rounded_b(6);
        }
        return el;
      };

      const cellNode = (val, isFirst, isRec, isLastRow) => {
        const str = String(val ?? "").trim();
        let inner;
        if (str === "✓" || str === "PASS" || str === "Evet") {
          inner = h_flex().gap(4).items_center().child(ic("circle-check", 14, PAPER.ok)).when(str === "Evet", (e) => e.child(div().text_size(12).text_color(PAPER.ok).child("Evet")));
        } else if (str === "✕" || str === "FAIL" || str === "Hayır") {
          inner = h_flex().gap(4).items_center().child(ic("x-circle", 14, PAPER.danger)).when(str === "Hayır", (e) => e.child(div().text_size(12).text_color(PAPER.danger).child("Hayır")));
        } else {
          inner = div().text_size(12.5).line_height("18px").when(isFirst, (e) => e.font_semibold().text_color(PAPER.ink)).when(!isFirst, (e) => e.text_color(PAPER.inkSoft)).child(str);
        }
        return cellBox(isFirst, isRec, false, isLastRow).child(inner);
      };

      return surfaceCard()
        .child(slideHeading(block.title || "Karşılaştırma", null, "table"))
        .child(
          v_flex()
            .w_full()
            .border_t_1()
            .border_color(PAPER.ruleStrong)
            .child(
              h_flex()
                .w_full()
                .items_stretch()
                .bg(PAPER.surface)
                .border_b_1()
                .border_color(PAPER.ruleStrong)
                .children(headers.map((h, i) =>
                  cellBox(i === 0, i === recCol, true, false).child(
                    h_flex()
                      .gap(4)
                      .items_center()
                      .child(div().text_size(11.5).font_semibold().text_color(i === recCol ? PAPER.accent : PAPER.stone).child(String(h || "")))
                      .when(i === recCol, (e) => e.child(ic("check", 11.5, PAPER.accent)))
                  )
                ))
            )
            .children(rows.map((r, rIdx) => {
              const isLast = rIdx === rows.length - 1;
              return h_flex()
                .w_full()
                .items_stretch()
                .when(!isLast, (e) => e.border_b_1().border_color(PAPER.rule))
                .children((Array.isArray(r) ? r : []).map((c, i) => cellNode(c, i === 0, i === recCol, isLast)));
            }))
        );
    }

    case "flow_diagram": {
      const steps = block.steps || block.nodes || [];
      const els = [];
      steps.forEach((st, idx) => {
        if (idx > 0) els.push(div().flex_none().child(ic("arrow-right", 16, PAPER.ruleStrong)));
        els.push(
          v_flex()
            .flex_1()
            .min_w(110)
            .p(10)
            .rounded(7)
            .bg(PAPER.bg)
            .border_1()
            .border_color(st.tone ? semanticInk(st.tone) : PAPER.ruleStrong)
            .gap(4)
            .child(ic(st.icon || "zap", 15, st.tone ? semanticInk(st.tone) : PAPER.accent))
            .child(div().text_size(12.5).font_semibold().text_color(PAPER.ink).child(String(st.title || st.label || "")))
            .when(Boolean(st.sub || st.detail), (e) => e.child(div().text_size(11.5).text_color(PAPER.stone).child(String(st.sub || st.detail))))
        );
      });
      return surfaceCard()
        .child(slideHeading(block.title || "Akış şeması", null, "git-branch"))
        .child(h_flex().w_full().flex_wrap().items_center().gap(8).children(els));
    }

    case "metric_delta": {
      const items = block.items || [];
      return surfaceCard()
        .child(slideHeading(block.title || "Önce → Sonra değişim", null, "bar-chart"))
        .children(items.map((m) => {
          const pct = typeof m.pct === "number" ? Math.max(0, Math.min(100, m.pct)) : null;
          const col = semanticInk(m.tone || "ok");
          return v_flex()
            .w_full()
            .gap(4)
            .py(4)
            .child(
              h_flex()
                .w_full()
                .flex_wrap()
                .justify_between()
                .items_center()
                .gap(8)
                .child(div().text_size(13).font_semibold().text_color(PAPER.ink).child(String(m.label || "")))
                .child(
                  h_flex()
                    .gap(6)
                    .items_center()
                    .child(div().font_family(MONO).text_size(12).text_color(PAPER.stone).child(String(m.before ?? "")))
                    .child(ic("arrow-right", 12, PAPER.stone))
                    .child(div().font_family(MONO).text_size(12.5).font_bold().text_color(col).child(String(m.after ?? "")))
                    .when(Boolean(m.delta), (e) => e.child(div().px(6).py(1).rounded(8).bg(m.tone === "danger" ? PAPER.dangerTint : m.tone === "warn" ? PAPER.warnTint : PAPER.okTint).text_size(11).font_semibold().text_color(col).child(String(m.delta))))
                )
            )
            .when(pct !== null, (e) =>
              e.child(div().w_full().h(6).rounded(3).bg(PAPER.surface).child(div().h(6).rounded(3).w(`${pct}%`).bg(col)))
            )
            .when(Boolean(m.hint), (e) => e.child(div().text_size(11.5).text_color(PAPER.stone).child(String(m.hint))));
        }));
    }

    case "bar_chart": {
      const items = block.items || [];
      const maxVal = Math.max(1, ...items.map((x) => Number(x.max || x.value || 0)));
      const unit = block.unit ? ` ${block.unit}` : "";
      return surfaceCard()
        .child(slideHeading(block.title || "Dağılım", null, "bar-chart"))
        .children(items.map((it) => {
          const pct = Math.max(3, Math.min(100, Math.round((Number(it.value || 0) / maxVal) * 100)));
          return h_flex()
            .w_full()
            .gap(10)
            .items_center()
            .py(3)
            .child(div().w(125).flex_none().truncate().text_size(12.5).font_medium().text_color(PAPER.inkSoft).child(String(it.label || "")))
            .child(div().flex_1().h(7).rounded(3).bg(PAPER.surface).child(div().h(7).rounded(3).w(`${pct}%`).bg(semanticInk(it.tone || "accent"))))
            .child(div().w(62).flex_none().font_family(MONO).text_size(11.5).text_color(PAPER.stone).child(`${it.value ?? 0}${unit}`));
        }));
    }

    case "env_matrix": {
      const envs = block.envs || block.items || [];
      return surfaceCard()
        .child(slideHeading(block.title || "Ortam ve makine durumu", null, "server"))
        .child(
          cardGrid(
            envs.map((env) => {
              const st = normStatus(env.status);
              const col = semanticInk(st);
              const icName = st === "PASS" ? "circle-check" : st === "FAIL" ? "x-circle" : st === "WARN" ? "alert-triangle" : "clock";
              return v_flex()
                .flex_1()
                .min_w(0)
                .p(10)
                .rounded(7)
                .bg(PAPER.bg)
                .border_1()
                .border_color(PAPER.rule)
                .gap(4)
                .child(
                  h_flex()
                    .justify_between()
                    .items_center()
                    .child(h_flex().gap(5).items_center().child(ic("server", 13, PAPER.stone)).child(div().text_size(12.5).font_semibold().text_color(PAPER.ink).child(String(env.name || ""))))
                    .child(h_flex().gap(4).items_center().child(ic(icName, 13, col)).child(div().text_size(11.5).font_semibold().text_color(col).child(st === "PASS" ? "Hazır" : st === "FAIL" ? "Hata" : st === "WARN" ? "Uyarı" : "Bekliyor")))
                )
                .when(Boolean(env.version), (e) => e.child(div().font_family(MONO).text_size(11).text_color(PAPER.stone).child(String(env.version))))
                .when(Boolean(env.detail), (e) => e.child(div().text_size(12).text_color(PAPER.inkSoft).child(String(env.detail))));
            }),
            envs.length === 4 ? 2 : null,
            10,
            view.paneWidth
          )
        );
    }

    case "milestone_progress": {
      const phases = block.phases || block.items || [];
      const done = phases.filter((p) => p.status === "done").length;
      return surfaceCard()
        .child(slideHeading(block.title || "İlerleme durumu", div().px(8).py(2).rounded(10).bg(PAPER.okTint).text_size(11.5).font_semibold().text_color(PAPER.ok).child(`${done} / ${phases.length} tamam`), "list-checks"))
        .child(
          h_flex()
            .w_full()
            .gap(4)
            .h(7)
            .children(phases.map((p) =>
              div().flex_1().h(7).rounded(3).bg(p.status === "done" ? PAPER.ok : p.status === "active" ? PAPER.accent : PAPER.surface)
            ))
        )
        .child(
          cardGrid(
            phases.map((p, idx) => {
              const col = p.status === "done" ? PAPER.ok : p.status === "active" ? PAPER.accent : PAPER.stone;
              const icName = p.status === "done" ? "circle-check" : p.status === "active" ? "zap" : "clock";
              return v_flex()
                .flex_1()
                .min_w(0)
                .p(8)
                .rounded(6)
                .bg(PAPER.bg)
                .border_1()
                .border_color(PAPER.rule)
                .gap(2)
                .child(h_flex().gap(5).items_center().child(ic(icName, 13, col)).child(div().text_size(12).font_semibold().text_color(col).child(`${idx + 1}. ${p.label || ""}`)))
                .when(Boolean(p.note), (e) => e.child(div().text_size(11.5).text_color(PAPER.stone).child(String(p.note))));
            }),
            phases.length === 4 ? 2 : null,
            8,
            view.paneWidth
          )
        );
    }

    case "impact_strip": {
      const items = block.items || [];
      return cardGrid(
        items.map((it) =>
          v_flex()
            .flex_1()
            .min_w(0)
            .p(12)
            .rounded(8)
            .bg(PAPER.surfaceHigh)
            .border_1()
            .border_color(PAPER.rule)
            .gap(4)
            .child(h_flex().gap(6).items_center().child(ic(it.icon || "sparkles", 14, semanticInk(it.tone || "accent"))).child(div().text_size(11.5).font_semibold().text_color(PAPER.stone).child(String(it.label || ""))))
            .child(div().font_family(SERIF).text_size(17).font_bold().text_color(it.tone ? semanticInk(it.tone) : PAPER.ink).child(String(it.verdict || "")))
            .when(Boolean(it.detail), (e) => e.child(div().text_size(12).line_height("17px").text_color(PAPER.inkSoft).child(String(it.detail))))
        ),
        items.length === 4 ? 2 : null,
        10,
        view.paneWidth
      );
    }

    case "bento_cards": {
      const items = block.items || [];
      const cols = items.length === 4 ? 2 : (block.columns === 3 && items.length >= 3 ? 3 : 2);
      return v_flex()
        .w_full()
        .gap(10)
        .when(Boolean(block.title), (e) => e.child(slideHeading(block.title, null, "layers")))
        .child(
          cardGrid(
            items.map((it) => {
              const col = it.tone ? semanticInk(it.tone) : PAPER.accent;
              return v_flex()
                .flex_1()
                .min_w(0)
                .p(12)
                .rounded(8)
                .bg(PAPER.surfaceHigh)
                .border_1()
                .border_color(PAPER.rule)
                .gap(5)
                .child(
                  h_flex()
                    .justify_between()
                    .items_center()
                    .child(h_flex().gap(5).items_center().child(ic(it.icon || "sparkles", 14, col)).when(Boolean(it.eyebrow), (e) => e.child(div().text_size(11.5).text_color(PAPER.stone).child(String(it.eyebrow)))))
                    .when(Boolean(it.tag), (e) => e.child(div().px(6).py(1).rounded(8).bg(PAPER.accentTint).text_size(11).font_semibold().text_color(col).child(String(it.tag))))
                )
                .child(div().text_size(13.5).font_semibold().text_color(PAPER.ink).child(String(it.title || "")))
                .when(it.value != null, (e) => e.child(div().font_family(SERIF).text_size(21).font_bold().text_color(it.tone ? col : PAPER.ink).child(String(it.value))))
                .when(Boolean(it.body), (e) => e.child(div().text_size(12.5).line_height("17px").text_color(PAPER.inkSoft).child(String(it.body))))
                .when(typeof it.meter_pct === "number", (e) =>
                  e.child(div().mt(3).w_full().h(6).rounded(3).bg(PAPER.surface).child(div().h(6).rounded(3).w(`${Math.max(0, Math.min(100, it.meter_pct))}%`).bg(col)))
                );
            }),
            cols,
            10,
            view.paneWidth
          )
        );
    }

    case "link_cards": {
      const items = block.items || [];
      return v_flex()
        .w_full()
        .gap(8)
        .when(Boolean(block.title), (e) => e.child(slideHeading(block.title, null, "external-link")))
        .child(
          cardGrid(
            items.map((l, idx) =>
              h_flex()
                .id(`${keyPrefix}-lc-${idx}`)
                .flex_1()
                .min_w(0)
                .p(11)
                .rounded(8)
                .bg(PAPER.surfaceHigh)
                .border_1()
                .border_color(PAPER.rule)
                .gap(10)
                .items_center()
                .cursor_pointer()
                .hover((st) => st.border_color(PAPER.accent).bg(PAPER.mat))
                .on_click(() => { if (l.url) safeOpenExternal(l.url); })
                .child(h_flex().size(30).rounded(6).flex_none().items_center().justify_center().bg(PAPER.accentTint).child(ic(l.icon || "globe", 15, PAPER.accent)))
                .child(
                  v_flex()
                    .flex_1()
                    .min_w(0)
                    .gap(2)
                    .child(div().truncate().text_size(13).font_semibold().text_color(PAPER.ink).child(String(l.label || l.url || "")))
                    .child(div().truncate().text_size(11.5).text_color(PAPER.stone).child(String(l.desc || l.host || String(l.url || "").replace(/^https?:\/\//, ""))))
                )
                .child(ic("external-link", 13, PAPER.stone))
            ),
            items.length === 1 ? 1 : 2,
            10,
            view.paneWidth
          )
        );
    }

    case "callout_quote": {
      const toneCol = block.tone ? semanticInk(block.tone) : PAPER.accent;
      const isTech = Boolean(block.mono) || isTechnicalErrorQuote(block.quote);
      const cardBg = isTech && block.tone === "danger" ? PAPER.dangerTint : PAPER.surfaceHigh;
      return insetAccentCard(
        toneCol,
        cardBg,
        PAPER.rule,
        h_flex()
          .flex_1()
          .min_w(0)
          .gap(11)
          .items_start()
          .child(div().mt(2).child(ic(block.icon || (isTech ? "terminal" : "quote"), 16, toneCol)))
          .child(
            v_flex()
              .flex_1()
              .min_w(0)
              .gap(4)
              .when(Boolean(block.label), (e) => e.child(div().text_size(11.5).font_semibold().text_color(toneCol).child(String(block.label))))
              .child(
                isTech
                  ? div().font_family(MONO).text_size(12.5).line_height("19px").text_color(PAPER.ink).child(String(block.quote || ""))
                  : div().font_family(SERIF).text_size(15.5).line_height("22px").text_color(PAPER.ink).child(String(block.quote || ""))
              )
              .when(Boolean(block.author), (e) => e.child(div().text_size(12).text_color(PAPER.stone).child(`— ${block.author}`)))
          ),
        { rounded: 8, py: 12, pl: 8, pr: 13, gap: 10 }
      );
    }

    case "tree_map": {
      const renderNodes = (nodes, depth = 0) => (nodes || []).flatMap((n) => {
        const isDir = n.kind === "dir" || (Array.isArray(n.children) && n.children.length > 0);
        const row = h_flex()
          .pl(depth * 16)
          .py(3)
          .gap(7)
          .items_center()
          .child(ic(isDir ? "folder" : "file-code", 13, isDir ? PAPER.accent : PAPER.stone))
          .child(div().font_family(MONO).text_size(12).font_medium().text_color(PAPER.ink).child(String(n.name || "")))
          .when(Boolean(n.note), (e) => e.child(div().flex_1().min_w(0).truncate().text_size(11.5).text_color(PAPER.stone).child(String(n.note))));
        return [row, ...(isDir && n.children?.length ? renderNodes(n.children, depth + 1) : [])];
      });
      return surfaceCard()
        .child(slideHeading(block.title || "Yapı ağacı", null, "folder"))
        .child(v_flex().w_full().gap(1).children(renderNodes(block.nodes || [])));
    }

    case "annotated_shot": {
      const am = mediaEntry(view, block.path);
      const rel = am ? (am.thumbRel || am.rel) : null;
      const pins = Array.isArray(block.pins) ? block.pins : [];
      const hPx = Math.max(210, Math.min(340, Math.round((view.paneHeight || 760) - 340)));
      const openAnnotLb = () => {
        if (am) view.openLightbox([{ rel, fullRel: am.rel, fullAbs: am.fullAbs, w: am.w, h: am.h, tall: am.tall, caption: block.caption || block.title || "" }], 0);
      };
      return v_flex()
        .w_full()
        .gap(12)
        .child(
          slideHeading(
            block.title || "İşaretli ekran görüntüsü",
            rel
              ? h_flex()
                  .gap(8)
                  .items_center()
                  .when(Boolean(am?.tall), (e) => e.child(tallBadge(am)))
                  .child(textAction(s.zoom, `${keyPrefix}-an-zm`, openAnnotLb, { icon: "maximize-2" }))
              : null,
            "map-pin"
          )
        )
        .child(
          div()
            .id(`${keyPrefix}-an-img`)
            .w_full()
            .h(hPx)
            .p(8)
            .rounded(7)
            .flex()
            .items_center()
            .justify_center()
            .bg(PAPER.mat)
            .border_1()
            .border_color(PAPER.rule)
            .overflow_hidden()
            .cursor_pointer()
            .on_click(openAnnotLb)
            .child(rel ? image(rel).w_full().h(hPx - 16) : mediaPlaceholder(view, block.path, s))
        )
        .when(pins.length > 0, (el) =>
          el.child(
            cardGrid(
              pins.map((p, idx) =>
                h_flex()
                  .flex_1()
                  .min_w(0)
                  .p(9)
                  .rounded(7)
                  .bg(PAPER.surfaceHigh)
                  .border_1()
                  .border_color(PAPER.rule)
                  .gap(9)
                  .items_start()
                  .child(h_flex().size(20).rounded(10).flex_none().items_center().justify_center().bg(PAPER.accent).text_size(11).font_bold().text_color(PAPER.bg).child(String(idx + 1)))
                  .child(
                    v_flex()
                      .flex_1()
                      .min_w(0)
                      .gap(2)
                      .child(div().text_size(12.5).font_semibold().text_color(PAPER.ink).child(String(p.label || p.title || "")))
                      .when(Boolean(p.detail || p.text), (e) => e.child(div().text_size(11.5).text_color(PAPER.stone).child(String(p.detail || p.text))))
                  )
              ),
              pins.length === 4 ? 2 : null,
              8,
              view.paneWidth
            )
          )
        );
    }

    case "qa_accordion": {
      const qaItems = block.items || block.questions || [];
      return surfaceCard()
        .child(slideHeading(block.title || "Akla takılanlar", null, "help-circle"))
        .children(qaItems.map((qa, idx) => {
          const qid = `${keyPrefix}-qa-${idx}`;
          const defaultOpen = qaItems.length <= 3 || idx === 0;
          const expanded = view.isExpanded(qid, defaultOpen);
          return v_flex()
            .w_full()
            .child(
              h_flex()
                .id(qid)
                .w_full()
                .py(8)
                .px(4)
                .gap(8)
                .items_center()
                .cursor_pointer()
                .hover((st) => st.bg(PAPER.surface))
                .on_click((_e, c2) => { view.toggleExpand(qid, defaultOpen); c2.notify(); })
                .child(ic("message-circle", 14, PAPER.accent))
                .child(div().flex_1().min_w(0).text_size(13).font_semibold().text_color(PAPER.ink).child(String(qa.q || qa.question || "")))
                .child(div().text_size(11.5).text_color(PAPER.faint).child(expanded ? "Gizle" : "Aç"))
            )
            .when(expanded, (e) => e.child(div().pb(10).pl(26).text_size(12.5).line_height("18px").text_color(PAPER.inkSoft).child(String(qa.a || qa.answer || ""))))
            .when(idx < qaItems.length - 1, (e) => e.child(hairline()));
        }));
    }

    case "custom_html": {
      const hasFallback = Boolean(block.fallback_summary) || (Array.isArray(block.fallback_bullets) && block.fallback_bullets.length > 0);
      const autoText = !hasFallback ? stripHtmlPreview(block.html) : "";
      return surfaceCard()
        .child(
          slideHeading(
            block.title || "Özel interaktif sahne",
            textAction("Tarayıcıda aç", `${keyPrefix}-cx-open`, (_ev, c2) => { c2.spawn(async () => view.openInBrowser()); }, { primary: true, icon: "globe" }),
            "sparkles"
          )
        )
        .when(Boolean(block.fallback_summary), (e) => e.child(div().text_size(13.5).line_height("20px").text_color(PAPER.inkSoft).child(String(block.fallback_summary))))
        .when(Array.isArray(block.fallback_bullets) && block.fallback_bullets.length > 0, (e) =>
          e.child(
            v_flex()
              .gap(5)
              .children(block.fallback_bullets.map((line) =>
                h_flex().gap(8).items_start().child(div().mt(3).child(ic("arrow-right", 12, PAPER.accent))).child(boldLeadText(itemText(line), PAPER.inkSoft, 13))
              ))
          )
        )
        .when(Boolean(autoText), (e) => e.child(div().p(10).rounded(6).bg(PAPER.bg).border_1().border_color(PAPER.rule).text_size(12.5).line_height("18px").text_color(PAPER.inkSoft).child(autoText)))
        .child(div().text_size(11.5).text_color(PAPER.stone).child("Bu kartta özel HTML/SVG sahne var — tam interaktif görünüm için yukarıdan Tarayıcıda aç'a tıkla."));
    }

    default: {
      // Universal Graceful Fallback Card — NEVER return null or leave a blank slide on unknown block types!
      const title = block.title || block.headline || block.name || String(t).replace(/_/g, " ");
      const summary = block.summary || block.body || block.text || block.detail || block.quote || "";
      const rawArr = block.items || block.rows || block.bullets || block.files || block.entries || block.lines || [];
      const lines = Array.isArray(rawArr) ? rawArr.map(itemText).filter(Boolean).slice(0, 12) : [];
      return surfaceCard()
        .child(slideHeading(title, null, "layers"))
        .when(Boolean(summary), (e) => e.child(div().text_size(13).line_height("19px").text_color(PAPER.inkSoft).child(String(summary))))
        .when(lines.length > 0, (e) =>
          e.child(
            v_flex()
              .gap(5)
              .children(lines.map((ln) =>
                h_flex().gap(8).items_start().child(div().mt(3).child(ic("arrow-right", 12, PAPER.accent))).child(boldLeadText(ln, PAPER.inkSoft, 13))
              ))
          )
        );
    }
  }
}
