# Herdr Artifacts

**Sepya editoryal Story Deck** arayüzlü, **28 komponentlik katalog** tabanlı, tüm coding harness'ları (**Gemini / Antigravity**, **Claude Code**, **Codex**) ve uzak makineler (**`hc`**) için evrensel iş-bitim artifact sistemi.

## Neden?
- **Masaüstüne 150 KB okunmayan HTML dökme dönemi biter:** Ajan işi bitirince `herdr-artifact publish` ile tek bir kısa `artifact.json` yayınlar; `herdr-core` üstünden (`ssh`/rsync olmadan) Herdr'da o tab'ın hemen sağında açılır.
- **Sıcak Sepya Editoryal Okuma Yüzeyi:** Karanlık terminalin yanında `Charter` serif başlıklar, sıcak sepya kâğıt (`#F4EFE6`), tek terracotta vurgu (`#B8502C`), sıfır rozet çorbası.
- **Tek Ekran = Tek Story Kartı (`←`/`→`):** Ağır görsel bloklar (`Önce/Sonra`, 24–48 kare preload'lı `Hover-Scrub`) otomatik olarak kendi tam-ekran Story slaytına ayrılır.
- **İki Altın Soru + Ters Piramit:** (1) `main`/hedef branch'e gitti mi? (CLI gerçek `git` ile çapraz doğrular!) (2) Neyi kanıtladı, neyi **kanıtlayamadı**? (Açık noktalar Slayt 1'de ve Kanıt slaytının en tepesinde görünür.)
- **Bitir ya da Sor İkili Sözleşmesi:** Ajanlar yarım iş bırakıp pasif metin yazmaz — ya işi bitirip artifact çıkarır, ya da kendi soru aracını yalın, self-contained ve business etkisiyle çağırır.
- **Herdr-Native Sohbet + Güç Modu:** Alt bardan seçili sonraki adımları `hc send` ile soldaki canlı oturuma gönderebilir ya da `agy --model gemini-4-hydrogen-medium` (`claude -p` fallback'li) + `hc read` ile repoya/oturuma soru sorabilirsin. **Güç Modu** açıkken asistan mesaj taslağı önerir — sen onaylamadan veya revize etmeden asla göndermez.
- **Tek Tıkla Cloudflare Share (`ui-sdk.dev`):** Aynı `artifact.json` build-step olmadan `https://ui-sdk.dev/web@0.js` + `web@0.css` sepya sayfasına derlenip Cloudflare Worker + R2 üzerinden gizli token'lı linke dönüşür (30 gün / Kalıcı, `noindex`).

## Hızlı Kurulum (React Ink İnteraktif Kurulumcu)

```bash
git clone https://github.com/yigitkonur/herdr-artifacts.git
cd herdr-artifacts
./install.sh
```

Başsız / test kurulumu için:
```bash
./install.sh --dry-run
./install.sh --yes --lang tr
```

## Depo Yapısı
- `catalog/` — JSON Schema (`schema.json`) ve 28 komponentlik katalog (`CATALOG.md`)
- `skill/` — Global ajan skill'i (`SKILL.md`)
- `cli/` — Sıfır bağımlılıklı Node ESM CLI (`herdr-artifact`) ve `ui-sdk.dev` HTML derleyici (`render-html.mjs`)
- `mods/` — Native GPUI Herdr modları (`artifact-hub`, `artifact-pane`, `artifact-history`)
- `prompts/` — Global harness kuralları (`global-tr.md`, `global-en.md`)
- `worker/` — Cloudflare Workers + R2 paylaşım sunucusu (`wrangler.toml`, `src/index.js`)
- `installer/` — React + Ink etkileşimli terminal kurulum arayüzü
- `examples/` — 3 gerçekçi örnek arketip (UI + 24 Kare Scrub, Güvenlik Audit, Plan/Karar)

## Cloudflare Paylaşım Sunucusu Kurulumu (İsteğe Bağlı)
```bash
cd worker
wrangler r2 bucket create herdr-artifacts
wrangler deploy
openssl rand -hex 24 | wrangler secret put HERDR_SHARE_TOKEN
```
Ardından `~/.config/herdr-artifact/config.json` (`chmod 600`) içine kendi `share_url` ve `share_token` değerini ekle.
