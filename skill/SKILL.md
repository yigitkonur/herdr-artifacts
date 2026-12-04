---
name: herdr-artifact
description: Publish a concise, human-voiced, zero-AI-smell Herdr completion Story Deck at the end of meaningful engineering, UI, audit, plan, or deploy work after passing the Finish-or-Ask binary gate. Uses the dedicated `herdr-artifact craft` (Sonnet Medium Crafter) handoff flow so the coding agent spends almost zero tokens on formatting/copywriting. Do NOT use for trivial 1-line edits or plain Q&A.
---

# Herdr Artifact — Teslimat & İkili Çıkış Skill'i

## 1. İkili Çıkış Sözleşmesi (Finish-or-Ask Gate)
Anlamlı her işin yalnızca **iki geçerli çıkışı** vardır. Asla *"iş tam bitmedi, şurası kaldı"* deyip pasif metinle durma:

1. **Bitirme Kapısı → `herdr-artifact craft` (Önerilen, Sıfır Context Yükü):**
   - Kendi kendine sor: *"İşi gerçekten eksiksiz bitirip doğruladım mı, yoksa üşendiğim bir son %10 mu kaldı?"* Kaldıysa **önce bitir**, yarım iş için artifact çıkarma.
   - Proje kuralı yasaklamıyorsa ve check'ler geçiyorsa gereksiz onay beklemeden commit + hedef branch/`main` teslimini yap (`claudef` factory kendi `factory land` akışını korur).
   - İşi bitirince ham gerçekleri (ne yapıldı, ürüne etkisi ne, nasıl kanıtlandı, neyi **kanıtlayamadın**, ekran görüntüsü yolları, sıradaki adımlar) tek komutla özel Crafter ajanına (`herdr-artifact-crafter`, Sonnet Medium) devret:
     ```bash
     herdr-artifact craft --repo "$PWD" --terminal "$HC_TERMINAL_ID" <<'EOF'
     Durum: TAMAMLANDI
     Özet (ürün etkisi): ...
     Yapılanlar: ...
     Kanıtlar (komut / ekran / test): ...
     Kanıtlanamayanlar / açık noktalar: ...
     Medya dosyaları (varsa önce/sonra veya ekranlar): /path/to/before.png, /path/to/after.png
     Sıradaki mantıklı adımlar: ...
     EOF
     ```
   - `herdr-artifact craft` otomatik olarak git durumunu çapraz doğrular, özel Crafter ajanıyla 2 aşamalı insan-dili & AI-koku kontrolünden geçirir, 42 komponentten (veya gerekirse `custom_html`'den) en zengin görsel kartları kurar, doğrular ve **tam bu sekmenin (`$HC_TERMINAL_ID`) yan paneline** yayınlar!
   - *(İstersen elle JSON yazıp `herdr-artifact publish /tmp/art.json --repo "$PWD" --terminal "$HC_TERMINAL_ID"` de çağırabilirsin — bkz. `CATALOG.md`.)*

2. **Bloklandıysan → Kendi Soru Sorma Aracın:**
   - Seni durduran şey eksik credential, gerçek ürün/iş kararı veya dış onay ise **asla düz metinle durma** — kendi soru sorma aracını çağır (`ask_question` / `AskUserQuestion`).
   - **Soru Kalitesi:** Türkçe, yalın, teknik jargonsuz ve **%100 self-contained** (kullanıcı o an 25 paralel ajan yönetiyor ve bu projenin kodunu hatırlamıyor). 1–2 cümlede ne yaptığımızı ve neden durduğumuzu anlat; her seçeneğin **iş/ürün etkisini** ve *"seçersem ne olur?"* sonucunu yaz; en iyi seçeneği `(Recommended)` / `(Önerilen)` ile ilk sıraya koy.

## 2. Ne Zaman Artifact Üret / Üretme?
- **ÜRETME:** Tek satırlık düzeltme, salt soru-cevap, ufak okuma/keşif turları.
- **ÜRET:** Kod özelliği/bugfix, UI/web tasarımı, güvenlik/performans audit'i, mimari plan/karar raporu, deploy/migration/CI işi.

## 3. Handoff'a Neleri Mutlaka Koy? (İki Altın Soru)
1. **Gerçek git durumu:** `main`'e girdi mi, push edildi mi? (`herdr-artifact craft` git'i kendi de doğrular.)
2. **Neyi kanıtladın VE neyi kanıtlayamadın?** Açıkta kalan her noktayı dürüstçe yaz — gizleme.
3. **Görsel işlerde ekran görüntüsü:** UI/web değişikliğinde mevcut browser skill'iyle önce/sonra veya akış görüntüleri çekip dosya yollarını handoff'a ekle (ekran görüntüsü işi aşırı yavaşlatıyorsa uzatmadan komut/log kanıtıyla hızlı teslim et).
4. **Sıfır `~/Desktop` çöpü:** Masaüstüne klasör/HTML dökme; her şey `~/.herdr-artifacts/` altında yaşar.
