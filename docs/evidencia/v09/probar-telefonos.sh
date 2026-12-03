#!/bin/bash
# D-78 · matriz de teléfonos para la APP CONSTRUIDA (v0.9): corre la prueba de usuario (solo toques, desde cero) en los 6 teléfonos,
# cada uno con el motor de su sistema (WebKit en iPhone, Chromium en Android) y una segunda pasada a 320 px. Uno tras otro, no en paralelo.
# Lección 17: antes de probar se vuelve a compilar (nada de lo generado viejo) y se sirve la app COMPILADA con `vite preview`.
# Uso: bash docs/evidencia/v09/probar-telefonos.sh        (DEFECTO=1 bash …  pone un texto prohibido a propósito: deben fallar)
cd "$(dirname "$0")/../../.." || exit 1
PUERTO=4320
TELEFONOS=("iPhone 13" "iPhone 17" "iPhone 17 Pro Max" "Pixel 7" "Galaxy S24" "Galaxy S9+")
if ! npm run build >/tmp/v09-matriz-build.txt 2>&1; then
  echo "La compilación falló (la corrida no cuenta):"; tail -15 /tmp/v09-matriz-build.txt; exit 1
fi
echo "Compilación OK (código 0)"
npx vite preview --port "$PUERTO" --strictPort >/tmp/v09-matriz-preview.txt 2>&1 &
SERVIDOR=$!
trap 'kill "$SERVIDOR" 2>/dev/null' EXIT
for i in $(seq 1 30); do curl -s -o /dev/null "http://localhost:$PUERTO/" && break; sleep 1; done
fallas=0
for t in "${TELEFONOS[@]}"; do
  salida=$(DISPOSITIVO="$t" APP_URL="http://localhost:$PUERTO/" node docs/evidencia/v09/probar-app-telefono.mjs 2>&1); cod=$?
  pasan=$(grep -c '^PASA ' <<<"$salida"); fallan=$(grep -c '^FALLA ' <<<"$salida")
  echo "== $t: pasan $pasan, fallan $fallan"
  grep -A4 '^FALLA ' <<<"$salida" | cut -c1-230
  { [ "$cod" -ne 0 ] || [ "$fallan" -ne 0 ]; } && fallas=$((fallas+1))
done
echo "Teléfonos con alguna falla: $fallas de ${#TELEFONOS[@]}"
[ "$fallas" -eq 0 ]
