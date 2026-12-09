---
name: herdr-artifact
description: Publish a concise, human-voiced, zero-AI-smell Herdr completion Story Deck at the end of meaningful engineering, UI, audit, plan, or deploy work after passing the Finish-or-Ask binary gate. Uses the dedicated `herdr-artifact craft` (Sonnet Medium Crafter) handoff flow so the coding agent spends almost zero tokens on formatting/copywriting. Do NOT use for trivial 1-line edits or plain Q&A.
---

# Herdr Artifact: teslimat ve iki çıkış

## 1. İki geçerli çıkış

Anlamlı bir işin iki geçerli çıkışı var: bitmiş, teslim edilmiş ve bir Herdr artifact'inde gösterilmiş iş; ya da seni gerçekten durduran tek bir soru. "Çoğu bitti, şurası kaldı" bir çıkış değildir.

**İş bittiğinde:**

- Kalan bir parça varsa önce onu bitir; artifact tam bitmiş işin mührüdür.
- Proje kuralı yasaklamıyorsa ve kontroller geçiyorsa onay beklemeden commit et, hedef dala ya da `main`'e teslim et (`claudef` factory kendi `factory land` akışını kullanır).
- Ham gerçekleri tek komutla crafter'a ver (`herdr-artifact-crafter`, Sonnet, `medium`). Artifact'in bileşenlerini ve metnini o yazar; senin context'in buna harcanmaz.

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

- Komut git durumunu kendisi doğrular, kartları kurar ve bu sekmenin (`$HC_TERMINAL_ID`) yan paneline yayınlar.
- JSON'u elle yazmak istersen `CATALOG.md`'yi oku, sonra `herdr-artifact publish /tmp/art.json --repo "$PWD" --terminal "$HC_TERMINAL_ID"`.

**Bir şey seni gerçekten durdurduğunda** (başka yolla elde edilemeyen bir kimlik bilgisi, bir ürün ya da iş kararı, dış onay): düz metinle durma, soru aracını çağır (`AskUserQuestion`, `ask_question`, Codex'te `request_user_input_async`). Soru Türkçe, yalın ve tek başına anlaşılır olsun: kullanıcı aynı anda birçok ajan yürütüyor ve bu projenin kodunu hatırlamıyor. Bir iki cümleyle hangi iş olduğunu ve neden durduğunu söyle; her seçenek, seçilirse ne olacağını söylesin; en mantıklı seçenek ilk sırada ve "(Önerilen)" ile işaretli olsun.

## 2. Ne zaman artifact

- **Var:** kod özelliği ya da hata düzeltmesi, arayüz ya da web tasarımı, güvenlik ya da performans denetimi, mimari plan ya da karar raporu, deploy, migration ya da CI işi.
- **Yok:** tek satırlık düzeltme, düz soru-cevap, kısa okuma ya da keşif turu.

## 3. Handoff'ta olması gerekenler

1. **Gerçek git durumu:** `main`'e girdi mi, push edildi mi? Komut bunu kendisi de doğrular.
2. **Ne kanıtlandı, ne kanıtlanamadı:** açık kalan her noktayı yaz. Bir açığı gizlemek, açığın kendisinden kötüdür.
3. **Görünen işte ekran görüntüsü:** arayüz ya da web değişikliğinde tarayıcı skill'inle önce/sonra ya da akış görüntülerini çek ve dosya yollarını handoff'a ekle. Tarayıcı ya da simülatör ulaşamıyorsa komut çıktısını ver ve bunu söyle.
4. **`~/Desktop`'a hiçbir şey yazılmaz;** her şey `~/.herdr-artifacts/` altında durur.
