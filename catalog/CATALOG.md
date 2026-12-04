# Herdr Artifact — 42 Komponentlik Editoryal Katalog + Özgür Yaratıcı Alan

> **Yaratıcılık İlkesi:** Bu 42 komponent birebir uyman gereken bir şablon değil, **sıfır CSS/boilerplate ile hızlıca zengin ekranlar kurman için bir görsel dil ve kestirme setidir**. İşin özel bir anlatım, diyagram, hesaplayıcı veya sahne istiyorsa **`bento_cards`** (GPUI + Web) veya **`custom_html`** (Web'de 15–40 satır saf HTML/SVG + ortak Sepya token'ları + `<i data-icon="...">` Lucide ikonları + `<ui-*>` `ui-sdk.dev` bileşenleri) ile kendi özel bileşenini üretmekten çekinme!
>
> **İki Altın Soru:** (1) `main`/hedef branch'e gitti mi? (`git`) (2) Neyi kanıtladın ve neyi **kanıtlayamadın**? (`proof_matrix` + `unverified_gaps`)

## 1 Satırlık Kompakt İmza Listesi (42 Komponent)

**Kapak & İnsan Özeti (4)**
1. `verdict_hero`: `{ headline, subtitle }`
2. `git_delivery`: `{ branch, commit, main_merged, pushed, pr_url?, clean, deploy_url? }`
3. `bluf_summary`: `{ headline?, bullets: ["Kısa çapa: tek satır insan sonucu"] }` *(max 3 madde; Slayt 1'de kod/dosya adı yok!)*
4. `kpi_strip`: `{ items: [{ value, label, hint?, tone? }] }` *(Sadece gerçek anlamlı sayı varsa; zorlama KPI yasak!)*

**Kanıt & Doğrulama (6)**
5. `proof_matrix`: `{ title?, rows: [{ claim, evidence?, result: "PASS"|"FAIL"|"PARTIAL" }] }` *(ZORUNLU)*
6. `unverified_gaps`: `{ title?, items: ["Açık nokta..."] }` *(ZORUNLU; yoksa `[]`)*
7. `check_suite`: `{ title?, checks: [{ name, command?, result, duration?, output? }] }`
8. `command_receipt`: `{ title?, command, exit_code, output? }`
9. `api_probe`: `{ title?, probes: [{ method, path, status, expected?, pass?, snippet? }] }`
10. `mcp_tool_matrix`: `{ title?, tools: [{ name, status, latency_ms?, sample? }] }`

**Görsel & Medya (6)**
11. `screenshot_scrub`: `{ title?, frames: [{ path, caption?, tag? }] }` *(4–50 kare preload + hover-scrub)*
12. `before_after`: `{ title?, before: { path, caption? }, after: { path, caption? }, notes?: ["Konu: ne değişti"] }` *(Web'de sürüklenebilir Perde Slider + Yan yana + Üst üste!)*
13. `annotated_shot`: `{ title?, path, caption?, pins: [{ x, y, label, detail }] }` *(Tek ekranda %x/%y numaralı pin işaretçileri!)*
14. `story_steps`: `{ title?, steps: [{ step, title, summary?, image?, status? }] }`
15. `media_gallery`: `{ title?, items: [{ path, caption?, recommended? }] }`
16. `media_clip`: `{ title?, path, poster?, duration? }`

**Zengin Görselleştirme, Diyagram & Tablo (11)**
17. `comparison_table`: `{ title?, headers: [...], rows: [[...]], recommended_col?: number }` *(Hücrede `"✓"`, `"✕"`, `"—"` otomatik Lucide ikon olur!)*
18. `flow_diagram`: `{ title?, steps: [{ title, sub?, icon?, tone? }] }` *(Oklarla bağlı görsel sistem/veri akışı)*
19. `metric_delta`: `{ title?, items: [{ label, before, after, delta?, pct?, tone?, hint? }] }` *(Önce → Sonra + `ui-meter` çubuğu)*
20. `bar_chart`: `{ title?, unit?, items: [{ label, value, max?, hint?, tone? }] }` *(Yatay kategori çubuk grafiği)*
21. `env_matrix`: `{ title?, envs: [{ name, status: "PASS"|"FAIL"|"WARN"|"SKIP", version?, detail?, url? }] }` *(Mac/monster/Prod/Staging çoklu ortam kartları)*
22. `milestone_progress`: `{ title?, phases: [{ label, status: "done"|"active"|"todo", note? }] }` *(Çok fazlı segmentli ilerleme)*
23. `impact_strip`: `{ title?, items: [{ icon?, label, verdict, detail?, tone? }] }` *(3'lü ürün/kullanıcı etkisi şeridi)*
24. `bento_cards`: `{ title?, columns?: 2|3, items: [{ icon?, eyebrow?, title, value?, body?, tag?, meter_pct?, tone? }] }` *(GPUI+Web esnek özel kart ızgarası)*
25. `tree_map`: `{ title?, nodes: [{ name, kind?: "dir"|"file", note?, children?: [...] }] }` *(Klasör/modül ağacı)*
26. `link_cards`: `{ title?, items: [{ label, url, desc?, icon?, host? }] }` *(İkonlu zengin bağlantı kartları)*
27. `custom_html`: `{ title?, html, css?, fallback_summary?, fallback_bullets?: [...] }` *(Sınırsız özel Web sahnesi — ortak Sepya CSS sınıfları, `<ui-*>` ve `<i data-icon="...">` hazır gelir!)*

**Kod, Audit & Performans (5)**
28. `file_changes`: `{ title?, files: [{ path, added?, removed?, why? }] }`
29. `key_diff`: `{ title?, file?, diff }` *(Renkli `+/-` satır boyamalı + tek tık kopyala)*
30. `audit_findings`: `{ title?, findings: [{ id?, severity, status, title, fix? }] }`
31. `security_scorecard`: `{ closed, open, secrets_leaked, risk_level, note? }`
32. `perf_waterfall`: `{ title?, unit?, spans: [{ label, start?, duration, tone? }] }`

**Karar, Plan, Anlatım & Etkileşim (10)**
33. `decision_card`: `{ question, options: [{ title, recommended?, impact?, pros?, cons? }] }`
34. `assumptions_list`: `{ title?, items: [{ assumption, revert? }] }`
35. `risk_callout`: `{ level: "YÜKSEK"|"ORTA"|"BİLGİ", title, body }`
36. `callout_quote`: `{ quote, label?, author?, tone?, icon? }` *(Editoryal "bunu bilmeden geçme" vurgusu)*
37. `qa_accordion`: `{ title?, items: [{ q, a }] }` *(Açılır mini SSS)*
38. `deploy_status`: `{ env, version?, url?, healthy?, rollback? }`
39. `timeline`: `{ title?, events: [{ time?, title, detail?, status? }] }`
40. `live_links`: `{ links: [{ label, url }] }`
41. `next_actions_picker`: `{ title?, items: [{ id?, title, detail?, prompt, recommended? }] }` *(5–10 teknik jargonsuz sade Türkçe sonraki adım)*
42. `artifact_notes`: `{ title?, items: [...] }`

---

## Ortak İkon & `custom_html` Yardımcı Sınıfları (0 Satır CSS Yaz!)
`icon` alanlarında ve `custom_html` içindeki `<i data-icon="...">` etiketlerinde kullanılabilir 36 Lucide SVG:
`check`, `circle-check`, `alert-triangle`, `x-circle`, `git-branch`, `git-commit`, `external-link`, `clock`, `layers`, `globe`, `share-2`, `copy`, `send`, `sparkles`, `chevron-left`, `chevron-right`, `maximize-2`, `columns`, `shield-check`, `terminal`, `file-code`, `arrow-right`, `sliders`, `help-circle`, `folder`, `server`, `zap`, `bar-chart`, `table`, `quote`, `map-pin`, `list-checks`, `message-circle`, `eye`, `sun`, `moon`.

`custom_html` içinde hazır gelen CSS sınıfları: `.cx-grid-2`, `.cx-grid-3`, `.cx-card`, `.cx-row`, `.cx-pill`, `.cx-pill-ok`, `.cx-pill-warn`, `.cx-pill-accent`, `.cx-bar` (içinde `<span style="width:72%"></span>`), `.serif`, `.mono`, `.stone`, `.tone-ok`, `.tone-warn`, `.tone-danger`, `.accent`.
