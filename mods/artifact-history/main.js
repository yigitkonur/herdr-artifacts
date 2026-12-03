// Sepia Editorial Artifact History & Archive Drawer (opened beside Notes in top bar or Cmd+Shift+Y).

import { View, div } from "gpui-kit";
import { v_flex, h_flex, Input, InputState } from "gpui-base";
import { checking, closeOverlay, exec, home, notify, props, setShared, shared } from "herdr";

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

export default class ArtifactHistory extends View {
  init(_props, cx) {
    this.filter = "all"; // "unread" | "all" | "archived"
    this.query = "";
    this.handle = cx.focus_handle();
    this.searchInput = InputState.new({ placeholder: "Başlık, proje veya özet ara…" });
    this.searchInput.on("change", (_e, c2) => {
      this.query = this.searchInput.value().trim().toLowerCase();
      c2.notify();
    });
    if (!checking()) this.handle.focus();
  }

  dismiss() {
    const id = props()?.overlay;
    setShared("artifacts.historyOverlay", null);
    if (id) closeOverlay(id);
  }

  openEntry(entry) {
    setShared("artifacts.action", { type: "open", id: entry.id, seq: Date.now() });
    this.dismiss();
  }

  ackEntry(entry) {
    setShared("artifacts.action", { type: "ack-finish", id: entry.id, seq: Date.now() });
  }

  async shareEntry(entry, cx) {
    if (entry.share_url) {
      cx.write_to_clipboard(entry.share_url);
      notify({ title: "Paylaşım bağlantısı kopyalandı", body: entry.share_url, level: "success" });
      return;
    }
    const cli = `${home()}/.local/bin/herdr-artifact`;
    const res = await exec(cli, ["share", entry.manifest, "--ttl", "30d"]);
    if (res.code === 0) {
      try {
        const parsed = JSON.parse(res.stdout);
        if (parsed.url) {
          cx.write_to_clipboard(parsed.url);
          notify({ title: "Paylaşım bağlantısı kopyalandı", body: parsed.url, level: "success" });
          return;
        }
      } catch {}
    }
    notify({ title: "Paylaşılamadı", body: (res.stderr || "").slice(0, 100), level: "warning" });
  }

  render(cx) {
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
        .px(9)
        .py(4)
        .rounded(4)
        .cursor_pointer()
        .text_size(12)
        .font_medium()
        .when(on, (e) => e.bg(PAPER.accentTint))
        .text_color(on ? PAPER.accent : PAPER.stone)
        .hover((s) => s.bg(on ? PAPER.accentTint : PAPER.surface).text_color(on ? PAPER.accent : PAPER.ink))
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
          .px(18)
          .py(13)
          .items_baseline()
          .justify_between()
          .border_b_1()
          .border_color(PAPER.rule)
          .child(div().font_family(SERIF).text_size(19).font_bold().text_color(PAPER.ink).child("Artifact geçmişi"))
          .child(
            div()
              .id("hist-close")
              .px(7)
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
      // Filter + Search strip (stacked cleanly so nothing ever clips)
      .child(
        v_flex()
          .w_full()
          .px(18)
          .py(10)
          .gap(8)
          .border_b_1()
          .border_color(PAPER.rule)
          .bg(PAPER.surface)
          .child(
            h_flex()
              .w_full()
              .gap(6)
              .items_center()
              .child(tabBtn("unread", `Okunmamış (${unreadCount})`))
              .child(tabBtn("all", `Tümü (${allEntries.length})`))
              .child(tabBtn("archived", `Arşiv (${archivedCount})`))
          )
          .child(
            Input.new(this.searchInput)
              .w_full()
              .h(28)
              .px(9)
              .rounded(4)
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
              .px(18)
              .py(6)
              .children(
                visible.map((entry, idx) => {
                  const unread = !entry.read_at && !entry.archived;
                  const stColor = entry.status === "TAMAMLANDI" ? PAPER.ok : entry.status === "KARAR HAZIR" ? PAPER.warn : PAPER.danger;
                  return v_flex()
                    .id(`hist-row-${idx}`)
                    .w_full()
                    .py(10)
                    .px(6)
                    .gap(4)
                    .cursor_pointer()
                    .hover((s) => s.bg(PAPER.surface))
                    .on_click(() => this.openEntry(entry))
                    .child(
                      h_flex()
                        .w_full()
                        .gap(8)
                        .items_center()
                        .child(div().size(7).rounded(4).flex_none().bg(unread ? PAPER.accent : stColor))
                        .child(div().flex_1().min_w(0).truncate().text_size(13.5).font_semibold().text_color(PAPER.ink).child(String(entry.title || "Artifact")))
                        .when(entry.revision > 1, (el) => el.child(div().text_size(11).text_color(PAPER.stone).child(`v${entry.revision}`)))
                        .child(div().text_size(11.5).text_color(PAPER.faint).child(ageTr(entry.created_at)))
                    )
                    .when(Boolean(entry.bluf), (el) =>
                      el.child(div().pl(15).truncate().text_size(12).text_color(PAPER.inkSoft).child(String(entry.bluf)))
                    )
                    .child(
                      h_flex()
                        .pl(15)
                        .gap(10)
                        .items_center()
                        .child(div().text_size(11.5).text_color(PAPER.stone).child([entry.space_name || entry.project, entry.tab_name, entry.machine].filter(Boolean).join(" / ")))
                        .when(entry.main_merged === true, (el) => el.child(div().text_size(11).font_medium().text_color(PAPER.ok).child("Main'de")))
                        .when(entry.main_merged === false, (el) => el.child(div().text_size(11).font_medium().text_color(PAPER.warn).child("Main'de değil")))
                        .child(div().flex_1())
                        .child(
                          div()
                            .id(`hist-sh-${idx}`)
                            .px(6)
                            .py(2)
                            .rounded(3)
                            .text_size(11)
                            .text_color(PAPER.stone)
                            .hover((s) => s.bg(PAPER.hover).text_color(PAPER.ink))
                            .on_click((e, c2) => { e.stop_propagation?.(); this.shareEntry(entry, c2); })
                            .child(entry.share_url ? "Linki kopyala" : "Paylaş")
                        )
                        .when(unread, (el) =>
                          el.child(
                            div()
                              .id(`hist-ack-${idx}`)
                              .px(7)
                              .py(2)
                              .rounded(3)
                              .bg(PAPER.ink)
                              .text_size(11)
                              .font_medium()
                              .text_color(PAPER.bg)
                              .on_click((e, c2) => { e.stop_propagation?.(); this.ackEntry(entry); c2.notify(); })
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
