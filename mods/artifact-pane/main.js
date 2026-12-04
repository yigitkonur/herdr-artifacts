// Warm Sepia Editorial Story Deck — Native GPUI Artifact Pane.
// Instagram Story Law: EVERY slide fits cleanly on ONE screen with zero cramped overflow.
// Heavy visual blocks (before_after, screenshot_scrub, media_gallery) automatically receive
// their own dedicated full-pane Story slides so nothing is ever clipped below the fold.

import * as fs from "fs/promises";
import { Buffer } from "buffer";
import { View, div, image, svg } from "gpui-kit";
import { v_flex, h_flex, Input, InputState, ScrollHandle } from "gpui-base";
import {
  agents, appHome, checking, closeOverlay, exec, focused, home, notify, openOverlay,
  panes, props, readTextFile, run, setShared, shared, spaces, terminals, window, writeTextFile
} from "herdr";

function decodeBase64Bytes(b64Text) {
  const clean = String(b64Text || "").replace(/\s+/g, "");
  if (!clean) return new Uint8Array(0);
  try {
    const buf = Buffer.from(clean, "base64");
    if (buf && buf.length > 0) return buf;
  } catch {}
  if (typeof atob === "function") {
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(0);
}

function readImageDimensions(bytes) {
  if (!bytes || bytes.length < 24) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A -> IHDR width @ 16..19, height @ 20..23
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    const w = ((bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19]) >>> 0;
    const h = ((bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23]) >>> 0;
    if (w > 0 && h > 0) return { w, h };
  }
  // JPEG: FF D8 -> scan SOF0/SOF1/SOF2 markers
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) { i++; continue; }
      const marker = bytes[i + 1];
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        const h = (bytes[i + 5] << 8) | bytes[i + 6];
        const w = (bytes[i + 7] << 8) | bytes[i + 8];
        if (w > 0 && h > 0) return { w, h };
        break;
      }
      if (marker === 0xd9 || marker === 0xda) break;
      const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
      if (segLen < 2) break;
      i += 2 + segLen;
    }
  }
  return null;
}

function enqueueArtifactAction(action) {
  const prev = shared("artifacts.actionQueue");
  const list = Array.isArray(prev) ? prev.slice(-31) : [];
  const lastSeq = list.length ? (list[list.length - 1]?.seq || 0) : 0;
  const seq = Math.max(Date.now(), lastSeq + 1);
  setShared("artifacts.actionQueue", [...list, { ...action, seq }]);
}
import { hairline, ic, insetAccentCard, MONO, PAPER, renderBlock, renderQuietGitLine, renderSepiaMarkdown, SANS, semanticInk, SERIF, textAction } from "./components.js";
import { askArtifactNative, composeSelectedActionsPrompt, sendToTerminal } from "./chat.js";
import { formatAge, tr } from "./i18n.js";

const SAFE_KEY = (s) => String(s ?? "art").replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-64);
const SOLO_SLIDE_TYPES = new Set(["before_after", "screenshot_scrub", "annotated_shot", "media_gallery", "media_clip"]);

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

const BLOCK_TYPE_ALIASES = {
  code_diff: "key_diff",
  diff: "key_diff",
  files: "file_changes",
  changed_files: "file_changes",
  summary: "bluf_summary",
  bullets: "bluf_summary",
  kpis: "kpi_strip",
  metrics: "kpi_strip",
  table: "comparison_table",
  cards: "bento_cards",
  steps: "flow_diagram",
  flow: "flow_diagram",
  links: "link_cards",
  notes: "artifact_notes",
  quote: "callout_quote",
  callout: "callout_quote",
  faq: "qa_accordion",
  qa: "qa_accordion",
  next_actions: "next_actions_picker",
  actions: "next_actions_picker",
  gaps: "unverified_gaps",
  proof: "proof_matrix",
  checks: "check_suite",
  checklist: "check_suite"
};

function normalizeBlockType(b) {
  if (!b || typeof b !== "object" || typeof b.type !== "string") return b;
  const mapped = BLOCK_TYPE_ALIASES[b.type.trim().toLowerCase()];
  return mapped ? { ...b, type: mapped } : b;
}

function normalizeParsedArtifact(parsed) {
  if (!parsed || typeof parsed !== "object") return parsed;
  const raw = Array.isArray(parsed.cards) ? parsed.cards : [];
  if (raw.length === 0 && Array.isArray(parsed.blocks) && parsed.blocks.length > 0) {
    parsed.cards = autoBucketFlatBlocks(parsed.blocks.map(normalizeBlockType));
    return parsed;
  }
  const hasFlat = raw.some((c) => c && typeof c === "object" && typeof c.type === "string" && !Array.isArray(c.blocks));
  if (hasFlat) {
    const proper = [];
    const flat = [];
    for (const item of raw) {
      if (!item || typeof item !== "object") continue;
      if (Array.isArray(item.blocks)) {
        proper.push({ ...item, blocks: item.blocks.map(normalizeBlockType) });
      } else if (typeof item.type === "string") {
        if (item.type === "git_delivery") {
          const { type: _t, ...g } = item;
          parsed.git = parsed.git ? { ...g, ...parsed.git, pr_url: parsed.git.pr_url || g.pr_url || null, deploy_url: parsed.git.deploy_url || g.deploy_url || null } : g;
          continue;
        }
        flat.push(normalizeBlockType(item));
      }
    }
    parsed.cards = [...proper, ...autoBucketFlatBlocks(flat)];
  } else {
    parsed.cards = raw
      .filter((c) => c && Array.isArray(c.blocks) && c.blocks.length > 0)
      .map((c, i) => ({
        id: c.id || `card-${i + 1}`,
        label: c.label || (i === 0 ? "Özet" : `Kart ${i + 1}`),
        blocks: c.blocks.map(normalizeBlockType)
      }));
  }
  return parsed;
}

function collectMediaRefs(artifact) {
  const out = [];
  const seen = new Set();
  const add = (p) => {
    if (!p || /^https?:\/\//i.test(p) || seen.has(p)) return;
    seen.add(p);
    out.push(p);
  };
  for (const card of artifact?.cards || []) {
    for (const b of card.blocks || []) {
      if (b.type === "screenshot_scrub") (b.frames || []).forEach((f) => add(f?.path));
      else if (b.type === "before_after") { add(b.before?.path); add(b.after?.path); }
      else if (b.type === "annotated_shot") add(b.path);
      else if (b.type === "story_steps") (b.steps || []).forEach((st) => add(st?.image));
      else if (b.type === "media_gallery") (b.items || []).forEach((it) => add(it?.path));
      else if (b.type === "media_clip") add(b.poster);
    }
  }
  return out;
}

// Enforce the 1-screen Instagram Story rule: if a card packs multiple heavy visual blocks
// together (e.g. before_after + screenshot_scrub), split each heavy visual into its own full-pane slide!
function expandStorySlides(artifact) {
  const rawCards = artifact?.cards || [];
  const slides = [];
  for (const card of rawCards) {
    const blocks = card.blocks || [];
    const heavyCount = blocks.filter((b) => SOLO_SLIDE_TYPES.has(b?.type)).length;
    if (heavyCount <= 1 && !(heavyCount === 1 && blocks.length > 1)) {
      slides.push({ id: card.id, label: card.label, blocks, isCover: slides.length === 0 });
      continue;
    }
    let acc = [];
    const flushAcc = (suffix) => {
      if (!acc.length) return;
      slides.push({ id: `${card.id}-${suffix}`, label: card.label, blocks: acc, isCover: slides.length === 0 });
      acc = [];
    };
    blocks.forEach((b, idx) => {
      if (SOLO_SLIDE_TYPES.has(b?.type)) {
        flushAcc(`pre-${idx}`);
        const autoLabel = b.type === "before_after"
          ? "Önce / Sonra"
          : b.type === "screenshot_scrub"
            ? `Görsel tur (${(b.frames || []).length})`
            : b.type === "annotated_shot"
              ? "Ekran notları"
              : b.type === "media_gallery"
                ? `Galeri (${(b.items || []).length})`
                : (b.title || card.label);
        slides.push({ id: `${card.id}-solo-${idx}`, label: autoLabel, blocks: [b], isCover: false });
      } else {
        acc.push(b);
      }
    });
    flushAcc("post");
  }
  return slides;
}

export default class ArtifactPane extends View {
  init(_props, cx) {
    const p = props() ?? {};
    this.isLightbox = Boolean(p.lightbox);
    this.handle = cx.focus_handle();

    if (this.isLightbox) {
      this.lbImages = Array.isArray(p.images) ? p.images : [];
      this.lbIndex = Math.max(0, Math.min(this.lbImages.length - 1, Number(p.index || 0)));
      if (!checking()) this.handle.focus();
      return;
    }

    this.manifestPath = p.manifest || p.file || null;
    this.isOverlay = Boolean(p.isOverlay);
    this.overlayId = p.overlay || null;
    this.on = p.on || null;
    this.terminalAddr = p.terminal || null;
    this.tabProp = p.tab || null;
    this.paneHeight = 760;
    this.paneWidth = 640;
    this._loadSeq = 0;
    this._chatSeq = 0;

    this.loading = true;
    this.error = null;
    this.artifact = null;
    this.slides = [];
    this.lang = "tr";
    this._placeholderLang = "tr";
    this.baseDir = "";
    this.mediaMap = new Map();
    this.mediaMeta = new Map();
    this._storyCanScrollMore = false;
    this.tallImageRatio = 2.2;
    this.defaultShareTtl = "30d";
    this.cardIndex = Number(p.initialCard || 0);
    this._initialCardPending = Number(p.initialCard || 0);
    this.verticalMode = false;
    this.versionMenuOpen = false;
    this.scrubIndex = {};
    this.baMode = {};
    this.baFlip = {};
    this.expandOverrides = new Map();
    this.mediaLoading = false;
    this.selectedActions = new Set();
    this.hoveredAction = null;
    this.sharing = false;
    this.shareMenuOpen = false;
    this.shareUrl = null;
    this.pinnedManualVersion = false;

    this.chatOpen = false;
    this.chatBusy = false;
    this.chatMessages = [];
    this.editingProposalId = null;
    this.lastReloadSeq = 0;

    this.inputState = InputState.new({ placeholder: tr("tr").askPlaceholder });
    this.inputState.on("submit", (_e, c2) => {
      c2.spawn(async (acx) => this.handlePrimarySubmit(acx));
    });
    this.inputFocused = false;
    this.inputState.on("focus", () => { this.inputFocused = true; });
    this.inputState.on("blur", () => { this.inputFocused = false; });

    this.nextNoteInput = InputState.new({ placeholder: tr("tr").nextNotePlaceholder });
    this.nextNoteInput.on("change", (_e, c2) => { c2.notify(); });
    this.nextNoteInput.on("submit", (_e, c2) => {
      c2.spawn(async (acx) => this.sendNextActionsToTerminal(acx));
    });
    this.nextNoteInput.on("focus", () => { this.inputFocused = true; });
    this.nextNoteInput.on("blur", () => { this.inputFocused = false; });

    this.reviseInput = InputState.new({ placeholder: "Taslağı düzenle veya yeniden yazım notu ver…" });
    this.storyScroll = ScrollHandle.new();
    this.chatScroll = ScrollHandle.new();

    if (!checking()) {
      if (this.isOverlay) this.handle.focus();
      cx.spawn(async (acx) => {
        const latest = this.isOverlay ? null : this.findLatestForSelf();
        const bootManifest = latest?.manifest || this.manifestPath;
        if (latest) {
          this.on = latest.on ?? this.on;
          if (latest.terminal) this.terminalAddr = latest.terminal;
        }
        await this.loadManifest(bootManifest, acx);
      });
      cx.timer.every(250, (acx) => {
        if (window()?.visible !== false) {
          if (!this.isOverlay) this.checkReload(acx);
          this.syncScrollOverflow(acx);
        }
      });
    }
  }

  async close() {
    if (this.isOverlay && this.overlayId && shared("artifacts.viewerOverlay") === this.overlayId) {
      setShared("artifacts.viewerOverlay", null);
    }
    try { this.storyScroll?.release?.(); } catch {}
    try { this.chatScroll?.release?.(); } catch {}
    try { this.inputState?.release?.(); } catch {}
    try { this.nextNoteInput?.release?.(); } catch {}
    try { this.reviseInput?.release?.(); } catch {}
  }

  syncScrollOverflow(cx) {
    if (this.loading || this.error || !this.storyScroll) return;
    try {
      const cs = this.storyScroll.content_size();
      const vs = this.storyScroll.viewport_size();
      const off = this.storyScroll.offset();
      const canMore = Boolean(vs && cs && vs.height > 40 && cs.height > vs.height + 16 && (off.y + vs.height) < (cs.height - 16));
      if (canMore !== this._storyCanScrollMore) {
        this._storyCanScrollMore = canMore;
        cx?.notify?.();
      }
    } catch {}
  }

  getMedia(ref) {
    if (!ref) return null;
    const meta = this.mediaMeta.get(ref);
    if (meta) return meta;
    const rel = this.mediaMap.get(ref);
    return rel ? { rel, thumbRel: null, fullAbs: null, w: 0, h: 0, tall: false } : null;
  }

  scrollStoryToTop() {
    this._storyCanScrollMore = false;
    try { this.storyScroll?.scroll_to_item(0); } catch {}
  }

  scrollStoryToBottom(cx) {
    const visibleSlides = this.verticalMode ? this.slides.length : (this.slides[this.cardIndex] ? 1 : 0);
    const bottomIdx = 1 + visibleSlides;
    try { this.storyScroll?.scroll_to_item(bottomIdx); } catch {}
    this._storyCanScrollMore = false;
    cx?.notify?.();
  }

  scrollChatToBottom() {
    try {
      const bottomIdx = this.chatMessages.length + (this.chatBusy ? 1 : 0);
      this.chatScroll?.scroll_to_item(bottomIdx);
    } catch {}
  }

  goToSlide(nextIndex, cx, opts = {}) {
    const maxIdx = Math.max(0, this.slides.length - 1);
    this.cardIndex = Math.max(0, Math.min(maxIdx, nextIndex));
    if (opts.exitVertical) this.verticalMode = false;
    this.scrollStoryToTop();
    if (opts.focus !== false) this.handle.focus();
    cx?.notify?.();
  }

  findLatestForSelf() {
    const { myPane, termPane } = this.findOwnTabAndPane();
    const myTab = myPane?.tab || this.tabProp || null;
    const termAddr = this.terminalAddr || termPane?.terminal || null;
    const byTerm = shared("artifacts.latestByTerminal") ?? {};
    const byTab = shared("artifacts.latestByTab") ?? {};
    return (termAddr && byTerm[termAddr]) || (myTab && byTab[myTab]) || null;
  }

  checkReload(cx) {
    const rel = shared("artifacts.reload");
    if (rel?.seq && rel.seq > this.lastReloadSeq) {
      const myTab = this.findOwnTabAndPane().myPane?.tab || this.tabProp;
      if (myTab && rel.tab === myTab && rel.manifest && rel.manifest !== this.manifestPath) {
        this.lastReloadSeq = rel.seq;
        this.pinnedManualVersion = false;
        this.on = rel.on || null;
        if (rel.terminal) this.terminalAddr = rel.terminal;
        cx.spawn(async (acx) => {
          await this.loadManifest(rel.manifest, acx);
        });
        return;
      }
    }
    // Auto-upgrade to the newest revision for our tab/terminal unless the user explicitly picked an older version
    if (!this.pinnedManualVersion && !this.loading) {
      const latest = this.findLatestForSelf();
      if (latest?.manifest && latest.manifest !== this.manifestPath) {
        this.on = latest.on ?? null;
        if (latest.terminal) this.terminalAddr = latest.terminal;
        cx.spawn(async (acx) => {
          await this.loadManifest(latest.manifest, acx);
        });
      }
    }
  }

  resolveAssetPath(relPath) {
    if (!relPath) return null;
    if (relPath.startsWith("/")) return relPath;
    return this.baseDir ? `${this.baseDir}/${relPath}` : relPath;
  }

  isExpanded(id, defaultOpen = false) {
    if (this.expandOverrides.has(id)) return Boolean(this.expandOverrides.get(id));
    return Boolean(defaultOpen);
  }

  toggleExpand(id, defaultOpen = false) {
    const cur = this.isExpanded(id, defaultOpen);
    this.expandOverrides.set(id, !cur);
  }

  openLightbox(images, index = 0) {
    openOverlay({
      mod: "artifact-pane",
      kind: "dialog",
      width: 0.9,
      height: 0.9,
      props: { lightbox: true, images, index }
    });
  }

  async loadManifest(manifestPath, cx) {
    const seq = ++this._loadSeq;
    if (!manifestPath) {
      this.loading = false;
      this.error = tr(this.lang).noArtifact;
      cx.notify();
      return;
    }
    this.manifestPath = manifestPath;
    this.baseDir = manifestPath.replace(/\/[^/]+$/, "");
    this.loading = true;
    this.error = null;
    this.versionMenuOpen = false;
    this.scrubIndex = {};
    this.baMode = {};
    this.baFlip = {};
    this.expandOverrides.clear();
    this.mediaLoading = false;
    this.selectedActions.clear();
    this.hoveredAction = null;
    if (this.nextNoteInput) this.nextNoteInput.set_value("");
    this.mediaMap.clear();
    this.mediaMeta.clear();
    this._storyCanScrollMore = false;
    cx.notify();

    try {
      // Refresh live runtime thresholds from ~/.config/herdr-artifact/config.json (zero restart!)
      try {
        const cfgTxt = await readTextFile(`${home()}/.config/herdr-artifact/config.json`);
        if (cfgTxt) {
          const j = JSON.parse(cfgTxt);
          const ratio = Number(j?.herdr?.tall_image_ratio);
          if (Number.isFinite(ratio) && ratio >= 1.2 && ratio <= 10) this.tallImageRatio = ratio;
          if (j?.default_ttl === "permanent" || j?.default_ttl === "30d") this.defaultShareTtl = j.default_ttl;
        }
      } catch {}

      let rawText = null;
      try {
        rawText = await (this.on ? readTextFile(manifestPath, { on: this.on }) : readTextFile(manifestPath));
      } catch (readErr) {
        const catRes = await exec("cat", [manifestPath], this.on ? { on: this.on } : undefined);
        if (catRes.code === 0 && catRes.stdout) rawText = catRes.stdout;
        else throw readErr;
      }
      if (seq !== this._loadSeq) return;
      if (!rawText) throw new Error(`Dosya okunamadı: ${manifestPath}`);
      const parsed = normalizeParsedArtifact(JSON.parse(rawText));
      this.artifact = parsed;
      this.slides = expandStorySlides(parsed);
      const want = this._initialCardPending != null ? this._initialCardPending : 0;
      this._initialCardPending = null;
      this.cardIndex = Math.max(0, Math.min(Math.max(0, this.slides.length - 1), want));
      this.lang = parsed.lang === "en" ? "en" : "tr";
      if (!this.terminalAddr && parsed.terminal) this.terminalAddr = parsed.terminal;
      this.loading = false;
      this.syncInputPlaceholder();
      this.scrollStoryToTop();
      cx.notify();
    } catch (err) {
      if (seq !== this._loadSeq) return;
      this.error = String(err?.message || err);
      this.loading = false;
      cx.notify();
      return;
    }

    // Isolate media preloading so a single bad/missing image NEVER blanks out the whole artifact pane!
    try {
      await this.preloadAllMedia(cx, seq);
    } catch {}
  }

  async registerCachedMedia(r, absFile, relFile, bytesOpt, absDir, relDir, name, seq) {
    if (seq !== this._loadSeq) return;
    let bytes = bytesOpt;
    if (!bytes) {
      bytes = await fs.readFile(absFile).catch(() => null);
    }
    const dims = readImageDimensions(bytes);
    const w = dims?.w || 0;
    const h = dims?.h || 0;
    const tall = w > 0 && h > 0 && (h / w) > (this.tallImageRatio || 2.2);
    let thumbRel = null;

    if (tall) {
      const thumbName = `thumb-top-${name}`;
      const thumbAbs = `${absDir}/${thumbName}`;
      const candidateRel = `${relDir}/${thumbName}`;
      const existingThumb = await fs.readFile(thumbAbs).catch(() => null);
      if (existingThumb && existingThumb.length > 0) {
        thumbRel = candidateRel;
      } else {
        const cropH = Math.min(h - 1, Math.max(480, Math.round(w * 0.78)));
        const cropW = Math.max(1, w - 1);
        // macOS sips treats --cropOffset 0 0 as center-crop; 1 1 anchors cleanly to the top-left hero!
        const cropRes = await exec("sips", ["--cropOffset", "1", "1", "-c", String(cropH), String(cropW), absFile, "--out", thumbAbs]).catch(() => null);
        if (cropRes && cropRes.code === 0) thumbRel = candidateRel;
      }
    }

    if (seq !== this._loadSeq) return;
    this.mediaMeta.set(r, { rel: relFile, thumbRel, fullAbs: absFile, w, h, tall });
    this.mediaMap.set(r, thumbRel || relFile);
  }

  async preloadAllMedia(cx, seq) {
    const refs = collectMediaRefs(this.artifact);
    if (refs.length === 0) {
      this.mediaLoading = false;
      return;
    }
    this.mediaLoading = true;
    cx.notify();
    try {
      const cacheKey = SAFE_KEY(`${this.on || "local"}-${this.artifact?.id || this.manifestPath}`);
      const relDir = `data/artifact-cache/${cacheKey}`;
      const absDir = `${appHome()}/${relDir}`;
      await fs.mkdir(absDir, { recursive: true });
      if (seq !== this._loadSeq) return;

      const pairs = refs.map((r, i) => ({
        r,
        src: this.resolveAssetPath(r),
        name: `${String(i + 1).padStart(3, "0")}-${SAFE_KEY(r.split("/").pop())}`
      }));

      if (!this.on) {
        const script = `
          dst="$1"; shift
          for pair in "$@"; do
            src="\${pair%%|*}"
            name="\${pair#*|}"
            if [ -f "$src" ]; then
              [ ! -f "$dst/$name" ] && cp "$src" "$dst/$name"
              printf '%s\n' "$name"
            fi
          done
        `;
        const chunkSize = 25;
        for (let i = 0; i < pairs.length; i += chunkSize) {
          if (seq !== this._loadSeq) return;
          const chunk = pairs.slice(i, i + chunkSize);
          try {
            const cpRes = await exec("sh", ["-c", script, "art-cp", absDir, ...chunk.map((p) => `${p.src}|${p.name}`)]);
            if (seq !== this._loadSeq) return;
            const present = new Set(String(cpRes.stdout || "").split("\n").map((s) => s.trim()).filter(Boolean));
            await Promise.all(
              chunk
                .filter((p) => present.has(p.name))
                .map((p) => this.registerCachedMedia(p.r, `${absDir}/${p.name}`, `${relDir}/${p.name}`, null, absDir, relDir, p.name, seq))
            );
          } catch {}
        }
        return;
      }

      const batchSize = 4;
      for (let i = 0; i < pairs.length; i += batchSize) {
        if (seq !== this._loadSeq) return;
        const slice = pairs.slice(i, i + batchSize);
        await Promise.all(
          slice.map(async (p) => {
            const targetAbs = `${absDir}/${p.name}`;
            const targetRel = `${relDir}/${p.name}`;
            try {
              const existing = await fs.readFile(targetAbs).catch(() => null);
              if (existing && existing.length > 0) {
                await this.registerCachedMedia(p.r, targetAbs, targetRel, existing, absDir, relDir, p.name, seq);
                return;
              }
              const b64 = await exec("sh", ["-c", 'base64 < "$1"', "art-b64", p.src], { on: this.on, timeout: 45000 });
              if (seq !== this._loadSeq) return;
              if (b64.code === 0 && b64.stdout) {
                const bytes = decodeBase64Bytes(b64.stdout);
                if (bytes.length > 0) {
                  await fs.writeFile(targetAbs, bytes);
                  await this.registerCachedMedia(p.r, targetAbs, targetRel, bytes, absDir, relDir, p.name, seq);
                }
              }
            } catch {}
          })
        );
        if (seq === this._loadSeq) cx.notify();
      }
    } finally {
      if (seq === this._loadSeq) {
        this.mediaLoading = false;
        cx.notify();
      }
    }
  }

  syncInputPlaceholder() {
    if (this._placeholderLang === this.lang) return;
    this._placeholderLang = this.lang;
    const s = tr(this.lang);
    const curVal = this.inputState.value();
    const prevInput = this.inputState;
    this.inputState = InputState.new({ placeholder: s.askPlaceholder, value: curVal });
    try { prevInput?.release?.(); } catch {}
    this.inputState.on("submit", (_e, c2) => {
      c2.spawn(async (acx) => this.handlePrimarySubmit(acx));
    });
    this.inputState.on("focus", () => { this.inputFocused = true; });
    this.inputState.on("blur", () => { this.inputFocused = false; });

    const noteVal = this.nextNoteInput ? this.nextNoteInput.value() : "";
    const prevNote = this.nextNoteInput;
    this.nextNoteInput = InputState.new({ placeholder: s.nextNotePlaceholder, value: noteVal });
    try { prevNote?.release?.(); } catch {}
    this.nextNoteInput.on("change", (_e, c2) => { c2.notify(); });
    this.nextNoteInput.on("submit", (_e, c2) => {
      c2.spawn(async (acx) => this.sendNextActionsToTerminal(acx));
    });
    this.nextNoteInput.on("focus", () => { this.inputFocused = true; });
    this.nextNoteInput.on("blur", () => { this.inputFocused = false; });
  }

  isStale() {
    if (!this.artifact) return false;
    const hubState = shared("artifacts") ?? {};
    return Boolean(hubState.byId?.[this.artifact.id]?.stale);
  }

  findOwnTabAndPane() {
    const p = props() ?? {};
    const myPaneId = p.pane || null;
    const all = panes();
    let me = myPaneId ? all.find((x) => x.pane === myPaneId) : null;
    if (!me && this.tabProp) {
      me = all.find((x) => x.tab === this.tabProp && x.mod === "artifact-pane") || null;
    }
    if (!me && this.terminalAddr) {
      const tp = all.find((x) => x.terminal === this.terminalAddr);
      if (tp?.tab) me = all.find((x) => x.tab === tp.tab && x.mod === "artifact-pane") || null;
    }
    // Only fall back to focused pane when NO explicit pane/tab/terminal prop was supplied;
    // NEVER blindly pick an arbitrary artifact-pane on another tab!
    if (!me && !myPaneId && !this.tabProp && !this.terminalAddr) {
      me = all.find((x) => x.mod === "artifact-pane" && x.focused) || null;
    }
    const termPane = me ? all.find((x) => x.tab === me.tab && x.terminal) : null;
    return { myPane: me, termPane };
  }

  resolveTargetTerminal() {
    if (this.terminalAddr) return this.terminalAddr;
    return this.findOwnTabAndPane().termPane?.terminal || null;
  }

  recordTerminalSend(target) {
    if (!target) return;
    const prev = shared("artifacts.lastSentByTerminal") ?? {};
    setShared("artifacts.lastSentByTerminal", { ...prev, [target]: Date.now() });
  }

  isLinkedTerminalBusy() {
    if (this.isOverlay) return false;
    if (this.isStale()) return true;
    const addr = this.resolveTargetTerminal();
    if (!addr) return false;
    const lastSent = Number((shared("artifacts.lastSentByTerminal") ?? {})[addr] || 0);
    if (lastSent > 0 && Date.now() - lastSent < 30000) return true;
    const t = terminals().find((k) => k.address === addr);
    const a = agents().find((x) => x.address === addr);
    const raw = a?.status ?? (typeof t?.status === "string" ? t.status : t?.status?.state) ?? "idle";
    const labels = t?.labels ?? {};
    const actFor = labels["herdr.activity_for"];
    const act = (actFor === raw || (actFor === "done" && raw === "idle")) ? labels["herdr.activity"] : null;
    if (raw === "working" || act === "busy" || act === "background") return true;
    if (raw === "blocked" && act !== "review") return true;
    return false;
  }

  async sendNextActionsToTerminal(cx) {
    const s = tr(this.lang);
    const extra = this.nextNoteInput ? this.nextNoteInput.value() : "";
    const msg = composeSelectedActionsPrompt(this.artifact, this.selectedActions, extra, this.lang);
    if (!msg.trim()) return;
    const target = this.resolveTargetTerminal();
    if (!target) {
      cx.write_to_clipboard(msg);
      notify({ title: s.noTerminalToast, level: "warning" });
      return;
    }
    // Mark recent send BEFORE hc send so a fast click on sidebar ✓ or Bitir can never kill the newly-tasked tab
    this.recordTerminalSend(target);
    const res = await sendToTerminal(target, msg);
    if (res.ok) {
      this.recordTerminalSend(target);
      this.selectedActions.clear();
      if (this.nextNoteInput) this.nextNoteInput.set_value("");
      notify({ title: s.sentToast, body: `${msg.slice(0, 80)} · rapor kapatıldı`, level: "success" });
      // Auto-close ONLY the artifact panel safely (markReadAndClose(false)) so the user never hits Bitir to dismiss it and kills the running agent!
      if (!this.isOverlay) {
        this.markReadAndClose(false);
        return;
      }
    } else {
      cx.write_to_clipboard(msg);
      notify({ title: "Gönderilemedi, panoya kopyalandı", body: res.error, level: "error" });
    }
    cx.notify();
  }

  async handlePrimarySubmit(cx) {
    const q = this.inputState.value().trim();
    if (!q || this.chatBusy) return;
    this.inputState.set_value("");
    await this.runAskTurn(q, cx);
  }

  async runAskTurn(question, cx) {
    const seq = ++this._chatSeq;
    this.chatOpen = true;
    this.chatBusy = true;
    const historySnapshot = [...this.chatMessages];
    this.chatMessages.push({ id: `u-${Date.now()}`, role: "user", text: question });
    this.scrollChatToBottom();
    cx.notify();

    const target = this.resolveTargetTerminal();
    try {
      const res = await askArtifactNative({
        artifact: this.artifact,
        manifestPath: this.manifestPath,
        terminal: target,
        machine: this.on,
        cwd: this.artifact?.cwd || null,
        history: historySnapshot,
        question,
        lang: this.lang
      });
      if (seq !== this._chatSeq) return;
      if (res.ok) {
        this.chatMessages.push({
          id: `a-${Date.now()}`,
          role: "assistant",
          text: res.text || "(Yanıt boş)",
          engine: res.engine,
          proposal: res.proposal
        });
      } else {
        this.chatMessages.push({
          id: `e-${Date.now()}`,
          role: "assistant",
          text: `Hata (${res.engine}): ${res.error}`,
          engine: res.engine,
          proposal: null
        });
      }
    } catch (err) {
      if (seq !== this._chatSeq) return;
      this.chatMessages.push({
        id: `e-${Date.now()}`,
        role: "assistant",
        text: `Hata: ${String(err?.message || err).slice(0, 300)}`,
        engine: "chat",
        proposal: null
      });
    } finally {
      if (seq === this._chatSeq) {
        this.chatBusy = false;
        this.scrollChatToBottom();
        cx.notify();
      }
    }
  }

  async approveProposal(msg, cx) {
    if (!msg?.proposal) return;
    const target = msg.proposal.target || this.resolveTargetTerminal();
    const text = this.editingProposalId === msg.id ? this.reviseInput.value().trim() : msg.proposal.text;
    if (!text) return;
    msg.proposal.text = text;
    this.editingProposalId = null;

    if (!target) {
      cx.write_to_clipboard(text);
      msg.proposal.status = "cancelled";
      notify({ title: tr(this.lang).noTerminalToast, level: "warning" });
      cx.notify();
      return;
    }
    this.recordTerminalSend(target);
    const res = await sendToTerminal(target, text);
    if (res.ok) {
      this.recordTerminalSend(target);
      msg.proposal.status = "sent";
      notify({ title: "Taslak gönderildi", body: text.slice(0, 90), level: "success" });
    } else {
      notify({ title: "Gönderilemedi", body: res.error, level: "error" });
    }
    cx.notify();
  }

  async openInBrowser() {
    if (!this.manifestPath) return;
    if (!this.on) {
      const cli = `${home()}/.local/bin/herdr-artifact`;
      await exec("sh", ["-c", `"$1" preview "$2" --seconds 300 >/dev/null 2>&1 &`, "art-prev", cli, this.manifestPath]);
      notify({ title: "Tarayıcıda açılıyor (ui-sdk.dev)", level: "info" });
      return;
    }
    // Remote machine (e.g. monster): render self-contained inline HTML remotely, write locally, open in Mac browser
    notify({ title: `${this.on} üzerinden hazırlanıyor…`, level: "info" });
    const res = await exec("sh", ["-c", 'PATH="$HOME/.local/bin:$PATH" herdr-artifact render-html "$1" --mode inline --out -', "art-rhtml", this.manifestPath], { on: this.on, timeout: 45000 });
    if (res.code !== 0 || !res.stdout) {
      notify({ title: "Tarayıcı önizlemesi alınamadı", body: (res.stderr || "").slice(0, 100), level: "warning" });
      return;
    }
    const cacheDir = `${appHome()}/data/artifact-cache`;
    await fs.mkdir(cacheDir, { recursive: true });
    const tmpHtml = `${cacheDir}/preview-${SAFE_KEY(this.artifact?.id || Date.now())}.html`;
    await fs.writeFile(tmpHtml, res.stdout);
    await exec("open", [tmpHtml]).catch(() => {});
  }

  async shareArtifact(ttl, cx) {
    if (!this.manifestPath || this.sharing) return;
    this.sharing = true;
    this.shareMenuOpen = false;
    cx.notify();
    const effTtl = ttl || this.defaultShareTtl || "30d";
    try {
      const res = this.on
        ? await exec("sh", ["-c", 'PATH="$HOME/.local/bin:$PATH" herdr-artifact share "$1" --ttl "$2"', "art-rsh", this.manifestPath, effTtl], { on: this.on, timeout: 60000 })
        : await exec(`${home()}/.local/bin/herdr-artifact`, ["share", this.manifestPath, "--ttl", effTtl], { timeout: 60000 });
      if (res.code === 0) {
        try {
          const parsed = JSON.parse(res.stdout);
          if (parsed.url) {
            this.shareUrl = parsed.url;
            cx.write_to_clipboard(parsed.url);
            // Persist share_url optimistically into shared("artifacts") and durably via artifact-hub
            const hub = shared("artifacts") ?? {};
            if (this.artifact?.id && hub.byId?.[this.artifact.id]) {
              const byId = { ...hub.byId, [this.artifact.id]: { ...hub.byId[this.artifact.id], share_url: parsed.url } };
              setShared("artifacts", { ...hub, byId, updatedAt: Date.now() });
            }
            if (this.artifact?.id) {
              enqueueArtifactAction({ type: "set-share-url", id: this.artifact.id, url: parsed.url });
            }
            notify({ title: ttl === "permanent" ? "Kalıcı paylaşım bağlantısı kopyalandı" : "30 günlük bağlantı kopyalandı", body: parsed.url, level: "success" });
          }
        } catch {}
      } else {
        notify({ title: "Paylaşılamadı", body: (res.stderr || "").slice(0, 120), level: "warning" });
      }
    } catch (err) {
      notify({ title: "Paylaşılamadı", body: String(err?.message || err).slice(0, 120), level: "warning" });
    } finally {
      this.sharing = false;
      cx.notify();
    }
  }

  markReadAndClose(andSettle) {
    // Hard safety guard: NEVER allow Bitir/ack-finish to archive or close a tab whose agent is currently working,
    // just received follow-up instructions, or already started a new turn!
    const safeSettle = Boolean(andSettle) && (this.isOverlay || !this.isLinkedTerminalBusy());
    if (andSettle && !safeSettle) {
      notify({ title: "Sekme açık bırakıldı", body: "Ajan çalışıyor — yalnızca rapor paneli kapatıldı.", level: "info" });
    }
    const { myPane, termPane } = this.isOverlay ? { myPane: null, termPane: null } : this.findOwnTabAndPane();
    const hub = shared("artifacts") ?? {};
    const order = Array.isArray(hub.order) ? hub.order : Object.keys(hub.byId || {});
    const byId = { ...(hub.byId || {}) };
    const now = Date.now();
    const termAddr = this.terminalAddr || termPane?.terminal || null;

    // Match by artifact.id, manifestPath, and (when finishing) any unread entries on the same terminal
    const matchedIds = [];
    const addId = (id) => {
      if (id && !matchedIds.includes(id)) matchedIds.push(id);
    };
    if (this.artifact?.id && byId[this.artifact.id]) addId(this.artifact.id);
    if (this.manifestPath) {
      for (const [id, e] of Object.entries(byId)) {
        if (e?.manifest === this.manifestPath) addId(id);
      }
    }
    if (safeSettle && termAddr) {
      for (const [id, e] of Object.entries(byId)) {
        if (e?.terminal === termAddr && !e.read_at && !e.archived) addId(id);
      }
    }
    if (matchedIds.length === 0 && this.artifact?.id) addId(this.artifact.id);

    for (const id of matchedIds) {
      const cur = byId[id] || { id };
      byId[id] = {
        ...cur,
        read_at: cur.read_at || now,
        acked_at: safeSettle ? now : (cur.acked_at || null),
        archived: safeSettle ? true : Boolean(cur.archived)
      };
    }

    // Recompute unreadIds + unreadCount optimistically so Sidebar & Top Badge clear in 0ms!
    const unreadIds = order.filter((id) => {
      const e = byId[id];
      return Boolean(e && !e.read_at && !e.archived);
    });
    setShared("artifacts", {
      ...hub,
      byId,
      order,
      unreadIds,
      unreadCount: unreadIds.length,
      updatedAt: now
    });

    if (safeSettle && termAddr) {
      const prevAcked = shared("artifacts.ackedTerminals") ?? {};
      setShared("artifacts.ackedTerminals", { ...prevAcked, [termAddr]: now });
    }

    const closingPaneHere = Boolean(!this.isOverlay && myPane?.pane);
    // Enqueue durable action so artifact-hub persists & (when Bitir on an idle/done live tab) archives the linked tab!
    enqueueArtifactAction({
      type: safeSettle ? "ack-finish" : "mark-read",
      id: matchedIds[0] || this.artifact?.id || null,
      ids: matchedIds,
      manifest: this.manifestPath || null,
      terminal: termAddr,
      tab: myPane?.tab || this.tabProp || null,
      pane: myPane?.pane || null,
      paneClosedByCaller: closingPaneHere,
      fromOverlay: this.isOverlay
    });

    if (this.isOverlay && this.overlayId) {
      if (shared("artifacts.viewerOverlay") === this.overlayId) setShared("artifacts.viewerOverlay", null);
      closeOverlay(this.overlayId);
    } else if (closingPaneHere) {
      run("pane.close", { pane: myPane.pane });
    }
  }

  onKeyDown(e, cx) {
    if (this.isLightbox) {
      if (e.key === "escape") { closeOverlay(props().overlay); cx.stop_propagation(); }
      else if (e.key === "right" && this.lbImages.length > 0) {
        this.lbIndex = (this.lbIndex + 1) % this.lbImages.length;
        cx.stop_propagation(); cx.notify();
      } else if (e.key === "left" && this.lbImages.length > 0) {
        this.lbIndex = (this.lbIndex - 1 + this.lbImages.length) % this.lbImages.length;
        cx.stop_propagation(); cx.notify();
      }
      return;
    }

    const k = e.key;
    if (k === "escape") {
      if (this.editingProposalId) {
        this.editingProposalId = null;
        try { this.reviseInput?.blur?.(); } catch {}
        this.handle.focus();
        cx.stop_propagation();
        cx.notify();
        return;
      }
      if (this.inputFocused) {
        try { this.inputState?.blur?.(); } catch {}
        try { this.nextNoteInput?.blur?.(); } catch {}
        this.inputFocused = false;
        this.handle.focus();
        cx.stop_propagation();
        cx.notify();
        return;
      }
      if (this.shareMenuOpen || this.versionMenuOpen) {
        this.shareMenuOpen = false;
        this.versionMenuOpen = false;
        cx.stop_propagation();
        cx.notify();
        return;
      }
      if (this.chatOpen) {
        this.chatOpen = false;
        cx.stop_propagation();
        cx.notify();
        return;
      }
      if (this.isOverlay && this.overlayId) {
        if (shared("artifacts.viewerOverlay") === this.overlayId) setShared("artifacts.viewerOverlay", null);
        closeOverlay(this.overlayId);
        cx.stop_propagation();
        return;
      }
    }

    if (this.inputFocused || this.editingProposalId) return;

    // ⌘↵ -> Bitir (on idle/done tab) OR safe panel-only close (when agent is working/stale!)
    if (e.modifiers?.platform && !e.modifiers?.control && !e.modifiers?.alt && k === "enter") {
      cx.stop_propagation();
      this.markReadAndClose(!this.isLinkedTerminalBusy());
      return;
    }

    if (e.modifiers?.platform || e.modifiers?.control || e.modifiers?.alt) return;

    // / -> Focus the Ask input bar immediately
    if (k === "/") {
      cx.stop_propagation();
      this.inputState.focus();
      return;
    }

    const slides = this.slides;
    if (!slides.length) return;

    if (k === "right") {
      cx.stop_propagation();
      this.goToSlide(this.cardIndex + 1, cx, { focus: false });
    } else if (k === "left") {
      cx.stop_propagation();
      this.goToSlide(this.cardIndex - 1, cx, { focus: false });
    } else if (k >= "1" && k <= "9") {
      const idx = Number(k) - 1;
      if (idx < slides.length) {
        cx.stop_propagation();
        this.goToSlide(idx, cx, { focus: false });
      }
    } else if (k === "v") {
      this.verticalMode = !this.verticalMode;
      this.scrollStoryToTop();
      cx.stop_propagation(); cx.notify();
    } else if (k === "space") {
      const slide = slides[this.cardIndex];
      const scrub = (slide?.blocks || []).find((b) => b.type === "screenshot_scrub");
      if (scrub && scrub.frames?.length) {
        const keyPrefix = `s${this.cardIndex}-b${slide.blocks.indexOf(scrub)}`;
        const cur = this.scrubIndex[keyPrefix] ?? 0;
        const lbImgs = scrub.frames
          .map((f, i) => {
            const m = this.getMedia(f.path);
            if (!m) return null;
            return { rel: m.thumbRel || m.rel, fullRel: m.rel, fullAbs: m.fullAbs, w: m.w, h: m.h, tall: m.tall, caption: f.caption || `Kare ${i + 1}` };
          })
          .filter(Boolean);
        if (lbImgs.length) { this.openLightbox(lbImgs, Math.min(cur, lbImgs.length - 1)); cx.stop_propagation(); }
      }
    }
  }

  renderLightbox(cx) {
    const s = tr(this.lang);
    const cur = this.lbImages[this.lbIndex];
    const dimsText = cur?.w && cur?.h ? `  (${cur.w}×${cur.h})` : "";
    return v_flex()
      .id("art-lightbox")
      .size_full()
      .track_focus(this.handle)
      .on_key_down((e, c2) => this.onKeyDown(e, c2))
      .font_family(SANS)
      .bg("#161411F5")
      .border_1()
      .border_color("#363029")
      .p(20)
      .gap(14)
      .child(
        h_flex()
          .w_full()
          .justify_between()
          .items_center()
          .gap(12)
          .child(
            div()
              .flex_1()
              .min_w(0)
              .truncate()
              .text_size(13.5)
              .font_medium()
              .text_color(PAPER.bg)
              .child(cur ? `${this.lbIndex + 1} / ${this.lbImages.length}   ${cur.caption || ""}${dimsText}` : "")
          )
          .child(
            h_flex()
              .flex_none()
              .gap(8)
              .items_center()
              .when(Boolean(cur?.tall && cur?.fullAbs), (el) =>
                el.child(
                  h_flex()
                    .id("lb-open-full")
                    .h(26)
                    .px(10)
                    .gap(5)
                    .rounded(5)
                    .items_center()
                    .bg(PAPER.accent)
                    .cursor_pointer()
                    .hover((st) => st.bg("#CF5D37"))
                    .on_click(() => { exec("open", [cur.fullAbs]).catch(() => {}); })
                    .child(ic("external-link", 12, PAPER.bg))
                    .child(div().text_size(12).font_medium().text_color(PAPER.bg).child(s.openFullPreview))
                )
              )
              .child(textAction(`${s.close} (Esc)`, "lb-close", () => closeOverlay(props().overlay), { color: "#D6CFC3" }))
          )
      )
      .child(
        v_flex()
          .flex_1()
          .min_h(0)
          .w_full()
          .items_center()
          .justify_center()
          .bg("#0E0C0A")
          .overflow_hidden()
          .gap(8)
          .when(Boolean(cur?.rel), (el) => el.child(image(cur.rel).w_full().h_full()))
      )
      .when(Boolean(cur?.tall && cur?.fullAbs), (el) =>
        el.child(
          h_flex()
            .w_full()
            .justify_center()
            .gap(8)
            .items_center()
            .child(div().text_size(11.5).text_color("#B8B0A3").child(`Uzun tam sayfa görsel (${cur.w}×${cur.h}) — üst kesiti görüyorsun; tamamını kaydırarak incelemek için yukarıdan Önizleme'de aç.`))
        )
      )
      .child(
        h_flex()
          .w_full()
          .justify_center()
          .gap(18)
          .child(textAction(`‹ ${s.prev}`, "lb-prev", (_e, c2) => {
            this.lbIndex = (this.lbIndex - 1 + this.lbImages.length) % Math.max(1, this.lbImages.length);
            c2.notify();
          }, { color: "#D6CFC3" }))
          .child(textAction(`${s.next} ›`, "lb-next", (_e, c2) => {
            this.lbIndex = (this.lbIndex + 1) % Math.max(1, this.lbImages.length);
            c2.notify();
          }, { color: "#D6CFC3" }))
      );
  }

  renderChatDrawer(cx) {
    const s = tr(this.lang);
    const msgCount = this.chatMessages.length;
    return v_flex()
      .w_full()
      .max_h(280)
      .flex_none()
      .border_t_1()
      .border_color(PAPER.ruleStrong)
      .bg(PAPER.surfaceHigh)
      .child(
        h_flex()
          .id("chat-hdr-bar")
          .px(16)
          .py(7)
          .items_center()
          .justify_between()
          .cursor_pointer()
          .hover((st) => st.bg(PAPER.surface))
          .on_click((_e, c2) => {
            this.chatOpen = !this.chatOpen;
            if (this.chatOpen) this.scrollChatToBottom();
            c2.notify();
          })
          .border_b_1()
          .border_color(PAPER.rule)
          .child(
            h_flex()
              .gap(7)
              .items_center()
              .when(this.chatBusy, (e) => e.child(svg("mods/workspace-chrome/spinner.svg").id("chat-hdr-spin").size(12).flex_none().text_color(PAPER.accent).spin(850)))
              .when(!this.chatBusy, (e) => e.child(ic("message-circle", 13, PAPER.accent)))
              .child(div().text_size(12).font_semibold().text_color(PAPER.ink).child(msgCount > 0 ? `Artifact sohbeti (${msgCount})` : "Artifact sohbeti"))
          )
          .child(
            h_flex()
              .gap(6)
              .child(textAction(s.clearChat, "chat-clear", (_e, c2) => { c2.stop_propagation(); this._chatSeq++; this.chatBusy = false; this.chatMessages = []; this.chatOpen = false; c2.notify(); }))
              .child(textAction(this.chatOpen ? "Gizle" : "Göster", "chat-fold", (_e, c2) => {
                c2.stop_propagation();
                this.chatOpen = !this.chatOpen;
                if (this.chatOpen) this.scrollChatToBottom();
                c2.notify();
              }))
          )
      )
      .when(this.chatOpen, (el) =>
        el.child(
          v_flex()
            .id("art-chat-scroll")
            .flex_1()
            .min_h(0)
            .overflow_y_scrollbar()
            .track_scroll(this.chatScroll)
            .px(16)
            .py(10)
            .gap(10)
            .children(
              this.chatMessages.map((m) =>
                insetAccentCard(
                  m.role === "user" ? PAPER.stone : PAPER.accent,
                  m.role === "user" ? PAPER.surface : PAPER.bg,
                  PAPER.rule,
                  v_flex()
                    .flex_1()
                    .min_w(0)
                    .gap(5)
                    .child(
                      h_flex()
                        .w_full()
                        .justify_between()
                        .items_center()
                        .child(div().text_size(11).font_semibold().text_color(m.role === "user" ? PAPER.stone : PAPER.accent).child(m.role === "user" ? "Sen" : "Asistan"))
                        .when(m.role === "assistant", (e2) =>
                          e2.child(
                            h_flex()
                              .id(`chat-cp-${m.id}`)
                              .px(5)
                              .py(1)
                              .gap(4)
                              .rounded(4)
                              .items_center()
                              .cursor_pointer()
                              .hover((st) => st.bg(PAPER.surface))
                              .on_mouse_down("left", (_ev, c2) => c2.stop_propagation())
                              .on_click((_ev, c2) => {
                                c2.stop_propagation();
                                c2.write_to_clipboard(String(m.text || ""));
                                notify({ title: s.copiedToast, level: "success" });
                              })
                              .child(ic("copy", 11, PAPER.stone))
                              .child(div().text_size(10.5).text_color(PAPER.stone).child(s.copyBtn))
                          )
                        )
                    )
                    .child(
                      m.role === "assistant"
                        ? renderSepiaMarkdown(m.text, `chat-md-${m.id}`)
                        : div().w_full().text_size(13).line_height("19px").text_color(PAPER.ink).child(String(m.text || ""))
                    )
                    .when(Boolean(m.proposal), (e2) => {
                      const pr = m.proposal;
                      const editing = this.editingProposalId === m.id;
                      return v_flex()
                        .mt(4)
                        .p(11)
                        .rounded(6)
                        .bg(PAPER.surface)
                        .border_1()
                        .border_color(PAPER.accent)
                        .gap(7)
                        .child(
                          h_flex()
                            .justify_between()
                            .items_center()
                            .child(div().text_size(12).font_semibold().text_color(PAPER.accent).child(s.powerDraftTitle))
                            .when(pr.status === "sent", (e3) => e3.child(div().text_size(11.5).font_semibold().text_color(PAPER.ok).child(s.sentBadge)))
                            .when(pr.status === "cancelled", (e3) => e3.child(div().text_size(11.5).text_color(PAPER.stone).child(s.cancelledBadge)))
                        )
                        .when(!editing, (e3) => e3.child(div().p(9).rounded(5).bg(PAPER.surfaceHigh).border_1().border_color(PAPER.rule).text_size(12.5).line_height("18px").text_color(PAPER.ink).child(pr.text)))
                        .when(editing, (e3) =>
                          e3.child(
                            Input.new(this.reviseInput)
                              .w_full()
                              .h(30)
                              .px(8)
                              .rounded(5)
                              .border_1()
                              .border_color(PAPER.accent)
                              .bg(PAPER.surfaceHigh)
                              .text_size(12.5)
                              .text_color(PAPER.ink)
                          )
                        )
                        .when(pr.status === "pending", (e3) =>
                          e3.child(
                            h_flex()
                              .gap(8)
                              .child(textAction(s.approveSend, `prop-ok-${m.id}`, (_ev, c2) => { c2.spawn(async (acx) => this.approveProposal(m, acx)); }, { primary: true }))
                              .when(!editing, (e4) =>
                                e4.child(textAction(s.reviseEdit, `prop-ed-${m.id}`, (_ev, c2) => {
                                  this.editingProposalId = m.id;
                                  this.reviseInput.set_value(pr.text);
                                  this.reviseInput.focus();
                                  c2.notify();
                                }, { active: true }))
                              )
                              .when(editing, (e4) =>
                                e4.child(textAction(s.reviseWithAi, `prop-ai-${m.id}`, (_ev, c2) => {
                                  const note = this.reviseInput.value().trim();
                                  this.editingProposalId = null;
                                  if (note) c2.spawn(async (acx) => this.runAskTurn(`Önceki taslağı şu şekilde revize et: ${note}`, acx));
                                  else c2.notify();
                                }, { active: true }))
                              )
                              .child(textAction(s.cancel, `prop-no-${m.id}`, (_ev, c2) => {
                                pr.status = "cancelled";
                                this.editingProposalId = null;
                                c2.notify();
                              }))
                          )
                        );
                    }),
                  { rounded: 7, py: 8, pl: 7, pr: 11, gap: 9 }
                )
              )
            )
            .when(this.chatBusy, (e2) =>
              e2.child(
                insetAccentCard(
                  PAPER.accent,
                  PAPER.bg,
                  PAPER.rule,
                  v_flex()
                    .flex_1()
                    .min_w(0)
                    .gap(7)
                    .child(
                      h_flex()
                        .gap(8)
                        .items_center()
                        .child(svg("mods/workspace-chrome/spinner.svg").id("chat-spin").size(13).flex_none().text_color(PAPER.accent).spin(850))
                        .child(
                          div()
                            .id("chat-think-frames")
                            .text_size(12)
                            .font_medium()
                            .text_color(PAPER.accent)
                            .frames(
                              this.lang === "en"
                                ? ["Reading artifact & session…", "Inspecting context…", "Drafting reply…"]
                                : ["Raporu ve oturumu okuyor…", "İlgili satırlara bakıyor…", "Yanıtı hazırlıyor…"],
                              1500
                            )
                        )
                    )
                    .child(
                      v_flex()
                        .w_full()
                        .gap(5)
                        .child(div().id("chat-shimmer-1").w("82%").h(8).rounded(4).bg(PAPER.rule).loop("opacity", { from: 0.28, to: 0.78, period: 1100, easing: "ease-in-out" }))
                        .child(div().id("chat-shimmer-2").w("58%").h(8).rounded(4).bg(PAPER.rule).loop("opacity", { from: 0.72, to: 0.25, period: 1100, easing: "ease-in-out" }))
                    ),
                  { rounded: 7, py: 9, pl: 7, pr: 10, gap: 9 }
                )
              )
            )
            .child(div().id("chat-bottom-sentinel").h(1).w_full().flex_none())
        )
      );
  }

  summarizeTrustAndCues() {
    let proofTotal = 0;
    let proofPass = 0;
    let gaps = [];
    let proofSlideIdx = -1;
    let nextSlideIdx = -1;
    let nextRecCount = 0;
    this.slides.forEach((sl, sIdx) => {
      for (const b of sl.blocks || []) {
        if (b.type === "proof_matrix") {
          proofSlideIdx = sIdx;
          for (const r of b.rows || []) {
            proofTotal++;
            if (r.result === "PASS") proofPass++;
          }
        } else if (b.type === "unverified_gaps") {
          if (proofSlideIdx < 0) proofSlideIdx = sIdx;
          gaps = gaps.concat((b.items || []).filter(Boolean));
        } else if (b.type === "next_actions_picker") {
          nextSlideIdx = sIdx;
          nextRecCount += (b.items || []).filter((x) => x.recommended).length;
        }
      }
    });
    return { proofTotal, proofPass, gapCount: gaps.length, gapTooltip: gaps.join(" • "), proofSlideIdx, nextSlideIdx, nextRecCount };
  }

  orderBlocksForDigest(slide) {
    const blocks = [...(slide.blocks || [])];
    // On cover slide: put KPI numbers BEFORE bullet list so human eyes catch metrics in 0.5s!
    if (slide.isCover) {
      const kpiIdx = blocks.findIndex((b) => b.type === "kpi_strip");
      const blufIdx = blocks.findIndex((b) => b.type === "bluf_summary");
      if (kpiIdx > blufIdx && blufIdx >= 0) {
        const [kpi] = blocks.splice(kpiIdx, 1);
        blocks.splice(blufIdx, 0, kpi);
      }
      // Avoid repeating deploy_url if already in git strip (never strip if it's the sole block!)
      if (this.artifact?.git?.deploy_url && blocks.length > 1) {
        return blocks.filter((b) => b.type !== "deploy_status");
      }
      return blocks;
    }
    // Inverted pyramid of trust: on Proof/Gaps slide, surface unverified gaps ABOVE green checkmarks when gaps exist!
    const gapIdx = blocks.findIndex((b) => b.type === "unverified_gaps" && (b.items || []).filter(Boolean).length > 0);
    const proofIdx = blocks.findIndex((b) => b.type === "proof_matrix");
    if (gapIdx > proofIdx && proofIdx >= 0) {
      const [gapBlock] = blocks.splice(gapIdx, 1);
      blocks.splice(proofIdx, 0, gapBlock);
    }
    return blocks;
  }

  shortSlideLabel(label) {
    const s = String(label || "").trim();
    if (s.startsWith("Görsel tur")) return s.replace("Görsel tur", "Tur");
    if (s.includes("Önce") && s.includes("Sonra")) return "Önce/Sonra";
    if (s.startsWith("Kanıt")) return "Kanıt";
    if (s.startsWith("Sonraki")) return "Sıradaki";
    if (s.length <= 12) return s;
    return s.slice(0, 11).trim() + "…";
  }

  render(cx) {
    if (this.isLightbox) return this.renderLightbox(cx);
    const s = tr(this.lang);
    const art = this.artifact;
    const slides = this.slides;
    const activeSlide = slides[this.cardIndex] || null;
    const history = Array.isArray(art?.history) ? art.history : [];
    const stale = this.isStale();
    const narrowPane = (this.paneWidth || 640) < 500;
    const statusText = (s.statusLabel && s.statusLabel[art?.status]) || art?.status || "Tamamlandı";
    const statusColor = semanticInk(art?.status || "TAMAMLANDI");

    return v_flex()
      .id("artifact-pane-root")
      .size_full()
      .track_focus(this.handle)
      .on_size_change((size, c2) => {
        if (!size) return;
        const hDiff = Math.abs(size.height - this.paneHeight) > 8;
        const wDiff = Math.abs(size.width - this.paneWidth) > 12;
        if (hDiff || wDiff) {
          this.paneHeight = size.height;
          this.paneWidth = size.width;
          c2.notify();
        }
      })
      .on_key_down((e, c2) => this.onKeyDown(e, c2))
      .font_family(SANS)
      .bg(PAPER.bg)
      .text_color(PAPER.ink)
      .cursor_default()
      .when(this.isOverlay, (el) => el.border_1().border_color(PAPER.ruleStrong).rounded(10).overflow_hidden())

      // 1. ULTRA-THIN TOP EDGE (Instagram Story progress segments + 34px utility line)
      .when(Boolean(art) && !this.loading, (el) =>
        el.child(
          v_flex()
            .w_full()
            .flex_none()
            .bg(PAPER.bg)
            .when(slides.length > 1, (e2) =>
              e2.child(
                h_flex()
                  .w_full()
                  .px(24)
                  .pt(8)
                  .gap(5)
                  .children(
                    slides.map((sl, idx) =>
                      div()
                        .id(`story-seg-${idx}`)
                        .flex_1()
                        .h(3)
                        .rounded(2)
                        .cursor_pointer()
                        .tooltip(`${idx + 1}. ${sl.label}`)
                        .bg(!this.verticalMode && idx === this.cardIndex ? PAPER.accent : idx < this.cardIndex ? PAPER.inkSoft : PAPER.rule)
                        .on_click((_ev, c2) => this.goToSlide(idx, c2, { exitVertical: true }))
                    )
                  )
              )
            )
            .child(
              h_flex()
                .w_full()
                .h(38)
                .px(16)
                .gap(8)
                .items_center()
                // Clean status icon only (zero redundant "Tamamlandı" word!)
                .child(
                  h_flex()
                    .id("art-status-ic")
                    .size(22)
                    .rounded(11)
                    .flex_none()
                    .items_center()
                    .justify_center()
                    .bg(art.status === "KARAR HAZIR" ? PAPER.warnTint : art.status === "DIŞ ENGEL" ? PAPER.dangerTint : PAPER.okTint)
                    .tooltip(statusText)
                    .child(ic(art.status === "KARAR HAZIR" ? "help-circle" : art.status === "DIŞ ENGEL" ? "alert-triangle" : "circle-check", 13.5, statusColor))
                )
                .when(art.git?.main_merged === true, (e2) => e2.child(div().flex_none().text_size(12).font_medium().text_color(PAPER.ok).child(s.onMain)))
                .when(art.git?.main_merged === false, (e2) => e2.child(div().flex_none().text_size(12).font_medium().text_color(PAPER.warn).child(s.notOnMain)))
                .child(div().flex_none().text_size(11.5).text_color(stale ? PAPER.warn : PAPER.faint).child(stale ? `${s.stale} · ${formatAge(art.created_at, this.lang)}` : formatAge(art.created_at, this.lang)))
                .when(history.length > 1, (e2) =>
                  e2.child(
                    h_flex()
                      .id("art-ver-btn")
                      .flex_none()
                      .h(22)
                      .px(7)
                      .gap(3)
                      .rounded(5)
                      .items_center()
                      .bg(this.versionMenuOpen ? PAPER.accentTint : PAPER.surface)
                      .border_1()
                      .border_color(this.versionMenuOpen ? PAPER.accent : PAPER.rule)
                      .cursor_pointer()
                      .tooltip("Sürüm geçmişini aç")
                      .hover((st) => st.bg(this.versionMenuOpen ? PAPER.accentTint : PAPER.hover))
                      .on_mouse_down("left", (_ev, c2) => c2.stop_propagation())
                      .on_click((_ev, c2) => {
                        c2.stop_propagation();
                        this.versionMenuOpen = !this.versionMenuOpen;
                        c2.notify();
                      })
                      .child(div().font_family(MONO).text_size(11).font_semibold().text_color(this.versionMenuOpen ? PAPER.accent : PAPER.inkSoft).child(`v${art.revision || history.length}`))
                      .child(div().text_size(9.5).text_color(this.versionMenuOpen ? PAPER.accent : PAPER.stone).child("▾"))
                  )
                )
                .child(div().flex_1())
                // Clear 2-icon segmented view switcher: Kart görünümü vs Tam sayfa (replaces vague "Tümü")
                .when(slides.length > 1, (e2) =>
                  e2.child(
                    h_flex()
                      .flex_none()
                      .p(2)
                      .gap(1)
                      .rounded(6)
                      .bg(PAPER.surface)
                      .border_1()
                      .border_color(PAPER.rule)
                      .child(
                        h_flex()
                          .id("mode-cards-btn")
                          .size(22)
                          .rounded(4)
                          .items_center()
                          .justify_center()
                          .cursor_pointer()
                          .tooltip("Kart görünümü (V)")
                          .when(!this.verticalMode, (e3) => e3.bg(PAPER.surfaceHigh))
                          .hover((st) => st.bg(PAPER.surfaceHigh))
                          .on_click((_ev, c2) => { this.verticalMode = false; this.scrollStoryToTop(); c2.notify(); })
                          .child(ic("columns", 12.5, !this.verticalMode ? PAPER.ink : PAPER.stone))
                      )
                      .child(
                        h_flex()
                          .id("mode-full-btn")
                          .size(22)
                          .rounded(4)
                          .items_center()
                          .justify_center()
                          .cursor_pointer()
                          .tooltip("Tam sayfa görünümü (V)")
                          .when(this.verticalMode, (e3) => e3.bg(PAPER.surfaceHigh))
                          .hover((st) => st.bg(PAPER.surfaceHigh))
                          .on_click((_ev, c2) => { this.verticalMode = true; this.scrollStoryToTop(); c2.notify(); })
                          .child(ic("layers", 12.5, this.verticalMode ? PAPER.accent : PAPER.stone))
                      )
                  )
                )
                // Single Share button with native spinning SVG while uploading (replaces redundant Browser + Share)
                .child(
                  h_flex()
                    .id("btn-share")
                    .flex_none()
                    .h(26)
                    .px(8)
                    .gap(5)
                    .rounded(5)
                    .items_center()
                    .cursor_pointer()
                    .tooltip(this.shareUrl ? "Paylaşım linki hazır" : "Web'de paylaş (30 gün / Kalıcı)")
                    .when(Boolean(this.shareUrl || this.shareMenuOpen), (e2) => e2.bg(PAPER.accentTint))
                    .hover((st) => st.bg(this.shareMenuOpen ? PAPER.accentTint : PAPER.surface))
                    .on_click((_ev, c2) => { this.shareMenuOpen = !this.shareMenuOpen; c2.notify(); })
                    .child(
                      this.sharing
                        ? svg("mods/workspace-chrome/spinner.svg").id("share-spin").size(12.5).flex_none().text_color(PAPER.accent).spin(850)
                        : ic("share-2", 12.5, Boolean(this.shareUrl || this.shareMenuOpen) ? PAPER.accent : PAPER.stone)
                    )
                    .child(div().text_size(12).font_medium().text_color(Boolean(this.shareUrl || this.shareMenuOpen) ? PAPER.accent : PAPER.stone).child(this.sharing ? "Yükleniyor" : (this.shareUrl ? "Link" : s.share)))
                )
                // Subtle vertical hairline separating utility actions (View, Share) from dismiss actions (Read, Bitir)
                .child(div().w(1).h(14).mx(1).flex_none().bg(PAPER.ruleStrong))
                // Quiet icon-only "Mark Read & Close Panel" (safe exit: keeps agent tab open!) + primary "Bitir" (archives linked tab!)
                .child(
                  h_flex()
                    .id("btn-mark-read")
                    .size(26)
                    .flex_none()
                    .rounded(5)
                    .items_center()
                    .justify_center()
                    .cursor_pointer()
                    .tooltip(this.isOverlay ? "Okundu işaretle ve pencereyi kapat" : "Okudum · Yalnızca raporu kapat, ajan sekmesini açık bırak")
                    .hover((st) => st.bg(PAPER.surface))
                    .on_mouse_down("left", (_ev, c2) => c2.stop_propagation())
                    .on_click((_ev, c2) => { c2.stop_propagation(); this.markReadAndClose(false); })
                    .child(ic("eye", 13.5, PAPER.stone))
                )
                .child(
                  (() => {
                    const linkedBusy = !this.isOverlay && this.isLinkedTerminalBusy();
                    const finishLabel = linkedBusy ? (this.lang === "en" ? "Close panel" : "Raporu kapat") : s.finish;
                    const finishTip = this.isOverlay
                      ? "Arşivle ve pencereyi kapat (⌘↵)"
                      : linkedBusy
                        ? "Ajan çalışıyor · Yalnızca raporu kapat, sekmeyi açık bırak (⌘↵)"
                        : "Bitir · Kuyruktan düşür ve sekmeyi Arşiv'e taşı (⌘↵)";
                    return textAction(
                      finishLabel,
                      "btn-ack-finish",
                      (_ev, c2) => { c2.stop_propagation(); this.markReadAndClose(!linkedBusy); },
                      { primary: !linkedBusy, active: linkedBusy, icon: linkedBusy ? "x" : "check", iconSize: 12, tooltip: finishTip }
                    );
                  })()
                )
            )
            .child(hairline())
            .when(this.shareMenuOpen, (e2) =>
              e2.child(
                h_flex()
                  .px(24)
                  .py(7)
                  .gap(10)
                  .items_center()
                  .bg(PAPER.surface)
                  .border_b_1()
                  .border_color(PAPER.rule)
                  .child(div().text_size(12).text_color(PAPER.stone).child("Paylaşım süresi:"))
                  .child(textAction("30 gün (varsayılan)", "sh-ttl-30d", (_ev, c2) => { c2.spawn(async (acx) => this.shareArtifact("30d", acx)); }, { primary: true }))
                  .child(textAction("Kalıcı", "sh-ttl-perm", (_ev, c2) => { c2.spawn(async (acx) => this.shareArtifact("permanent", acx)); }, { active: true }))
                  .when(Boolean(this.shareUrl), (e3) =>
                    e3.child(textAction("Mevcut linki kopyala", "sh-copy-cur", (_ev, c2) => {
                      c2.write_to_clipboard(this.shareUrl);
                      notify({ title: "Bağlantı kopyalandı", body: this.shareUrl, level: "success" });
                      this.shareMenuOpen = false;
                      c2.notify();
                    }))
                  )
                  .child(div().flex_1())
                  .child(textAction("Kapat", "sh-close", (_ev, c2) => { this.shareMenuOpen = false; c2.notify(); }))
              )
            )
            .when(this.versionMenuOpen && history.length > 1, (e2) =>
              e2.child(
                v_flex()
                  .px(24)
                  .py(8)
                  .bg(PAPER.surface)
                  .border_b_1()
                  .border_color(PAPER.rule)
                  .gap(4)
                  .children(
                    [...history].reverse().map((h, idx) =>
                      h_flex()
                        .id(`ver-item-${idx}`)
                        .px(8)
                        .py(5)
                        .gap(10)
                        .items_center()
                        .cursor_pointer()
                        .when(h.path === this.manifestPath, (e3) => e3.bg(PAPER.surfaceHigh))
                        .hover((st) => st.bg(PAPER.hover))
                        .on_click((_ev, c2) => {
                          this.pinnedManualVersion = idx > 0;
                          c2.spawn(async (acx) => this.loadManifest(h.path, acx));
                        })
                        .child(div().font_semibold().text_size(12).text_color(PAPER.accent).child(`v${h.version}`))
                        .child(div().flex_1().min_w(0).truncate().text_size(12.5).text_color(PAPER.ink).child(String(h.title || "")))
                        .child(div().text_size(11.5).text_color(PAPER.stone).child(formatAge(h.created_at, this.lang)))
                    )
                  )
              )
            )
        )
      )

      // 2. FULL-PANE STORY SLIDE (animated loading skeleton + floating left/right edge arrows!)
      .child(
        this.loading
          ? v_flex()
              .flex_1()
              .p(32)
              .gap(14)
              .justify_center()
              .child(
                h_flex()
                  .gap(9)
                  .items_center()
                  .child(svg("mods/workspace-chrome/spinner.svg").id("manifest-spin").size(15).flex_none().text_color(PAPER.accent).spin(850))
                  .child(div().text_size(13).font_medium().text_color(PAPER.stone).child(s.loading))
              )
              .child(div().id("load-shimmer-1").w("68%").h(22).rounded(5).bg(PAPER.surface).loop("opacity", { from: 0.35, to: 0.85, period: 1100, easing: "ease-in-out" }))
              .child(div().id("load-shimmer-2").w("90%").h(12).rounded(4).bg(PAPER.surface).loop("opacity", { from: 0.75, to: 0.3, period: 1100, easing: "ease-in-out" }))
              .child(div().id("load-shimmer-3").w("74%").h(12).rounded(4).bg(PAPER.surface).loop("opacity", { from: 0.35, to: 0.85, period: 1100, easing: "ease-in-out" }))
          : this.error
            ? div().flex_1().p(28).text_size(13.5).text_color(PAPER.danger).child(this.error)
            : div()
                .relative()
                .flex_1()
                .min_h(0)
                .w_full()
                .flex()
                .flex_col()
                .child(
                  v_flex()
                    .id("art-story-canvas")
                    .flex_1()
                    .min_h(0)
                    .overflow_y_scrollbar()
                    .track_scroll(this.storyScroll)
                    .on_scroll_wheel((_ev, c2) => this.syncScrollOverflow(c2))
                    .px(!this.verticalMode && slides.length > 1 ? 42 : 26)
                    .pt(14)
                    .pb(this._storyCanScrollMore ? 44 : 16)
                    .gap(12)
                    .child(div().id("story-top-sentinel").h(0).w_full().flex_none())
                    .children(
                      (this.verticalMode ? slides : activeSlide ? [activeSlide] : []).map((slide, localIdx) => {
                        const realIdx = this.verticalMode ? localIdx : this.cardIndex;
                        const orderedBlocks = this.orderBlocksForDigest(slide);
                        const cue = slide.isCover ? this.summarizeTrustAndCues() : null;
                        return v_flex()
                          .w_full()
                          .gap(11)
                          .when(slide.isCover, (e2) =>
                            e2.child(
                              v_flex()
                                .w_full()
                                .gap(6)
                                .child(div().font_family(SERIF).text_size(25).font_bold().text_color(PAPER.ink).child(String(art.title || "")))
                                .child(div().text_size(13.5).line_height("20px").text_color(PAPER.inkSoft).child(String(art.bluf || "")))
                                .when(Boolean(art.git), (e3) => e3.child(div().pt(1).child(renderQuietGitLine(art.git, this.lang))))
                            )
                          )
                          .children((() => {
                            const rendered = orderedBlocks
                              .map((b, bIdx) => renderBlock(b, `s${realIdx}-b${bIdx}`, this, cx, { hideHeadline: slide.isCover, soloBlock: orderedBlocks.length === 1 }))
                              .filter(Boolean);
                            if (rendered.length > 0 || slide.isCover) return rendered;
                            return [
                              v_flex()
                                .w_full()
                                .p(16)
                                .rounded(8)
                                .bg(PAPER.surfaceHigh)
                                .border_1()
                                .border_color(PAPER.rule)
                                .gap(6)
                                .child(div().font_family(SERIF).text_size(17).font_bold().text_color(PAPER.ink).child(String(slide.label || "Kart")))
                                .child(div().text_size(13).text_color(PAPER.stone).child("Bu slaytta gösterilecek yapılandırılmış içerik bulunamadı."))
                            ];
                          })())
                          // Slide 1 Trust & Human Action Cue (inset floating vertical pill rail — zero curved corners!)
                          .when(slide.isCover && Boolean(cue) && (cue.proofTotal > 0 || cue.gapCount > 0), (e2) =>
                            e2.child(
                              div()
                                .id("cover-trust-cue")
                                .w_full()
                                .mt(2)
                                .when(Boolean(cue.gapTooltip), (e3) => e3.tooltip(cue.gapTooltip))
                                .child(
                                  insetAccentCard(
                                    cue.gapCount > 0 ? PAPER.warn : PAPER.ok,
                                    cue.gapCount > 0 ? PAPER.warnTint : PAPER.okTint,
                                    PAPER.rule,
                                    v_flex()
                                      .flex_1()
                                      .min_w(0)
                                      .gap(3)
                                      .child(
                                        h_flex()
                                          .w_full()
                                          .items_center()
                                          .justify_between()
                                          .gap(8)
                                          .child(
                                            h_flex()
                                              .flex_1()
                                              .min_w(0)
                                              .gap(10)
                                              .items_center()
                                              .when(cue.proofTotal > 0, (e3) =>
                                                e3.child(h_flex().flex_none().gap(4).items_center().child(ic("circle-check", 13, PAPER.ok)).child(div().text_size(12).font_semibold().text_color(PAPER.ok).child(`${cue.proofPass}/${cue.proofTotal} kanıtlandı`)))
                                              )
                                              .when(cue.gapCount > 0, (e3) =>
                                                e3.child(h_flex().flex_none().gap(4).items_center().child(ic("alert-triangle", 13, PAPER.warn)).child(div().text_size(12).font_semibold().text_color(PAPER.warn).child(this.lang === "en" ? `${cue.gapCount} open items` : `${cue.gapCount} açık nokta var`)))
                                              )
                                          )
                                          .when(cue.proofSlideIdx > 0, (e3) =>
                                            e3.child(textAction("Kanıta git", "cover-go-proof", (_ev, c2) => this.goToSlide(cue.proofSlideIdx, c2, { exitVertical: true }), { color: cue.gapCount > 0 ? PAPER.warn : PAPER.ok, iconRight: "chevron-right", iconSize: 12 }))
                                          )
                                      )
                                      .child(
                                        h_flex()
                                          .w_full()
                                          .gap(8)
                                          .items_center()
                                          .justify_between()
                                          .child(
                                            div().flex_1().min_w(0).truncate().text_size(12).text_color(PAPER.inkSoft).child(
                                              art.status === "KARAR HAZIR"
                                                ? "Senden beklenen: önerilen yönü incele ve karar ver."
                                                : (cue.nextSlideIdx > 0 && cue.nextRecCount > 0
                                                    ? `İncele ve uygunsa Bitir de · son kartta ${cue.nextRecCount} önerilen adım var.`
                                                    : "Senden beklenen: incele ve uygunsa Bitir de.")
                                            )
                                          )
                                          .when(cue.nextSlideIdx > 0, (e3) =>
                                            e3.child(textAction("Adımlara git", "cover-go-next", (_ev, c2) => this.goToSlide(cue.nextSlideIdx, c2, { exitVertical: true }), { color: PAPER.accent, iconRight: "chevron-right", iconSize: 12 }))
                                          )
                                      ),
                                    { rounded: 8, py: 9, pl: 8, pr: 10, gap: 9 }
                                  )
                                )
                            )
                          )
                          .when(this.verticalMode && realIdx < slides.length - 1, (e2) => e2.child(div().py(10).child(hairline())));
                      })
                    )
                    .child(div().id("story-bottom-sentinel").h(1).w_full().flex_none())
                )
                // Floating Bottom Scroll Cue Pill (appears only when slide overflows viewport, disappears near bottom!)
                .when(this._storyCanScrollMore, (el) =>
                  el.child(
                    h_flex()
                      .id("story-scroll-more-pill")
                      .absolute()
                      .bottom(10)
                      .left(Math.max(16, Math.round(((this.paneWidth || 640) - 154) / 2)))
                      .w(154)
                      .h(26)
                      .px(11)
                      .gap(5)
                      .rounded(13)
                      .items_center()
                      .justify_center()
                      .bg(PAPER.ink)
                      .border_1()
                      .border_color("#363029")
                      .cursor_pointer()
                      .hover((st) => st.bg("#332E27"))
                      .on_mouse_down("left", (_ev, c2) => c2.stop_propagation())
                      .on_click((_ev, c2) => {
                        c2.stop_propagation();
                        this.scrollStoryToBottom(c2);
                      })
                      .child(div().text_size(11.5).font_semibold().text_color(PAPER.bg).child(`↓ ${s.scrollMore}`))
                  )
                )
                // Floating Left / Right Side Arrow Buttons
                .when(!this.verticalMode && slides.length > 1 && this.cardIndex > 0, (el) =>
                  el.child(
                    h_flex()
                      .id("side-edge-prev")
                      .absolute()
                      .left(6)
                      .top(Math.max(110, Math.round((this.paneHeight || 760) * 0.38)))
                      .size(30)
                      .rounded(15)
                      .items_center()
                      .justify_center()
                      .bg(PAPER.surfaceHigh)
                      .border_1()
                      .border_color(PAPER.ruleStrong)
                      .cursor_pointer()
                      .tooltip("Önceki kart (←)")
                      .hover((st) => st.bg(PAPER.accentTint).border_color(PAPER.accent))
                      .on_click((_ev, c2) => this.goToSlide(this.cardIndex - 1, c2))
                      .child(ic("chevron-left", 16, PAPER.ink))
                  )
                )
                .when(!this.verticalMode && slides.length > 1 && this.cardIndex < slides.length - 1, (el) =>
                  el.child(
                    h_flex()
                      .id("side-edge-next")
                      .absolute()
                      .right(6)
                      .top(Math.max(110, Math.round((this.paneHeight || 760) * 0.38)))
                      .size(30)
                      .rounded(15)
                      .items_center()
                      .justify_center()
                      .bg(PAPER.surfaceHigh)
                      .border_1()
                      .border_color(PAPER.ruleStrong)
                      .cursor_pointer()
                      .tooltip("Sonraki kart (→)")
                      .hover((st) => st.bg(PAPER.accentTint).border_color(PAPER.accent))
                      .on_click((_ev, c2) => this.goToSlide(this.cardIndex + 1, c2))
                      .child(ic("chevron-right", 16, PAPER.accent))
                  )
                )
      )

      // 3. STORY PAGER STRIP (collision-proof across any slide count & pane width!)
      .when(Boolean(art) && !this.loading && !this.verticalMode && slides.length > 1, (el) => {
        const prevLabel = this.cardIndex > 0 ? this.shortSlideLabel(slides[this.cardIndex - 1].label) : "";
        const nextLabel = this.cardIndex < slides.length - 1 ? this.shortSlideLabel(slides[this.cardIndex + 1].label) : "";
        const sideSlotW = Math.max(96, Math.max(prevLabel.length, nextLabel.length) * 7.4 + 42);
        const centerLabelsW = slides.reduce((sum, sl) => sum + this.shortSlideLabel(sl.label).length * 7.1, 0)
          + Math.max(0, slides.length - 1) * 10
          + 24;
        const canShowFullTabs = !narrowPane && ((this.paneWidth || 640) - 32) >= (centerLabelsW + sideSlotW * 2);

        return el.child(
          h_flex()
            .w_full()
            .flex_none()
            .px(14)
            .py(7)
            .gap(8)
            .items_center()
            .border_t_1()
            .border_color(PAPER.rule)
            .bg(PAPER.bg)
            .child(
              h_flex()
                .flex_1()
                .min_w(0)
                .overflow_hidden()
                .justify_start()
                .when(this.cardIndex > 0, (e2) =>
                  e2.child(textAction(prevLabel, "story-prev", (_e, c2) => this.goToSlide(this.cardIndex - 1, c2), { color: PAPER.inkSoft, icon: "chevron-left", iconSize: 13, tooltip: `Önceki: ${slides[this.cardIndex - 1].label} (←)` }))
                )
            )
            .child(
              canShowFullTabs
                ? h_flex()
                    .flex_none()
                    .gap(10)
                    .items_center()
                    .children(
                      slides.map((sl, idx) =>
                        div()
                          .id(`story-nav-${idx}`)
                          .cursor_pointer()
                          .text_size(11.5)
                          .when(idx === this.cardIndex, (e2) => e2.font_semibold().text_color(PAPER.ink))
                          .when(idx !== this.cardIndex, (e2) => e2.text_color(PAPER.faint).hover((st) => st.text_color(PAPER.inkSoft)))
                          .on_click((_ev, c2) => this.goToSlide(idx, c2))
                          .child(this.shortSlideLabel(sl.label))
                          .tooltip(`${idx + 1}. ${sl.label}`)
                      )
                    )
                : h_flex()
                    .flex_none()
                    .gap(6)
                    .items_center()
                    .when(slides.length <= 10, (e2) =>
                      e2.children(
                        slides.map((sl, idx) =>
                          div()
                            .id(`story-dot-${idx}`)
                            .h(6)
                            .w(idx === this.cardIndex ? 16 : 6)
                            .rounded(3)
                            .cursor_pointer()
                            .bg(idx === this.cardIndex ? PAPER.accent : idx < this.cardIndex ? PAPER.inkSoft : PAPER.ruleStrong)
                            .hover((st) => st.bg(PAPER.accent))
                            .on_click((_ev, c2) => this.goToSlide(idx, c2))
                            .tooltip(`${idx + 1}. ${sl.label}`)
                        )
                      )
                    )
                    .child(div().ml(3).font_family(MONO).text_size(11).font_medium().text_color(PAPER.stone).child(`${this.cardIndex + 1}/${slides.length}`))
            )
            .child(
              h_flex()
                .flex_1()
                .min_w(0)
                .overflow_hidden()
                .justify_end()
                .when(this.cardIndex < slides.length - 1, (e2) =>
                  e2.child(textAction(nextLabel, "story-next", (_e, c2) => this.goToSlide(this.cardIndex + 1, c2), { color: PAPER.accent, iconRight: "chevron-right", iconSize: 13, tooltip: `Sonraki: ${slides[this.cardIndex + 1].label} (→)` }))
                )
            )
        );
      })

      // 4. EXPANDABLE CHAT DRAWER
      .when(this.chatMessages.length > 0 || this.chatBusy, (el) => el.child(this.renderChatDrawer(cx)))

      // 5. ULTRA-CLEAN ASK-ONLY BOTTOM DOCK (always-on agentic assistant, / to focus, Esc to blur!)
      .when(Boolean(art) && !this.loading, (el) =>
        el.child(
          h_flex()
            .w_full()
            .flex_none()
            .px(14)
            .py(9)
            .gap(8)
            .items_center()
            .bg(PAPER.surface)
            .border_t_1()
            .border_color(PAPER.rule)
            .child(
              div()
                .id("ask-input-wrap")
                .flex_1()
                .min_w(140)
                .tooltip(s.askTip)
                .child(
                  Input.new(this.inputState)
                    .w_full()
                    .h(32)
                    .px(11)
                    .rounded(7)
                    .border_1()
                    .border_color(PAPER.ruleStrong)
                    .bg(PAPER.surfaceHigh)
                    .text_size(12.5)
                    .text_color(PAPER.ink)
                )
            )
            .child(
              h_flex()
                .id("btn-submit-bar")
                .flex_none()
                .h(32)
                .px(13)
                .gap(6)
                .rounded(7)
                .items_center()
                .cursor_pointer()
                .bg(PAPER.ink)
                .hover((st) => st.bg("#332E27"))
                .on_mouse_down("left", (_ev, c2) => c2.stop_propagation())
                .on_click((_ev, c2) => { c2.stop_propagation(); c2.spawn(async (acx) => this.handlePrimarySubmit(acx)); })
                .child(
                  this.chatBusy
                    ? svg("mods/workspace-chrome/spinner.svg").id("submit-spin").size(12.5).flex_none().text_color(PAPER.bg).spin(800)
                    : ic("message-circle", 13, PAPER.bg)
                )
                .child(div().text_size(12.5).font_medium().text_color(PAPER.bg).child(this.chatBusy ? "Soruyor" : s.askBtn))
            )
        )
      );
  }
}
