#!/bin/bash
# D-78 · Prueba de usuario en la matriz de teléfonos (iPhone y Android). Corre uno tras otro (no en paralelo).
# Uso: bash docs/evidencia/d77/probar-telefonos.sh
cd "$(dirname "$0")/../../.." || exit 1
TELEFONOS=("iPhone 13" "iPhone 17" "iPhone 17 Pro Max" "Pixel 7" "Galaxy S24" "Galaxy S9+")
fallas=0
for t in "${TELEFONOS[@]}"; do
  salida=$(DISPOSITIVO="$t" node docs/evidencia/d77/probar-iphone.mjs 2>&1); cod=$?
  pasan=$(grep -c '^PASA ' <<<"$salida"); fallan=$(grep -c '^FALLA ' <<<"$salida")
  echo "== $t: pasan $pasan, fallan $fallan (código $cod)"
  grep '^FALLA ' <<<"$salida" | cut -c1-110
  [ "$cod" -ne 0 ] && fallas=$((fallas+1))
done
echo "Teléfonos con alguna falla: $fallas de ${#TELEFONOS[@]}"
