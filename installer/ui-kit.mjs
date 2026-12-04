// Warm Sepia / Terracotta reusable Ink UI primitives for Herdr Artifacts Studio TUI.
// Pure React.createElement (zero build step, runs directly on Node 18+).

import React from "react";
import { Box, Text } from "ink";

const h = React.createElement;

export const PALETTE = {
  accent: "#D97757",
  amber: "#E6A96B",
  ok: "#6BBF8E",
  warn: "#E5B567",
  danger: "#E06C75",
  stone: "#9E9487",
  ink: "#F4EFE6",
  rule: "#5C5348"
};

export function EnvBadge({ ok, label }) {
  return h(
    Box,
    { marginRight: 2 },
    h(Text, { color: ok ? PALETTE.ok : PALETTE.rule }, ok ? "● " : "○ "),
    h(Text, { color: ok ? PALETTE.ink : PALETTE.stone }, label)
  );
}

export function TabStrip({ tabs, activeIndex }) {
  return h(
    Box,
    { flexWrap: "wrap", marginBottom: 1, borderStyle: "single", borderTop: false, borderLeft: false, borderRight: false, borderColor: PALETTE.rule, paddingBottom: 0 },
    ...tabs.map((tab, idx) => {
      const active = idx === activeIndex;
      return h(
        Box,
        { key: tab.id, marginRight: 2 },
        h(
          Text,
          {
            bold: active,
            color: active ? PALETTE.accent : PALETTE.stone,
            underline: active
          },
          `${idx + 1} ${tab.label}`
        )
      );
    })
  );
}

export function SectionTitle({ title, right }) {
  return h(
    Box,
    { justifyContent: "space-between", marginBottom: 0 },
    h(Text, { bold: true, color: PALETTE.amber }, title),
    right ? h(Text, { color: PALETTE.stone }, right) : null
  );
}

export function ToggleRow({ active, checked, label, hint, badge }) {
  return h(
    Box,
    { justifyContent: "space-between" },
    h(
      Box,
      null,
      h(Text, { color: active ? PALETTE.accent : PALETTE.stone }, active ? "› " : "  "),
      h(Text, { color: checked ? PALETTE.ok : PALETTE.stone }, `[${checked ? "✓" : " "}] `),
      h(Text, { bold: active, color: active ? PALETTE.ink : checked ? PALETTE.ink : PALETTE.stone }, label),
      hint ? h(Text, { color: PALETTE.stone }, `  ${hint}`) : null
    ),
    badge ? h(Text, { color: badge.color || PALETTE.stone }, badge.text) : null
  );
}

export function SelectRow({ active, label, value, optionsHint }) {
  return h(
    Box,
    { justifyContent: "space-between" },
    h(
      Box,
      null,
      h(Text, { color: active ? PALETTE.accent : PALETTE.stone }, active ? "› " : "  "),
      h(Text, { bold: active, color: active ? PALETTE.ink : PALETTE.stone }, `${label}: `),
      h(Text, { bold: true, color: active ? PALETTE.amber : PALETTE.ink }, `‹ ${value} ›`)
    ),
    optionsHint ? h(Text, { color: PALETTE.stone }, optionsHint) : null
  );
}

export function EditableRow({ active, editing, label, value, draft, secret = false, placeholder = "(boş)", hint }) {
  let shown;
  if (editing) {
    shown = `${draft}▌`;
  } else if (!value) {
    shown = placeholder;
  } else if (secret) {
    const s = String(value);
    shown = s.length <= 6 ? "••••••" : `••••${s.slice(-4)} (${s.length} kr)`;
  } else {
    shown = String(value);
  }

  return h(
    Box,
    { justifyContent: "space-between" },
    h(
      Box,
      null,
      h(Text, { color: active ? PALETTE.accent : PALETTE.stone }, active ? "› " : "  "),
      h(Text, { bold: active, color: active ? PALETTE.ink : PALETTE.stone }, `${label}: `),
      h(
        Text,
        {
          bold: editing || active,
          color: editing ? PALETTE.ok : value ? PALETTE.ink : PALETTE.stone,
          underline: editing
        },
        shown
      )
    ),
    h(Text, { color: PALETTE.stone }, editing ? "Enter kaydet · Esc iptal" : (hint || (active ? "Enter düzenle" : "")))
  );
}

export function ActionRow({ active, label, detail, color }) {
  return h(
    Box,
    null,
    h(Text, { color: active ? PALETTE.accent : PALETTE.stone }, active ? "› " : "  "),
    h(Text, { bold: active, color: active ? (color || PALETTE.accent) : (color || PALETTE.amber) }, `[${label}]`),
    detail ? h(Text, { color: PALETTE.stone }, `  ${detail}`) : null
  );
}

export function StatusBanner({ banner }) {
  if (!banner) return null;
  const col = banner.tone === "ok" ? PALETTE.ok : banner.tone === "danger" ? PALETTE.danger : PALETTE.amber;
  return h(
    Box,
    { marginTop: 1, paddingX: 1, borderStyle: "round", borderColor: col },
    h(Text, { color: col }, banner.text)
  );
}

export function FooterBar({ dirty, busy, hints }) {
  return h(
    Box,
    {
      marginTop: 1,
      paddingTop: 0,
      borderStyle: "single",
      borderBottom: false,
      borderLeft: false,
      borderRight: false,
      borderColor: PALETTE.rule,
      justifyContent: "space-between",
      flexWrap: "wrap"
    },
    h(Text, { color: PALETTE.stone }, hints),
    busy
      ? h(Text, { color: PALETTE.amber, bold: true }, "⟳ Çalışıyor…")
      : dirty
        ? h(Text, { color: PALETTE.accent, bold: true }, "● Değişiklik var — Ctrl+S kaydet")
        : h(Text, { color: PALETTE.ok }, "● Kayıtlı")
  );
}
