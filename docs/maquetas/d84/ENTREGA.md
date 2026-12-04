# Maqueta D-84 (hacia v0.10) · entrega para el sí de Miguel

Armada el 3 dic 2026, 4:35 am (hora de México). Es la app v0.9 real compilada con los cambios de los renglones 1 a 15 que eligió
Miguel (2 dic, 11:45 pm). `web/` no se tocó. Criterios: `ESPEC.md`. Detalle de cada diferencia: `diferencias.md`.

## Resultado medido
| Corrida | Resultado |
|---|---|
| Prueba de la parte A (Calcula) contra v0.9 | 0 de 39 pasan (cada caso mide un defecto de hoy) |
| Prueba de la parte A contra la maqueta, Mac y Linux | 39 de 39 |
| Prueba de la parte B (Rutas) contra v0.9 | 0 de 31 pasan |
| Prueba de la parte B contra la maqueta, Mac y Linux | 31 de 31 |
| Pruebas existentes contra la maqueta | 257 de 298 pasan; las 41 que fallan esperan lo que se pidió cambiar: 38 la lista de paradas abierta (renglón 13) y 3 que «Ver en el mapa» abra la ficha (renglón 4). Ninguna se borró ni se editó. |

Límite: una falla intermitente (1 de 7 corridas) de la prueba R4 a 320 px en Linux, sin reproducir; anotada en `diferencias.md`.

## Capturas por renglón (`capturas/`, antes = v0.9, después = maqueta)
| # | Qué cambia | Captura clave (después) |
|---|---|---|
| 1 | Calcula dibuja la ruta elegida (R2), tramo tuyo resaltado, el resto tenue | `A1-despues-1280-r2-elegida.jpg`, `A1-despues-390-r2-elegida.jpg` |
| 2 | Un solo nombre para tu parada (Calle Cuarzo-Pedregoso) | `A2-despues-1280-tarjeta-e-indicacion.jpg`, `A2-despues-1280-ficha.jpg` |
| 3 | Borrar la consulta borra todo; × para quitar la ruta en Rutas | `A3-despues-390-calcula-borrada.jpg`, `A3-despues-1280-rutas-boton-quitar.jpg` |
| 4 | «Ver en el mapa» no te saca de Calcula; en teléfono, barra «Ver indicaciones» | `A4-despues-390-despues-de-ver-en-mapa.jpg` |
| 5 | Etiquetas con nombre y papel, sin tapar paradas | `A5-despues-390-galerias-r2.jpg` |
| 6 | Icono de camión en cada parada, con número al acercar | `B6-despues-1280-R24-ida-alejado.jpg`, `B6-despues-1280-R24-ida-acercado.jpg` |
| 7 | «Cambiar ruta» fijo arriba; «Ver detalle» en la ficha del teléfono | `B7-despues-1280-panel-al-fondo.jpg`, `B7-despues-390-ficha-abierta.jpg` |
| 8 | Calcula de un vistazo: dos columnas en computadora | `A8-despues-1280-r2-de-un-vistazo.jpg` |
| 9 | Rutas de Calcula con la misma tarjeta que Rutas | `A9-despues-390-tarjetas-calcula.jpg` |
| 10 | «Sin tiempo estimado todavía» de titular | `B10-despues-390-ficha-parada-r24.jpg` |
| 11 | «¿Qué lo mueve?» dice por qué la R24 no tiene camión | `B11-despues-390-que-lo-mueve-r24.jpg` |
| 12 | Botón «Ver mapa» en teléfono | `B12-despues-390-r24-recien-elegida.jpg` |
| 13 | Lista «Paradas (34)» plegada | `B13-despues-390-lista-plegada.jpg`, `B13-despues-390-lista-abierta.jpg` |
| 14 | Aviso de datos dentro de «¿Qué lo mueve?»; detalle de ESTIMADO al tocar | `B14-despues-390-estimado-detalle.jpg`, `B14-despues-1280-que-lo-mueve.jpg` |
| 15 | «34 paradas · 28 en el mapa»; paradas encimadas se abren en abanico | `B15-despues-1280-ida-1-y-14-acercado.jpg` |

## Preguntas para Miguel, con la recomendación de Claude
| # | Pregunta | Recomendación |
|---|---|---|
| 1 | «Tu parada» cambia de nombre al elegir la R2 | Mostrar desde el inicio la parada de la ruta recomendada (sin cambio a la vista) |
| 2 | ¿Basta la × de la caja para borrar la consulta? | Sí, basta |
| 3 | ¿«Destino» con el nombre del lugar? | Sí, igual que «Tu parada» y «Bájate» (lección 3) |
| 4 | Quitar plegar la lista de rutas tocando «Tu parada» (lección 20) | Sí, quitarla: la lista ya se ve siempre, que es lo pedido |
| 5 | «hacia …» ya no se ve en la tarjeta (lección 20) | Devolverlo junto a «Ida» en la ruta elegida |
| 6 | Escribir un destino quita la ruta abierta en Rutas | De acuerdo |
| 7 | Alejado, inicio, fin, la elegida, tu parada y la bajada conservan número | Así |
| 8 | Pines blancos con borde verde (el inicio, verde lleno) | Así |
| 9 | Números desde zoom 15 (se tocan) o desde 16 | Subir a 16 |
| 10 | «Ver indicaciones» también en la ficha abierta desde Calcula | Sí |
| 11 | Texto nuevo «A esta hora no hay camión…» para rutas con datos | Dejarlo |
| 12 | En teléfonos de 360 px o menos, «Ver mapa» solo con icono | Así |
| 13 | La lista se queda abierta al cambiar de sentido | Así |
| 14 | 38 pruebas existentes tocan la lista abierta (lección 20) | Al construir, cada una abre antes «Paradas (N)» y sigue midiendo lo mismo; ninguna se borra |
| 15 | El detalle de Rutas aún dice «Sin autobús ESTIMADO: dato por capturar» | Unificar a «Sin tiempo estimado todavía», con el detalle en letra chica |
