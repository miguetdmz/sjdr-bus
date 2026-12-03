# v0.9 · Por qué «verificar» sale en rojo en GitHub (PR 12) · diagnóstico

Hecho el 2 dic 2026 (inicio 4:07 pm, hora de México). Corrida revisada: GitHub Actions 46327180679 (commit e6cfa17,
29 nov, 6:09 pm).

## Resultado de GitHub
- Pruebas de node: 243 pasan, 0 fallan, 3 omitidas. La causa vieja de la descripción del PR (`calcula-app.test.mjs` sin
  datos generados) ya no aplica: la arregló b618dc9.
- Pruebas de navegador: **5 fallan, 290 pasan**. El arranque esperaba 3; hay 2 más (fd-01 a 240×520, con y sin ubicación).

| # | Prueba | Qué midió GitHub |
|---|--------|------------------|
| 1 | `v09-fable-d.spec.mjs:28` fd-01 a 240×520 | ESTIMADO termina en 484.7 px; la ficha termina en 476 |
| 2 | fd-01 a 240×520 SIN ubicación | igual: 484.7 contra 476 |
| 3 | `v09-parte2.spec.mjs:175` p2-i 320×658 | la parada elegida queda bajo `#ficha-est` |
| 4 | `v09-parte6.spec.mjs:105` p6-e a 320 px | «¿A dónde quieres ir?» se corta |
| 5 | p6-e a 375 px | igual |

## Reproducción en la Mac (lección 5)
`bash docs/evidencia/v09-github/correr-en-linux.sh <pruebas>`: Linux en Docker (imagen oficial de Playwright 1.63.0).
- Sin la letra DejaVu (system-ui = WenQuanYi): las 3 pruebas, **46 de 46 pasan**.
- Con `fonts-dejavu-core` (system-ui = DejaVu Sans, como el runner de GitHub): **las mismas 5 fallan, con los mismos
  números** (484.6875 contra 476.5). Compilación OK en las dos corridas.
- **Causa verificada:** en GitHub `system-ui` es DejaVu Sans, más ancha que la letra de la Mac.

## Medición (`medir.spec.mjs.txt`, misma app, Mac contra Linux con DejaVu)
| Caso | Mac | Linux (DejaVu) |
|------|-----|----------------|
| Texto «¿A dónde quieres ir?» a 12.5 px (320 px) | 125 px, cabe | 144.2 px, **le faltan 12 px** |
| Mismo texto a 16 px (375 px) | 154.6 px, cabe | 184.6 px, **le faltan 12 px** |
| fd-01 240×520: «≈ 12 min» | al lado del camioncito | baja a otro renglón (+48 px): ESTIMADO y EJEMPLO quedan 9 px fuera de la ficha |
| p2-i 320×658: alto de la ficha | 196 px | 240 px |

Capturas: `mac-*.png` y `linux-*.png` en esta carpeta.

## Diagnóstico por falla
1. **p6-e (320 y 375 px), defecto real de la app.** Con una letra más ancha que la de la Mac, la búsqueda se corta. En
   teléfono le pasa a quien tenga otra letra del sistema o la letra agrandada. A 360 y 374 px sí cabe (el botón es más ancho).
2. **fd-01 (240×520), defecto real de la app.** Con letra más ancha, el número baja de renglón y ESTIMADO queda escondido
   bajo el borde de la ficha. Toca la regla 2 (ESTIMADO siempre a la vista). 240 px es un tamaño extremo (lo eligió Fable).
3. **p2-i (320×658), defecto de la prueba, no de la app.** Seguido cuadro a cuadro: la app sí calcula bien el
   movimiento (`asegurarVisible` pide bajar el mapa 41.5 px) y llama a `panBy`, pero el mapa no se mueve. La prueba congela
   la hora (`fijarHora(page, '11:55', { corre: false })`) y Leaflet 1.9.4 anima el mapa con `new Date()`
   (`PosAnimation.js:53` y `:78`): con el reloj congelado la animación nunca avanza. Con el reloj corriendo, en el mismo
   Linux, la parada queda arriba de la ficha (314 contra 375). En la Mac pasa porque ahí la ficha mide 196 y no hace falta mover
   el mapa. **Riesgo:** cualquier prueba con `corre: false` que dependa de que el mapa se mueva mide un mapa que no se movió.

## Arreglos posibles (ninguno aplicado; esperan el sí de Miguel)
- 1 y 2 cambian la pantalla solo cuando la letra no cabe: van con maqueta (D-54).
- 3 pide cambiar la ayuda de pruebas `fijarHora` (lección 20: ninguna prueba se cambia sin el sí de Miguel).

## Hallazgo nuevo al arreglar p2-i (2 dic 2026): defecto real escondido por la hora congelada
Con el sí de Miguel, p2-i corre con el reloj andando. Resultado: 320×658 ya pasa, pero **p2-i acostado 844×280 falla 3 de 3
en la Mac y 3 de 3 en Linux** («la parada elegida no queda bajo #barra»).
- Seguido con registro en `asegurarVisible` (copia de Linux, no en el repositorio): la parada 5 estaba a la vista (y = 196, a la
  derecha de la ficha), pero la función tomó el borde de arriba de la ficha (y = 70) como límite de abajo (abajo = 42 < arriba = 86)
  y recorrió el mapa 154 px: la parada quedó en y = 20, bajo la barra. Captura: `linux-p2i-acostado-844x280-defecto.png`.
- Causa: acostado, la ficha va a la izquierda (D-80 H-12), pero solo el camión tenía en cuenta eso; para una parada se usaba la
  regla del teléfono parado (la ficha abajo).
- Le pasa a cualquier usuario con el teléfono acostado que toca una parada. Con la hora congelada el mapa no se movía y la
  prueba pasaba: el defecto estaba en v0.9 desde la parte 2.

## Puerta de calidad en la Mac con el arreglo de p2-i (2 dic 2026, terminó a las 5:22 pm)
`npm run verificar` con el código del arreglo (sin la maqueta): node 245 pasan, 0 fallan, 1 omitida; navegador **297 pasan y 1
falla**: fb-09 (`v09-fable-b.spec.mjs:216`, doble toque con 0 ms en «¿A dónde quieres ir?» de la bienvenida: el menú quedó
cerrado). Repetida sola, **10 de 10 pasan**. La Mac estaba saturada (carga de 20 a 28 por otras sesiones). El cambio de D-83 no toca
ese camino (solo `asegurarVisible`, que corre al tocar una parada o un camión). Lectura: carrera de tiempos bajo carga (como en la
lección 16), [sin verificar] la causa exacta. Sin commit hasta que la puerta pase completa (lección 10).

## Corrida completa en Linux con D-83 construida y fb-09 (2 dic 2026)
- `correr-en-linux.sh` (todas las pruebas, letra de GitHub): 292 pasan, 6 fallan. Cinco son esperas agotadas de 30 s al cargar la
  página (Mac saturada: Docker más otras sesiones); repetidas solas pasan 60 de 60. Las 5 fallas originales de GitHub ya no salen.
- **fb-09 (O-05, doble toque en la bienvenida), falla previa a D-83:** en Linux falla 5 de 10 con el código actual y 2 de 10 con
  e6cfa17 (sin D-83). Con muestras de 10, la diferencia no es significativa (prueba exacta de Fisher, p ≈ 0.35).
- **Causa verificada (medición en Linux, 10 dobles toques):** la app ignora un segundo toque que llega a menos de 120 ms de abrir el
  menú (D-80 O-05). En 9 de 10 los dos toques de la prueba llegaron a 25–34 ms y el menú quedó abierto; en el único que quedó
  cerrado llegaron a **124 ms**. La prueba dice «0 ms entre toques», pero con la máquina cargada no logra darlos tan rápido: falla
  el instrumento, no la app. En GitHub (máquina sin carga) pasó con e6cfa17.
- **Arreglo propuesto (cambia una prueba: espera el sí de Miguel, lección 20):** fb-09 mide el tiempo real entre los dos toques y,
  si la máquina no logró darlos en ≤ 60 ms, repite el par (hasta 5 veces); si con ≤ 60 ms el menú se cierra, falla igual que hoy.
- **Hecho con el sí de Miguel (2 dic, 7:40 pm: «Sí, cambia fb-09»).** fb-09 registra la hora de los clics de verdad (`isTrusted`:
  la app genera un tercer clic al pasar de la bienvenida al menú) y mide el tiempo entre los dos. Límite: la pausa + 40 ms (0 → 40,
  30 → 70, 60 → 100; todos bajo la guarda de 120 ms). En la Mac la pausa 60 da 83–85 ms, así que «≤ 60 ms» al pie de la letra
  no se podía cumplir nunca; por eso el límite va sobre la pausa. Si el par llegó tarde, no cuenta y se repite (hasta 5 veces);
  si llegó a tiempo y el menú se cerró, falla igual que antes. Nada más cambió en la prueba (mismas pausas, misma revisión).
  - Mac, 5 corridas: 5 de 5 pasan; medidos 15–22 ms (pausa 0), 49–50 (pausa 30) y 83–85 (pausa 60); un par salió a 54 ms y se
    repitió.
  - Validación con el defecto puesto (`validar-fb09.sh`, compilación OK en cada corrida, `validacion-fb09-mac.txt`): sin defecto 3
    de 3 pasan; sin guarda, 3 de 3 fallan; guarda de 10 ms, 3 de 3 fallan; guarda de 40 ms, 3 de 3 fallan (en la pausa 30).
