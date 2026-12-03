# Herdr Artifact — 28 Komponentlik Dark-Mode Katalog

> Kural: Her artifact'te tamamını değil, **yalnızca o işe uyan 3–6 bloğu** seç.
> Her artifact'te **2 altın soru** mutlaka cevaplı olmalı:
> 1. **İş tam bitti mi ve `main` / hedef branch'e gitti mi?** (`git` alanı + `git_delivery`)
> 2. **Neyi kanıtladı, neyi KANITLAYAMADI?** (`proof_matrix` + `unverified_gaps`)

## Sert Kelime Bütçeleri (Anti-Verbosity)
- `title`: max 65 karakter, sade Türkçe
- `bluf`: max 2 cümle (240 karakter) — süreç hikayesi ("önce şuna baktım...") YASAK, sadece sonuç!
- `bluf_summary.bullets`: max 4 madde, her madde tek satır
- `next_actions_picker.items`: 5–10 adet **teknik jargonsuz** sade Türkçe seçenek (`title` sade Türkçe, teknik detay & risk sadece `detail` içinde hover'da görünür, çalıştırılacak net talimat `prompt` içinde).
- `key_diff.diff`: max 25 satır (sadece karar anı farkı)

---

## 28 Komponent & JSON Şekilleri

### A. Çekirdek
1. **`verdict_hero`** *(Üst başlıkta otomatik çizilir; ek vurgu için kart içine de konabilir)*
   `{ "type": "verdict_hero", "badge": "TAMAMLANDI", "headline": "...", "subtitle": "..." }`
2. **`git_delivery`** *(Üst şeritte otomatik; detay kartı olarak da kullanılabilir)*
   `{ "type": "git_delivery", "branch": "main", "commit": "a84f2c1", "main_merged": true, "pushed": true, "pr_url": null, "clean": true, "deploy_url": "..." }`
3. **`bluf_summary`**
   `{ "type": "bluf_summary", "headline": "Tek cümle ana sonuç", "bullets": ["Kısa sonuç 1", "Kısa sonuç 2"] }`
4. **`kpi_strip`** *(2–4 adet)*
   `{ "type": "kpi_strip", "items": [{ "label": "Testler", "value": "42/42", "hint": "0 hata", "tone": "ok|warn|danger|accent|neutral" }] }`

### B. Kanıt, Dürüstlük & Doğrulama
5. **`proof_matrix`** *(ZORUNLU)*
   `{ "type": "proof_matrix", "title": "Neyi Nasıl Kanıtladım?", "rows": [{ "claim": "Ödeme iadesi çift tıklamada engelleniyor", "evidence": "vitest + curl 400 (0.4s)", "result": "PASS|FAIL|PARTIAL" }] }`
6. **`unverified_gaps`** *(ZORUNLU — her şey kanıtlandıysa `items: []` bırakılır, otomatik "Açık nokta yok" yazar)*
   `{ "type": "unverified_gaps", "title": "Kanıtlanamayan / Açık Kalan", "items": ["Staging ortamına henüz deploy edilmedi"] }`
7. **`check_suite`**
   `{ "type": "check_suite", "checks": [{ "name": "Typecheck", "command": "pnpm tsc --noEmit", "result": "PASS|FAIL|SKIP", "duration": "3.2s", "output": "..." }] }`
8. **`command_receipt`**
   `{ "type": "command_receipt", "title": "Canlı Doğrulama", "command": "herdr-app check", "exit_code": 0, "output": "errors: []" }`
9. **`api_probe`**
   `{ "type": "api_probe", "probes": [{ "method": "POST", "path": "/v1/billing/refunds", "status": 400, "expected": "400 IDEMPOTENCY_KEY_REQUIRED", "pass": true, "snippet": "{...}" }] }`
10. **`mcp_tool_matrix`**
    `{ "type": "mcp_tool_matrix", "tools": [{ "name": "get_overview", "status": "PASS|FAIL", "latency_ms": 340, "sample": "24 kayıt döndü" }] }`

### C. Görsel Kanıt & Story / Preload Hover-Scrub
11. **`screenshot_scrub`** *(4–50 ekran görüntüsü için amiral gemisi — tüm kareler preload + hover-scrub + ←/→)*
    `{ "type": "screenshot_scrub", "title": "Adım Adım Görsel Tur", "frames": [{ "path": "media/01.png", "caption": "Ana sayfa açılışı", "tag": "Masaüstü" }] }`
12. **`before_after`**
    `{ "type": "before_after", "title": "Önce vs Sonra", "before": { "path": "media/before.png", "caption": "Eski" }, "after": { "path": "media/after.png", "caption": "Yeni" } }`
13. **`story_steps`**
    `{ "type": "story_steps", "title": "Uçtan Uca Akış", "steps": [{ "step": 1, "title": "Giriş ekranı", "summary": "...", "image": "media/s1.png", "status": "PASS" }] }`
14. **`media_gallery`** *(Logo / tasarım varyant seçkisi)*
    `{ "type": "media_gallery", "title": "Seçenekler", "items": [{ "path": "media/v1.png", "caption": "Konsept 1", "recommended": true }] }`
15. **`media_clip`** *(Opsiyonel .mp4 eki)*
    `{ "type": "media_clip", "title": "Kısa Kayıt", "path": "media/demo.mp4", "poster": "media/poster.png", "duration": "0:14" }`

### D. Kod, Audit & Güvenlik
16. **`file_changes`**
    `{ "type": "file_changes", "files": [{ "path": "src/auth.ts", "added": 48, "removed": 12, "why": "Süresi dolan token 401 dönüyor" }] }`
17. **`key_diff`** *(max 25 satır)*
    `{ "type": "key_diff", "title": "Kritik Kod Değişikliği", "file": "src/auth.ts", "diff": "- ...\n+ ..." }`
18. **`audit_findings`**
    `{ "type": "audit_findings", "findings": [{ "id": "F-19", "severity": "KRİTİK|YÜKSEK|ORTA|DÜŞÜK", "status": "KAPANDI|AÇIK", "title": "...", "fix": "..." }] }`
19. **`security_scorecard`**
    `{ "type": "security_scorecard", "closed": 7, "open": 0, "secrets_leaked": 0, "risk_level": "DÜŞÜK|ORTA|YÜKSEK", "note": "..." }`
20. **`perf_waterfall`**
    `{ "type": "perf_waterfall", "unit": "ms", "spans": [{ "label": "DB sorgusu", "start": 0, "duration": 42, "tone": "ok|warn|danger" }] }`

### E. Karar, Plan, Risk & Teslimat
21. **`decision_card`**
    `{ "type": "decision_card", "question": "Hangi yönle gidelim?", "options": [{ "title": "...", "recommended": true, "pros": ["..."], "cons": ["..."], "impact": "Müşteri/ürün etkisi" }] }`
22. **`assumptions_list`**
    `{ "type": "assumptions_list", "items": [{ "assumption": "...", "revert": "Geri almak için..." }] }`
23. **`risk_callout`**
    `{ "type": "risk_callout", "level": "YÜKSEK|ORTA|BİLGİ", "title": "...", "body": "..." }`
24. **`deploy_status`**
    `{ "type": "deploy_status", "env": "Production|Staging", "version": "v1.4.2", "url": "https://...", "healthy": true, "rollback": "wrangler rollback" }`
25. **`timeline`**
    `{ "type": "timeline", "events": [{ "time": "00:12", "title": "Migration tamamlandı", "detail": "...", "status": "ok|warn|danger" }] }`
26. **`live_links`**
    `{ "type": "live_links", "links": [{ "label": "PR #118", "url": "https://github.com/..." }] }`

### F. Etkileşim & Notlar
27. **`next_actions_picker`** *(Neredeyse her işin son kartı — 5–10 sade Türkçe aksiyon)*
    ```json
    {
      "type": "next_actions_picker",
      "title": "Buradan Sonra Ne Yapalım?",
      "items": [
        {
          "id": "a1",
          "title": "Değişiklikleri main'e birleştir ve gönder",
          "detail": "fix/wp-01 branch'i main'e rebase/merge edilip origin/main'e push'lanır. Risk: düşük (~1 dk).",
          "prompt": "fix/wp-01 branch'ini main'e temizce birleştir, testleri tekrar doğrula ve origin/main'e push'la.",
          "recommended": true
        }
      ]
    }
    ```
28. **`artifact_notes`** *(İş dışı tek satırlık gözlemler)*
    `{ "type": "artifact_notes", "items": ["Staging veritabanında 2 eski migration bekliyordu, dokunmadım."] }`
