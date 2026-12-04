# Maqueta D-84 (hacia v0.10) · especificación por renglón

Miguel eligió (2 dic 2026, 11:45 pm) los renglones 1 a 15 (misma numeración aquí) de `docs/evidencia/d84/tabla-hallazgos.md` (ALTA y MEDIA). Esta
maqueta es la app v0.9 REAL compilada con cambios desde esta carpeta; **`web/` no se toca** (D-54). Cada renglón trae su
criterio de aceptación medible (lección 1). Lo que dice **PROPUESTA** es la forma que propone Claude donde Miguel no dijo cómo:
se le enseña en las capturas y él decide.

## Reglas de la maqueta
- Cambiar **solo** lo que pide cada renglón (lección 14). Toda otra diferencia contra v0.9 es una pregunta para Miguel, no un
  cambio: se lista en `diferencias.md` con su captura.
- No se quita ninguna función aprobada (lección 20). En Calcula siguen las de D-81: repetidos con distancia, «¿Desde dónde
  sales?» con ×, «Ver 5 más», aviso sin resultados, «Usar mi ubicación», botón terracota de la parada del destino, aviso «Sin
  ruta directa» plegado con «Ver más». Siguen D-79 («Tu parada más cercana»), D-83 (acomodo si no cabe) y todo lo de HANDOFF §14:
  ESTIMADO, leyenda de iniciativa independiente, atribución de OSM, cero Google, tramo C punteado.
- Ninguna prueba se borra ni se edita (lección 20). Las pruebas existentes se corren contra la maqueta para saber qué cambia:
  cada falla se explica como «cambio pedido (renglón N)» o «defecto de la maqueta» (este último se arregla).
- Compilación con código 0 antes de cada corrida de pruebas o capturas (lección 17). Al terminar, `npm run build` deja `web/dist`
  como la app real.
- Capturas a 390 × 844 (iPhone, WebKit) y 1280 × 800 (computadora), y lo que cambie de posición o tamaño también a 320 px y con
  la letra ancha de Linux (lección 5, 7.ª: `docs/evidencia/v09-github/correr-en-linux.sh`). Mismo escenario que Miguel y Fable:
  ubicación de ejemplo (Pedregoso), R24, R1, Pedregoso → Centro, Pedregoso → Galerías San Juan del Río con la R2.
- Hora: la R1 tiene servicio de 05:30 a 22:00 (EJEMPLO). Las capturas fijan una hora dentro del servicio (p. ej. 10:00 am, con
  la herramienta que ya usan las pruebas) y lo dicen en el nombre o en `diferencias.md`.

## Calcula tu ruta (parte A)
1. **(ALTA · M-9, F-1, F-6) La ruta elegida se dibuja en Calcula.** Al elegir una ruta (la recomendada o cualquier otra), el
   mapa borra lo que hubiera de antes y dibuja esa ruta en el sentido que se toma, con sus paradas; el tramo que recorres (de tu
   parada a la bajada) resaltado y el resto del sentido más tenue (PROPUESTA: para que se vea qué otras paradas quedan cerca del
   destino, que es para lo que Miguel lo quiere). El mapa encuadra tu parada, la bajada y el destino, descontando el panel.
   Criterio: Pedregoso → Galerías, R2 elegida, viniendo de ver la R1 en Rutas: el trazo es el de la R2 (40 paradas), no hay nada
   de la R1, y tu parada, «Bájate» y «Destino» quedan dentro de la parte visible del mapa sin tocarlo, a 390 y a 1280.
2. **(ALTA · F-3) Un solo nombre para tu parada.** Hoy Calcula dice «Av. Lomas del Pedregoso-Pedregoso» y «Ver en el mapa» abre
   «Calle Cuarzo-Pedregoso». Investigar la causa (¿la parada más cercana y la parada donde se sube a la ruta elegida son
   distintas?) y escribirla en `diferencias.md`. La parada que se muestra es aquella donde de verdad se sube a la ruta elegida; si
   no es la más cercana, la indicación 1 dice a cuál caminar. Criterio: el nombre de la parada es idéntico en la tarjeta «Tu
   parada», en la indicación, en la etiqueta del mapa y en la ficha que abre el mapa.
3. **(ALTA · M-8, F-7, F-8) Borrar la consulta borra todo.** Un botón con icono (no una píldora con la palabra «Borrar»), en
   Calcula, quita destino, ruta, «Tu parada», «Bájate» y «Destino» del mapa (la salida se queda). En Rutas, un botón con icono
   junto a la ruta elegida la quita del mapa y regresa a las tarjetas; «Cambiar ruta» se queda. Ir a Rutas y elegir otra ruta
   quita las marcas de la consulta. Criterio: después de borrar, el mapa no tiene trazo ni etiquetas de la consulta; en Rutas con
   la R1, después de una consulta a Galerías, no hay «Bájate» ni «Destino».
4. **(MEDIA · F-2, F-4) «Ver en el mapa» no te saca de Calcula.** En computadora la pestaña sigue en Calcula con las
   indicaciones a la vista y el mapa encuadra el viaje (renglón 1). En teléfono el panel baja para mostrar el mapa y un toque
   regresa a las indicaciones (PROPUESTA: la barra de abajo dice la ruta y «Ver indicaciones»). Criterio: después del toque, la
   pestaña activa es Calcula y «Bájate» está dentro de la vista.
5. **(MEDIA · M-5, M-10, F-5) Etiquetas del mapa legibles.** La etiqueta de tu parada dice el nombre de la parada y, abajo, más
   chico, «tu parada»; igual «Bájate» con el nombre de la bajada. Ninguna etiqueta tapa el número o el icono de una parada ni
   otra etiqueta. Criterio: con R1 ida en Rutas y con Galerías + R2 en Calcula, a 390 y 1280, 0 traslapes medidos entre cajas
   de etiquetas y marcadores de parada.
8. **(MEDIA · M-7, F-15) Calcula de un vistazo.** Las rutas que pasan por tu parada se ven sin tener que tocar «Tu parada». En
   computadora, al elegir una ruta, opciones e indicaciones caben sin bajar (PROPUESTA: en Calcula el panel se ensancha a dos
   columnas, opciones a la izquierda e indicaciones a la derecha). En teléfono se puede bajar; primero van las indicaciones.
   Criterio: a 1280 × 800, con Galerías + R2 elegida, las 4 indicaciones y la tarjeta de la R2 están completas en la vista sin
   desplazar.
9. **(MEDIA · M-6) Las rutas de Calcula con la misma tarjeta que Rutas.** Mismas tarjetas de color en grupos de 3 (más chicas),
   con la insignia y el nombre; abajo «te deja a N m» y la marca de recomendada. Criterio: las tarjetas de Calcula usan el mismo
   componente y estilo base que las de Rutas.

## Rutas (parte B)
6. **(MEDIA · M-1, F-10) Icono de camión en cada parada.** Cada parada de la ruta elegida se marca con el icono de camión (el
   mismo pin que ya usa la app para las paradas), con el número de parada chiquito dentro, en Rutas y en Calcula. PROPUESTA:
   alejado, el icono más chico y sin número; desde un acercamiento medio, con número. Criterio: R24 ida a zoom alejado y acercado
   (capturas de Fable 06 y 07): cada parada dibujada es un icono de camión; acercado, todas llevan número.
7. **(MEDIA · M-2, F-22) «Cambiar ruta» siempre a la vista.** La cabecera del detalle (ruta y «Cambiar ruta») se queda fija
   arriba al bajar en el panel. En teléfono, con la ficha de una parada abierta, sigue habiendo cómo volver al detalle de la ruta.
   Criterio: con el panel bajado hasta el fondo, «Cambiar ruta» está dentro de la vista, a 390 y 1280.
10. **(MEDIA · F-12, H-13 de D-80) Sin «Dato por capturar» de titular.** En la ficha de la parada y en la tarjeta de la ruta de
    Calcula, el titular es algo útil (PROPUESTA: «Sin tiempo estimado todavía») y el detalle de qué falta va en letra chica o
    dentro de «¿Qué lo mueve?». Criterio: ningún texto «Dato por capturar…» con letra de más de 14 px.
11. **(MEDIA · F-13) «¿Qué lo mueve?» dice la verdad de cada ruta.** Si la ruta no tiene camión estimado en el mapa, la
    explicación dice por qué no lo hay (falta el dato) y no habla de «el camión del mapa». Criterio: en la R24 el texto no dice
    «El camión del mapa se mueve».
12. **(MEDIA · F-9) En teléfono se sabe que la ruta ya está en el mapa.** PROPUESTA mínima: en la cabecera fija del detalle, un
    botón con icono de mapa («Ver mapa») que cierra el panel y deja la barra «R24 · Ver detalle». Criterio: a 390, recién elegida
    la R24, hay un control visible que lleva al mapa en un toque.
13. **(MEDIA · M-3) Lista de paradas desplegable.** Nace plegada: «Paradas (34)» con flecha; al tocarla se abre y se cierra.
    Criterio: recién elegida la R24, la lista está plegada y dice cuántas paradas tiene ese sentido.
14. **(MEDIA · M-4) El aviso de datos dentro de «¿Qué lo mueve?».** «Datos en proceso de validación · paradas oficiales por
    sentido…» pasa a «¿Qué lo mueve?». La etiqueta ESTIMADO se queda a la vista; su detalle aparece al pasar el cursor
    (computadora) o al tocarla (teléfono). La leyenda general «datos en proceso de validación» del pie se queda (D-52). Criterio:
    el texto ya no está suelto al fondo del detalle y sí está en «¿Qué lo mueve?».
15. **(MEDIA · F-14, F-11) Números con huecos explicados.** Junto al número de paradas se dice cuántas están en el mapa (p. ej.
    «34 paradas · 28 en el mapa»). Investigar por qué no se ve el «1» de la ida de la R24 (¿no tiene punto o queda bajo otro
    marcador?) y escribirlo en `diferencias.md`; si tiene punto, se ve. Criterio: el conteo cuadra con los marcadores dibujados.

## Entregables
- `docs/maquetas/d84/`: configuración de compilación, archivos sustituidos, `d84.css`, guion de capturas y de prueba.
- `docs/maquetas/d84/capturas/`: antes (v0.9) y después por renglón, a 390 y 1280.
- `docs/maquetas/d84/diferencias.md`: cada diferencia contra v0.9, con su renglón o marcada como PREGUNTA.
- Resultado de las pruebas existentes contra la maqueta, con cada falla explicada.
