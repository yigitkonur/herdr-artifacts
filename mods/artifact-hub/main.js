// 0px background controller for Herdr Artifacts.
// Watches `terminals()` for `herdr.artifact` labels (local, monster, zeogen),
// persists full history/read/archived state to data/artifact-index.json + shared("artifacts"),
// detects turn-aware staleness, and silently splits/updates `artifact-pane` without stealing focus.
// Pure render(): all async & polling work runs inside GPUI AsyncContext (`cx.spawn` / `cx.timer`).

import * as fs from "fs/promises";
import { View, div } from "gpui-kit";
import {
  agents, appHome, checking, closeOverlay, exec, home, layout, machines, nextCommand,
  notify, openOverlay, panes, readTextFile, run, setShared, shared, spaces,
  terminals, window, writeTextFile
} from "herdr";

const INDEX_FILE = () => `${appHome()}/data/artifact-index.json`;
const INDEX_MAX_ENTRIES = 400;
const INDEX_MAX_BYTES = 600_000;
const STALE_TERM_MS = 7 * 24 * 60 * 60 * 1000;
const CACHE_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;
const CACHE_MAX_BYTES = 250 * 1024 * 1024;
const CACHE_SWEEP_INTERVAL_MS = 6 * 60 * 60 * 1000;
const INGEST_MAX_RETRIES = 5;

function machineOf(addr) {
  if (!addr || !addr.includes("/")) return null;
  return addr.split("/")[0] || null;
}

function isActivityFor(labelState, status) {
  return labelState === status || (labelState === "done" && status === "idle");
}

function busyReasonOf(term, agent) {
  const raw = agent?.status ?? (typeof term?.status === "string" ? term.status : term?.status?.state) ?? "idle";
  const labels = term?.labels ?? {};
  const act = isActivityFor(labels["herdr.activity_for"], raw) ? labels["herdr.activity"] : null;
  if (raw === "working" || act === "busy") return "working";
  if (act === "background") return "background";
  if (raw === "blocked" && act !== "review") return "blocked";
  return null;
}

function getReadyMachines() {
  const ready = new Set();
  for (const m of machines()) {
    if (m && m.layout === "ready") {
      ready.add(m.name ?? "__local__");
    }
  }
  return ready;
}

export default class ArtifactHub extends View {
  init(_props, cx) {
    this.ready = false;
    this.byId = {};
    this.order = [];
    this.ackedTerminals = {};
    this.seenLabel = new Map();
    this.inFlight = new Set();
    this.failedIngest = new Map();
    this.activeByTerminal = new Map();
    this.splitCooldownByTab = new Map();
    this.lastActionSeq = 0;
    this.persistQueue = Promise.resolve();
    this.persistPending = false;
    this.dataDirReady = false;
    this.userCfg = { auto_open_pane: true, notify_on_arrive: true, finish_action: "archive" };
    this.lastCfgLoad = 0;
    this.cfgInFlight = false;
    this.lastDedupCheck = 0;
    this.lastClosedSync = 0;
    this.lastCacheSweep = 0;
    this.archivedTabsSent = new Map();

    if (checking()) return;
    cx.spawn(async (acx) => {
      await this.bootstrap(acx);
    });
    cx.spawn(async (acx) => {
      await this.listenCommands(acx);
    });
    cx.timer.every(150, (acx) => {
      if (this.ready) this.tick(acx);
    });
  }

  async bootstrap(cx) {
    try {
      const txt = await readTextFile(INDEX_FILE());
      if (txt !== null) {
        const parsed = JSON.parse(txt);
        if (parsed && typeof parsed.byId === "object") {
          this.byId = parsed.byId;
          this.order = Array.isArray(parsed.order) ? parsed.order : Object.keys(this.byId);
          if (parsed.ackedTerminals && typeof parsed.ackedTerminals === "object") {
            this.ackedTerminals = parsed.ackedTerminals;
          }
        }
      }
    } catch {}

    await this.refreshUserConfig();
    await this.scanLocalStore();
    this.pruneIndex();
    this.rebuildActiveIndex();
    // Seed seenLabel from persisted index so hot-reloading artifact-hub NEVER re-splits already-processed or finished artifacts!
    for (const id of this.order) {
      const e = this.byId[id];
      if (e?.terminal && e.manifest && !this.seenLabel.has(e.terminal)) {
        this.seenLabel.set(e.terminal, e.manifest);
      }
    }
    this.deduplicateArtifactPanes();
    this.sweepOrphanArtifactTabs();
    this.syncClosedAndArchivedTabs(cx);
    // CRITICAL: Seed lastActionSeq to the highest existing queue seq (or now) BEFORE enabling tick(),
    // so hot-reloading artifact-hub NEVER replays historical ack-finish intents and closes live tabs!
    this.seedActionWatermark();
    this.ready = true;
    this.publishShared();
    this.tick(cx);
    cx.spawn(async () => { await this.sweepMediaCache(); });
  }

  seedActionWatermark() {
    let maxSeq = Date.now();
    const queue = shared("artifacts.actionQueue");
    if (Array.isArray(queue)) {
      for (const item of queue) {
        if (typeof item?.seq === "number" && item.seq > maxSeq) maxSeq = item.seq;
      }
      if (queue.length > 0) setShared("artifacts.actionQueue", []);
    }
    const legacy = shared("artifacts.action");
    if (typeof legacy?.seq === "number" && legacy.seq > maxSeq) maxSeq = legacy.seq;
    this.lastActionSeq = maxSeq;
  }

  hasArchiveMod() {
    if (shared("archive.items") !== undefined) return true;
    const walk = (n) => {
      if (!n || typeof n !== "object") return false;
      if (n.content?.mod === "archive") return true;
      if (Array.isArray(n.floating) && n.floating.some((f) => f?.content?.mod === "archive")) return true;
      if (Array.isArray(n.children)) return n.children.some(walk);
      return false;
    };
    try { return walk(layout()); } catch { return false; }
  }

  isLowSpaceId(spaceId) {
    if (!spaceId) return false;
    const lows = shared("lowspace.ids") ?? {};
    return Object.values(lows).includes(spaceId);
  }

  // Sweep legacy zero-terminal standalone artifact-only tabs so top tab strip stays spotless!
  sweepOrphanArtifactTabs() {
    const readyMachines = getReadyMachines();
    const allPanes = panes();
    const byTab = new Map();
    for (const p of allPanes) {
      if (!p.tab) continue;
      if (!byTab.has(p.tab)) byTab.set(p.tab, []);
      byTab.get(p.tab).push(p);
    }
    for (const sp of spaces()) {
      if (this.isLowSpaceId(sp.id)) continue;
      if (!readyMachines.has(sp.machine ?? "__local__")) continue;
      for (const tab of sp.tabs || []) {
        const tPanes = byTab.get(tab.id) || [];
        if (tPanes.length === 0) continue;
        const onlyArtifact = tPanes.every((p) => p.mod === "artifact-pane" && !p.terminal);
        if (onlyArtifact) {
          run("tab.close", { id: tab.id, confirmed: true });
        }
      }
    }
  }

  // Reverse bi-directional sync: when a user closes (× / Cmd+W) or archives (Cmd+D) a tab
  // from the top tab bar, clear its unread artifact card from the left sidebar automatically!
  syncClosedAndArchivedTabs(cx) {
    this.lastClosedSync = Date.now();
    const now = Date.now();
    const readyMachines = getReadyMachines();
    const allSpaces = spaces();
    const liveTabIds = new Set();
    for (const sp of allSpaces) {
      if (this.isLowSpaceId(sp.id)) continue;
      for (const tab of sp.tabs || []) liveTabIds.add(tab.id);
    }
    const liveTermAddrs = new Set(
      terminals().filter((k) => k.state === "live").map((k) => k.address)
    );

    const archivedTabIds = new Set();
    const archItems = shared("archive.items") ?? {};
    for (const rec of Object.values(archItems)) {
      if (!rec || !Array.isArray(rec.tabs)) continue;
      for (const t of rec.tabs) {
        if (!t?.tab) continue;
        archivedTabIds.add(rec.machine ? `${rec.machine}/${t.tab}` : t.tab);
      }
    }

    let dirty = false;
    for (const entry of Object.values(this.byId)) {
      if (!entry || entry.read_at || entry.archived) continue;
      if (!entry.tab && !entry.terminal) continue;
      const createdMs = Date.parse(entry.created_at || "") || 0;
      if (createdMs && now - createdMs < 5000) continue;
      // Never falsely clear entries while their machine's layout (local OR remote) is still loading or unavailable
      const mKey = entry.machine ?? "__local__";
      if (!readyMachines.has(mKey)) continue;

      const wasArchived = Boolean(entry.tab && archivedTabIds.has(entry.tab));
      const tabGone = !entry.tab || !liveTabIds.has(entry.tab);
      const termGone = !entry.terminal || !liveTermAddrs.has(entry.terminal);
      if (wasArchived || (tabGone && termGone)) {
        entry.read_at = now;
        entry.archived = true;
        dirty = true;
      }
    }

    if (dirty) {
      this.rebuildActiveIndex();
      this.publishShared(cx);
      if (cx) cx.spawn(async () => { await this.persist(); });
    }
  }

  findBusyReasonForTab(targetTab, matchedEntries = []) {
    const tabPanes = panes().filter((p) => p.tab === targetTab);
    const termAddrs = tabPanes.filter((p) => p.terminal).map((p) => p.terminal);
    if (termAddrs.length === 0) return null;

    const now = Date.now();
    const lastSentMap = shared("artifacts.lastSentByTerminal") ?? {};
    const allTerms = terminals();
    const allAgents = agents();

    for (const addr of termAddrs) {
      const sentAt = Number(lastSentMap[addr] || 0);
      if (sentAt > 0 && now - sentAt < 30000) {
        return "recent-send";
      }
      const t = allTerms.find((k) => k.address === addr);
      const a = allAgents.find((x) => x.address === addr);
      const agentBusy = busyReasonOf(t, a);
      if (agentBusy) return agentBusy;
      for (const entry of matchedEntries) {
        if (!entry || entry.terminal !== addr) continue;
        if (entry.stale) return "stale";
        if (entry.created_turn != null && typeof t?.turn === "number" && t.turn > entry.created_turn) {
          return "new-turn";
        }
      }
    }
    return null;
  }

  finishLinkedTab(targetTab, matchedEntries = []) {
    if (!targetTab) return;
    const now = Date.now();
    const lastSent = this.archivedTabsSent.get(targetTab) || 0;
    if (now - lastSent < 4000) return;

    const sp = spaces().find((s) => (s.tabs || []).some((t) => t.id === targetTab));
    if (!sp || this.isLowSpaceId(sp.id)) return;

    const tabPanes = panes().filter((p) => p.tab === targetTab);
    const hasLiveTerminal = tabPanes.some((p) => Boolean(p.terminal));
    if (!hasLiveTerminal) {
      // Standalone zero-terminal artifact tab: close immediately
      this.archivedTabsSent.set(targetTab, now);
      run("tab.close", { id: targetTab, confirmed: true });
      return;
    }

    // NEVER archive or close a tab whose agent is actively working, running background subagents/tasks,
    // waiting on a permission/question prompt, just received follow-up instructions, or started a new turn!
    const busyReason = this.findBusyReasonForTab(targetTab, matchedEntries);
    if (busyReason) {
      const bodyByReason = {
        "recent-send": "Az önce komut gönderildi — yalnızca rapor kapatıldı.",
        background: "Arka planda çalışan alt görevler var — yalnızca rapor kapatıldı.",
        blocked: "Ajan kullanıcı onayı veya yanıtı bekliyor — yalnızca rapor kapatıldı.",
        working: "Ajan çalışmaya devam ediyor — yalnızca rapor kapatıldı.",
        stale: "Ajan bu rapordan sonra yeni tura geçti — yalnızca rapor kapatıldı.",
        "new-turn": "Ajan yeni iş üzerinde çalışıyor — yalnızca rapor kapatıldı."
      };
      notify({
        title: "Sekme açık bırakıldı",
        body: bodyByReason[busyReason] || "Ajan aktif — yalnızca rapor kapatıldı.",
        level: "info"
      });
      return;
    }

    const action = this.userCfg.finish_action || "archive";
    if (action === "pane-only") return;
    if (action === "close") {
      this.archivedTabsSent.set(targetTab, now);
      run("tab.close", { id: targetTab, confirmed: true });
      return;
    }

    // Default ("archive"): cleanly move idle/done agent tab into Herdr Archive (preserves conversation ID + folder!)
    if (this.hasArchiveMod()) {
      this.archivedTabsSent.set(targetTab, now);
      run(`archive.archive-tab-${targetTab}`);
    }
  }

  openViewerOverlay(entry) {
    const prevOverlay = shared("artifacts.viewerOverlay");
    if (prevOverlay) {
      try { closeOverlay(prevOverlay); } catch {}
      setShared("artifacts.viewerOverlay", null);
    }
    const id = openOverlay({
      mod: "artifact-pane",
      kind: "dialog",
      width: 0.78,
      height: 0.88,
      props: {
        isOverlay: true,
        artifactId: entry.id,
        terminal: entry.terminal || null,
        tab: entry.tab || null,
        manifest: entry.manifest,
        on: entry.machine || null
      }
    });
    setShared("artifacts.viewerOverlay", id);
  }

  deduplicateArtifactPanes() {
    this.lastDedupCheck = Date.now();
    const byTab = new Map();
    for (const p of panes()) {
      if (p.mod !== "artifact-pane" || !p.tab) continue;
      if (!byTab.has(p.tab)) byTab.set(p.tab, []);
      byTab.get(p.tab).push(p);
    }
    for (const [, list] of byTab.entries()) {
      if (list.length <= 1) continue;
      // Keep ONLY one artifact-pane per tab (prefer focused or rightmost/newest), close all duplicate splits immediately!
      const keep = list.find((p) => p.focused) || list[list.length - 1];
      for (const extra of list) {
        if (extra.pane !== keep.pane) {
          run("pane.close", { pane: extra.pane });
        }
      }
    }
  }

  async refreshUserConfig() {
    if (this.cfgInFlight) return;
    this.cfgInFlight = true;
    this.lastCfgLoad = Date.now();
    try {
      const txt = await readTextFile(`${home()}/.config/herdr-artifact/config.json`);
      if (!txt) return;
      const parsed = JSON.parse(txt);
      const hCfg = parsed?.herdr || {};
      this.userCfg = {
        auto_open_pane: hCfg.auto_open_pane !== false,
        notify_on_arrive: hCfg.notify_on_arrive !== false,
        finish_action: ["archive", "close", "pane-only"].includes(hCfg.finish_action) ? hCfg.finish_action : "archive"
      };
    } catch {} finally {
      this.cfgInFlight = false;
    }
  }

  async scanLocalStore() {
    const cli = `${home()}/.local/bin/herdr-artifact`;
    const res = await exec("sh", ["-c", '[ -x "$1" ] && "$1" list || echo "[]"', "art-list", cli]);
    if (res.code !== 0 || !res.stdout) return;
    try {
      const list = JSON.parse(res.stdout);
      if (!Array.isArray(list)) return;
      let changed = false;
      for (const item of list) {
        if (!item?.id || this.byId[item.id]) continue;
        this.byId[item.id] = {
          id: item.id,
          title: item.title || "Artifact",
          bluf: "",
          status: item.status || "TAMAMLANDI",
          project: item.project || "",
          created_at: item.created_at || new Date().toISOString(),
          revision: item.revision || 1,
          manifest: item.manifest,
          machine: null,
          terminal: null,
          space: null,
          space_name: item.project || "",
          tab_name: "",
          tab: null,
          main_merged: null,
          created_turn: null,
          seen_idle: false,
          read_at: Date.now(),
          acked_at: null,
          archived: false,
          stale: false,
          share_url: null
        };
        if (!this.order.includes(item.id)) this.order.push(item.id);
        changed = true;
      }
      if (changed) {
        this.sortOrder();
        await this.persist();
      }
    } catch {}
  }

  sortOrder() {
    this.order = Object.keys(this.byId).sort((a, b) => {
      const ta = Date.parse(this.byId[a]?.created_at || "") || 0;
      const tb = Date.parse(this.byId[b]?.created_at || "") || 0;
      return tb - ta;
    });
  }

  rebuildActiveIndex() {
    const map = new Map();
    for (const id of this.order) {
      const e = this.byId[id];
      if (!e || !e.terminal || e.archived || e.stale) continue;
      if (!map.has(e.terminal)) map.set(e.terminal, []);
      map.get(e.terminal).push(e);
    }
    this.activeByTerminal = map;
  }

  pruneIndex() {
    const now = Date.now();
    // Prune stale per-terminal/tab maps so memory and index stay bounded
    for (const [addr, ts] of Object.entries(this.ackedTerminals)) {
      if (typeof ts !== "number" || now - ts > STALE_TERM_MS) delete this.ackedTerminals[addr];
    }
    for (const [tabId, ts] of this.archivedTabsSent.entries()) {
      if (now - ts > 60 * 60 * 1000) this.archivedTabsSent.delete(tabId);
    }
    for (const [tabId, ts] of this.splitCooldownByTab.entries()) {
      if (now - ts > 60 * 60 * 1000) this.splitCooldownByTab.delete(tabId);
    }
    const sentMap = shared("artifacts.lastSentByTerminal");
    if (sentMap && typeof sentMap === "object") {
      const nextSent = {};
      let pruned = false;
      for (const [addr, ts] of Object.entries(sentMap)) {
        if (typeof ts === "number" && now - ts < STALE_TERM_MS) nextSent[addr] = ts;
        else pruned = true;
      }
      if (pruned) setShared("artifacts.lastSentByTerminal", nextSent);
    }

    this.sortOrder();
    const isUnread = (e) => Boolean(e && !e.read_at && !e.archived);

    // Enforce entry count cap while ALWAYS preserving every unread artifact
    if (this.order.length > INDEX_MAX_ENTRIES) {
      const dropCandidates = [];
      for (let i = this.order.length - 1; i >= 0; i--) {
        const id = this.order[i];
        if (!isUnread(this.byId[id])) dropCandidates.push(id);
      }
      let excess = this.order.length - INDEX_MAX_ENTRIES;
      for (const id of dropCandidates) {
        if (excess <= 0) break;
        delete this.byId[id];
        excess--;
      }
      this.order = this.order.filter((id) => Boolean(this.byId[id]));
    }

    // Enforce hard byte cap (<600 KB) well below Herdr readTextFile's 1 MiB ceiling
    let serialized = JSON.stringify({ byId: this.byId, order: this.order, ackedTerminals: this.ackedTerminals });
    if (serialized.length > INDEX_MAX_BYTES) {
      for (let i = this.order.length - 1; i >= 0 && serialized.length > INDEX_MAX_BYTES; i--) {
        const id = this.order[i];
        if (isUnread(this.byId[id])) continue;
        delete this.byId[id];
        this.order.splice(i, 1);
        serialized = JSON.stringify({ byId: this.byId, order: this.order, ackedTerminals: this.ackedTerminals });
      }
    }
  }

  async sweepMediaCache() {
    this.lastCacheSweep = Date.now();
    const cacheRoot = `${appHome()}/data/artifact-cache`;
    try {
      const entries = await fs.readdir(cacheRoot, { withFileTypes: true }).catch(() => []);
      if (!entries.length) return;
      const now = Date.now();
      const items = [];
      for (const ent of entries) {
        const full = `${cacheRoot}/${ent.name}`;
        try {
          const st = await fs.stat(full);
          let bytes = st.size || 0;
          let latestMtime = st.mtimeMs || 0;
          if (ent.isDirectory()) {
            const files = await fs.readdir(full).catch(() => []);
            for (const f of files) {
              const fst = await fs.stat(`${full}/${f}`).catch(() => null);
              if (!fst) continue;
              bytes += fst.size || 0;
              if (fst.mtimeMs > latestMtime) latestMtime = fst.mtimeMs;
            }
          }
          items.push({ full, bytes, mtimeMs: latestMtime });
        } catch {}
      }

      // 1. Evict cache folders/files older than 14 days
      const kept = [];
      let totalBytes = 0;
      for (const it of items) {
        if (now - it.mtimeMs > CACHE_MAX_AGE_MS) {
          await fs.rm(it.full, { recursive: true, force: true }).catch(() => {});
        } else {
          kept.push(it);
          totalBytes += it.bytes;
        }
      }

      // 2. Evict oldest remaining cache entries until under 250 MB cap
      if (totalBytes > CACHE_MAX_BYTES) {
        kept.sort((a, b) => a.mtimeMs - b.mtimeMs);
        for (const it of kept) {
          if (totalBytes <= CACHE_MAX_BYTES) break;
          await fs.rm(it.full, { recursive: true, force: true }).catch(() => {});
          totalBytes -= it.bytes;
        }
      }
    } catch {}
  }

  persist() {
    if (this.persistPending) return this.persistQueue;
    this.persistPending = true;
    this.persistQueue = this.persistQueue.then(async () => {
      this.persistPending = false;
      try {
        if (!this.dataDirReady) {
          await fs.mkdir(`${appHome()}/data`, { recursive: true });
          this.dataDirReady = true;
        }
        this.pruneIndex();
        const nextText = JSON.stringify({ byId: this.byId, order: this.order, ackedTerminals: this.ackedTerminals }, null, 2);
        const cur = await readTextFile(INDEX_FILE()).catch(() => null);
        if (cur !== nextText) {
          await writeTextFile(INDEX_FILE(), nextText, cur);
        }
      } catch {}
    });
    return this.persistQueue;
  }

  publishShared(cx = null) {
    let mergedDirty = false;
    const curShared = shared("artifacts");
    if (curShared?.byId) {
      for (const [id, remote] of Object.entries(curShared.byId)) {
        if (!this.byId[id]) continue;
        if (remote.read_at && !this.byId[id].read_at) { this.byId[id].read_at = remote.read_at; mergedDirty = true; }
        if (remote.acked_at && !this.byId[id].acked_at) { this.byId[id].acked_at = remote.acked_at; mergedDirty = true; }
        if (remote.archived && !this.byId[id].archived) { this.byId[id].archived = true; mergedDirty = true; }
        if (remote.share_url && !this.byId[id].share_url) { this.byId[id].share_url = remote.share_url; mergedDirty = true; }
      }
    }
    const curAcked = shared("artifacts.ackedTerminals");
    if (curAcked && typeof curAcked === "object") {
      for (const [addr, ts] of Object.entries(curAcked)) {
        if (typeof ts === "number" && ts > (this.ackedTerminals[addr] || 0)) {
          this.ackedTerminals[addr] = ts;
          mergedDirty = true;
        }
      }
    }

    const unreadRank = (e) => {
      if (e.stale) return 0;
      if (e.status === "DIŞ ENGEL") return 3;
      if (e.status === "KARAR HAZIR") return 2;
      return 1;
    };
    const unread = this.order
      .map((id) => this.byId[id])
      .filter((e) => e && !e.read_at && !e.archived)
      .sort((a, b) => {
        const rd = unreadRank(b) - unreadRank(a);
        if (rd !== 0) return rd;
        return (Date.parse(b.created_at || "") || 0) - (Date.parse(a.created_at || "") || 0);
      });

    // Maintain latest-by-tab and latest-by-terminal maps so open artifact-panes NEVER stay stuck on v6 when v7 lands!
    const latestByTab = {};
    const latestByTerminal = {};
    for (const id of this.order) {
      const e = this.byId[id];
      if (!e || !e.manifest) continue;
      const rec = {
        id: e.id,
        manifest: e.manifest,
        on: e.machine || null,
        terminal: e.terminal || null,
        tab: e.tab || null,
        revision: e.revision || 1,
        created_at: e.created_at || null
      };
      if (e.tab && !latestByTab[e.tab]) latestByTab[e.tab] = rec;
      if (e.terminal && !latestByTerminal[e.terminal]) latestByTerminal[e.terminal] = rec;
    }

    setShared("artifacts", {
      byId: this.byId,
      order: this.order,
      unreadIds: unread.map((e) => e.id),
      unreadCount: unread.length,
      updatedAt: Date.now()
    });
    setShared("artifacts.latestByTab", latestByTab);
    setShared("artifacts.latestByTerminal", latestByTerminal);
    setShared("artifacts.ackedTerminals", { ...this.ackedTerminals });
    if (mergedDirty && cx) {
      cx.spawn(async () => { await this.persist(); });
    }
  }

  async listenCommands(cx) {
    while (true) {
      const cmd = await nextCommand();
      if (!cmd) break;
      if (cmd === "history-toggle") {
        this.toggleHistory();
      } else if (cmd === "scan-now") {
        await this.scanLocalStore();
        this.publishShared();
      } else if (cmd === "open-id") {
        const intent = shared("artifacts.openIntent");
        if (intent?.id) this.openArtifactById(intent.id);
      }
      cx.notify();
    }
  }

  toggleHistory() {
    const existing = shared("artifacts.historyOverlay");
    if (existing) {
      closeOverlay(existing);
      setShared("artifacts.historyOverlay", null);
      return;
    }
    const id = openOverlay({
      mod: "artifact-history",
      kind: "dialog",
      width: 680,
      height: 540
    });
    setShared("artifacts.historyOverlay", id);
  }

  openArtifactById(id) {
    const entry = this.byId[id];
    if (!entry?.manifest) return;

    const allPanes = panes();
    const origTermPane = entry.terminal
      ? allPanes.find((p) => p.terminal === entry.terminal)
      : (entry.tab ? allPanes.find((p) => p.tab === entry.tab && p.terminal) : null);

    if (origTermPane) {
      // pane.focus switches both space and tab cleanly across local/remote machines!
      run("pane.focus", { pane: origTermPane.pane });
      const existingArtPane = allPanes.find((p) => p.tab === origTermPane.tab && p.mod === "artifact-pane");
      if (existingArtPane) {
        setShared("artifacts.reload", {
          tab: origTermPane.tab,
          manifest: entry.manifest,
          on: entry.machine || null,
          terminal: entry.terminal || origTermPane.terminal || null,
          seq: Date.now()
        });
      } else {
        run("pane.split", {
          direction: "right",
          pane: origTermPane.pane,
          mod: "artifact-pane",
          props: {
            terminal: entry.terminal || origTermPane.terminal || null,
            tab: origTermPane.tab || null,
            manifest: entry.manifest,
            on: entry.machine || null
          }
        });
      }
      return;
    }

    // Historical / closed-terminal artifact: NEVER spawn a standalone tab (`tab.new`)!
    // Open cleanly in a centered singleton modal overlay instead so the top tab strip stays clutter-free!
    this.openViewerOverlay(entry);
  }

  async ingestTerminalArtifact(term, manifestPath, cx) {
    const addr = term.address;
    const key = `${addr}::${manifestPath}`;
    if (this.inFlight.has(key)) return;
    this.inFlight.add(key);

    try {
      const on = machineOf(addr);
      let raw = null;
      try {
        raw = await (on ? readTextFile(manifestPath, { on }) : readTextFile(manifestPath));
      } catch {
        const catRes = await exec("cat", [manifestPath], on ? { on, timeout: 15000 } : { timeout: 15000 }).catch(() => null);
        if (catRes && catRes.code === 0 && catRes.stdout) raw = catRes.stdout;
      }
      if (!raw) throw new Error("empty manifest");
      const art = JSON.parse(raw);
      const id = art.id || `${addr}-${Date.now()}`;
      // Mark label as successfully processed ONLY after reading & parsing valid JSON!
      this.seenLabel.set(addr, manifestPath);
      this.failedIngest.delete(key);

      const ag = agents().find((a) => a.address === addr);
      const pInfo = panes().find((p) => p.terminal === addr);
      const tabId = pInfo?.tab || ag?.tab || null;

      // Mark older unread artifacts on the same terminal as superseded/read
      for (const old of Object.values(this.byId)) {
        if (old.terminal === addr && old.id !== id && !old.read_at) {
          old.read_at = Date.now();
        }
      }

      const prev = this.byId[id];
      this.byId[id] = {
        id,
        title: art.title || "Artifact",
        bluf: art.bluf || "",
        status: art.status || "TAMAMLANDI",
        project: art.project || ag?.space_name || "",
        created_at: art.created_at || new Date().toISOString(),
        revision: art.revision || 1,
        manifest: manifestPath,
        machine: on,
        terminal: addr,
        space: ag?.space || null,
        space_name: ag?.space_name || art.project || "",
        tab: tabId,
        tab_name: ag?.tab_name || "",
        main_merged: art.git?.main_merged ?? null,
        created_turn: typeof term.turn === "number" ? term.turn : null,
        seen_idle: false,
        read_at: prev?.read_at || null,
        acked_at: prev?.acked_at || null,
        archived: prev?.archived || false,
        stale: false,
        share_url: prev?.share_url || null
      };
      // Clear any previous Done dismiss for this terminal when a brand-new artifact arrives
      if (!prev && this.ackedTerminals[addr]) {
        delete this.ackedTerminals[addr];
      }

      this.sortOrder();
      this.rebuildActiveIndex();
      await this.persist();
      this.publishShared();

      // Silently open or update right-hand artifact-pane ONLY for genuinely NEW artifacts (never re-split on hub reload or already-archived entries!)
      const isNewArtifact = !prev;
      if (pInfo && tabId) {
        const existingArtPanes = panes().filter((p) => p.tab === tabId && p.mod === "artifact-pane");
        if (existingArtPanes.length > 0) {
          setShared("artifacts.reload", {
            tab: tabId,
            manifest: manifestPath,
            on,
            terminal: addr,
            seq: Date.now()
          });
          // Clean up any accidental duplicate splits on this tab
          for (const extra of existingArtPanes.slice(1)) {
            run("pane.close", { pane: extra.pane });
          }
        } else if (isNewArtifact && this.userCfg.auto_open_pane !== false) {
          const lastSplit = this.splitCooldownByTab.get(tabId) || 0;
          if (Date.now() - lastSplit > 4000) {
            this.splitCooldownByTab.set(tabId, Date.now());
            run("pane.split", {
              direction: "right",
              pane: pInfo.pane,
              mod: "artifact-pane",
              props: { terminal: addr, tab: tabId, manifest: manifestPath, on }
            });
          }
        }
      }

      if (!prev && this.userCfg.notify_on_arrive !== false) {
        notify({
          title: `Artifact hazır · ${ag?.space_name || art.project || ""}`,
          body: art.title,
          level: "success"
        });
      }
      cx.notify();
    } catch {
      // Transient SSH hiccup or partial write: schedule exponential retry (2s..32s, up to 5 attempts) instead of losing the artifact forever!
      const prevFail = this.failedIngest.get(key) || { count: 0, nextAt: 0 };
      const count = prevFail.count + 1;
      const delayMs = Math.min(32000, 2000 * (2 ** (count - 1)));
      this.failedIngest.set(key, { count, nextAt: Date.now() + delayMs });
    } finally {
      this.inFlight.delete(key);
    }
  }

  applySingleIntent(intent, cx) {
    if (!intent || !intent.type) return false;
    if (intent.type === "open" && intent.id) {
      this.openArtifactById(intent.id);
      return false;
    }
    if (intent.type === "set-share-url" && intent.id && intent.url) {
      const entry = this.byId[intent.id];
      if (entry) {
        entry.share_url = intent.url;
        return true;
      }
      return false;
    }
    if (intent.type === "mark-read" || intent.type === "ack-finish") {
      const isFinish = intent.type === "ack-finish";
      const now = Date.now();
      const matched = [];
      const seenIds = new Set();
      const addMatch = (entry) => {
        if (!entry || seenIds.has(entry.id)) return;
        seenIds.add(entry.id);
        matched.push(entry);
      };

      if (intent.id && this.byId[intent.id]) addMatch(this.byId[intent.id]);
      if (Array.isArray(intent.ids)) {
        for (const id of intent.ids) if (id && this.byId[id]) addMatch(this.byId[id]);
      }
      if (intent.manifest) {
        for (const e of Object.values(this.byId)) {
          if (e.manifest === intent.manifest) addMatch(e);
        }
      }
      const primaryTerm = intent.terminal || matched[0]?.terminal || null;
      if (isFinish && primaryTerm) {
        // Also clear any older unread artifacts on the same terminal so nothing ghosts back into sidebar
        for (const e of Object.values(this.byId)) {
          if (e.terminal === primaryTerm && !e.read_at && !e.archived) addMatch(e);
        }
      }

      for (const entry of matched) {
        entry.read_at = entry.read_at || now;
        if (isFinish) {
          entry.acked_at = now;
          entry.archived = true;
        }
      }

      if (isFinish && primaryTerm) {
        this.ackedTerminals[primaryTerm] = now;
      }

      // Close ALL matching artifact-panes on that tab reliably (prevents any duplicate orphan panes!)
      const allPanes = panes();
      const targetTab = (primaryTerm && allPanes.find((p) => p.terminal === primaryTerm)?.tab)
        || (intent.pane && allPanes.find((p) => p.pane === intent.pane)?.tab)
        || intent.tab
        || matched[0]?.tab
        || null;
      const toClose = new Set();
      if (intent.pane && !intent.paneClosedByCaller) toClose.add(intent.pane);
      if (targetTab) {
        for (const p of allPanes) {
          if (p.tab === targetTab && p.mod === "artifact-pane") {
            if (intent.paneClosedByCaller && p.pane === intent.pane) continue;
            toClose.add(p.pane);
          }
        }
      }
      for (const pid of toClose) {
        run("pane.close", { pane: pid });
      }

      // On "Bitir" (ack-finish): also archive (or close if zero-terminal) the linked tab in the top tab bar,
      // ONLY if this is a fresh live intent (<= 15s old), not from an overlay/history modal, and the agent is not busy!
      // On "Okudum" (mark-read / eye icon): close ONLY the artifact panel and keep the agent tab open!
      const intentAgeMs = typeof intent.seq === "number" ? (Date.now() - intent.seq) : 0;
      if (isFinish && targetTab && !intent.fromOverlay && intentAgeMs <= 15000) {
        this.finishLinkedTab(targetTab, matched);
      }
      return matched.length > 0 || (isFinish && Boolean(primaryTerm));
    }
    return false;
  }

  handleActionIntents(cx) {
    const pending = [];
    const queue = shared("artifacts.actionQueue");
    if (Array.isArray(queue)) {
      for (const item of queue) {
        if (item?.seq && item.seq > this.lastActionSeq) pending.push(item);
      }
    }
    // Backwards-compatible fallback for single-slot artifacts.action
    const legacy = shared("artifacts.action");
    if (legacy?.seq && legacy.seq > this.lastActionSeq && !pending.some((p) => p.seq === legacy.seq)) {
      pending.push(legacy);
    }
    if (pending.length === 0) return;

    pending.sort((a, b) => a.seq - b.seq);
    let dirty = false;
    for (const item of pending) {
      if (item.seq <= this.lastActionSeq) continue;
      this.lastActionSeq = item.seq;
      if (this.applySingleIntent(item, cx)) dirty = true;
    }
    // Consume processed actions from shared queue so a subsequent mod reload never sees stale intents
    const latestQ = shared("artifacts.actionQueue");
    if (Array.isArray(latestQ) && latestQ.length > 0) {
      const remaining = latestQ.filter((it) => it?.seq && it.seq > this.lastActionSeq);
      if (remaining.length !== latestQ.length) {
        setShared("artifacts.actionQueue", remaining);
      }
    }
    if (dirty) {
      this.rebuildActiveIndex();
      this.publishShared();
      cx.spawn(async () => { await this.persist(); });
    }
  }

  tick(cx) {
    this.handleActionIntents(cx);
    if (window()?.visible === false) return;
    const now = Date.now();
    if (now - this.lastCfgLoad > 15000 && !this.cfgInFlight) {
      this.lastCfgLoad = now;
      cx.spawn(async () => { await this.refreshUserConfig(); });
    }
    if (now - this.lastDedupCheck > 2000) {
      this.deduplicateArtifactPanes();
    }
    if (now - this.lastClosedSync > 1200) {
      this.syncClosedAndArchivedTabs(cx);
    }
    if (this.lastCacheSweep > 0 && now - this.lastCacheSweep > CACHE_SWEEP_INTERVAL_MS) {
      this.lastCacheSweep = now;
      cx.spawn(async () => { await this.sweepMediaCache(); });
    }

    let staleChanged = false;
    const terms = terminals();
    for (const term of terms) {
      const addr = term.address;
      const mPath = term.labels?.["herdr.artifact"];
      if (mPath && this.seenLabel.get(addr) !== mPath) {
        const key = `${addr}::${mPath}`;
        const fail = this.failedIngest.get(key);
        const canAttempt = !this.inFlight.has(key) && (!fail || (fail.count < INGEST_MAX_RETRIES && now >= fail.nextAt));
        if (canAttempt) {
          cx.spawn(async (acx) => {
            await this.ingestTerminalArtifact(term, mPath, acx);
          });
        }
      }
      const activeEntries = this.activeByTerminal.get(addr);
      if (activeEntries && activeEntries.length > 0) {
        for (const entry of activeEntries) {
          if (entry.archived || entry.stale) continue;
          if (term.status !== "working") {
            entry.seen_idle = true;
          } else if (entry.seen_idle || (entry.created_turn != null && typeof term.turn === "number" && term.turn > entry.created_turn)) {
            entry.stale = true;
            staleChanged = true;
          }
        }
      }
    }
    if (staleChanged) {
      this.rebuildActiveIndex();
      this.publishShared(cx);
      cx.spawn(async () => { await this.persist(); });
    }
  }

  render() {
    return div().size(0);
  }
}
