// 0px background controller for Herdr Artifacts.
// Watches `terminals()` for `herdr.artifact` labels (local, monster, zeogen),
// persists full history/read/archived state to data/artifact-index.json + shared("artifacts"),
// detects turn-aware staleness, and silently splits/updates `artifact-pane` without stealing focus.
// Pure render(): all async & polling work runs inside GPUI AsyncContext (`cx.spawn` / `cx.timer`).

import { View, div } from "gpui-kit";
import {
  agents, appHome, checking, closeOverlay, exec, home, nextCommand,
  notify, openOverlay, panes, readTextFile, run, setShared, shared,
  terminals, window, writeTextFile
} from "herdr";

const INDEX_FILE = () => `${appHome()}/data/artifact-index.json`;

function machineOf(addr) {
  if (!addr || !addr.includes("/")) return null;
  return addr.split("/")[0] || null;
}

export default class ArtifactHub extends View {
  init(_props, cx) {
    this.ready = false;
    this.byId = {};
    this.order = [];
    this.ackedTerminals = {};
    this.seenLabel = new Map();
    this.inFlight = new Set();
    this.splitCooldownByTab = new Map();
    this.lastActionSeq = 0;
    this.persistQueue = Promise.resolve();
    this.userCfg = { auto_open_pane: true, notify_on_arrive: true };
    this.lastCfgLoad = 0;
    this.lastDedupCheck = 0;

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
    // Seed seenLabel from persisted index so hot-reloading artifact-hub NEVER re-splits already-processed or finished artifacts!
    for (const id of this.order) {
      const e = this.byId[id];
      if (e?.terminal && e.manifest && !this.seenLabel.has(e.terminal)) {
        this.seenLabel.set(e.terminal, e.manifest);
      }
    }
    this.deduplicateArtifactPanes();
    this.ready = true;
    this.publishShared();
    this.tick(cx);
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
    this.lastCfgLoad = Date.now();
    try {
      const txt = await readTextFile(`${home()}/.config/herdr-artifact/config.json`);
      if (!txt) return;
      const parsed = JSON.parse(txt);
      const hCfg = parsed?.herdr || {};
      this.userCfg = {
        auto_open_pane: hCfg.auto_open_pane !== false,
        notify_on_arrive: hCfg.notify_on_arrive !== false
      };
    } catch {}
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

  persist() {
    this.persistQueue = this.persistQueue.then(async () => {
      try {
        await exec("mkdir", ["-p", `${appHome()}/data`]);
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

    // Fallback when original terminal no longer exists: reuse existing tab if already open
    const existingTabPane = entry.tab ? allPanes.find((p) => p.tab === entry.tab && p.mod === "artifact-pane") : null;
    if (existingTabPane) {
      run("pane.focus", { pane: existingTabPane.pane });
      setShared("artifacts.reload", {
        tab: existingTabPane.tab,
        manifest: entry.manifest,
        on: entry.machine || null,
        terminal: entry.terminal || null,
        seq: Date.now()
      });
      return;
    }

    run("tab.new", {
      name: entry.title ? entry.title.slice(0, 26) : "Artifact",
      mod: "artifact-pane",
      props: {
        terminal: entry.terminal || null,
        manifest: entry.manifest,
        on: entry.machine || null
      }
    });
  }

  async ingestTerminalArtifact(term, manifestPath, cx) {
    const addr = term.address;
    const key = `${addr}::${manifestPath}`;
    if (this.inFlight.has(key)) return;
    this.inFlight.add(key);

    try {
      const on = machineOf(addr);
      const raw = await (on ? readTextFile(manifestPath, { on }) : readTextFile(manifestPath));
      if (!raw) return;
      const art = JSON.parse(raw);
      const id = art.id || `${addr}-${Date.now()}`;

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
      // Malformed or still-writing JSON; ignore cleanly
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
      if (intent.pane) toClose.add(intent.pane);
      if (targetTab) {
        for (const p of allPanes) {
          if (p.tab === targetTab && p.mod === "artifact-pane") toClose.add(p.pane);
        }
      }
      for (const pid of toClose) {
        run("pane.close", { pane: pid });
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
    if (dirty) {
      this.publishShared();
      cx.spawn(async () => { await this.persist(); });
    }
  }

  tick(cx) {
    this.handleActionIntents(cx);
    if (window()?.visible === false) return;
    const now = Date.now();
    if (now - this.lastCfgLoad > 5000) {
      this.lastCfgLoad = now;
      cx.spawn(async () => { await this.refreshUserConfig(); });
    }
    if (now - this.lastDedupCheck > 2000) {
      this.deduplicateArtifactPanes();
    }

    let staleChanged = false;
    const terms = terminals();
    for (const term of terms) {
      const addr = term.address;
      const path = term.labels?.["herdr.artifact"];
      if (path && this.seenLabel.get(addr) !== path) {
        this.seenLabel.set(addr, path);
        cx.spawn(async (acx) => {
          await this.ingestTerminalArtifact(term, path, acx);
        });
      }
      for (const entry of Object.values(this.byId)) {
        if (entry.terminal !== addr || entry.archived || entry.stale) continue;
        if (term.status !== "working") {
          entry.seen_idle = true;
        } else if (entry.seen_idle || (entry.created_turn != null && typeof term.turn === "number" && term.turn > entry.created_turn)) {
          entry.stale = true;
          staleChanged = true;
        }
      }
    }
    if (staleChanged) this.publishShared(cx);
  }

  render() {
    return div().size(0);
  }
}
