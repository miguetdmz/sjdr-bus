#!/usr/bin/env bash
# D-84 · v0.10 · lección 15: las pruebas d84 (pasadas de la maqueta a la app) deben FALLAR contra v0.9.
# Pone temporalmente en web/src los 5 archivos de v0.9 (commit HEAD), compila (lección 17: si la compilación falla, la corrida no
# cuenta), corre pruebas-navegador/d84*.spec.mjs y SIEMPRE restaura los archivos de v0.10 (y lo comprueba con su huella).
# Uso (desde la raíz): bash docs/evidencia/d84-v010/probar-contra-v09.sh <archivo de salida>
set -uo pipefail
SAL="${1:?archivo de salida}"
RESP="$(mktemp -d)"
ARCH="main.ts calcula.ts rutas-mapa.ts ficha-est.ts proximo.ts"
for f in $ARCH; do cp "web/src/$f" "$RESP/$f"; done
restaurar() {
  for f in $ARCH; do cp "$RESP/$f" "web/src/$f"; cmp -s "$RESP/$f" "web/src/$f" || echo "NO SE RESTAURÓ web/src/$f" >&2; done
  npm run build >/dev/null 2>&1 && echo "v0.10 recompilada: código 0" >>"$SAL" || echo "v0.10 recompilada: FALLÓ" >>"$SAL"
}
trap restaurar EXIT
for f in $ARCH; do git show "HEAD:web/src/$f" >"web/src/$f"; done
if ! npm run build >"$RESP/build.txt" 2>&1; then echo "COMPILACIÓN DE v0.9 FALLÓ: la corrida no cuenta" >"$SAL"; tail -20 "$RESP/build.txt" >>"$SAL"; exit 3; fi
echo "compilación de v0.9 OK (código 0), index.html $(shasum -a 256 web/dist/index.html | cut -c1-12)" >"$SAL"
npx playwright test --trace off --workers=2 pruebas-navegador/d84.spec.mjs pruebas-navegador/d84-iphone.spec.mjs >>"$SAL" 2>&1
echo "playwright código $?" >>"$SAL"
