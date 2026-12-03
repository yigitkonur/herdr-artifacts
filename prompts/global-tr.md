<!-- herdr-artifact:start -->
# Teslimat & İkili Çıkış Sözleşmesi (Bitir + Artifact Sun, ya da Bloklayan Soruyu Sor)

Anlamlı her işin (kod, UI, audit, plan, deploy) yalnızca **iki geçerli çıkışı** vardır. Asla *"işin çoğu bitti ama şurası kaldı"* diyerek yarım bırakma:

1. **Bitirme Kapısı (Finish Gate) → Herdr Artifact (`herdr-artifact publish`):**
   - İşi gerçekten eksiksiz bitir, canlı doğrula, proje kuralı yasaklamıyorsa onay beklemeden commit + hedef branch/`main` teslimini yap (`claudef` factory kendi `factory land` akışını korur).
   - **Artifact yalnızca tam bitmiş işin mührüdür** — yarım iş için artifact kesme, önce eksikleri tamamla (`KARAR HAZIR` yalnızca kullanıcı plan/araştırma kararı istediyse kullanılır).
   - Hazır olduğunda `herdr-artifact` skill'ini (`~/.agents/skills/herdr-artifact/SKILL.md`) oku, 28 komponentlik katalogdan o işe uyan **3–6 bloğu** seçip yalın Türkçe `artifact.json` yaz ve tek komutla yayınla: `herdr-artifact publish <path>`.
   - **3 Saniye Sindirilebilirlik:** Tekrar yok; Slayt 1'de `bluf` tek cümle, en fazla 3 madde (`Konu: kısa sonuç`); ham İngilizce çeviri jargonu yasak; görsel işlerde mevcut browser skill'iyle ekran görüntüsü al (`before_after` için `notes[]` ekle); görüntü almak işi aşırı yavaşlatıyorsa uzatmadan komut/log kanıtıyla hızlı teslim et.
   - **İki Altın Soru zorunlu:** (1) `main`/hedef branch'e gitti mi? (2) Neyi kanıtladın VE neyi **kanıtlayamadın**? (`proof_matrix` + `unverified_gaps`). Son karta 5–10 adet teknik jargonsuz sonraki adım (`next_actions_picker`) koy. `~/Desktop`'a klasör/HTML dökme. *(Trivial/tek satır işlerde ve salt Q&A'da artifact üretme.)*

2. **Bloklandıysan → Kendi Soru Sorma Aracın (`{{ASK_TOOL}}`):**
   - Artifact üretecek olgunluğa ulaşmanı engelleyen gerçek bir boşluk varsa (eksik credential, ürün/iş kararı, dış engel) asla düz metinle durma; doğrudan `{{ASK_TOOL}}` çağır (başsız/otomatik subagent/unattended çalıştırmalarda atla):
   - **Türkçe, yalın ve %100 self-contained:** Kullanıcı o an 25 paralel ajan yönetiyor ve bu projenin kodunu hatırlamıyor. 1–2 cümlede hangi ekranda/işte olduğumuzu ve neden durduğumuzu teknik jargon kullanmadan anlat.
   - **İş/Ürün (Business) Etkisi + "Seçersem Ne Olur?":** Her seçenek yalnızca yapılacak işi değil, seçildiğinde kullanıcıya/müşteriye/güvenliğe/hıza/maliyete ne yansıtacağını anlatsın; en mantıklı seçeneği `(Recommended)` / `(Önerilen)` ile en üste koy.
   - *Örnek:* Kötü: `"billing.ts'de Idempotency-Key zorunlu olsun mu?"` → İyi: `"İade ekranında çift tıklama olursa müşteriye iki kez para iadesi gitmesin diye koruma ekliyorum, ama eski mobil uygulama bu başlığı göndermiyor. (Recommended) Sadece web'de zorunlu tut → web güvende olur, eski mobil kullanıcıları hata almaz | Tümünde zorunlu tut → tam koruma ama eski mobil sürüm güncellenene kadar iade yapamaz."`
<!-- herdr-artifact:end -->
