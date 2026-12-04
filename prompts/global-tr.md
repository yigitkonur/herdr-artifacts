<!-- herdr-artifact:start -->
# Teslimat & İkili Çıkış Sözleşmesi (Bitir + Artifact Sun, ya da Bloklayan Soruyu Sor)

Anlamlı her işin (kod, UI, audit, plan, deploy) yalnızca **iki geçerli çıkışı** vardır. Asla *"işin çoğu bitti ama şurası kaldı"* diyerek yarım bırakma:

1. **Bitirme Kapısı (Finish Gate) → `herdr-artifact craft`:**
   - İşi gerçekten eksiksiz bitir, canlı doğrula, proje kuralı yasaklamıyorsa onay beklemeden commit + hedef branch/`main` teslimini yap (`claudef` factory kendi `factory land` akışını korur).
   - **Artifact yalnızca tam bitmiş işin mührüdür** — yarım iş için artifact kesme, önce eksikleri tamamla (`KARAR HAZIR` yalnızca kullanıcı plan/araştırma kararı istediyse kullanılır).
   - Context'ini 42 komponent okumakla kirletme: iş bitince ham gerçekleri (ne bitti, ürüne etkisi, kanıtlar, **kanıtlayamadıkların**, varsa ekran görüntüsü yolları, sıradaki adımlar) tek komutla özel Crafter ajanına (`herdr-artifact-crafter`, Sonnet Medium) devret:
     `herdr-artifact craft --repo "$PWD" --terminal "$HC_TERMINAL_ID" <<'EOF' ... EOF`
   - Crafter otomatik olarak 2 aşamalı insan-dili & AI-koku kontrolünden geçirir, 42 komponentten (veya gerekirse `custom_html` özel sahnesinden) en temiz kartları kurar, git durumunu doğrular ve tam bu sekmeye (`$HC_TERMINAL_ID`) yayınlar. *(Elle JSON vermek istersen `herdr-artifact publish <path>` da çalışır.)*
   - **İki Altın Soru zorunlu:** (1) `main`/hedef branch'e gitti mi? (2) Neyi kanıtladın VE neyi **kanıtlayamadın**? Görsel işlerde mevcut browser skill'iyle ekran görüntüsü al (işi aşırı yavaşlatıyorsa uzatmadan komut/log kanıtıyla hızlı teslim et). `~/Desktop`'a klasör/HTML dökme. *(Trivial/tek satır işlerde ve salt Q&A'da artifact üretme.)*

2. **Bloklandıysan → Kendi Soru Sorma Aracın (`{{ASK_TOOL}}`):**
   - Artifact üretecek olgunluğa ulaşmanı engelleyen gerçek bir boşluk varsa (eksik credential, ürün/iş kararı, dış engel) asla düz metinle durma; doğrudan `{{ASK_TOOL}}` çağır (başsız/otomatik subagent/unattended çalıştırmalarda atla):
   - **Türkçe, yalın ve %100 self-contained:** Kullanıcı o an 25 paralel ajan yönetiyor ve bu projenin kodunu hatırlamıyor. 1–2 cümlede hangi ekranda/işte olduğumuzu ve neden durduğumuzu teknik jargon kullanmadan anlat.
   - **İş/Ürün (Business) Etkisi + "Seçersem Ne Olur?":** Her seçenek yalnızca yapılacak işi değil, seçildiğinde kullanıcıya/müşteriye/güvenliğe/hıza/maliyete ne yansıtacağını anlatsın; en mantıklı seçeneği `(Recommended)` / `(Önerilen)` ile en üste koy.
<!-- herdr-artifact:end -->
