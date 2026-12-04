#!/usr/bin/env bash
# D-84 · la prueba de usuario de la maqueta (probar-b.mjs, o probar-a.mjs con PRUEBA=a) en Linux con la letra de GitHub (DejaVu Sans, ~15 % más ancha que
# la de la Mac): lección 5, 7.ª ocurrencia. Mismo método que docs/evidencia/v09-github/correr-en-linux.sh (Docker, gratis; el
# repositorio se monta solo de lectura y se copia dentro del contenedor: nada de la Mac cambia).
# Uso (desde la raíz del proyecto, con Docker encendido):
#   bash docs/maquetas/d84/probar-b-linux.sh maqueta [equipos=320,iphone,pc]   → compila la maqueta y corre probar-b.mjs
#   bash docs/maquetas/d84/probar-b-linux.sh v09     [equipos=...]              → compila v0.9 (npm run build) y corre probar-b.mjs
#   PRUEBA=a bash docs/maquetas/d84/probar-b-linux.sh maqueta                   → lo mismo con probar-a.mjs (regresión de la parte A)
set -euo pipefail
if [ ! -f /.dockerenv ]; then
  IMAGEN="mcr.microsoft.com/playwright:v$(node -p "require('@playwright/test/package.json').version")-noble"
  exec docker run --rm -i --ipc=host -e PRUEBA="${PRUEBA:-b}" -v "$PWD":/src:ro "$IMAGEN" bash -s -- "$@" < "$0"
fi
QUE="${1:-maqueta}"; shift || true
PRUEBA="${PRUEBA:-b}"
(apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq fonts-dejavu-core >/dev/null 2>&1)
echo "system-ui en este Linux: $(fc-match system-ui)"
mkdir -p /work && cd /src
tar --exclude=./node_modules --exclude=./web/dist --exclude=./test-results --exclude=./referencias --exclude=./.git -cf - . | (cd /work && tar xf -)
cd /work
npm ci --no-audit --no-fund >/dev/null 2>&1
# Lección 17: si la compilación falla, la corrida no cuenta.
npm run build >/tmp/compilacion.txt 2>&1 || { echo "COMPILACIÓN v0.9 FALLÓ: la corrida no cuenta"; tail -20 /tmp/compilacion.txt; exit 3; }
if [ "$QUE" = "maqueta" ]; then
  SALIDA=web/dist npx vite build -c docs/maquetas/d84/vite.config.mjs >/tmp/maqueta.txt 2>&1 || { echo "COMPILACIÓN MAQUETA FALLÓ: la corrida no cuenta"; tail -20 /tmp/maqueta.txt; exit 3; }
fi
echo "compilación OK ($QUE)"
node docs/maquetas/d84/probar-${PRUEBA}.mjs web/dist "$@"
