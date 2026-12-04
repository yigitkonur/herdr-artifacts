# Herdr Artifacts

**Sepya editoryal Story Deck** arayüzlü, **42 komponentlik katalog + özel HTML sahnesi** tabanlı, tüm coding harness'ları (**Gemini / Antigravity**, **Claude Code**, **Codex**) ve uzak makineler (**`hc` + SSH**) için evrensel iş-bitim artifact sistemi ve **tek TUI'li canlı kontrol merkezi**.

## Tek Komutla Kurulum

Üç yoldan herhangi biriyle kurulum sihirbazını başlatabilirsin (kurulum bittikten sonra repo klasörünü silsen bile `herdr-artifact config` her yerden çalışır):

```bash
# 1. Tek satır curl kurulumu (git clone gerekmez)
curl -fsSL https://raw.githubusercontent.com/yigitkonur/herdr-artifacts/main/install.sh | bash

# 2. Doğrudan npx ile
npx github:yigitkonur/herdr-artifacts

# 3. Yerel klon üzerinden
git clone https://github.com/yigitkonur/herdr-artifacts.git && cd herdr-artifacts && ./install.sh
```

Başsız / CI / script kurulumu:
```bash
./install.sh --dry-run
./install.sh --yes --lang tr --remotes monster
```

## Tek TUI'li Canlı Kontrol Merkezi (`herdr-artifact config`)

Kurulumdan sonra herhangi bir dizinden tek komutla açılır ve çalışan sistemin tüm ayarlarını **Herdr'ı yeniden başlatmadan** canlı yönetir:

```bash
herdr-artifact config      # 6 sekmeli canlı TUI Kontrol Merkezi
herdr-artifact setup       # 4 adımlı kurulum sihirbazını yeniden aç
herdr-artifact doctor      # Tüm bileşen, layout, Share ve SSH sağlık taraması (--fix ile onarım)
herdr-artifact sync        # Seçili SSH makinelerine (örn. monster) CLI + Crafter + Config eşitle
herdr-artifact uninstall --yes  # Temiz kaldırma (artifact geçmişi korunur)
```

### Kontrol Merkezi Sekmeleri (`1`–`6` / `Tab`)
1. **Bileşenler:** Dil, CLI + Bağımsız TUI + Skill + Crafter, 3 Herdr GPUI modu, Gemini/Claude/Codex global kuralları (aç/kapa, güncelle, temiz kaldır).
2. **Modeller:** Dedicated Crafter (`claude`/`agy`, model, efor, 2. tur AI-koku onarımı) ve yan panel **Sor** asistanı (`agy`/`claude`/`codex`, model, zaman aşımı, bağlam sınırı) — kaydedildiği anda canlı okunur.
3. **Herdr:** Yeni artifact'te sağ paneli otomatik açma, bildirim tostu, geçmiş kısayolu (`keys.json`), uzun ekran görüntüsü kırpma eşiği ve tüm `~/.config/herdr-app/layouts/*.json` dosyalarına `artifact-hub` otomatik bağlantısı (otomatik `.bak-*` yedekli).
4. **Paylaşım:** Cloudflare Share URL, maskeli Bearer token (`v` ile göster/gizle), varsayılan TTL (`30d` / `permanent`), canlı `/health` testi ve **tek tıkla `wrangler` R2 + Worker deploy**.
5. **Uzak Makineler:** `~/.ssh/config` host keşfi, özel host ekleme, bağlantı taraması ve tek tuşla uzak makinelere CLI + Crafter + Skill + `config.json` (`0600`) eşitleme.
6. **Doctor:** Node, CLI, bağımsız TUI, `config.json` `0600` izinleri, mod söz dizimi, aktif layout bağlantısı, `keys.json`, `herdr-app status`, AI motorları, Share `/health` ve SSH kontrolü + tek tuşla `--fix`.

### Script Edilebilir Ayar Komutları
```bash
herdr-artifact config list
herdr-artifact config get crafter.model
herdr-artifact config set crafter.effort high
herdr-artifact config set herdr.auto_open_pane false
herdr-artifact config set herdr.history_shortcut cmd-shift-u
```

## Öne Çıkan Özellikler
- **Sıcak Sepya Editoryal Okuma Yüzeyi:** `Charter` serif başlıklar, sıcak sepya kâğıt (`#F4EFE6`), tek terracotta vurgu (`#B8502C`), temiz iç boşluklu inset şeritler, tam ortalı sayfalayıcı ve `/`, `⌘↵`, `Esc` klavye kısayolları.
- **Tek Ekran = Tek Story Kartı (`←`/`→`):** Ağır görsel bloklar (`Önce/Sonra`, `Hover-Scrub`, `Galeri`) kendi tam-ekran slaytına ayrılır; `h/w > 2.2` uzun tam sayfa ekran görüntüleri üst hero kesitinden kırpılır ve Lightbox'tan macOS Preview'da tam boy açılır.
- **Dedicated Sonnet Medium Crafter (`herdr-artifact craft`):** Ajan işi bitirince ham gerçekleri `stdin` ile verir; Crafter 42 komponentten (veya `custom_html`'den) 2 aşamalı sıfır AI-koku kontrolüyle kartları kurar, git durumunu çapraz doğrular ve tam o Herdr sekmesine yayınlar.
- **Herdr-Native Sor Asistanı & Canlı Talimat Çubuğu:** Son slayttaki sonraki adımları seçip canlı önizleyerek doğrudan soldaki oturuma gönderebilir, alt bardaki `Sor` alanıyla repoyu ve oturumu bilen asistanla Markdown destekli sohbet edebilirsin.
- **Tek Tıkla Cloudflare Share (`ui-sdk.dev`):** Build adımı olmadan sepya HTML'e derlenip Cloudflare Worker + R2 üzerinden gizli token'lı linke dönüşür (30 gün / Kalıcı, `noindex`).

## Depo Yapısı
- `cli/` — Zero-dependency ESM CLI (`herdr-artifact`), shared config store (`config-store.mjs`) ve HTML derleyici (`render-html.mjs`)
- `installer/` — Unified React + Ink Studio TUI (`index.mjs`, `ui-kit.mjs`) ve kurulum/layout/SSH/Worker/Doctor motoru (`engine.mjs`)
- `mods/` — Native GPUI Herdr modları (`artifact-hub`, `artifact-pane`, `artifact-history`)
- `agents/` — Dedicated Crafter ajanı (`herdr-artifact-crafter.md`)
- `catalog/` — JSON Schema (`schema.json`) ve 42 komponentlik katalog (`CATALOG.md`)
- `skill/` — Global ajan skill'i (`SKILL.md`)
- `prompts/` — Global harness kuralları (`global-tr.md`, `global-en.md`)
- `worker/` — Cloudflare Workers + R2 paylaşım sunucusu (`wrangler.toml`, `src/index.js`)
- `examples/` — 3 gerçekçi örnek arketip (UI + 24 Kare Scrub, Güvenlik Audit, Plan/Karar)
