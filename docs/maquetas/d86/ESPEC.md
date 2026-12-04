# Maqueta D-86 (hacia v0.11) · especificación por renglón

Pedido de Miguel (4 dic 2026, 12:05 am y 1:00 am; arranque de la 1:06 am): una maqueta inspirada en Transit (función y calidad visual,
sin copiar su diseño ni su marca). Esta maqueta es la app v0.10 REAL compilada con cambios desde esta carpeta; **`web/` no se toca**
(D-54). Cada renglón trae su criterio de aceptación medible (lección 1). Lo que dice **PROPUESTA** es la forma que propone Claude donde
Miguel no dijo cómo: se le enseña en las capturas y él decide. Escrita el 4 dic 2026 (date: 1:18 am).

**Forma de trabajo (Miguel, 4 dic, 1:16 y 1:17 am):** los 6 renglones se construyen de una vez, sin revisiones parciales; al final, UNA
sola revisión: prueba de usuario por renglón (contra v0.10 y contra la maqueta) + UNA corrida de las pruebas existentes + revisión de
capturas por Claude, usándola como Miguel desde cero en ancho de teléfono.

## Reglas de la maqueta
- Cambiar **solo** lo que pide cada renglón (lección 14). Toda otra diferencia contra v0.10 es una pregunta en `ENTREGA.md`, no un cambio.
- No se quita ninguna función aprobada (lección 20): siguen D-79 (pastilla «Activa tu ubicación», no pregunta sola), D-81, D-83, D-84
  (icono de camión en las paradas, «Cambiar ruta» a la vista, «Paradas (N)» plegable, botón × para quitar la ruta, avisos dentro de
  «¿Qué lo mueve?»), el segmento Ida / Vuelta (se queda junto al control nuevo), zoom + / − y «mi ubicación».
- Todo tiempo dice ESTIMADO (o EJEMPLO, como hoy); nunca EN VIVO, sin icono de señal ni antigüedad del dato («23s»). Ruta sin dato:
  «Sin tiempo estimado todavía», sin número. Leaflet + OpenStreetMap con atribución; cero Google. Leyenda de iniciativa independiente.
- Los tiempos salen del estimador de v0.10 (`web/src/estimador.ts`) con su mismo supuesto (salidas parejas desde el inicio del
  servicio): el próximo es `proximo_min`; los siguientes, `proximo_min + k × frecuencia_min` (k = 1, 2) mientras caigan dentro del
  servicio. La hora por parada = hora del próximo camión en tu parada ± `porTramo_s` × tramos de diferencia. Nada se inventa.
- Opciones A/B por parámetro de la dirección: `?a=1|2&b=1|2` (por omisión `a=1&b=1`). Así las dos opciones se ven en la misma
  compilación y las capturas salen lado a lado.
- Compilación con código 0 antes de cada corrida de pruebas o capturas (lección 17). Al terminar, `npm run build` deja `web/dist` real.
- Capturas a 390 × 844 (iPhone 13, WebKit) y 1280 × 800, más 320 px donde cambie la posición o el tamaño. Hora fija **10:10 del 27 nov
  2026, reloj andando** (`fijarHora` de `pruebas-navegador/v09-ayuda.mjs`; a las 10:00 la R1 no tiene camión, ver `NOTAS-FASE0.md`),
  dicha en el nombre de cada captura (`…-1010.jpg`). Ubicación de PRUEBA de D-79 (Pedregoso).

## Renglones

1. **Lo que pasa cerca de ti.** Con ubicación: tu punto en el mapa y una lista «Cerca de ti» con **una fila grande por ruta-sentido que
   pasa por las paradas cercanas** (las mismas que hoy usa el tablero de D-79: `web/src/cercana.ts`). Cada fila: insignia (R1, R14),
   «→ hacia dónde va» (el destino del sentido), el nombre de la parada donde la tomas y, a la derecha, los minutos en grande (≥ 32 px)
   con «min · ESTIMADO» (o EJEMPLO) abajo; sin dato, «Sin tiempo estimado todavía» en el lugar del número, en letra normal. Tocar la
   fila abre el detalle de esa ruta en ese sentido (renglón 3). Sin ubicación: sigue la pastilla «Activa tu ubicación» (D-79).
   Choque A (primera pantalla, regla 5): ver «Opciones».
   **Criterio:** a las 10:10 con la ubicación de prueba, la lista tiene al menos las filas de R1 y R14 con número y «ESTIMADO»/«EJEMPLO»;
   ninguna fila de una ruta sin dato muestra un número; el número mide ≥ 32 px de alto de letra; tocar la fila de la R1 abre el detalle
   de la R1 con el mismo sentido y el mismo número de minutos (lección 3).

2. **Cambiar de sentido deslizando y con un control de dos puntos.** En cada fila de «Cerca de ti» y en la tarjeta del detalle: deslizar
   a la izquierda (o a la derecha) cambia al otro sentido; abajo de la insignia, un control visible de dos puntos (el punto lleno = el
   sentido actual) que hace lo mismo con un toque y se puede tocar en un área de 44 × 44 px. Al cambiar: el «→ destino», la parada y los
   minutos son los del otro sentido (regla 10: nunca el dato de un sentido para el otro), el segmento Ida / Vuelta queda marcado igual, y
   el mapa se acerca al tramo de tu parada en el sentido nuevo (encuadra tu parada y la parada siguiente de ese sentido). La ruta
   con un solo sentido (circuito) no muestra el control. **Criterio:** en el detalle de la R1 (ida), un toque al control: el destino
   cambia de «Centro» al otro extremo, el segmento dice Vuelta, el zoom del mapa sube al menos 1 nivel y tu parada queda dentro de la
   parte visible; en «Cerca de ti», deslizar la fila de la R1 60 px a la izquierda cambia su destino y sus minutos a los de la vuelta.

3. **Detalle de la ruta.** Arriba: insignia grande (≥ 56 px de alto) con un logo de camión propio, de línea (opción B decide el color);
   «→ destino» del sentido; el **siguiente camión destacado** (tarjeta grande con «≈ N min», «ESTIMADO» y la hora «10:23») y los
   **siguientes en tarjetas al lado** (2 más, con desplazamiento horizontal si no caben); «a pie N min» hasta tu parada (la del sentido
   más cercana a tu ubicación, misma cuenta que D-79: `minAPie`). Sin ubicación, las tarjetas miden al inicio del recorrido y dicen
   «desde el inicio»; en lugar de «a pie» va «Activa tu ubicación» (no pregunta sola). Sin dato: una sola tarjeta «Sin tiempo estimado
   todavía». Se queda todo lo de D-84 (datos, «¿Qué lo mueve?», «Cambiar ruta», ×). **Criterio:** R1 ida a las 10:10 con ubicación: 3
   tarjetas; la primera más grande que las otras; sus minutos = los de la fila de la R1 en «Cerca de ti»; las siguientes difieren de
   la primera en una frecuencia (24,75 min, EJEMPLO/DATO del estimador) ± 1 min; «a pie N min» con N = el de la cápsula de D-79. R24:
   «Sin tiempo estimado todavía» y ningún número de minutos.

4. **Línea vertical de paradas con hora estimada y rutas que conectan.** Dentro de «Paradas (N)» (sigue plegable, D-84 renglón 13):
   una línea vertical con un punto por parada, su nombre, la hora estimada del próximo camión en esa parada («≈ 10:23», solo si el
   estimador tiene dato) y, abajo, las rutas con las que conecta como insignias chicas (otra ruta con una parada a ≤ 20 m,
   `MISMO_PUNTO_M` de `rutas-mapa.ts`, o con el mismo número de parada). Tu parada va marcada («tu parada · a pie N min»). Las paradas
   ya pasadas por el próximo camión no llevan hora. **Criterio:** R1 ida abierta: N filas = paradas del sentido (29 en la ida, el
   número propio en la vuelta); las horas crecen hacia el final; al menos una parada muestra insignias de conexión y cada insignia
   nombra una ruta que sí tiene una parada a ≤ 20 m; R24: ninguna hora.

5. **Camión en el mapa y botones redondos.** El camión ESTIMADO se dibuja como un **círculo blanco con su icono de camión** (sin
   antigüedad ni señal) y una etiqueta chica «ESTIMADO». A la derecha, en columna, botones redondos de acción (≥ 44 px): **cerrar**
   (hace lo mismo que el × de D-84), **fijar** (PROPUESTA: la ruta fijada sale primero en «Cerca de ti» y se recuerda en el teléfono;
   tocar de nuevo la suelta) y **ubicarme** (el «mi ubicación» de hoy, no uno nuevo). Sin botón de alertas: no hay dato para avisar. El
   zoom + / − se queda. **Criterio:** R1 ida a las 10:10: hay ≥ 1 camión en el mapa con fondo blanco y su icono; los tres botones miden
   ≥ 44 × 44 px, no se enciman con el zoom ni con la barra de abajo a 320, 390 y 1280; cerrar deja el mapa sin la ruta; fijar R14 y
   recargar: la R14 sale primera en «Cerca de ti».

6. **Aspecto moderno y premium.** En las pantallas que toca esta maqueta: toda área tocable mide ≥ 44 × 44 px; el texto nuevo tiene
   contraste ≥ 4,5:1 (WCAG AA) y los números grandes ≥ 3:1; una sola forma de insignia de ruta en lista, detalle, paradas y conexiones
   (misma forma, distinto tamaño); lo tocable se ve tocable (fondo, borde o flecha). **Criterio:** un guion recorre los botones,
   enlaces y filas visibles de «Cerca de ti», el detalle y la línea de paradas a 390 px y reporta 0 áreas < 44 px y 0 textos nuevos con
   contraste < 4,5:1. Lo que hoy (v0.10) no cumple fuera de lo que toca la maqueta se lista como dato, no se arregla (lección 14).

## Opciones (choques con lo aprobado; Miguel elige, lección 14)

- **A · Dónde vive «Cerca de ti» en la primera pantalla** (regla 5, D-53, D-79).
  - **A1 (`?a=1`) · Lista asomando plegada sobre el mapa:** abajo, una hoja con la primera fila (la ruta más próxima) y una manija; el
    mapa sigue visible en ≥ 70 % del alto. Un toque o deslizar hacia arriba la sube a ≈ 60 % del alto con todas las filas. Reemplaza a la
    cápsula de D-79 en la parte de arriba (el buscador y ☰ se quedan). **Cambia D-79** (por eso es opción).
  - **A2 (`?a=2`) · Tablero de D-79 rediseñado:** la cápsula se queda donde está (bajo «¿A dónde quieres ir?»); al abrirla, el tablero
    ya no tiene 2 rutas en letra chica sino las filas grandes del renglón 1. Respeta D-79 tal cual en la primera pantalla.
  - Criterio común: sin ubicación, la primera pantalla es idéntica a v0.10 (pastilla «Activa tu ubicación»); con ubicación, el mapa
    se ve sin scroll y ningún texto de reporte queda encima (regla 5).
- **B · Color del camión** (decisión de Miguel del 15 nov, `CLAUDE.local.md`: iconos de línea monocromos).
  - **B1 (`?b=1`) · Monocromo:** camión de línea en un solo color oscuro en la insignia, el mapa y las paradas.
  - **B2 (`?b=2`) · Con el color de la ruta:** el mismo dibujo de línea, en el color de la tarjeta de la ruta (el que ya usa el
    selector de D-53); el círculo del mapa sigue blanco. **Cambia la decisión del 15 nov** (por eso es opción).

## Fuera de alcance (anotado, no se hace aquí)
- Calificación ★ y «% a tiempo» de Transit: no hay dato (sería inventado).
- Alertas, antigüedad del dato y señal de EN VIVO: no hay GPS (regla 2).
- Indicaciones paso a paso desde la cápsula: ya las da «Calcula tu ruta».
- Tramo T0 de `referencias/transit-2026-12-04/PLAN-TRAMOS.md` (biblioteca de diseño en muse.ai): no venía en el arranque y pide la
  sesión de Miguel.
