# Maqueta D-86 (hacia v0.11) · entrega para el sí de Miguel

**B4 · D-86 Maqueta inspirada en Transit · hacia v0.11 · publicada v0.10.** Rama `b4/d86-maqueta-transit` (local, sin subir). `web/`
no se tocó. Contrato: `ESPEC.md`. Todas las capturas son a las **10:10 del 27 nov 2026** (reloj andando), con la ubicación de PRUEBA
de D-79 (Pedregoso). Los tiempos son ESTIMADO o EJEMPLO, como en v0.10; ninguno dice EN VIVO.

**Lienzo de diseño (privado, en claude.ai, mismo formato que DISENO-01):** https://claude.ai/artifact/8neAvW2tkhvJ9DzX6A4QDa
Marcos con capturas reales de la maqueta (no tocables: el formato no admite la app incrustada); cada uno se abre en grande. En B1/B2
trae además un acercamiento a la insignia, porque a tamaño completo el camioncito casi no se distingue. Sin capturas de Transit.

## Qué hay que decidir (lo simple primero)
1. **Opción A · dónde vive «Cerca de ti»**: A1 hoja abajo asomando (mi recomendación) o A2 tablero de D-79 rediseñado.
2. **Opción B · color del camión**: B2 con el color de la ruta (mi recomendación) o B1 monocromo (tu decisión del 15 nov).
3. **Preguntas 3 a 8** de abajo, cada una con mi recomendación.
Con tus respuestas, el chat de construcción hace primero D-85 y después v0.11.

## Evidencia (inspección única, decisión de Miguel del 4 dic, 1:16 am)
| Qué | Resultado | Archivo |
|---|---|---|
| Prueba de usuario por renglón (WebKit, iPhone 13, solo toques y deslizar) | v0.10: 1 de 17 (el que pasa, A0, es de no-regresión: «sin ubicación, igual a v0.10») · maqueta: **17 de 17** | `probar.mjs`, `prueba-v010.txt`, `prueba-maqueta.txt` |
| Pruebas existentes, una corrida | 313 de 394; 76 fallas por cambio pedido (pregunta 8), 5 por defecto de la maqueta (arreglados) | `pruebas-existentes-maqueta.txt`, `pruebas-existentes.md` |
| Revisión de Claude usándola como Miguel (390 px) | 1 defecto: el destino de las filas salía cortado («→ Centra…»); arreglado (2 renglones, etiquetas apiladas) y la prueba volvió a dar 17 de 17 | `d86.css` |
| Compilación antes de cada corrida (lección 17) | tsc 0 y vite 0 | — |
No se midió: el circuito sin control de dos puntos (no hay uno cerca de la ubicación de prueba), el recálculo cada 15 s con las filas
nuevas, el teléfono acostado y la letra ancha de Linux (eso lo verá la CI al construir, D-85).

## Renglones (capturas en `capturas/`, antes = v0.10, después = maqueta)
| # | Qué cambia | Capturas |
|---|---|---|
| 1 | «Cerca de ti»: una fila grande por ruta (insignia con camión, «→ destino», parada, a pie, minutos a 36 px con ESTIMADO/EJEMPLO; sin dato «Sin tiempo estimado todavía»). Tocar abre el detalle con el mismo número. | `R1-*-cerca-de-ti-1010.jpg` (390, 320, 1280) |
| 2 | Cambiar de sentido: deslizar la fila o la tarjeta, o tocar los dos puntos; el mapa se acerca al tramo de tu parada en el otro sentido. | `R2-*-r1-vuelta-*.jpg` |
| 3 | Detalle: insignia grande con camión, «→ destino», tu parada, «a pie N min», el siguiente camión destacado (≈ 23 min, 10:33) y los siguientes al lado (≈ 48, 10:58). | `R3-*-detalle-r1-ida-1010.jpg` |
| 4 | Dentro de «Paradas (N)» (sigue plegable): hora estimada por parada, rutas que conectan como insignias chicas y tu parada marcada. | `R4-*-paradas-r1-ida-1010.jpg` |
| 5 | Camión en el mapa: círculo blanco con el camión y «ESTIMADO». Botones redondos a la derecha: cerrar, fijar y ubicarme (el mismo de hoy). Sin alertas. | `R5-*-mapa-r1-botones-1010.jpg` |
| 6 | Aspecto: áreas de toque ≥ 44 px, contraste medido ≥ 4,5:1 en el texto nuevo, una sola forma de insignia. | medido en `prueba-maqueta.txt` (R6a, R6b) |
Lienzo (pantallas limpias a 375 × 812 y una a 1280): `capturas/lienzo/01…09`. Comparación lado a lado con Transit:
`referencias/transit-2026-12-04/comparacion.html` (fuera de git, D-07).

## Opciones lado a lado
- **A1** `A1-390-primera-pantalla-1010.jpg` · **A2** `A2-390-primera-pantalla-1010.jpg` (y `…-detalle-r1-1010.jpg`).
  A1: la lista se ve sin tocar nada, el mapa queda en ≥ 70 % del alto; **cambia D-79** (la cápsula de arriba pasa a la hoja de abajo).
  A2: respeta D-79 tal cual; hay que tocar la cápsula para ver las filas. **Recomiendo A1**: es lo que te gustó de Transit (ver lo que
  pasa cerca sin buscarlo) y el mapa sigue siendo la pantalla principal.
- **B1** `B1-390-*.jpg` · **B2** `B2-390-*.jpg`. **Recomiendo B2**: las tarjetas de rutas ya usan el color de cada ruta (D-53), así el
  ojo aprende una sola forma de reconocerla (tu M-6). En colores claros (R5, R12, R19, R38) el camión usa un tono más oscuro del mismo
  color para que se vea (≥ 3:1). **Cambia tu decisión del 15 nov** (iconos monocromos).

## Preguntas (con mi recomendación)
3. **Una fila por ruta, no por ruta y sentido** (la ESPEC decía por ruta y sentido). El otro sentido se ve deslizando, como en Transit.
   Recomiendo: sí, una por ruta (si no, la R1 sale dos veces).
4. **«Fijar»**: la ruta fijada sale primero en «Cerca de ti» si pasa cerca y se recuerda en tu teléfono; no agrega filas. Recomiendo:
   así.
5. **Tres × a la vista en el detalle del teléfono** (cerrar el panel, quitar la ruta y «cerrar» de la columna). Recomiendo: en el
   teléfono, con el panel abierto, ocultar «cerrar» de la columna (queda la × de la ruta); en el mapa, la columna sí lo lleva.
6. **En el teléfono el panel del detalle tapa el mapa**, así que el acercamiento al cambiar de sentido se ve al tocar «Ver mapa».
   Recomiendo: dejarlo así (no se pidió mover el panel).
7. **«a pie 2 min · ESTIMADO» se repite en cada fila** cuando todas salen de la misma parada. Recomiendo: dejarlo (cada fila se lee
   sola, y con otras paradas cercanas cambia).
8. **Pruebas que cambiarían al construir (lección 20)**: con A1 y el camión nuevo dejan de valer 76 pruebas aprobadas: 55 de la cápsula
   de D-79 arriba (pasa a la hoja), 12 del camión en mosaico verde (pasa a círculo blanco), 2 del rótulo «R1 · ESTIMADO» (pasa a
   «ESTIMADO», la ruta queda en el título) y 7 del espacio entre el zoom y «mi ubicación» (ahí van cerrar y fijar). Ninguna función se
   pierde: cambia su forma. Recomiendo: con tu sí, el chat de construcción las reescribe para la forma nueva, sin bajar lo que miden.
   Con A2 serían 20 (19 de las filas chicas de D-79).

## Tiempos (de `date` y de los registros)
| Tramo | Horario (4 dic) |
|---|---|
| Fase 0 y especificación | 1:17 a 1:19 am (+ lectura previa del chat anterior) |
| Construcción (implementador) | 1:25 a ~1:36 am |
| Inspección única (pruebas, existentes, arreglos, capturas) | 1:37 a 3:02 am |
| Revisión de Claude como Miguel y arreglo del destino | 3:02 a 3:19 am |
Defectos que llegaron a Miguel: 0 hasta esta entrega (los 7 encontrados se arreglaron antes).
