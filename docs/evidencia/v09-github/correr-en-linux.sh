#!/usr/bin/env bash
# Corre pruebas de navegador en Linux, con la letra que usa GitHub Actions (lección 5).
# Uso (desde la raíz del proyecto, con Docker/colima encendido; gratis):
#   bash docs/evidencia/v09-github/correr-en-linux.sh pruebas-navegador/v09-parte6.spec.mjs
# Sin argumentos corre todas las pruebas de navegador.
#
# Por qué: GitHub Actions corre en Ubuntu, donde «system-ui» es DejaVu Sans, ~15 % más ancha que la letra
# de la Mac. La imagen oficial de Playwright no la trae (su system-ui es WenQuanYi y ahí todo pasa), así
# que se instala fonts-dejavu-core para ver lo mismo que GitHub. El repositorio se monta solo de lectura y
# se copia dentro del contenedor (sin node_modules de la Mac): nada de la Mac cambia.
set -euo pipefail
if [ ! -f /.dockerenv ]; then
  IMAGEN="mcr.microsoft.com/playwright:v$(node -p "require('@playwright/test/package.json').version")-noble"
  exec docker run --rm -i --ipc=host -v "$PWD":/src:ro "$IMAGEN" bash -s -- "$@" < "$0"
fi
(apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq fonts-dejavu-core >/dev/null 2>&1)
echo "system-ui en este Linux: $(fc-match system-ui)"
mkdir -p /work && cd /src
tar --exclude=./node_modules --exclude=./web/dist --exclude=./test-results --exclude=./referencias --exclude=./.git -cf - . | (cd /work && tar xf -)
cd /work
npm ci --no-audit --no-fund >/dev/null 2>&1
# Lección 17: si la compilación falla, la corrida no cuenta.
npm run build >/tmp/compilacion.txt 2>&1 || { echo "COMPILACIÓN FALLÓ: la corrida no cuenta"; tail -20 /tmp/compilacion.txt; exit 3; }
echo "compilación OK"
npx playwright test --trace off "$@"
