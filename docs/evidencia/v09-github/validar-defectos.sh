#!/usr/bin/env bash
# D-83 · validación con el defecto puesto (lecciones 15 y 17). Para cada defecto: lo pone en web/src/main.ts, compila (si la
# compilación falla, se detiene: la corrida no cuenta), corre c-01 y p2-i, anota cuántas fallan y deja main.ts como estaba.
# Uso: bash docs/evidencia/v09-github/validar-defectos.sh   (desde la raíz; tarda ~6 min)
set -uo pipefail
cd "$(dirname "$0")/../../.."
ORIG=$(mktemp)
cp web/src/main.ts "$ORIG"
trap 'cp "$ORIG" web/src/main.ts; npm run build >/dev/null 2>&1; rm -f "$ORIG"' EXIT
PRUEBAS=(pruebas-navegador/v09-cierre.spec.mjs pruebas-navegador/v09-parte2.spec.mjs -g "c-01|p2-i")

correr() { # $1 = nombre, $2 = texto a buscar, $3 = texto que lo reemplaza
  cp "$ORIG" web/src/main.ts
  if [ -n "$2" ]; then
    node -e "const fs=require('fs');const f='web/src/main.ts';const s=fs.readFileSync(f,'utf8');const a=process.argv[1],b=process.argv[2];if(s.split(a).length!==2){console.error('no se encontró el texto del defecto');process.exit(1)}fs.writeFileSync(f,s.replace(a,b))" "$2" "$3" || exit 1
  fi
  if ! npm run build >/tmp/validar-compilacion.txt 2>&1; then
    echo "$1: COMPILACIÓN FALLÓ, la corrida no cuenta"; exit 1
  fi
  local salida
  salida=$(npx playwright test "${PRUEBAS[@]}" 2>&1)
  echo "$1 · compilación OK · $(echo "$salida" | grep -Eo '[0-9]+ (failed|passed)' | tr '\n' ' ')"
  echo "$salida" | grep -E '✘' | sed -E 's/.*(c-01|p2-i)/   ✘ \1/; s/: la parada.*|› la ficha.*//'
}

correr "SIN DEFECTO (código del arreglo)" "" ""
correr "DEFECTO 1: parado, el mapa no se recorre" "  if (dx || dy) mapa.panBy([dx, dy]);" "  void dx; void dy;"
correr "DEFECTO 2: el de v0.9 (acostado, la parada usa la regla del teléfono parado)" "  if (acostado.matches && !fichaEl.hidden) {" "  if (camion && acostado.matches && !fichaEl.hidden) {"
correr "DEFECTO 3: acostado, el mapa no se recorre" "    if (dxc || dyc) mapa.panBy([dxc, dyc]);" "    void dxc; void dyc;"
