// Editorial Sepia Native GPUI Component Library (28 Catalog Components).
// Craft standards:
// - Real Charter editorial serif headlines + calm SF Pro body + SF Mono technical metadata
// - Warm cotton sepia paper (#F4EFE6), deep espresso ink (#1C1915), single burnt terracotta accent (#B8502C)
// - Every Story slide fits cleanly on ONE screen with framed museum-mat imagery and zero clutter

import { div, image } from "gpui-kit";
import { v_flex, h_flex, Editor, EditorState } from "gpui-base";
import { exec } from "herdr";
import { tr } from "./i18n.js";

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

export function semanticInk(tone) {
  if (tone === "ok" || tone === "PASS" || tone === "TAMAMLANDI" || tone === "KAPANDI" || tone === "DÜŞÜK") return PAPER.ok;
  if (tone === "danger" || tone === "FAIL" || tone === "DIŞ ENGEL" || tone === "KRİTİK") return PAPER.danger;
  if (tone === "warn" || tone === "PARTIAL" || tone === "KARAR HAZIR" || tone === "YÜKSEK" || tone === "AÇIK" || tone === "ORTA") return PAPER.warn;
  if (tone === "accent") return PAPER.accent;
  return PAPER.stone;
}

export function hairline() {
  return div().w_full().h(1).flex_none().bg(PAPER.rule);
}

export function textAction(label, id, onClick, opts = {}) {
  const active = Boolean(opts.active);
  const primary = Boolean(opts.primary);
  const color = primary ? PAPER.bg : active ? PAPER.accent : (opts.color || PAPER.stone);
  const el = div()
    .id(id)
    .flex_none()
    .px(primary ? 12 : 8)
    .py(primary ? 4 : 3)
    .rounded(4)
    .cursor_pointer()
    .text_size(12)
    .font_medium()
    .text_color(color)
    .when(primary, (e) => e.bg(PAPER.ink).hover((s) => s.bg("#332E27")))
    .when(!primary && active, (e) => e.bg(PAPER.accentTint))
    .when(!primary && !active, (e) => e.hover((s) => s.bg(PAPER.surface).text_color(PAPER.ink)))
    .on_click(onClick)
    .child(String(label));
  if (opts.tooltip) el.tooltip(opts.tooltip);
  return el;
}

function slideHeading(title, rightNode = null) {
  return h_flex()
    .w_full()
    .flex_wrap()
    .items_baseline()
    .justify_between()
    .gap(10)
    .child(div().flex_1().min_w(140).font_family(SERIF).text_size(21).font_bold().text_color(PAPER.ink).child(String(title)))
    .when(Boolean(rightNode), (el) => el.child(rightNode));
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
  if (git.branch) parts.push({ text: git.branch, mono: true, color: PAPER.inkSoft });
  if (git.commit) parts.push({ text: git.commit, mono: true, color: PAPER.stone });
  if (git.main_merged === true) parts.push({ text: s.onMain, color: PAPER.ok, bold: true });
  else if (git.main_merged === false) parts.push({ text: s.notOnMain, color: PAPER.warn, bold: true });
  if (git.pushed === true) parts.push({ text: s.pushed, color: PAPER.stone });
  else if (git.pushed === false) parts.push({ text: s.localOnly, color: PAPER.warn });
  if (git.clean === false) parts.push({ text: s.dirtyTree, color: PAPER.warn });

  const children = [];
  parts.forEach((p, idx) => {
    if (idx > 0) children.push(div().text_size(11).text_color(PAPER.ruleStrong).child("/"));
    children.push(
      div()
        .text_size(12)
        .when(Boolean(p.mono), (e) => e.font_family(MONO).text_size(11.5))
        .when(Boolean(p.bold), (e) => e.font_semibold())
        .text_color(p.color)
        .child(p.text)
    );
  });
  if (git.pr_url) {
    children.push(div().text_size(11).text_color(PAPER.ruleStrong).child("/"));
    children.push(textAction("PR'ı aç", "git-pr-open", () => exec("open", [git.pr_url]), { color: PAPER.accent }));
  }
  if (git.deploy_url) {
    children.push(div().text_size(11).text_color(PAPER.ruleStrong).child("/"));
    children.push(textAction(git.deploy_url.replace(/^https?:\/\//, ""), "git-dep-open", () => exec("open", [git.deploy_url]), { color: PAPER.accent }));
  }

  return v_flex()
    .w_full()
    .gap(6)
    .child(h_flex().w_full().flex_wrap().items_center().gap(7).children(children))
    .when(Boolean(git.cli_warning), (el) =>
      el.child(
        div()
          .w_full()
          .pl(10)
          .py(6)
          .border_l_2()
          .border_color(PAPER.danger)
          .bg(PAPER.dangerTint)
          .text_size(12)
          .text_color(PAPER.danger)
          .child(git.cli_warning)
      )
    );
}

function boldLeadText(text, textColor = PAPER.inkSoft, size = 13.5) {
  const s = String(text || "");
  const idx = s.indexOf(":");
  if (idx > 1 && idx <= 32 && !s.slice(0, idx).includes("http")) {
    const head = s.slice(0, idx);
    const tail = s.slice(idx + 1).trim();
    return v_flex()
      .flex_1()
      .min_w(0)
      .gap(1)
      .child(div().text_size(size).font_semibold().text_color(PAPER.ink).child(head))
      .when(Boolean(tail), (el) => el.child(div().text_size(size - 0.5).text_color(textColor).child(tail)));
  }
  return div().flex_1().min_w(0).text_size(size).text_color(textColor).child(s);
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

    case "bluf_summary":
      return v_flex()
        .w_full()
        .gap(10)
        .when(Boolean(block.headline) && !opts.hideHeadline, (el) =>
          el.child(div().text_size(14.5).font_medium().text_color(PAPER.ink).child(String(block.headline)))
        )
        .when(Array.isArray(block.bullets) && block.bullets.length > 0, (el) =>
          el.child(
            v_flex()
              .gap(6)
              .children(
                block.bullets.slice(0, 4).map((line) =>
                  h_flex()
                    .gap(9)
                    .items_start()
                    .child(div().mt(1).text_size(12).text_color(PAPER.accent).child("—"))
                    .child(boldLeadText(line, PAPER.inkSoft, 13))
                )
              )
          )
        );

    case "kpi_strip": {
      const items = block.items || [];
      return v_flex()
        .w_full()
        .gap(8)
        .child(hairline())
        .child(
          h_flex()
            .w_full()
            .flex_wrap()
            .gap(20)
            .py(2)
            .children(
              items.map((k) =>
                v_flex()
                  .min_w(90)
                  .gap(2)
                  .child(
                    div()
                      .font_family(SERIF)
                      .text_size(27)
                      .font_bold()
                      .text_color(k.tone && k.tone !== "neutral" ? semanticInk(k.tone) : PAPER.ink)
                      .child(String(k.value ?? ""))
                  )
                  .child(div().text_size(12).font_medium().text_color(PAPER.inkSoft).child(String(k.label || "")))
                  .when(Boolean(k.hint), (el) => el.child(div().text_size(11).text_color(PAPER.stone).child(String(k.hint))))
              )
            )
        )
        .child(hairline());
    }

    case "proof_matrix": {
      const rows = block.rows || [];
      const passCount = rows.filter((r) => r.result === "PASS").length;
      return v_flex()
        .w_full()
        .gap(8)
        .child(slideHeading(block.title || s.proofTitle, div().text_size(12.5).font_semibold().text_color(passCount === rows.length ? PAPER.ok : PAPER.warn).child(`${passCount} / ${rows.length} geçti`)))
        .child(hairline())
        .child(
          v_flex()
            .gap(0)
            .children(
              rows.map((r, idx) => {
                const res = r.result || "PASS";
                const mark = res === "PASS" ? "✓" : res === "FAIL" ? "✕" : "◐";
                return v_flex()
                  .w_full()
                  .child(
                    h_flex()
                      .w_full()
                      .py(8)
                      .gap(10)
                      .items_start()
                      .child(div().w(16).flex_none().text_size(13).font_bold().text_color(semanticInk(res)).child(mark))
                      .child(
                        v_flex()
                          .flex_1()
                          .min_w(0)
                          .gap(2)
                          .child(div().text_size(13.5).font_medium().text_color(PAPER.ink).child(String(r.claim || "")))
                          .when(Boolean(r.evidence), (el) => el.child(div().text_size(12).text_color(PAPER.stone).child(String(r.evidence))))
                      )
                  )
                  .when(idx < rows.length - 1, (el) => el.child(hairline()));
              })
            )
        );
    }

    case "unverified_gaps": {
      const items = (block.items || []).filter(Boolean);
      const isClear = items.length === 0;
      return v_flex()
        .w_full()
        .pl(14)
        .pr(12)
        .py(11)
        .rounded(3)
        .border_l_2()
        .border_color(isClear ? PAPER.ok : PAPER.warn)
        .bg(isClear ? PAPER.okTint : PAPER.warnTint)
        .gap(6)
        .child(
          h_flex()
            .justify_between()
            .items_baseline()
            .child(div().text_size(13).font_semibold().text_color(isClear ? PAPER.ok : PAPER.warn).child(block.title || s.gapsTitle))
            .child(div().text_size(11.5).text_color(PAPER.stone).child(isClear ? "Açık nokta yok" : `${items.length} açık nokta`))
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
                    .child(div().text_size(12).text_color(PAPER.warn).child("—"))
                    .child(boldLeadText(x, PAPER.ink, 13))
                )
              )
          )
        );
    }

    case "check_suite": {
      const checks = block.checks || [];
      return v_flex()
        .w_full()
        .gap(6)
        .child(subHeading(block.title || s.checksTitle))
        .child(hairline())
        .children(
          checks.map((c, idx) => {
            const cid = `${keyPrefix}-chk-${idx}`;
            const expanded = view.expandedIds.has(cid);
            const res = c.result || "PASS";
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
                  .cursor_pointer()
                  .hover((st) => st.bg(PAPER.surface))
                  .on_click((_e, c2) => { view.toggleExpand(cid); c2.notify(); })
                  .child(div().w(14).text_size(12.5).font_bold().text_color(semanticInk(res)).child(res === "PASS" ? "✓" : "✕"))
                  .child(div().flex_1().min_w(0).text_size(13).font_medium().text_color(PAPER.ink).child(String(c.name || "")))
                  .when(Boolean(c.duration), (el) => el.child(div().text_size(11.5).text_color(PAPER.stone).child(String(c.duration))))
                  .child(div().text_size(11.5).text_color(PAPER.faint).child(expanded ? "Gizle" : "Çıktı"))
              )
              .when(expanded, (el) =>
                el.child(
                  v_flex()
                    .mb(8)
                    .p(10)
                    .bg(PAPER.surface)
                    .border_l_2()
                    .border_color(PAPER.ruleStrong)
                    .gap(5)
                    .when(Boolean(c.command), (e2) => e2.child(div().font_family(MONO).text_size(11.5).text_color(PAPER.ink).child(`$ ${c.command}`)))
                    .when(Boolean(c.output), (e2) => e2.child(div().font_family(MONO).text_size(11.5).text_color(PAPER.inkSoft).child(String(c.output).slice(0, 1200))))
                )
              )
              .child(hairline());
          })
        );
    }

    case "command_receipt":
      return v_flex()
        .w_full()
        .gap(6)
        .child(subHeading(block.title || "Komut kanıtı", `exit ${block.exit_code ?? 0}`, (block.exit_code ?? 0) === 0 ? "ok" : "danger"))
        .child(
          v_flex()
            .p(10)
            .bg(PAPER.surface)
            .border_l_2()
            .border_color((block.exit_code ?? 0) === 0 ? PAPER.ok : PAPER.danger)
            .gap(5)
            .child(div().font_family(MONO).text_size(11.5).text_color(PAPER.ink).child(`$ ${block.command || ""}`))
            .when(Boolean(block.output), (el) => el.child(div().font_family(MONO).text_size(11.5).text_color(PAPER.inkSoft).child(String(block.output).slice(0, 1400))))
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
      const frames = block.frames || [];
      if (frames.length === 0) return null;
      const cur = Math.max(0, Math.min(frames.length - 1, view.scrubIndex[keyPrefix] ?? 0));
      const frame = frames[cur];
      const rel = view.mediaMap.get(frame.path) || null;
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
          .map((f, i) => ({ rel: view.mediaMap.get(f.path), caption: f.caption || `Kare ${i + 1}`, tag: f.tag || "" }))
          .filter((x) => Boolean(x.rel));
        if (lbImgs.length > 0) view.openLightbox(lbImgs, Math.min(cur, lbImgs.length - 1));
      };

      const filmstrip = frames.slice(0, 48).map((f, idx) => {
        const fRel = view.mediaMap.get(f.path);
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
                : div().text_size(12.5).text_color(PAPER.stone).child(s.preloading)
            )
        )
        // Clean editorial caption + expand
        .child(
          h_flex()
            .w_full()
            .items_baseline()
            .justify_between()
            .gap(10)
            .child(
              h_flex()
                .flex_1()
                .min_w(0)
                .gap(8)
                .items_baseline()
                .when(Boolean(frame.tag), (el) => el.child(div().text_size(12).font_semibold().text_color(PAPER.accent).child(String(frame.tag))))
                .child(div().flex_1().min_w(0).truncate().text_size(13.5).font_medium().text_color(PAPER.ink).child(String(frame.caption || `Kare ${cur + 1}`)))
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
      const bRel = view.mediaMap.get(block.before?.path);
      const aRel = view.mediaMap.get(block.after?.path);
      const lb = [];
      if (bRel) lb.push({ rel: bRel, caption: `${s.before}: ${block.before?.caption || ""}` });
      if (aRel) lb.push({ rel: aRel, caption: `${s.after}: ${block.after?.caption || ""}` });

      const baMode = view.baMode[keyPrefix] || "both"; // "both" | "flip" | "before" | "after"
      const flipAfter = Boolean(view.baFlip[keyPrefix]);
      const stackedPair = (view.paneWidth || 640) < 520;
      const singleH = Math.max(220, Math.min(350, Math.round((view.paneHeight || 760) - 310)));
      const pairH = stackedPair
        ? Math.max(150, Math.min(200, Math.round(((view.paneHeight || 760) - 390) / 2)))
        : Math.max(175, Math.min(225, Math.round((view.paneHeight || 760) - 430)));
      const notes = Array.isArray(block.notes) ? block.notes.filter(Boolean) : [];

      const framedImg = (label, tone, rel, caption, hPx, lbIdx, cid, extraHover = null) =>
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
              .items_baseline()
              .child(div().text_size(12.5).font_semibold().text_color(tone === "ok" ? PAPER.ok : PAPER.stone).child(label))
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
              .child(rel ? image(rel).w_full().h(hPx - 16) : div().text_size(12).text_color(PAPER.faint).child(s.preloading))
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
              .child(framedImg(s.before, "neutral", bRel, block.before?.caption, pairH, 0, `${keyPrefix}-ba-0`))
              .child(framedImg(s.after, "ok", aRel, block.after?.caption, pairH, 1, `${keyPrefix}-ba-1`))
          )
        )
        .when(baMode === "flip", (el) =>
          el.child(
            framedImg(
              flipAfter ? `${s.after} (aktif)` : `${s.before} (aktif)`,
              flipAfter ? "ok" : "neutral",
              flipAfter ? aRel : bRel,
              flipAfter ? block.after?.caption : block.before?.caption,
              singleH,
              flipAfter ? 1 : 0,
              `${keyPrefix}-ba-flip`,
              (hov, c2) => { view.baFlip[keyPrefix] = hov; c2.notify(); }
            )
          )
        )
        .when(baMode === "before", (el) =>
          el.child(framedImg(s.before, "neutral", bRel, block.before?.caption, singleH, 0, `${keyPrefix}-ba-solo-0`))
        )
        .when(baMode === "after", (el) =>
          el.child(framedImg(s.after, "ok", aRel, block.after?.caption, singleH, 1, `${keyPrefix}-ba-solo-1`))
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
            const rel = st.image ? view.mediaMap.get(st.image) : null;
            return v_flex()
              .gap(6)
              .pb(10)
              .child(
                h_flex()
                  .gap(8)
                  .items_baseline()
                  .child(div().font_family(SERIF).text_size(15).font_bold().text_color(PAPER.accent).child(`${st.step ?? idx + 1}.`))
                  .child(div().flex_1().min_w(0).text_size(14).font_semibold().text_color(PAPER.ink).child(String(st.title || "")))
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
                    .on_click(() => view.openLightbox([{ rel, caption: `${st.step ?? idx + 1}. ${st.title || ""}` }], 0))
                    .child(image(rel).w_full().h(180))
                )
              )
              .child(hairline());
          })
        );

    case "media_gallery": {
      const items = block.items || [];
      const lb = items.map((it, i) => ({ rel: view.mediaMap.get(it.path), caption: it.caption || `Görsel ${i + 1}` })).filter((x) => Boolean(x.rel));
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
                const rel = view.mediaMap.get(it.path);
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
                      .child(rel ? image(rel).w(156).h(96) : h_flex().size_full().items_center().justify_center().text_size(11).text_color(PAPER.faint).child("…"))
                  )
                  .child(
                    h_flex()
                      .justify_between()
                      .gap(4)
                      .child(div().flex_1().min_w(0).truncate().text_size(11.5).text_color(PAPER.inkSoft).child(String(it.caption || `#${idx + 1}`)))
                      .when(Boolean(it.recommended), (el) => el.child(div().text_size(11).font_semibold().text_color(PAPER.accent).child(s.recommended)))
                  );
              })
            )
        );
    }

    case "media_clip": {
      const posterRel = block.poster ? view.mediaMap.get(block.poster) : null;
      const absClip = view.resolveAssetPath(block.path);
      return v_flex()
        .w_full()
        .gap(10)
        .child(slideHeading(block.title || "Video kaydı", block.duration ? div().text_size(12).text_color(PAPER.stone).child(block.duration) : null))
        .when(Boolean(posterRel), (el) => el.child(div().p(6).rounded(5).bg(PAPER.mat).border_1().border_color(PAPER.rule).overflow_hidden().child(image(posterRel).w_full().h(220))))
        .child(h_flex().child(textAction("Kaydı oynat", `${keyPrefix}-play`, () => { if (absClip) exec("open", [absClip]); }, { primary: true })));
    }

    case "file_changes": {
      const cid = `${keyPrefix}-files`;
      const files = block.files || [];
      const expanded = view.expandedIds.has(cid);
      return v_flex()
        .w_full()
        .gap(6)
        .child(
          h_flex()
            .id(cid)
            .w_full()
            .py(6)
            .items_center()
            .justify_between()
            .cursor_pointer()
            .hover((st) => st.bg(PAPER.surface))
            .on_click((_e, c2) => { view.toggleExpand(cid); c2.notify(); })
            .child(div().text_size(13).font_semibold().text_color(PAPER.inkSoft).child(`${s.filesTitle} (${files.length})`))
            .child(div().text_size(12).text_color(PAPER.stone).child(expanded ? "Gizle" : "Göster"))
        )
        .when(expanded, (el) =>
          el.child(
            v_flex()
              .gap(0)
              .child(hairline())
              .children(
                files.map((f) =>
                  v_flex()
                    .py(7)
                    .gap(2)
                    .child(
                      h_flex()
                        .justify_between()
                        .gap(8)
                        .child(div().flex_1().min_w(0).truncate().font_family(MONO).text_size(11.5).text_color(PAPER.ink).child(String(f.path || "")))
                        .child(
                          h_flex()
                            .gap(6)
                            .child(div().font_family(MONO).text_size(11).text_color(PAPER.ok).child(`+${f.added ?? 0}`))
                            .child(div().font_family(MONO).text_size(11).text_color(PAPER.danger).child(`-${f.removed ?? 0}`))
                        )
                    )
                    .when(Boolean(f.why), (e2) => e2.child(div().text_size(12).text_color(PAPER.stone).child(String(f.why))))
                    .child(hairline())
                )
              )
          )
        );
    }

    case "key_diff": {
      const cid = `${keyPrefix}-diff`;
      const expanded = view.expandedIds.has(cid);
      let edState = view.diffEditors.get(cid);
      if (expanded && !edState) {
        edState = EditorState.new({ language: "diff", readonly: true, value: String(block.diff || "") });
        view.diffEditors.set(cid, edState);
      }
      return v_flex()
        .w_full()
        .gap(6)
        .child(
          h_flex()
            .id(cid)
            .w_full()
            .py(6)
            .items_center()
            .justify_between()
            .cursor_pointer()
            .hover((st) => st.bg(PAPER.surface))
            .on_click((_e, c2) => { view.toggleExpand(cid); c2.notify(); })
            .child(div().text_size(13).font_semibold().text_color(PAPER.inkSoft).child(`${block.title || s.diffTitle}${block.file ? ` (${block.file})` : ""}`))
            .child(div().text_size(12).text_color(PAPER.stone).child(expanded ? "Gizle" : "Aç"))
        )
        .when(expanded && Boolean(edState), (el) =>
          el.child(div().w_full().h(190).border_1().border_color(PAPER.ruleStrong).bg(PAPER.surfaceHigh).child(Editor.new(edState).size_full()))
        );
    }

    case "audit_findings":
      return v_flex()
        .w_full()
        .gap(8)
        .child(slideHeading(block.title || s.findingsTitle, div().text_size(12).text_color(PAPER.stone).child(`${(block.findings || []).length} bulgu`)))
        .child(hairline())
        .children(
          (block.findings || []).map((f) =>
            v_flex()
              .py(9)
              .gap(4)
              .child(
                h_flex()
                  .gap(8)
                  .items_baseline()
                  .flex_wrap()
                  .when(Boolean(f.id), (el) => el.child(div().font_family(MONO).text_size(11.5).text_color(PAPER.stone).child(String(f.id))))
                  .child(div().text_size(11.5).font_semibold().text_color(semanticInk(f.severity || "ORTA")).child(String(f.severity || "Orta")))
                  .child(div().text_size(11.5).font_medium().text_color(semanticInk(f.status || "KAPANDI")).child(String(f.status || "Kapandı")))
                  .child(div().flex_1().min_w(160).text_size(13.5).font_semibold().text_color(PAPER.ink).child(String(f.title || "")))
              )
              .when(Boolean(f.fix), (el) => el.child(div().text_size(12.5).text_color(PAPER.inkSoft).child(String(f.fix))))
              .child(hairline())
          )
        );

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
            v_flex()
              .w_full()
              .pl(14)
              .pr(12)
              .py(12)
              .rounded(3)
              .border_l_2()
              .border_color(o.recommended ? PAPER.accent : PAPER.ruleStrong)
              .bg(o.recommended ? PAPER.surfaceHigh : PAPER.bg)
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
              )
          )
        );

    case "assumptions_list":
      return v_flex()
        .w_full()
        .gap(6)
        .child(subHeading(block.title || s.assumpTitle))
        .child(hairline())
        .children(
          (block.items || []).map((a) =>
            v_flex()
              .py(7)
              .gap(2)
              .child(div().text_size(13).text_color(PAPER.ink).child(String(a.assumption || "")))
              .when(Boolean(a.revert), (el) => el.child(div().text_size(12).text_color(PAPER.stone).child(`Geri almak için: ${a.revert}`)))
              .child(hairline())
          )
        );

    case "risk_callout":
      return v_flex()
        .w_full()
        .pl(14)
        .pr(12)
        .py(10)
        .rounded(3)
        .border_l_2()
        .border_color(block.level === "YÜKSEK" ? PAPER.danger : PAPER.warn)
        .bg(block.level === "YÜKSEK" ? PAPER.dangerTint : PAPER.warnTint)
        .gap(4)
        .child(div().text_size(13.5).font_semibold().text_color(block.level === "YÜKSEK" ? PAPER.danger : PAPER.warn).child(String(block.title || "Dikkat")))
        .child(div().text_size(13).text_color(PAPER.ink).child(String(block.body || "")));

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
            .when(Boolean(block.url), (el) => el.child(textAction(String(block.url).replace(/^https?:\/\//, ""), `${keyPrefix}-dep`, () => exec("open", [block.url]), { color: PAPER.accent })))
        )
        .when(Boolean(block.rollback), (el) => el.child(div().font_family(MONO).text_size(11).text_color(PAPER.faint).child(`Geri alma: ${block.rollback}`)));

    case "timeline":
      return v_flex()
        .w_full()
        .gap(6)
        .child(subHeading(block.title || "Zaman çizelgesi"))
        .child(hairline())
        .children(
          (block.events || []).map((ev) =>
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
                  .child(div().text_size(13.5).font_medium().text_color(PAPER.ink).child(String(ev.title || "")))
                  .when(Boolean(ev.detail), (el) => el.child(div().text_size(12).text_color(PAPER.stone).child(String(ev.detail))))
              )
          )
        );

    case "live_links":
      return h_flex()
        .w_full()
        .flex_wrap()
        .gap(12)
        .children((block.links || []).map((l, idx) => textAction(l.label || l.url, `${keyPrefix}-lnk-${idx}`, () => exec("open", [l.url]), { color: PAPER.accent })));

    case "next_actions_picker": {
      const items = block.items || [];
      const selectedCount = items.filter((it) => view.selectedActions.has(it.id || it.title)).length;
      return v_flex()
        .w_full()
        .gap(10)
        .child(
          slideHeading(
            block.title || s.nextActionsTitle,
            div().text_size(12).font_medium().text_color(selectedCount > 0 ? PAPER.accent : PAPER.stone).child(selectedCount > 0 ? s.selectedCount(selectedCount) : "Detay için üzerine gel")
          )
        )
        .child(hairline())
        .child(
          v_flex()
            .gap(0)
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
                  .px(8)
                  .py(10)
                  .gap(6)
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
                      .gap(11)
                      .items_center()
                      .child(
                        h_flex()
                          .size(16)
                          .flex_none()
                          .items_center()
                          .justify_center()
                          .rounded(3)
                          .border_1()
                          .border_color(checked ? PAPER.ink : PAPER.ruleStrong)
                          .bg(checked ? PAPER.ink : PAPER.mat)
                          .text_size(11)
                          .font_bold()
                          .text_color(PAPER.bg)
                          .child(checked ? "✓" : "")
                      )
                      .child(div().flex_1().min_w(0).text_size(14).font_medium().text_color(PAPER.ink).child(String(it.title || "")))
                      .when(Boolean(it.recommended), (el) => el.child(div().text_size(11.5).font_semibold().text_color(PAPER.accent).child(s.recommended)))
                  )
                  .when((hovered || checked) && Boolean(it.detail), (el) =>
                    el.child(
                      div()
                        .ml(27)
                        .pl(10)
                        .py(3)
                        .border_l_2()
                        .border_color(checked ? PAPER.accent : PAPER.ruleStrong)
                        .text_size(12.5)
                        .text_color(PAPER.inkSoft)
                        .child(String(it.detail))
                    )
                  )
                  .child(hairline());
              })
            )
        );
    }

    case "artifact_notes":
      return v_flex()
        .w_full()
        .gap(6)
        .child(subHeading(block.title || s.notesTitle))
        .children((block.items || []).map((n) => div().text_size(13).text_color(PAPER.stone).child(`— ${n}`)));

    default:
      return null;
  }
}
