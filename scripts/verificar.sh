#!/usr/bin/env bash
# Puerta de calidad local rápida (corre en pre-push, ~5 s).
# Las pruebas pesadas (validador GTFS con Java, Playwright E2E y gitleaks) corren en GitHub Actions CI.
set -euo pipefail
cd "$(dirname "$0")/.."

paso() { printf '\n=== %s ===\n' "$1"; }

paso "1/5 reglas del proyecto"; node scripts/reglas.mjs
paso "2/5 licencias (solo open source)"; node scripts/licencias.mjs
paso "3/5 pruebas unitarias del Plan de Control"; npm test
paso "4/5 compilación de la app (web/)"
if [ ! -d node_modules ]; then
  echo "Faltan las dependencias de la app: corre «npm ci»" >&2
  exit 1
fi
npm run build
paso "5/5 revisión del empaque PWA"; node scripts/revisar-compilacion.mjs

printf '\nPUERTA DE CALIDAD LOCAL: TODO PASÓ\n'
