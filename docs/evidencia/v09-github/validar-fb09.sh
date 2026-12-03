#!/usr/bin/env bash
# D-83 · fb-09 con el defecto puesto (lecciones 15 y 17). Pone cada defecto en web/src/main.ts, compila (si falla, se detiene:
# la corrida no cuenta), corre fb-09 3 veces y deja main.ts como estaba.
# Uso: bash docs/evidencia/v09-github/validar-fb09.sh   (desde la raíz)
set -uo pipefail
cd "$(dirname "$0")/../../.."
ORIG=$(mktemp)
cp web/src/main.ts "$ORIG"
trap 'cp "$ORIG" web/src/main.ts; npm run build >/dev/null 2>&1; rm -f "$ORIG"' EXIT
correr() { # $1 = nombre, $2 = texto a buscar, $3 = texto que lo reemplaza
  cp "$ORIG" web/src/main.ts
  if [ -n "$2" ]; then
    node -e "const fs=require('fs');const f='web/src/main.ts';const s=fs.readFileSync(f,'utf8');const a=process.argv[1],b=process.argv[2];if(s.split(a).length!==2){console.error('no se encontró el texto del defecto');process.exit(1)}fs.writeFileSync(f,s.replace(a,b))" "$2" "$3" || exit 1
  fi
  if ! npm run build >/dev/null 2>&1; then echo "$1: COMPILACIÓN FALLÓ, la corrida no cuenta"; exit 1; fi
  local salida
  salida=$(npx playwright test pruebas-navegador/v09-fable-b.spec.mjs -g "fb-09" --repeat-each 3 2>&1)
  echo "$1 · compilación OK · $(echo "$salida" | grep -Eo '[0-9]+ (failed|passed)' | tr '\n' ' ')"
  echo "$salida" | grep -Eo 'con [0-9]+ ms entre toques \(medidos: [0-9]+ ms\)|en 5 intentos[^)]*\)' | sort | uniq -c | sed 's/^/   /'
}
correr "SIN DEFECTO" "" ""
correr "DEFECTO 1: sin guarda (el velo cierra al instante)" "  if (performance.now() - panelAbiertoEn < 120) return;" "  void panelAbiertoEn;"
correr "DEFECTO 2: guarda de 10 ms" "  if (performance.now() - panelAbiertoEn < 120) return;" "  if (performance.now() - panelAbiertoEn < 10) return;"
correr "DEFECTO 3: guarda de 40 ms (cubre 0 ms, no 30 ni 60)" "  if (performance.now() - panelAbiertoEn < 120) return;" "  if (performance.now() - panelAbiertoEn < 40) return;"
