#!/usr/bin/env bash
# Herdr Artifacts — Universal Bootstrap & TUI Launcher
# Works BOTH inside a local clone (`./install.sh`) AND piped directly from GitHub:
#   curl -fsSL https://raw.githubusercontent.com/yigitkonur/herdr-artifacts/main/install.sh | bash
#   curl -fsSL https://raw.githubusercontent.com/yigitkonur/herdr-artifacts/main/install.sh | bash -s -- --yes --lang tr

set -euo pipefail

REPO_URL="${HERDR_ARTIFACTS_REPO:-https://github.com/yigitkonur/herdr-artifacts.git}"
DEFAULT_DIR="${HERDR_ARTIFACTS_DIR:-$HOME/.local/share/herdr-artifacts}"

if ! command -v node >/dev/null 2>&1; then
  echo "[HATA] Node.js 18+ gerekli. Kurulum için: https://nodejs.org veya 'brew install node'" >&2
  exit 1
fi

NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])' 2>/dev/null || echo 0)"
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "[HATA] Node.js v18+ gerekli (bulunan: $(node -v))." >&2
  exit 1
fi

SCRIPT_PATH="${BASH_SOURCE[0]:-}"
LOCAL_ROOT=""
if [ -n "$SCRIPT_PATH" ] && [ -f "$SCRIPT_PATH" ]; then
  CANDIDATE="$(cd "$(dirname "$SCRIPT_PATH")" && pwd)"
  if [ -f "$CANDIDATE/installer/index.mjs" ]; then
    LOCAL_ROOT="$CANDIDATE"
  fi
fi

if [ -n "$LOCAL_ROOT" ]; then
  ROOT="$LOCAL_ROOT"
else
  if ! command -v git >/dev/null 2>&1; then
    echo "[HATA] Uzaktan kurulum için git gerekli." >&2
    exit 1
  fi
  ROOT="$DEFAULT_DIR"
  mkdir -p "$(dirname "$ROOT")"
  if [ -d "$ROOT/.git" ]; then
    echo "Herdr Artifacts güncelleniyor ($ROOT)…"
    git -C "$ROOT" fetch --quiet origin main || true
    git -C "$ROOT" pull --ff-only --quiet origin main || true
  else
    echo "Herdr Artifacts indiriliyor ($ROOT)…"
    git clone --depth 1 --quiet "$REPO_URL" "$ROOT"
  fi
fi

if [ ! -d "$ROOT/installer/node_modules/ink" ] && [ ! -d "$ROOT/node_modules/ink" ]; then
  echo "Studio TUI bağımlılıkları yükleniyor (React + Ink)…"
  npm --prefix "$ROOT/installer" install --no-audit --no-fund --silent
fi

# When piped via `curl ... | bash`, re-attach /dev/tty so interactive TUI captures keys!
HAS_HEADLESS=0
for arg in "$@"; do
  case "$arg" in
    --yes|-y|--dry-run|--help|-h) HAS_HEADLESS=1 ;;
  esac
done

if [ "$HAS_HEADLESS" -eq 0 ] && [ ! -t 0 ] && [ -r /dev/tty ]; then
  exec node "$ROOT/installer/index.mjs" "$@" </dev/tty
else
  exec node "$ROOT/installer/index.mjs" "$@"
fi
