// Sepia Editorial Artifact History & Archive Dialog (opened via top bar Artifacts icon or Cmd+Shift+Y).

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, Input, InputState } from "gpui-base";
import { checking, closeOverlay, exec, home, notify, props, setShared, shared } from "herdr";

const ic = (name, size = 14, color = null) => {
  const el = svg(`mods/artifact-pane/icons/${name}.svg`).size(size).flex_none();
  return color ? el.text_color(color) : el;
};

const SERIF = "Charter";
const SANS = ".SystemUIFont";
const PAPER = {
  bg: "#F4EFE6",
  surface: "#ECE5D8",
  surfaceHigh: "#FAF7F2",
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
  warn: "#9A5B13",
  danger: "#A32A2A"
};

function ageTr(iso) {
  if (!iso) return "Az önce";
  const sec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (sec < 60) return "Az önce";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} dk önce`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} sa önce`;
  return `${Math.floor(hr / 24)} gün önce`;
}

function enqueueArtifactAction(action) {
  const prev = shared("artifacts.actionQueue");
  const list = Array.isArray(prev) ? prev.slice(-31) : [];
  const lastSeq = list.length ? (list[list.length - 1]?.seq || 0) : 0;
  const seq = Math.max(Date.now(), lastSeq + 1);
  setShared("artifacts.actionQueue", [...list, { ...action, seq }]);
}

export default class ArtifactHistory extends View {
  init(_props, cx) {
    this.filter = "all"; // "unread" | "all" | "archived"
    this.query = "";
    this.sharingId = null;
    this.handle = cx.focus_handle();
    this.searchInput = InputState.new({ placeholder: "Başlık, proje veya özet ara…" });
    this.searchInput.on("change", (_e, c2) => {
      this.query = this.searchInput.value().trim().toLowerCase();
      c2.notify();
    });
    if (!checking()) this.handle.focus();
  }

  close() {
    setShared("artifacts.historyOverlay", null);
    try { this.searchInput?.release?.(); } catch {}
  }

  dismiss() {
    const id = props()?.overlay;
    setShared("artifacts.historyOverlay", null);
    if (id) closeOverlay(id);
  }

  openEntry(entry) {
    enqueueArtifactAction({ type: "open", id: entry.id });
    this.dismiss();
  }

  ackEntry(entry) {
    const hub = shared("artifacts") ?? {};
    const order = Array.isArray(hub.order) ? hub.order : Object.keys(hub.byId || {});
    const byId = { ...(hub.byId || {}) };
    const now = Date.now();
    if (entry?.id && byId[entry.id]) {
      byId[entry.id] = { ...byId[entry.id], read_at: byId[entry.id].read_at || now, acked_at: now, archived: true };
    }
    if (entry?.terminal) {
      for (const [id, e] of Object.entries(byId)) {
        if (e?.terminal === entry.terminal && !e.read_at && !e.archived) {
          byId[id] = { ...e, read_at: now, acked_at: now, archived: true };
        }
      }
      const prevAcked = shared("artifacts.ackedTerminals") ?? {};
      setShared("artifacts.ackedTerminals", { ...prevAcked, [entry.terminal]: now });
    }
    const unreadIds = order.filter((id) => {
      const e = byId[id];
      return Boolean(e && !e.read_at && !e.archived);
    });
    setShared("artifacts", { ...hub, byId, order, unreadIds, unreadCount: unreadIds.length, updatedAt: now });
    enqueueArtifactAction({ type: "ack-finish", id: entry.id, terminal: entry.terminal || null, tab: entry.tab || null, fromOverlay: true });
  }

  async shareEntry(entry, cx) {
    if (entry.share_url) {
      cx.write_to_clipboard(entry.share_url);
      notify({ title: "Paylaşım bağlantısı kopyalandı", body: entry.share_url, level: "success" });
      return;
    }
    this.sharingId = entry.id;
    cx.notify();
    try {
      const res = entry.machine
        ? await exec("sh", ["-c", 'PATH="$HOME/.local/bin:$PATH" herdr-artifact share "$1" --ttl 30d', "hist-rsh", entry.manifest], { on: entry.machine, timeout: 60000 })
        : await exec(`${home()}/.local/bin/herdr-artifact`, ["share", entry.manifest, "--ttl", "30d"], { timeout: 60000 });
      if (res.code === 0) {
        try {
          const parsed = JSON.parse(res.stdout);
          if (parsed.url) {
            cx.write_to_clipboard(parsed.url);
            const hub = shared("artifacts") ?? {};
            if (hub.byId?.[entry.id]) {
              const byId = { ...hub.byId, [entry.id]: { ...hub.byId[entry.id], share_url: parsed.url } };
              setShared("artifacts", { ...hub, byId, updatedAt: Date.now() });
            }
            enqueueArtifactAction({ type: "set-share-url", id: entry.id, url: parsed.url });
            notify({ title: "Paylaşım bağlantısı kopyalandı", body: parsed.url, level: "success" });
            return;
          }
        } catch {}
      }
      notify({ title: "Paylaşılamadı", body: (res.stderr || "").slice(0, 100), level: "warning" });
    } catch (err) {
      notify({ title: "Paylaşılamadı", body: String(err?.message || err).slice(0, 120), level: "warning" });
    } finally {
      this.sharingId = null;
      cx.notify();
    }
  }

  render() {
    const hub = shared("artifacts") ?? { byId: {}, order: [], unreadCount: 0 };
    const allEntries = (hub.order || []).map((id) => hub.byId?.[id]).filter(Boolean);
    const unreadCount = allEntries.filter((e) => !e.read_at && !e.archived).length;
    const archivedCount = allEntries.filter((e) => e.archived).length;

    const visible = allEntries.filter((e) => {
      if (this.filter === "unread" && (e.read_at || e.archived)) return false;
      if (this.filter === "archived" && !e.archived) return false;
      if (this.query) {
        const hay = `${e.title || ""} ${e.project || ""} ${e.space_name || ""} ${e.bluf || ""}`.toLowerCase();
        if (!hay.includes(this.query)) return false;
      }
      return true;
    });

    const tabBtn = (id, label) => {
      const on = this.filter === id;
      return div()
        .id(`hist-f-${id}`)
        .flex_none()
        .px(10)
        .py(4)
        .rounded(5)
        .cursor_pointer()
        .text_size(12)
        .font_medium()
        .when(on, (e) => e.bg(PAPER.accentTint))
        .text_color(on ? PAPER.accent : PAPER.stone)
        .hover((s) => s.bg(on ? PAPER.accentTint : PAPER.hover).text_color(on ? PAPER.accent : PAPER.ink))
        .on_click((_e, c2) => { this.filter = id; c2.notify(); })
        .child(label);
    };

    return v_flex()
      .id("artifact-history-root")
      .size_full()
      .track_focus(this.handle)
      .on_key_down((e, c2) => { if (e.key === "escape") { this.dismiss(); c2.stop_propagation(); } })
      .font_family(SANS)
      .bg(PAPER.bg)
      .text_color(PAPER.ink)
      .overflow_hidden()
      // Header
      .child(
        h_flex()
          .w_full()
          .flex_none()
          .px(22)
          .py(15)
          .items_baseline()
          .justify_between()
          .border_b_1()
          .border_color(PAPER.rule)
          .child(
            h_flex()
              .gap(10)
              .items_center()
              .child(ic("layers", 18, PAPER.accent))
              .child(div().font_family(SERIF).text_size(20).font_bold().text_color(PAPER.ink).child("Artifact geçmişi"))
              .when(unreadCount > 0, (el) =>
                el.child(div().text_size(12).font_semibold().text_color(PAPER.accent).child(`${unreadCount} okunmamış`))
              )
          )
          .child(
            div()
              .id("hist-close")
              .px(8)
              .py(3)
              .rounded(4)
              .cursor_pointer()
              .text_size(12)
              .text_color(PAPER.stone)
              .hover((s) => s.bg(PAPER.surface).text_color(PAPER.ink))
              .on_click(() => this.dismiss())
              .child("Kapat (Esc)")
          )
      )
      // Filter + Search bar
      .child(
        h_flex()
          .w_full()
          .flex_none()
          .px(22)
          .py(10)
          .gap(12)
          .items_center()
          .justify_between()
          .border_b_1()
          .border_color(PAPER.rule)
          .bg(PAPER.surface)
          .child(
            h_flex()
              .flex_none()
              .gap(4)
              .items_center()
              .child(tabBtn("unread", `Okunmamış (${unreadCount})`))
              .child(tabBtn("all", `Tümü (${allEntries.length})`))
              .child(tabBtn("archived", `Arşiv (${archivedCount})`))
          )
          .child(
            Input.new(this.searchInput)
              .flex_1()
              .min_w(140)
              .max_w(250)
              .h(28)
              .px(9)
              .rounded(5)
              .border_1()
              .border_color(PAPER.ruleStrong)
              .bg(PAPER.surfaceHigh)
              .text_size(12.5)
              .text_color(PAPER.ink)
          )
      )
      // List
      .child(
        visible.length === 0
          ? h_flex().flex_1().items_center().justify_center().text_size(13).text_color(PAPER.stone).child("Kayıtlı artifact bulunamadı.")
          : v_flex()
              .id("hist-list")
              .flex_1()
              .min_h(0)
              .overflow_y_scrollbar()
              .px(22)
              .py(8)
              .children(
                visible.map((entry, idx) => {
                  const unread = !entry.read_at && !entry.archived;
                  const stColor = entry.status === "TAMAMLANDI" ? PAPER.ok : entry.status === "KARAR HAZIR" ? PAPER.warn : PAPER.danger;
                  const isSharing = this.sharingId === entry.id;
                  return v_flex()
                    .id(`hist-row-${idx}`)
                    .w_full()
                    .flex_none()
                    .py(11)
                    .px(10)
                    .rounded(6)
                    .gap(5)
                    .cursor_pointer()
                    .hover((s) => s.bg(PAPER.surface))
                    .on_click(() => this.openEntry(entry))
                    .child(
                      h_flex()
                        .w_full()
                        .gap(8)
                        .items_center()
                        .child(ic(unread ? "sparkles" : (entry.status === "TAMAMLANDI" ? "circle-check" : "alert-triangle"), 14, unread ? PAPER.accent : stColor))
                        .child(div().flex_1().min_w(0).truncate().text_size(14).font_semibold().text_color(PAPER.ink).child(String(entry.title || "Artifact")))
                        .when(entry.revision > 1, (el) => el.child(div().flex_none().text_size(11.5).font_medium().text_color(PAPER.accent).child(`v${entry.revision}`)))
                        .child(div().flex_none().text_size(11.5).text_color(PAPER.faint).child(ageTr(entry.created_at)))
                    )
                    .when(Boolean(entry.bluf), (el) =>
                      el.child(div().pl(16).text_size(12.5).text_color(PAPER.inkSoft).child(String(entry.bluf)))
                    )
                    .child(
                      h_flex()
                        .pl(16)
                        .pt(2)
                        .gap(10)
                        .items_center()
                        .child(div().text_size(11.5).text_color(PAPER.stone).child([entry.space_name || entry.project, entry.tab_name, entry.machine].filter(Boolean).join(" / ")))
                        .when(entry.main_merged === true, (el) => el.child(div().text_size(11.5).font_medium().text_color(PAPER.ok).child("Main'de")))
                        .when(entry.main_merged === false, (el) => el.child(div().text_size(11.5).font_medium().text_color(PAPER.warn).child("Main'de değil")))
                        .when(Boolean(entry.stale), (el) => el.child(div().text_size(11.5).font_medium().text_color(PAPER.warn).child("Bayat")))
                        .child(div().flex_1())
                        .child(
                          div()
                            .id(`hist-sh-${idx}`)
                            .flex_none()
                            .px(8)
                            .py(3)
                            .rounded(4)
                            .text_size(11.5)
                            .text_color(PAPER.stone)
                            .hover((s) => s.bg(PAPER.hover).text_color(PAPER.ink))
                            .on_mouse_down("left", (_e, c2) => c2.stop_propagation())
                            .on_click((_e, c2) => {
                              c2.stop_propagation();
                              c2.spawn(async (acx) => this.shareEntry(entry, acx));
                            })
                            .child(isSharing ? "Paylaşılıyor…" : (entry.share_url ? "Linki kopyala" : "Paylaş"))
                        )
                        .when(unread, (el) =>
                          el.child(
                            div()
                              .id(`hist-ack-${idx}`)
                              .flex_none()
                              .px(9)
                              .py(3)
                              .rounded(4)
                              .bg(PAPER.ink)
                              .text_size(11.5)
                              .font_medium()
                              .text_color(PAPER.bg)
                              .hover((s) => s.bg("#332E27"))
                              .on_mouse_down("left", (_e, c2) => c2.stop_propagation())
                              .on_click((_e, c2) => {
                                c2.stop_propagation();
                                this.ackEntry(entry);
                                c2.notify();
                              })
                              .child("Bitir")
                          )
                        )
                    )
                    .child(div().mt(6).w_full().h(1).bg(PAPER.rule));
                })
              )
      );
  }
}
