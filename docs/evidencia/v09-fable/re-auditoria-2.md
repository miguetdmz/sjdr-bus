# Segunda confirmación D-80 · SJDR Bus v0.9

Auditor: agente Fable. Rama `b3/d77-integral`, HEAD `94b1577`. App compilada (`npm run build`, código 0) y servida con `vite preview` en el puerto 4331; servidor apagado al terminar. 28 nov 2026, de las 5:08 a las 5:14 am, hora de México. No se arregló nada, sin commit ni push.

> Nota del orquestador (corregida el 28 nov 2026): es un RESUMEN del orquestador del texto que devolvió el auditor, no la copia íntegra; conserva estados, conteos y capturas. El recorrido completo (`capturas/R2/`, 18 MB) quedó en `referencias/` (fuera de git).

## Resumen
De los 5 puntos: **3 CERRADO, 2 PARCIAL (R-02 y R-03), 0 ABIERTO.** Defectos nuevos: ninguno.

Las capturas de la matriz del equipo no cambiaron solo por la animación: 24 de las 39 que difieren cambian por el pie legal, que vuelve a dibujarse encima del menú (la reversión de H-10, pregunta para Miguel); las otras 15 son solo el camioncito. Ninguna otra zona distinta.

## Tabla
| Punto | Estado | Evidencia (N de M) | Captura |
|---|---|---|---|
| R-01 frase «su final aún no está en el mapa» | CERRADO | hacia la Central de Autobuses solo R5, R11 y R28 la llevan; las otras 8 vuelven a «no te acerca». 2 de 2 (11:55 y 06:46) | `capturas/R2-R01-calcula-central.png`, `salidas-R2/12-consistencia.txt` |
| R-02 ESTIMADO fuera de la vista a 260×443 | PARCIAL | con ubicación: ESTIMADO y EJEMPLO a la vista en WebKit y Chromium (4 de 4). **Sin ubicación** (con la pastilla): siguen sin verse, 2 de 2 motores. A 240×520 y 320×460 se ven siempre (6 de 6) | `capturas/R2-R02-*-260x443-sin-ubicaci-n-por-la-lista.png` |
| R-03 controles sobre «Ver detalle» | PARCIAL | a 320×460 y 260×443 el aviso se aparta (2 de 2). A **240×520** sigue: zoom 46×92 px y «mi ubicación» 46×46 px sobre el aviso (1 de 1). A 260×443 el zoom aún roza 8 px el tablero | `capturas/R2-R03-*.jpg` |
| H-12 camión bajo la ficha al girar | CERRADO | tocar parado y girar: libre 6 de 6; ya acostado y tocar: 6 de 6; matriz completa 0 de 6 tapado | `capturas/R2-H-12-toca-y-gira-galaxys9.png` |
| O-R2 «1.5 km» | CERRADO | «Ninguna parada a menos de 1,5 km» 5 de 5 | `capturas/R2-O-R2-coma.png` |

### Detalle de los dos parciales
**R-02 (Mayor).** iPhone 13 con zoom 150 % (260×443), sin dar la ubicación → «Elegir ruta» → R11 → parada 15. La ficha ocupa de y 236 a 399; «≈ 12 min» en 350..394 y ESTIMADO/EJEMPLO en 406..424, fuera de la caja. Ya no están dentro del scroll, pero la ficha los recorta. Con ubicación la ficha empieza en y 122; sin ubicación sigue en 236, como si la pastilla ocupara más. Medidas en `salidas-R2/R2-15.txt` (guion `R2-15-ficha-variantes.mjs`).

**R-03 (Menor).** Galaxy S24 con zoom 150 % (240×520), dar la ubicación → tocar una fila del tablero → cerrar la ficha → tocar la cápsula. El arreglo se activa con 500 px de alto o menos; a 520 px no entra y el zoom queda sobre «Ver detalle». A ese ancho el tablero ya no muestra los nombres de las rutas.

## Regresión rápida (sin hallazgos)
Primera pantalla a 390 px (iPhone 13, WebKit): 0 píxeles distintos contra la captura de la primera auditoría (3 de 3). Fichas de parada y camión en los 6 teléfonos (45 estados con giros): 0 fuera de pantalla, 0 encimados nuevos. Explicación abierta: número con ESTIMADO/EJEMPLO fijo arriba y ✕ a la vista. 0 «≈ 0 min», 0 P-xxxx, 0 «EN VIVO», 0 tiempos sin ESTIMADO, 0 peticiones a otros servidores. Tablero contra ficha 16 de 16. Anotado sin numerar: con zoom extremo y acostado (520×240, 443×260) el tablero tapa el aviso y parte queda fuera de pantalla.

## Capturas de la matriz del equipo
120 capturas; 70 cambiaron de archivo; 39 con píxeles distintos (umbral 24 por canal, contra d6f93a0). 24 de 39: franja de abajo con el menú abierto = pie legal encima del menú (2 760 a 3 007 px). 15 de 39: solo el camioncito (~117 px). 0 de 39 con otra zona. Las 3 de mayor diferencia: `capturas/R2-equipo-1-*.png`, `R2-equipo-2-*.png`, `R2-equipo-3-*.png`.

## Límites
Emulación; la primera pantalla se comparó contra las capturas de c75ebc7; no se repitió lo ya cerrado fuera de lo pedido.

## Cómo repetir
```
npm run build && npx vite preview --port 4331 --strictPort
cd docs/evidencia/v09-fable && export CAP_DIR=capturas/R2
node 12-consistencia.mjs                                  # R-01
CAP_DIR=capturas node R2-15-ficha-variantes.mjs           # R-02
VISTA=240x520 DISPOSITIVO="Galaxy S24" node 05-matriz.mjs # R-03
node R-14-reauditoria.mjs a b d                           # O-R2, H-12, tablero
node R2-18-capturas-equipo.mjs                            # capturas del equipo
```
