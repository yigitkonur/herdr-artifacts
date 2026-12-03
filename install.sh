#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
if [ ! -d "$ROOT/installer/node_modules/ink" ]; then
  echo "Kurulum arayüzü bağımlılıkları yükleniyor (React + Ink)…"
  npm --prefix "$ROOT/installer" install --no-audit --no-fund --silent
fi
exec node "$ROOT/installer/index.mjs" "$@"
