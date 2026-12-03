---
name: herdr-artifact
description: Publish a concise, honest, dark-mode Herdr side-pane completion artifact using the 28-component catalog. Use at the end of meaningful engineering, UI, audit, plan, or deploy work after passing the Finish-or-Ask binary gate. Do NOT use for trivial 1-line edits or plain Q&A.
---

# Herdr Artifact — Teslimat & İkili Çıkış Skill'i

## 1. İkili Çıkış Sözleşmesi (Finish-or-Ask Gate)
Anlamlı her işin yalnızca **iki geçerli çıkışı** vardır. Asla *"iş tam bitmedi, şurası kaldı"* deyip pasif metinle durma:

1. **Bitirme Kapısı → `herdr-artifact publish`:**
   - Kendi kendine sor: *"İşi gerçekten eksiksiz bitirip doğruladım mı, yoksa üşendiğim bir son %10 mu kaldı?"* Kaldıysa **önce bitir**, yarım iş için artifact çıkarma.
   - Proje kuralı yasaklamıyorsa ve check'ler geçiyorsa gereksiz onay beklemeden commit + hedef branch/main teslimini yap (`claudef` factory kendi `factory land` akışını korur).
   - Yalnızca gerçekten tamamlanan işlerde `status: "TAMAMLANDI"` ile artifact yayınla. (`"KARAR HAZIR"` yalnızca kullanıcı senden plan/araştırma/audit kararı istediyse kullanılır; `"DIŞ ENGEL"` yalnızca aşılamayan donanım/dış sınırda.)
2. **Bloklandıysan → Kendi Soru Sorma Aracın:**
   - Seni durduran şey eksik credential, gerçek ürün/iş kararı veya dış onay ise **asla düz metinle durma** — kendi soru sorma aracını çağır (`ask_question` / `AskUserQuestion` / yapılandırılmış seçim).
   - **Soru Kalitesi:** Türkçe, yalın, teknik jargonsuz ve **%100 self-contained** (kullanıcı o an 25 paralel ajan yönetiyor ve bu projenin kodunu hatırlamıyor). 1–2 cümlede ne yaptığımızı ve neden durduğumuzu anlat; teknik kararın **iş/ürün (business) etkisini** ve her seçeneğin **"bunu seçersem ne olur?"** sonucunu yaz; en iyi seçeneği `(Önerilen)` ile ilk sıraya koy.

## 2. Ne Zaman Artifact Üret / Üretme?
- **ÜRETME:** Tek satırlık düzeltme, salt soru-cevap, ufak okuma/keşif turları.
- **ÜRET:** Kod özelliği/bugfix, UI/web tasarımı, güvenlik/performans audit'i, mimari plan/karar raporu, deploy/migration/CI işi.

## 3. Hızlı Yayın Akışı & Sindirilebilirlik Kuralları (30 Saniye)
- **3 Saniye Kuralı (Slayt 1):** `bluf` tek cümle olsun; `bluf_summary` içinde `bluf`'u tekrar etme. En fazla **3 madde** yaz ve her madde **`Konu: kısa sonuç`** (kalın 2–3 kelimelik çapa + max 10 kelime) formatında olsun.
- **Yalın Türkçe:** Çeviri kokan veya ham İngilizce jargon yazma (*"zero runtime"* değil *"sayfa yükü %61 hafifledi"*, *"lider formu"* değil *"iletişim formu"*).
- **Görsel kanıt:** UI/web değişikliğinde mevcut browser skill'iyle ekran görüntüleri al; her `before_after` bloğuna **`notes: ["Konu: ne değişti"]`** ekle ki insan farkı aramak zorunda kalmasın.
- **Ters Piramit (Dürüstlük):** `proof_matrix` + `unverified_gaps` her zaman zorunludur; açık noktalar Slayt 1'de ve Kanıt slaytının en tepesinde otomatik öne çıkarılır.
- **Sonraki Adımlar (`next_actions_picker`):** 5–10 adet teknik jargonsuz sade Türkçe seçenek; `main`'e merge etmediysen 1. sırada *"Değişiklikleri main'e birleştir ve gönder"* olsun.
- **Yayınla (tek komut):**
  ```bash
  herdr-artifact publish /tmp/my-artifact.json
  ```
  `~/Desktop`'a klasör veya HTML **yazma**; CLI artifact'i `~/.herdr-artifacts/` altına kopyalar, git durumunu çapraz doğrular ve `$HC_TERMINAL_ID` üzerine `herdr.artifact=...` etiketini basar.

## 4. Arketiplere Göre Önerilen Kart Komboları
- **UI / Tasarım:** `bluf_summary` + `kpi_strip` → `before_after` + `screenshot_scrub` (veya `media_gallery`) → `proof_matrix` + `unverified_gaps` + `live_links` → `next_actions_picker`
- **Audit / Security / Gap:** `bluf_summary` + `security_scorecard` → `audit_findings` → `proof_matrix` + `unverified_gaps` + `check_suite` + `file_changes` → `next_actions_picker`
- **Feature / Bugfix / MCP:** `bluf_summary` + `kpi_strip` → `proof_matrix` + `api_probe`/`mcp_tool_matrix` + `unverified_gaps` + `file_changes` + `key_diff` → `next_actions_picker`
- **Plan / Mimari / Karar:** `bluf_summary` → `decision_card` + `assumptions_list` + `risk_callout` → `proof_matrix` + `unverified_gaps` → `next_actions_picker`
- **Infra / Deploy / Release:** `bluf_summary` + `deploy_status` + `timeline` → `proof_matrix` + `command_receipt` + `unverified_gaps` → `next_actions_picker`

Detaylı JSON örnekleri için aynı klasördeki `CATALOG.md` ve `schema.json` dosyalarına bak.
