// 0px background controller for Herdr Artifacts.
// Watches `terminals()` for `herdr.artifact` labels (local, monster, zeogen),
// persists full history/read/archived state to data/artifact-index.json + shared("artifacts"),
// detects turn-aware staleness, and silently splits/updates `artifact-pane` without stealing focus.
// Pure render(): all async & polling work runs inside GPUI AsyncContext (`cx.spawn` / `cx.timer`).

import { View, div } from "gpui-kit";
import {
  agents, appHome, checking, closeOverlay, exec, home, nextCommand,
  notify, openOverlay, panes, readTextFile, run, setShared, shared,
  terminals, writeTextFile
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
    this.seenLabel = new Map();
    this.inFlight = new Set();
    this.lastActionSeq = 0;
    this.persistQueue = Promise.resolve();

    if (checking()) return;
    cx.spawn(async (acx) => {
      await this.bootstrap(acx);
    });
    cx.spawn(async (acx) => {
      await this.listenCommands(acx);
    });
    cx.timer.every(350, (acx) => {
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
        }
      }
    } catch {}

    await this.scanLocalStore();
    this.ready = true;
    this.publishShared();
    this.tick(cx);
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
        const nextText = JSON.stringify({ byId: this.byId, order: this.order }, null, 2);
        const cur = await readTextFile(INDEX_FILE()).catch(() => null);
        if (cur !== nextText) {
          await writeTextFile(INDEX_FILE(), nextText, cur);
        }
      } catch {}
    });
    return this.persistQueue;
  }

  publishShared() {
    const curShared = shared("artifacts");
    if (curShared?.byId) {
      for (const [id, remote] of Object.entries(curShared.byId)) {
        if (!this.byId[id]) continue;
        if (remote.read_at && !this.byId[id].read_at) this.byId[id].read_at = remote.read_at;
        if (remote.acked_at && !this.byId[id].acked_at) this.byId[id].acked_at = remote.acked_at;
        if (remote.archived) this.byId[id].archived = true;
        if (remote.share_url && !this.byId[id].share_url) this.byId[id].share_url = remote.share_url;
      }
    }

    const unread = this.order
      .map((id) => this.byId[id])
      .filter((e) => e && !e.read_at && !e.archived);

    setShared("artifacts", {
      byId: this.byId,
      order: this.order,
      unreadIds: unread.map((e) => e.id),
      unreadCount: unread.length,
      updatedAt: Date.now()
    });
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
      this.sortOrder();
      await this.persist();
      this.publishShared();

      // Silently open or update right-hand artifact-pane in that terminal's tab (never steals focus!)
      if (pInfo && tabId) {
        const existingArtPane = panes().find((p) => p.tab === tabId && p.mod === "artifact-pane");
        if (existingArtPane) {
          setShared("artifacts.reload", {
            tab: tabId,
            manifest: manifestPath,
            on,
            terminal: addr,
            seq: Date.now()
          });
        } else {
          run("pane.split", {
            direction: "right",
            pane: pInfo.pane,
            mod: "artifact-pane",
            props: { terminal: addr, manifest: manifestPath, on }
          });
        }
      }

      if (!prev) {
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

  handleActionIntents(cx) {
    const intent = shared("artifacts.action");
    if (!intent || !intent.seq || intent.seq <= this.lastActionSeq) return;
    this.lastActionSeq = intent.seq;

    if (intent.type === "open" && intent.id) {
      this.openArtifactById(intent.id);
    } else if ((intent.type === "mark-read" || intent.type === "ack-finish") && intent.id) {
      const entry = this.byId[intent.id];
      if (entry) {
        entry.read_at = entry.read_at || Date.now();
        if (intent.type === "ack-finish") {
          entry.acked_at = Date.now();
          entry.archived = true;
          if (entry.tab) run("tab.settle", { tab: entry.tab });
        }
        if (entry.tab) {
          const ap = panes().find((p) => p.tab === entry.tab && p.mod === "artifact-pane");
          if (ap) run("pane.close", { pane: ap.pane });
        }
        cx.spawn(async () => { await this.persist(); });
        this.publishShared();
      }
    }
  }

  tick(cx) {
    this.handleActionIntents(cx);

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
    if (staleChanged) this.publishShared();
  }

  render() {
    return div().size(0);
  }
}
