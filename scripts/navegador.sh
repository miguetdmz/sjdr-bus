#!/usr/bin/env bash
# Plan de Control E2E: corre los recorridos de Playwright (Chromium) sobre web/dist.
set -euo pipefail
cd "$(dirname "$0")/.."
if [ ! -f web/dist/index.html ]; then
  echo "Falta la app compilada: corre «npm run build» antes" >&2
  exit 1
fi
npx playwright test --trace off "$@"
