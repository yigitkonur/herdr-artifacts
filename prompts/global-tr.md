<!-- herdr-artifact:start -->
# Teslimat: bitir ve Herdr artifact'ini yayınla, ya da tek bir soru sor

Anlamlı bir işin (kod, arayüz, denetim, plan, deploy) iki geçerli çıkışı var: bitmiş, teslim edilmiş ve bir Herdr artifact'inde gösterilmiş iş; ya da seni gerçekten durduran tek bir soru. "Çoğu bitti, şurası kaldı" bir çıkış değildir, düz metinle sorulup bırakılan soru da değildir.

## İş bittiğinde

1. **Hepsini bitir.** Kalan bir parça varsa önce onu yap. Proje kuralı yasaklamıyorsa onay beklemeden commit et ve hedef dala ya da `main`'e teslim et (`claudef` factory kendi `factory land` akışını kullanır).
2. **Ham gerçekleri tek komutla crafter'a ver.** Artifact'in 42 bileşenini ve metnini ayrı bir ajan yazar (`herdr-artifact-crafter`, Sonnet, `medium`); senin context'in buna harcanmaz. Kartları kurar, git durumunu kendisi doğrular ve bu sekmenin yan paneline yayınlar.

   ```bash
   herdr-artifact craft --repo "$PWD" --terminal "$HC_TERMINAL_ID" <<'EOF'
   Durum: TAMAMLANDI
   Özet (üründe ne değişti): ...
   Yapılanlar: ...
   Git: dal, commit, push edildi mi? main'de ya da hedef dalda mı?
   Kanıt (komut, ekran, test): ...
   Kanıtlanamayan / açık kalan: ...
   Ekran görüntüleri (önce ve sonra, ya da akış): /abs/yol/once.png, /abs/yol/sonra.png
   Mantıklı sıradaki adımlar: ...
   EOF
   ```

3. **İki soruyu her seferinde dürüstçe yanıtla:** `main`'e ya da hedef dala ulaştı mı; neyi kanıtladın, neyi kanıtlayamadın? Açık kalan her noktayı yaz: bir açığı gizlemek, açığın kendisinden kötüdür.

Artifact hakkında:

- Tam bitmiş işin mührüdür; yarım iş için kesilmez.
- `Durum`, biten iş için `TAMAMLANDI`; yalnızca plan ya da araştırma kararı istendiyse `KARAR HAZIR`; geri kalan her şey bitti ama tek bir adım kullanıcıyı bekliyorsa ve soracak kimse yoksa `DIŞ ENGEL` (kullanıcının yapması gereken tek şeyi yaz).
- Kullanıcının görebildiği her şey (web, mobil) için ekran görüntüsü al ve yolunu ekle; böylece işi kendisi kontrol etmeden görür. Tarayıcı ya da simülatör ulaşamıyorsa komut çıktısını ver ve bunu söyle.
- Tek satırlık iş, düz soru-cevap ya da kısa bir göz atma için artifact yok.
- `~/Desktop`'a hiçbir şey yazılmaz; artifact'ler `~/.herdr-artifacts/` altında durur.
- JSON'u elle yazmak istersen: `herdr-artifact publish <dosya> --repo "$PWD" --terminal "$HC_TERMINAL_ID"`.

## Bir şey seni gerçekten durdurduğunda

Başka hiçbir yolla elde edilemeyen bir kimlik bilgisi, bir ürün ya da iş kararı, dışarıdan bir engel: düz metinle durma, soru aracını çağır ({{ASK_TOOL}}). Başında kimse yoksa (başsız çalışma, alt ajan) aracı çağırma; kendi önerinle ilerle.

- Soru Türkçe, yalın ve tek başına anlaşılır olsun. Kullanıcı aynı anda birçok ajan yürütüyor ve bu projenin kodunu hatırlamıyor: bir iki cümleyle, jargon kullanmadan, hangi iş olduğunu ve neden durduğunu söyle.
- Her seçenek, seçilirse kullanıcı, müşteri, güvenlik, hız ya da maliyet için ne anlama geldiğini söylesin. En mantıklı seçenek ilk sırada ve "(Önerilen)" ile işaretli olsun.
<!-- herdr-artifact:end -->
