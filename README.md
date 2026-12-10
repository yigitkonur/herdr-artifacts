# Herdr Artifacts

Universal completion Story Deck system for **Herdr** — featuring a warm sepia editorial reading surface, a **42-component catalog + custom HTML canvas**, a dedicated Crafter handoff pipeline, Cloudflare Workers + R2 sharing, and a unified React + Ink **Studio TUI Control Center** across **Claude Code**, **Antigravity / Gemini**, and **Codex** (local and over SSH).

---

## Install

Requires **Node.js 18+** (and `git` for the `curl` installer). Once installed, `herdr-artifact` stays self-contained under `~/.local/lib/herdr-artifact` — you can delete the cloned repo afterward and keep using `herdr-artifact config` from anywhere.

```bash
# 1. Direct npx launch
npx github:yigitkonur/herdr-artifacts

# 2. One-line curl bootstrap (no manual git clone needed)
curl -fsSL https://raw.githubusercontent.com/yigitkonur/herdr-artifacts/main/install.sh | bash

# 3. Local clone
git clone https://github.com/yigitkonur/herdr-artifacts.git
cd herdr-artifacts && ./install.sh
```

### Headless / Scripted Setup

```bash
./install.sh --dry-run
./install.sh --yes --lang en
./install.sh --yes --lang tr --remotes host1,host2
```

Available setup flags:
- `--yes`, `-y` — apply non-interactive installation
- `--dry-run` — print the install plan as JSON without writing files
- `--lang tr|en` — default UI & deck language
- `--share-url <url>` / `--share-token <token>` / `--ttl 30d|permanent` — Cloudflare Share defaults
- `--remotes <h1,h2>` — SSH hosts to sync
- `--no-mods` / `--no-layout` — skip Herdr GPUI mods or layout wiring
- `--no-gemini` / `--no-claude` / `--no-codex` — skip global rule injection for specific harnesses

---

## Studio TUI Control Center (`herdr-artifact config`)

Run `herdr-artifact config` from any directory to manage every setting **live without restarting Herdr**:

```bash
herdr-artifact config            # 6-tab Studio TUI Control Center
herdr-artifact setup             # Re-run the 4-step setup wizard
herdr-artifact doctor [--fix]    # Health check & auto-repair across CLI, mods, Share & SSH
herdr-artifact sync [h1,h2]      # Sync CLI + Crafter + Skill + config to SSH hosts
herdr-artifact uninstall --yes   # Clean uninstall (preserves artifact history by default)
```

### Live Control Center Tabs (`1`–`6` / `Tab`)

1. **Components** — Language (`tr` / `en`), CLI + standalone TUI + Skill + Crafter, 3 Herdr GPUI mods (`artifact-hub`, `artifact-pane`, `artifact-history`), and global agent rules for Gemini, Claude Code, and Codex.
2. **Models** — Dedicated Crafter (`claude`, `agy`, `claude-only`, model, effort, 2-pass review) and the side-pane **Ask** assistant (`agy`, `claude`, `codex`, model, timeout, history/context limits), applied live on save.
3. **Herdr** — Auto-open side pane on new artifact arrival, notification toast, history drawer shortcut (`keys.json`, default `cmd-shift-y`), tall-screenshot crop ratio (`2.2`), and automatic `artifact-hub` wiring into `~/.config/herdr-app/layouts/*.json` (with `.bak-*` backups).
4. **Share** — Cloudflare Worker endpoint, masked Bearer token (`v` to reveal/hide), default TTL (`30d` / `permanent`), live `/health` probe, and one-key `wrangler` R2 + Worker deployment.
5. **Remotes** — `~/.ssh/config` host discovery, custom hosts, connectivity probe, and one-key sync of CLI + Crafter + Skill + `config.json` (`0600`) to remote machines.
6. **Doctor** — Checks Node, CLI, standalone TUI, `config.json` (`0600` permissions), mod syntax, active layout wiring, `keys.json`, `herdr-app status`, AI engines, Share `/health`, and SSH connectivity, with one-key `--fix`.

### Scriptable Config Commands

```bash
herdr-artifact config list [--reveal]
herdr-artifact config get crafter.model
herdr-artifact config set crafter.effort high
herdr-artifact config set herdr.auto_open_pane false
herdr-artifact config set herdr.history_shortcut cmd-shift-u
```

---

## Artifact CLI Workflow

```bash
# Hand off raw facts via stdin or file; Crafter builds & publishes the Story Deck
herdr-artifact craft [--handoff <file>] [--repo <dir>] [--terminal <id>] [--media a.png,b.png]

# Validate, publish, render, preview, share, or list stored artifacts
herdr-artifact validate <artifact.json>
herdr-artifact publish <artifact.json> [--repo <dir>] [--terminal <id>] [--no-label] [--no-git-check]
herdr-artifact render-html <artifact.json> [--out <file.html>] [--mode inline|relative]
herdr-artifact preview <artifact.json> [--port <n>] [--seconds <n>] [--no-open]
herdr-artifact share <artifact.json> [--ttl 30d|permanent]
herdr-artifact list
```

---

## Key Capabilities

- **Warm Sepia Editorial Surface:** `Charter` serif headings, sepia paper (`#F4EFE6`), single terracotta accent (`#B8502C`), centered pagination (`←` / `→`), and keyboard navigation (`/`, `⌘↵`, `Esc`).
- **One Screen = One Story Card:** Heavy visual blocks (`before_after`, `screenshot_scrub` with 4–50 preloaded hover-scrub frames, `media_gallery`) automatically expand onto dedicated full-screen slides; tall full-page screenshots (`h/w > 2.2`) crop cleanly to the hero slice and open full-size via Lightbox in macOS Preview.
- **42-Component Catalog + `custom_html`:** Cover verdicts, git delivery, mandatory `proof_matrix` + `unverified_gaps`, command/API/MCP checks, annotated screenshot pins, flow diagrams, metric deltas, bento cards, code diffs, security scorecards, decision cards, and an interactive `next_actions_picker` that dispatches selected follow-up prompts straight to the active terminal session.
- **Dedicated Crafter Handoff (`herdr-artifact craft`):** Coding agents pass raw facts once via `stdin` or `--handoff`; the Crafter builds structured JSON via `--json-schema`, cross-checks git state, validates against `catalog/schema.json`, and publishes directly to the originating Herdr tab.
- **Herdr-Native Ask Dock:** Always-on bottom assistant inside the GPUI side pane that reads the current artifact, repo context, and session state to answer follow-up questions in Markdown.
- **Cloudflare Workers + R2 Share (`worker/`):** Zero-build static sepia HTML + media upload behind a 128-bit token (`/a/<token>/`, `X-Robots-Tag: noindex, nofollow`, daily cron cleanup for `30d` links or `permanent` storage).

---

## Repository Structure

| Path | Description |
|---|---|
| `cli/` | Zero-dependency ESM CLI (`herdr-artifact`), shared config store (`config-store.mjs`), and HTML renderer (`render-html.mjs`) |
| `installer/` | Unified React + Ink Studio TUI (`index.mjs`, `ui-kit.mjs`) and install/layout/SSH/Worker/Doctor engine (`engine.mjs`) |
| `mods/` | Native GPUI Herdr mods (`artifact-hub`, `artifact-pane`, `artifact-history`) + Lucide SVG icon set |
| `agents/` | Dedicated Crafter agent definition (`herdr-artifact-crafter.md`) |
| `catalog/` | JSON Schema (`schema.json`) and 42-component editorial catalog (`CATALOG.md`) |
| `skill/` | Global agent skill (`SKILL.md`) |
| `prompts/` | Global harness instructions (`global-en.md`, `global-tr.md`) |
| `worker/` | Cloudflare Workers + R2 share server (`wrangler.toml`, `src/index.js`) |
| `examples/` | 3 reference decks (`01-ui-hover-scrub`, `02-security-audit`, `03-plan-decision`) |
