// Authentic ui-sdk.dev Sepia Editorial Story Deck HTML compiler.
// Respects ui-sdk.dev/web@0.css natively by configuring its --ui-* design tokens on warm sepia paper
// (zero electric AI blue, zero pill-soup, crisp editorial New York / Georgia typography).

import fs from "node:fs";
import path from "node:path";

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
  if (status === "TAMAMLANDI") return { label: "Tamamlandı", cls: "tone-ok" };
  if (status === "KARAR HAZIR") return { label: "Karar hazır", cls: "tone-warn" };
  return { label: "Dış engel", cls: "tone-danger" };
}

function renderQuietGit(git) {
  if (!git) return "";
  const parts = [];
  if (git.branch) parts.push(`<span class="mono">${esc(git.branch)}</span>`);
  if (git.commit) parts.push(`<span class="mono stone">${esc(git.commit)}</span>`);
  if (git.main_merged === true) parts.push(`<span class="tone-ok strong">Main'de</span>`);
  else if (git.main_merged === false) parts.push(`<span class="tone-warn strong">Main'de değil</span>`);
  if (git.pushed === true) parts.push(`<span class="stone">Gönderildi</span>`);
  else if (git.pushed === false) parts.push(`<span class="tone-warn">Sadece yerel</span>`);
  if (git.clean === false) parts.push(`<span class="tone-warn">Commit bekleyen dosya var</span>`);
  if (git.pr_url) parts.push(`<a class="link" href="${esc(git.pr_url)}" target="_blank" rel="noreferrer">PR'ı aç</a>`);
  if (git.deploy_url) parts.push(`<a class="link" href="${esc(git.deploy_url)}" target="_blank" rel="noreferrer">${esc(git.deploy_url.replace(/^https?:\/\//, ""))}</a>`);
  const warn = git.cli_warning ? `<div class="callout callout-danger">${esc(git.cli_warning)}</div>` : "";
  return `<div class="git-line">${parts.join('<span class="sep">/</span>')}</div>${warn}`;
}

function boldLeadHtml(text) {
  const s = String(text || "");
  const idx = s.indexOf(":");
  if (idx > 1 && idx <= 32 && !s.slice(0, idx).includes("http")) {
    return `<strong>${esc(s.slice(0, idx + 1))}</strong> ${esc(s.slice(idx + 1).trim())}`;
  }
  return esc(s);
}

function renderBlock(b, ctx, opts = {}) {
  switch (b.type) {
    case "verdict_hero":
      return `<section class="block"><h2 class="serif-h1">${esc(b.headline)}</h2>${b.subtitle ? `<p class="lead">${esc(b.subtitle)}</p>` : ""}</section>`;

    case "git_delivery":
      return `<section class="block">${renderQuietGit(b)}</section>`;

    case "bluf_summary":
      return `<section class="block">
        ${b.headline && !opts.hideHeadline ? `<p class="lead-strong">${esc(b.headline)}</p>` : ""}
        ${Array.isArray(b.bullets) && b.bullets.length ? `<ul class="dash-list">${b.bullets.slice(0, 4).map((x) => `<li>${boldLeadHtml(x)}</li>`).join("")}</ul>` : ""}
      </section>`;

    case "kpi_strip":
      return `<section class="block kpi-band">${(b.items || []).map((k) => `
        <div class="kpi-item">
          <div class="kpi-num tone-${esc(k.tone || "ink")}">${esc(k.value)}</div>
          <div class="kpi-label">${esc(k.label)}</div>
          ${k.hint ? `<div class="kpi-hint">${esc(k.hint)}</div>` : ""}
        </div>`).join("")}</section>`;

    case "proof_matrix": {
      const rows = b.rows || [];
      const pass = rows.filter((r) => r.result === "PASS").length;
      return `<section class="block">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Kanıtlananlar")}</h2><span class="${pass === rows.length ? "tone-ok" : "tone-warn"} strong small">${pass} / ${rows.length} geçti</span></div>
        <div class="hairline-list">${rows.map((r) => {
          const res = r.result || "PASS";
          const mark = res === "PASS" ? "✓" : res === "FAIL" ? "✕" : "◐";
          const cls = res === "PASS" ? "tone-ok" : res === "FAIL" ? "tone-danger" : "tone-warn";
          return `<div class="row-item">
            <span class="row-mark ${cls}">${mark}</span>
            <div>
              <div class="row-title">${esc(r.claim)}</div>
              ${r.evidence ? `<div class="row-sub">${esc(r.evidence)}</div>` : ""}
            </div>
          </div>`;
        }).join("")}</div>
      </section>`;
    }

    case "unverified_gaps": {
      const items = (b.items || []).filter(Boolean);
      if (!items.length) {
        return `<section class="block callout callout-ok">
          <div class="callout-head"><strong>${esc(b.title || "Kanıtlanamayanlar")}</strong><span class="small">Açık nokta yok</span></div>
          <p>Tüm hedefler canlı doğrulandı, açıkta kalan nokta yok.</p>
        </section>`;
      }
      return `<section class="block callout callout-warn">
        <div class="callout-head"><strong>${esc(b.title || "Kanıtlanamayanlar")}</strong><span class="small">${items.length} açık nokta</span></div>
        <ul class="dash-list">${items.map((x) => `<li>${boldLeadHtml(x)}</li>`).join("")}</ul>
      </section>`;
    }

    case "check_suite":
      return `<section class="block">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Otomatik kontroller")}</h2></div>
        <ui-accordion multiple>
          ${(b.checks || []).map((c, idx) => `
            <ui-accordion-item value="chk-${idx}">
              <ui-accordion-trigger class="ui-acc-btn">
                <span class="${c.result === "PASS" ? "tone-ok" : "tone-danger"} strong">${c.result === "PASS" ? "✓" : "✕"}</span>
                <span class="grow">${esc(c.name)}</span>
                <span class="stone small">${esc(c.duration || "")}</span>
              </ui-accordion-trigger>
              <ui-accordion-content class="ui-acc-panel">
                ${c.command ? `<div class="mono small">$ ${esc(c.command)}</div>` : ""}
                ${c.output ? `<pre class="code-strip">${esc(c.output)}</pre>` : ""}
              </ui-accordion-content>
            </ui-accordion-item>`).join("")}
        </ui-accordion>
      </section>`;

    case "command_receipt":
      return `<section class="block">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Komut kanıtı")}</h2><span class="${(b.exit_code ?? 0) === 0 ? "tone-ok" : "tone-danger"} mono small">exit ${esc(b.exit_code ?? 0)}</span></div>
        <pre class="code-strip">$ ${esc(b.command)}${b.output ? `\n${esc(b.output)}` : ""}</pre>
      </section>`;

    case "api_probe":
      return `<section class="block">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Canlı uç nokta doğrulamaları")}</h2></div>
        <div class="hairline-list">${(b.probes || []).map((p) => `
          <div class="row-item">
            <span class="mono strong ${p.pass !== false ? "tone-ok" : "tone-danger"}">${esc(p.status)}</span>
            <div>
              <div class="mono small">${esc(p.method)} ${esc(p.path)}</div>
              ${p.expected ? `<div class="row-sub">${esc(p.expected)}</div>` : ""}
            </div>
          </div>`).join("")}</div>
      </section>`;

    case "mcp_tool_matrix":
      return `<section class="block">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "MCP araç doğrulamaları")}</h2></div>
        <div class="hairline-list">${(b.tools || []).map((m) => `
          <div class="row-item">
            <span class="strong ${m.status === "PASS" ? "tone-ok" : "tone-danger"}">${m.status === "PASS" ? "✓" : "✕"}</span>
            <div>
              <div class="mono small">${esc(m.name)} ${m.latency_ms != null ? `<span class="stone">(${esc(m.latency_ms)} ms)</span>` : ""}</div>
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
      return `<section class="block scrub-block" data-frames='${esc(JSON.stringify(frames))}'>
        <div class="sec-head">
          <h2 class="serif-h2">${esc(b.title || "Görsel tur")}</h2>
          <span class="stone small"><strong class="scrub-idx">1</strong> / ${frames.length} · <span class="preload-status">Hazırlanıyor…</span></span>
        </div>
        <div class="scrub-stage">
          <img class="scrub-img" src="${esc(first.src)}" alt="${esc(first.caption)}" />
        </div>
        <div class="scrub-caption">
          <span class="scrub-tag">${esc(first.tag)}</span>
          <span class="scrub-cap grow">${esc(first.caption)}</span>
          <button type="button" class="text-btn scrub-zoom">Büyüt</button>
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
      return `<section class="block">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Önce ve sonra")}</h2></div>
        <div class="ba-grid">
          <figure class="ba-col" data-lb="${bLb}">
            <div class="ba-label stone">Önce</div>
            <img src="${esc(bSrc)}" alt="Önce" />
            <figcaption>${esc(b.before?.caption || "")}</figcaption>
          </figure>
          <figure class="ba-col" data-lb="${aLb}">
            <div class="ba-label tone-ok">Sonra</div>
            <img src="${esc(aSrc)}" alt="Sonra" />
            <figcaption>${esc(b.after?.caption || "")}</figcaption>
          </figure>
        </div>
        ${notes.length ? `<div class="ba-notes"><div class="small stone strong">Görselde ne değişti?</div><ul class="dash-list">${notes.map((n) => `<li>${boldLeadHtml(n)}</li>`).join("")}</ul></div>` : ""}
      </section>`;
    }

    case "story_steps":
      return `<section class="block">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Adım adım akış")}</h2></div>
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
      return `<section class="block">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Görsel seçkisi")}</h2><span class="stone small">${(b.items || []).length} görsel</span></div>
        <div class="gal-grid">${(b.items || []).map((it, i) => {
          const src = resolveImgSrc(it.path, ctx);
          ctx.preloadUrls.push(src);
          ctx.lightboxImages.push({ src, caption: it.caption || `Görsel ${i + 1}` });
          return `<figure class="gal-col${it.recommended ? " rec" : ""}" data-lb="${ctx.lightboxImages.length - 1}">
            <img src="${esc(src)}" alt="" />
            <figcaption>${esc(it.caption || "")}${it.recommended ? ` <span class="accent strong">Önerilen</span>` : ""}</figcaption>
          </figure>`;
        }).join("")}</div>
      </section>`;

    case "media_clip": {
      const src = resolveImgSrc(b.path, ctx);
      const poster = b.poster ? resolveImgSrc(b.poster, ctx) : "";
      return `<section class="block">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Video kaydı")}</h2></div>
        <video controls playsinline preload="metadata" ${poster ? `poster="${esc(poster)}"` : ""} class="clip-video"><source src="${esc(src)}" type="video/mp4" /></video>
      </section>`;
    }

    case "file_changes":
      return `<section class="block">
        <ui-collapsible>
          <ui-collapsible-trigger class="ui-acc-btn">
            <span class="strong grow">Değişen dosyalar (${(b.files || []).length})</span>
            <span class="stone small">Göster</span>
          </ui-collapsible-trigger>
          <ui-collapsible-content class="ui-acc-panel">
            <div class="hairline-list">${(b.files || []).map((f) => `
              <div class="file-line">
                <span class="mono small grow">${esc(f.path)}</span>
                <span class="mono small tone-ok">+${esc(f.added ?? 0)}</span>
                <span class="mono small tone-danger">-${esc(f.removed ?? 0)}</span>
                ${f.why ? `<div class="row-sub full">${esc(f.why)}</div>` : ""}
              </div>`).join("")}</div>
          </ui-collapsible-content>
        </ui-collapsible>
      </section>`;

    case "key_diff":
      return `<section class="block">
        <ui-collapsible>
          <ui-collapsible-trigger class="ui-acc-btn">
            <span class="strong grow">${esc(b.title || "Kritik fark")}${b.file ? ` (${esc(b.file)})` : ""}</span>
            <span class="stone small">Aç</span>
          </ui-collapsible-trigger>
          <ui-collapsible-content class="ui-acc-panel"><pre class="code-strip">${esc(b.diff)}</pre></ui-collapsible-content>
        </ui-collapsible>
      </section>`;

    case "audit_findings":
      return `<section class="block">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Bulgular")}</h2><span class="stone small">${(b.findings || []).length} bulgu</span></div>
        <div class="hairline-list">${(b.findings || []).map((f) => `
          <div class="row-item">
            <span class="mono small stone">${esc(f.id || "")}</span>
            <div>
              <div class="row-title"><strong>${esc(f.title)}</strong> <span class="small ${f.status === "KAPANDI" ? "tone-ok" : "tone-warn"}">${esc(f.status || "")}</span></div>
              ${f.fix ? `<div class="row-sub">${esc(f.fix)}</div>` : ""}
            </div>
          </div>`).join("")}</div>
      </section>`;

    case "security_scorecard":
      return `<section class="block kpi-band">
        <div class="kpi-item"><div class="kpi-num tone-ok">${esc(b.closed ?? 0)}</div><div class="kpi-label">Kapanan</div></div>
        <div class="kpi-item"><div class="kpi-num ${(b.open ?? 0) > 0 ? "tone-warn" : "tone-ok"}">${esc(b.open ?? 0)}</div><div class="kpi-label">Açık</div></div>
        <div class="kpi-item"><div class="kpi-num ${(b.secrets_leaked ?? 0) > 0 ? "tone-danger" : "tone-ok"}">${esc(b.secrets_leaked ?? 0)}</div><div class="kpi-label">Sır sızıntısı</div></div>
        <div class="kpi-item"><div class="kpi-num tone-ok">${esc(b.risk_level || "Düşük")}</div><div class="kpi-label">Kalan risk</div></div>
      </section>`;

    case "perf_waterfall": {
      const spans = b.spans || [];
      const maxEnd = Math.max(1, ...spans.map((s) => (s.start || 0) + (s.duration || 0)));
      return `<section class="block">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Süre dağılımı")}</h2><span class="stone small">${maxEnd} ${esc(b.unit || "ms")}</span></div>
        <div class="wf-list">${spans.map((s) => `
          <div class="wf-row">
            <span>${esc(s.label)}</span>
            <div class="wf-track"><div class="wf-bar" style="width:${Math.max(4, Math.round(((s.duration || 0) / maxEnd) * 100))}%"></div></div>
            <span class="mono small stone">${esc(s.duration)} ${esc(b.unit || "ms")}</span>
          </div>`).join("")}</div>
      </section>`;
    }

    case "decision_card":
      return `<section class="block">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.question || "Karar seçenekleri")}</h2></div>
        <div class="dec-stack">${(b.options || []).map((o) => `
          <div class="dec-opt${o.recommended ? " rec" : ""}">
            <div class="dec-head"><strong>${esc(o.title)}</strong>${o.recommended ? `<span class="accent strong small">Önerilen</span>` : ""}</div>
            ${o.impact ? `<p class="dec-impact">${esc(o.impact)}</p>` : ""}
            ${Array.isArray(o.pros) && o.pros.length ? `<ul class="mini-list tone-ok">${o.pros.map((p) => `<li>+ ${esc(p)}</li>`).join("")}</ul>` : ""}
            ${Array.isArray(o.cons) && o.cons.length ? `<ul class="mini-list stone">${o.cons.map((c) => `<li>− ${esc(c)}</li>`).join("")}</ul>` : ""}
          </div>`).join("")}</div>
      </section>`;

    case "assumptions_list":
      return `<section class="block">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Sormadan yapılan varsayımlar")}</h2></div>
        <div class="hairline-list">${(b.items || []).map((a) => `<div class="step-row"><div class="row-title">${esc(a.assumption)}</div>${a.revert ? `<div class="row-sub">Geri almak için: ${esc(a.revert)}</div>` : ""}</div>`).join("")}</div>
      </section>`;

    case "risk_callout":
      return `<section class="block callout ${b.level === "YÜKSEK" ? "callout-danger" : "callout-warn"}"><strong>${esc(b.title)}</strong><p>${esc(b.body)}</p></section>`;

    case "deploy_status":
      return `<section class="block small"><span class="${b.healthy !== false ? "tone-ok" : "tone-danger"} strong">${esc(b.env || "Canlı")}: ${b.healthy !== false ? "sağlıklı" : "sorunlu"}</span>${b.url ? ` · <a class="link" href="${esc(b.url)}" target="_blank" rel="noreferrer">${esc(b.url.replace(/^https?:\/\//, ""))}</a>` : ""}</section>`;

    case "timeline":
      return `<section class="block">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Zaman çizelgesi")}</h2></div>
        <ui-timeline class="hairline-list">${(b.events || []).map((ev) => `<div class="row-item"><span class="mono small stone">${esc(ev.time || "")}</span><div><div class="row-title">${esc(ev.title)}</div>${ev.detail ? `<div class="row-sub">${esc(ev.detail)}</div>` : ""}</div></div>`).join("")}</ui-timeline>
      </section>`;

    case "live_links":
      return `<section class="block"><ui-toolbar class="git-line">${(b.links || []).map((l) => `<a class="link" href="${esc(l.url)}" target="_blank" rel="noreferrer">${esc(l.label)}</a>`).join('<span class="sep">/</span>')}</ui-toolbar></section>`;

    case "next_actions_picker":
      return `<section class="block picker-block">
        <div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Buradan sonra ne yapalım?")}</h2><span class="stone small"><span class="pick-count">0</span> seçili</span></div>
        <div class="hairline-list">${(b.items || []).map((it) => `
          <label class="pick-row" data-prompt="${esc(it.prompt || it.title)}">
            <input type="checkbox" class="pick-chk" />
            <div class="grow">
              <div class="pick-head"><span>${esc(it.title)}</span>${it.recommended ? `<span class="accent strong small">Önerilen</span>` : ""}</div>
              ${it.detail ? `<div class="pick-detail">${esc(it.detail)}</div>` : ""}
            </div>
          </label>`).join("")}</div>
        <div class="picker-out">
          <textarea class="picker-text" readonly placeholder="Yukarıdan seçenek işaretle; talimat burada birleşir…"></textarea>
          <div class="picker-btns">
            <button type="button" class="ink-btn picker-copy">Talimatı kopyala</button>
            <button type="button" class="text-btn picker-clear">Temizle</button>
          </div>
        </div>
      </section>`;

    case "artifact_notes":
      return `<section class="block"><div class="sec-head"><h2 class="serif-h2">${esc(b.title || "Ek gözlemler")}</h2></div><ul class="dash-list">${(b.items || []).map((n) => `<li>${esc(n)}</li>`).join("")}</ul></section>`;

    default:
      return "";
  }
}

function expandStorySlides(artifact) {
  const solo = new Set(["before_after", "screenshot_scrub", "media_gallery", "media_clip"]);
  const slides = [];
  for (const card of artifact?.cards || []) {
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
        const lbl = b.type === "before_after" ? "Önce / Sonra" : b.type === "screenshot_scrub" ? `Görsel tur (${(b.frames || []).length})` : (b.title || card.label);
        slides.push({ id: `${card.id}-solo-${idx}`, label: lbl, blocks: [b], isCover: false });
      } else acc.push(b);
    });
    flush("post");
  }
  return slides;
}

export function renderArtifactHtml(artifact, opts = {}) {
  const ctx = { baseDir: opts.baseDir || "", mode: opts.mode || "inline", preloadUrls: [], lightboxImages: [] };
  const cards = expandStorySlides(artifact);
  const st = statusMeta(artifact.status);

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
    return `<article class="story-card${i === 0 ? " active" : ""}" data-idx="${i}">${coverHtml}${inner}</article>`;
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
      /* Native ui-sdk.dev tokens tuned to warm studio sepia paper */
      --ui-background: #f4efe6;
      --ui-foreground: #1c1915;
      --ui-muted: #ece5d8;
      --ui-muted-foreground: #73695c;
      --ui-border: #dbd2c2;
      --ui-input: #c6baa6;
      --ui-primary: #1c1915;
      --ui-primary-foreground: #f4efe6;
      --ui-radius: 2px;
      --accent: #b8502c;
      --accent-tint: #f3e4dc;
      --ok: #245c42;
      --ok-tint: #e6efea;
      --warn: #9a5b13;
      --warn-tint: #f4ead9;
      --danger: #a32a2a;
      --danger-tint: #f5e4e4;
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
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }
    .top-chrome {
      position: sticky; top: 0; z-index: 20;
      background: rgba(244, 239, 230, 0.94);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--ui-border);
    }
    .prog-bar { max-width: 780px; margin: 0 auto; padding: 10px 28px 0; display: grid; gap: 6px; }
    .prog-seg { height: 3px; background: var(--ui-border); cursor: pointer; transition: background .15s; }
    .prog-seg.done { background: #5a5248; }
    .prog-seg.active { background: var(--accent); }
    .top-line {
      max-width: 780px; margin: 0 auto; padding: 8px 28px 10px;
      display: flex; align-items: center; gap: 12px; font-size: 12.5px;
    }
    .status-dot { width: 7px; height: 7px; border-radius: 99px; display: inline-block; background: currentColor; }
    .grow { flex: 1; }
    .shell { max-width: 780px; margin: 0 auto; padding: 32px 28px 92px; }
    .story-card { display: none; flex-direction: column; gap: 24px; }
    .story-card.active { display: flex; }
    body.all-mode .story-card { display: flex; padding-bottom: 36px; margin-bottom: 36px; border-bottom: 1px solid var(--ui-border); }
    .serif-cover { font-family: var(--serif); font-size: 31px; font-weight: 700; line-height: 1.2; margin: 0 0 10px; letter-spacing: -0.02em; }
    .serif-h1 { font-family: var(--serif); font-size: 24px; font-weight: 700; margin: 0; }
    .serif-h2 { font-family: var(--serif); font-size: 20px; font-weight: 600; margin: 0; }
    .lead { margin: 0 0 12px; color: #3e3830; font-size: 15.5px; }
    .lead-strong { margin: 0 0 12px; font-size: 15.5px; font-weight: 500; }
    .git-line { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 12.5px; }
    .sep { color: #c6baa6; }
    .mono { font-family: var(--mono); }
    .stone { color: var(--ui-muted-foreground); }
    .small { font-size: 12.5px; }
    .strong { font-weight: 600; }
    .accent { color: var(--accent); }
    .tone-ok { color: var(--ok); }
    .tone-warn { color: var(--warn); }
    .tone-danger { color: var(--danger); }
    .tone-accent { color: var(--accent); }
    .link { color: var(--accent); text-decoration: underline; text-underline-offset: 3px; }
    .block { display: flex; flex-direction: column; gap: 10px; }
    .sec-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
    .dash-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
    .dash-list li::before { content: "— "; color: var(--accent); }
    .kpi-band { flex-direction: row; flex-wrap: wrap; gap: 28px; padding: 16px 0; border-top: 1px solid var(--ui-border); border-bottom: 1px solid var(--ui-border); }
    .kpi-num { font-family: var(--serif); font-size: 28px; font-weight: 700; line-height: 1.1; }
    .kpi-label { font-size: 12.5px; font-weight: 500; margin-top: 2px; }
    .kpi-hint { font-size: 11.5px; color: var(--ui-muted-foreground); }
    .hairline-list { border-top: 1px solid var(--ui-border); }
    .row-item, .step-row, .file-line { display: flex; gap: 12px; align-items: flex-start; padding: 11px 0; border-bottom: 1px solid var(--ui-border); }
    .step-row { flex-direction: column; gap: 4px; }
    .file-line { flex-wrap: wrap; }
    .full { width: 100%; }
    .row-title { font-weight: 500; }
    .row-sub { font-size: 12.5px; color: var(--ui-muted-foreground); margin-top: 2px; }
    .callout { padding: 12px 16px; border-left: 2px solid var(--warn); background: var(--warn-tint); }
    .callout-ok { border-color: var(--ok); background: var(--ok-tint); }
    .callout-danger { border-color: var(--danger); background: var(--danger-tint); color: var(--danger); }
    .callout-head { display: flex; justify-content: space-between; margin-bottom: 4px; }
    .callout p { margin: 4px 0 0; }
    .scrub-stage {
      aspect-ratio: 16 / 10; background: #f9f6f0; border: 1px solid var(--ui-input);
      display: flex; align-items: center; justify-content: center; cursor: ew-resize; overflow: hidden;
    }
    .scrub-img { width: 100%; height: 100%; object-fit: contain; display: block; user-select: none; }
    .scrub-caption { display: flex; align-items: baseline; gap: 10px; font-size: 13.5px; }
    .scrub-tag { font-size: 12px; font-weight: 600; color: var(--accent); }
    .scrub-track { display: flex; gap: 2px; align-items: center; height: 12px; cursor: ew-resize; }
    .scrub-seg { flex: 1; height: 2px; background: var(--ui-border); }
    .scrub-seg.active { height: 5px; background: var(--accent); }
    .filmstrip { display: flex; gap: 4px; overflow-x: auto; padding-bottom: 4px; }
    .film-thumb { width: 44px; height: 28px; object-fit: cover; border: 1px solid var(--ui-border); cursor: pointer; flex: none; opacity: 0.72; }
    .film-thumb.active { border-color: var(--accent); opacity: 1; }
    .ba-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    @media (max-width: 640px) { .ba-grid { grid-template-columns: 1fr; } }
    .ba-col, .gal-col { margin: 0; cursor: zoom-in; }
    .ba-label { font-size: 12px; font-weight: 600; margin-bottom: 6px; }
    .ba-col img, .gal-col img, .step-img { width: 100%; display: block; border: 1px solid var(--ui-input); background: #f9f6f0; }
    .ba-col figcaption, .gal-col figcaption { font-size: 12.5px; color: var(--ui-muted-foreground); margin-top: 6px; }
    .gal-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 14px; }
    .gal-col.rec img { border-color: var(--accent); }
    .ui-acc-btn {
      width: 100%; display: flex; align-items: center; gap: 10px; padding: 10px 4px;
      background: transparent; border: 0; border-bottom: 1px solid var(--ui-border);
      cursor: pointer; font: inherit; color: inherit; text-align: left;
    }
    .ui-acc-panel { padding: 10px 0; }
    .code-strip {
      margin: 6px 0 0; padding: 10px 12px; background: var(--ui-muted); border-left: 2px solid var(--ui-input);
      font-family: var(--mono); font-size: 12px; overflow-x: auto;
    }
    .wf-row { display: grid; grid-template-columns: 140px 1fr 70px; gap: 10px; align-items: center; padding: 5px 0; }
    .wf-track { height: 6px; background: var(--ui-muted); }
    .wf-bar { height: 100%; background: var(--accent); }
    .dec-stack { display: flex; flex-direction: column; gap: 14px; }
    .dec-opt { padding: 12px 14px; border-left: 2px solid var(--ui-input); }
    .dec-opt.rec { border-color: var(--accent); background: #f9f6f0; }
    .dec-head { display: flex; justify-content: space-between; gap: 10px; }
    .dec-impact { margin: 6px 0; color: #3e3830; }
    .mini-list { margin: 4px 0 0; padding-left: 16px; font-size: 13px; }
    .pick-row {
      display: flex; gap: 12px; align-items: flex-start; padding: 12px 8px;
      border-bottom: 1px solid var(--ui-border); cursor: pointer;
    }
    .pick-row:hover { background: var(--ui-muted); }
    .pick-row.checked { background: var(--accent-tint); }
    .pick-chk { margin-top: 3px; width: 16px; height: 16px; accent-color: var(--ui-foreground); }
    .pick-head { display: flex; justify-content: space-between; gap: 10px; font-weight: 500; }
    .pick-detail {
      max-height: 0; overflow: hidden; opacity: 0; transition: max-height .16s ease, opacity .16s ease;
      font-size: 12.5px; color: var(--ui-muted-foreground); padding-left: 10px; border-left: 2px solid var(--ui-input);
    }
    .pick-row:hover .pick-detail, .pick-row.checked .pick-detail { max-height: 120px; opacity: 1; margin-top: 6px; }
    .picker-out { margin-top: 14px; display: flex; flex-direction: column; gap: 8px; }
    .picker-text {
      width: 100%; min-height: 76px; padding: 10px 12px; font: inherit; font-size: 13px;
      background: #f9f6f0; color: var(--ui-foreground); border: 1px solid var(--ui-input);
    }
    .picker-btns { display: flex; gap: 10px; align-items: center; }
    .ink-btn {
      font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer;
      background: var(--ui-foreground); color: var(--ui-background); border: 0; padding: 6px 13px; border-radius: 2px;
    }
    .text-btn {
      font: inherit; font-size: 12.5px; cursor: pointer; background: transparent;
      color: var(--ui-muted-foreground); border: 0; padding: 5px 8px;
    }
    .text-btn:hover { color: var(--ui-foreground); background: var(--ui-muted); }
    .pager {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 20;
      background: rgba(244, 239, 230, 0.95); backdrop-filter: blur(10px);
      border-top: 1px solid var(--ui-border);
    }
    .pager-in { max-width: 780px; margin: 0 auto; padding: 10px 28px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .pager-dots { display: flex; gap: 14px; font-size: 12.5px; }
    .pager-dot { cursor: pointer; color: #998f80; }
    .pager-dot.active { color: var(--ui-foreground); font-weight: 600; }
    #lb {
      position: fixed; inset: 0; z-index: 60; background: rgba(22, 20, 17, 0.96);
      display: none; flex-direction: column; align-items: center; justify-content: center; padding: 24px; color: #f4efe6;
    }
    #lb.open { display: flex; }
    #lb img { max-width: 92vw; max-height: 82vh; object-fit: contain; }
    #lb-bar { margin-top: 12px; display: flex; align-items: center; gap: 16px; font-size: 13px; }
    #toast {
      position: fixed; bottom: 58px; right: 22px; z-index: 70; background: var(--ui-foreground); color: var(--ui-background);
      font-size: 12.5px; padding: 8px 13px; opacity: 0; pointer-events: none; transition: opacity .15s;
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
      <span class="${st.cls} strong"><span class="status-dot"></span> ${esc(st.label)}</span>
      <span class="stone">${esc(relativeTimeTr(artifact.created_at))}</span>
      <span class="grow"></span>
      <button type="button" class="text-btn" id="mode-btn">Tümü</button>
    </div>
  </div>

  <main class="shell">${renderedCards}</main>

  <nav class="pager">
    <div class="pager-in">
      <button type="button" class="text-btn" id="prev-btn">‹ Önceki</button>
      <div class="pager-dots">${cards.map((c, i) => `<span class="pager-dot${i === 0 ? " active" : ""}" data-jump="${i}">${esc(c.label)}</span>`).join("")}</div>
      <button type="button" class="text-btn accent" id="next-btn">Sonraki ›</button>
    </div>
  </nav>

  <div id="lb">
    <img id="lb-img" src="" alt="" />
    <div id="lb-bar">
      <button type="button" class="text-btn" style="color:#d6cfc3" id="lb-prev">‹ Önceki</button>
      <span id="lb-cap"></span>
      <button type="button" class="text-btn" style="color:#d6cfc3" id="lb-next">Sonraki ›</button>
      <button type="button" class="text-btn" style="color:#d6cfc3" id="lb-close">Kapat (Esc)</button>
    </div>
  </div>
  <div id="toast">Panoya kopyalandı</div>

  <script>
    const PRELOAD = ${JSON.stringify(ctx.preloadUrls)};
    const LB = ${JSON.stringify(ctx.lightboxImages)};
    const cards = [...document.querySelectorAll(".story-card")];
    const segs = [...document.querySelectorAll(".prog-seg")];
    const dots = [...document.querySelectorAll(".pager-dot")];
    let curCard = 0, lbIdx = -1;

    function toast(msg) {
      const t = document.getElementById("toast");
      t.textContent = msg; t.classList.add("show");
      clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 1800);
    }

    function showCard(i) {
      curCard = Math.max(0, Math.min(cards.length - 1, i));
      cards.forEach((el, k) => el.classList.toggle("active", k === curCard));
      segs.forEach((el, k) => { el.classList.toggle("active", k === curCard); el.classList.toggle("done", k < curCard); });
      dots.forEach((el, k) => el.classList.toggle("active", k === curCard));
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    document.querySelectorAll("[data-jump]").forEach((el) => el.addEventListener("click", () => showCard(Number(el.dataset.jump))));
    document.getElementById("prev-btn").addEventListener("click", () => showCard(curCard - 1));
    document.getElementById("next-btn").addEventListener("click", () => showCard(curCard + 1));

    const modeBtn = document.getElementById("mode-btn");
    modeBtn.addEventListener("click", () => {
      const all = document.body.classList.toggle("all-mode");
      modeBtn.textContent = all ? "Kartlar" : "Tümü";
    });

    let loaded = 0;
    PRELOAD.forEach((src) => {
      const im = new Image();
      im.onload = im.onerror = () => {
        if (++loaded === PRELOAD.length) document.querySelectorAll(".preload-status").forEach((s) => (s.textContent = "Hazır"));
      };
      im.src = src;
    });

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

    const lb = document.getElementById("lb");
    const lbImg = document.getElementById("lb-img");
    const lbCap = document.getElementById("lb-cap");
    function openLb(i) {
      if (!LB.length || i < 0 || i >= LB.length) return;
      lbIdx = i; lbImg.src = LB[lbIdx].src;
      lbCap.textContent = (lbIdx + 1) + " / " + LB.length + "  " + (LB[lbIdx].caption || "");
      lb.classList.add("open");
    }
    function closeLb() { lb.classList.remove("open"); lbIdx = -1; }
    document.querySelectorAll("[data-lb]").forEach((el) => el.addEventListener("click", () => openLb(Number(el.dataset.lb))));
    document.getElementById("lb-prev").addEventListener("click", () => openLb((lbIdx - 1 + LB.length) % LB.length));
    document.getElementById("lb-next").addEventListener("click", () => openLb((lbIdx + 1) % LB.length));
    document.getElementById("lb-close").addEventListener("click", closeLb);
    lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });

    document.querySelectorAll(".picker-block").forEach((box) => {
      const rows = [...box.querySelectorAll(".pick-row")];
      const out = box.querySelector(".picker-text");
      const cnt = box.querySelector(".pick-count");
      function rebuild() {
        const picked = [];
        rows.forEach((r) => {
          const on = r.querySelector(".pick-chk").checked;
          r.classList.toggle("checked", on);
          if (on) picked.push(r.dataset.prompt);
        });
        cnt.textContent = String(picked.length);
        out.value = picked.length === 0 ? "" : (picked.length === 1 ? picked[0] : "Şu " + picked.length + " adımı sırayla uygula:\\n" + picked.map((p, i) => (i + 1) + ". " + p).join("\\n"));
      }
      rows.forEach((r) => r.querySelector(".pick-chk").addEventListener("change", rebuild));
      box.querySelector(".picker-copy").addEventListener("click", async () => {
        if (!out.value.trim()) return toast("Önce en az bir seçenek işaretle");
        await navigator.clipboard.writeText(out.value);
        toast("Talimat panoya kopyalandı");
      });
      box.querySelector(".picker-clear").addEventListener("click", () => {
        rows.forEach((r) => (r.querySelector(".pick-chk").checked = false));
        rebuild();
      });
    });

    window.addEventListener("keydown", (e) => {
      if (e.target && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (lbIdx >= 0) {
        if (e.key === "Escape") closeLb();
        else if (e.key === "ArrowRight") openLb((lbIdx + 1) % LB.length);
        else if (e.key === "ArrowLeft") openLb((lbIdx - 1 + LB.length) % LB.length);
        return;
      }
      if (e.key === "ArrowRight") showCard(curCard + 1);
      else if (e.key === "ArrowLeft") showCard(curCard - 1);
      else if (e.key >= "1" && e.key <= "9") { const idx = Number(e.key) - 1; if (idx < cards.length) showCard(idx); }
      else if (e.key === "v" || e.key === "V") modeBtn.click();
    });
  </script>
</body>
</html>`;
}
