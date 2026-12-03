# D-77 · Ajuste 1 · Consistencia de la maqueta integral (probador)

Corrida: 27 nov 2026, terminada a las 6:00 pm (`date` de México: 18:00:16). Producida por el paso g y g2 de
`docs/evidencia/d77/probar-iphone.mjs`; salida cruda en `docs/evidencia/d77/iphone/consistencia.json`.
WebKit, iPhone 13 (390 × 664). Datos: `datos/rutas-trazos.js` (42 rutas, 84 ruta-sentidos).
Reloj de la demo fijado con `?hora=10:15` y congelado para medir (a las 10:00 no hay ningún camión en la R1, por eso 10:15).
Se comparan **números**, no cadenas («0 a 31» y «0–31» se leen como 0 y 31).

## 1. «Próximo camión»: ficha de parada vs Calcula (R1 · IDA · parada 3 «Pedregoso-Cirón», 10:15)

Camino del usuario: «¿A dónde quieres ir?» → «centro» → «Centro» → «Tu parada» → tarjeta R1; después, por la pestaña
Rutas, la parada 3 de la lista. Calcula eligió la parada por su cuenta (la más cercana a «Sales de Pedregoso»).

| # | Qué se comparó | A | B | Resultado |
|---|---|---|---|---|
| 1 | `data-proximo`: ficha de parada (menú Rutas) vs Calcula | 26 | 26 | = |
| 2 | `data-proximo`: ficha que se abre sola al tocar la ruta en Calcula vs Calcula | 26 | 26 | = |
| 3 | Rango, mínimo (ficha vs Calcula) | 0 | 0 | = |
| 4 | Rango, máximo (ficha vs Calcula) | 31 | 31 | = |
| 5 | Nombre de la parada (sin acentos ni mayúsculas) | PEDREGOSO-CIRÓN | Pedregoso-Cirón | = |

Cambio respecto a la versión anterior: antes Calcula no recibía el reloj de la demo y había 4 diferencias
(`≈ 10 min` contra `≈ 1 min`, etc.). Ahora los dos usan el mismo reloj y el mismo componente (`comun/proximo.js`).
Tampoco quedó la diferencia de rango (1 a 32 contra 0–31): los dos dicen 0 a 31.

## 2. Camión: barra de progreso vs posición en el mapa (R1 · IDA, 10:15, reloj congelado)

| # | Qué se comparó | A | B | Resultado |
|---|---|---|---|---|
| 6 | % de la barra (`data-pct`) vs % que se lee en pantalla | 33 | 33 | = |
| 7 | % de la barra vs % de `bus.infos()` (tolerancia 1) | 33 | 33 | = |
| 8 | Distancia (px) entre el camión dibujado y el punto del trazo al % de la barra (tolerancia 3) | 0 | 0 | = |
| 9 | «Rumbo a la parada N» de la nota vs N de `bus.infos()` | 11 | 11 | = |

Límite de esta medición: el marcador y la barra salen de la misma función (`bus.infos()` / `bus.posicion()`), así que
la fila 8 confirma que lo dibujado coincide con lo calculado, no que el cálculo sea correcto (eso es de D-77 criterio 5).

## 3. Datos por sentido (las 84 ruta-sentidos)

| Qué se comparó | Fuente A | Fuente B | Resultado |
|---|---|---|---|
| Conteo de paradas (texto del detalle y filas de la lista), chip y encabezado de ruta vs `datos/rutas-trazos.js`, y ningún código P-xxxx a la vista en el detalle | 84 ruta-sentidos | 0 diferencias | = |
| Insignia y nombre de las 42 tarjetas del menú vs `datos/rutas-trazos.js` | 42 tarjetas | 0 diferencias | = |

## 4. Resumen de la corrida

10 iguales y 0 diferencias en la consistencia (`Consistencia: 10 iguales, 0 diferencias`). Código P-xxxx a la vista:
ninguna pantalla. «EN VIVO»: ninguna pantalla. Errores de página o consola: 0.

## 5. No cubierto

- No se comparó la ficha a 1280 px (la versión anterior sí); esta corrida es de teléfono (390 y 320 px).
- Un solo caso de ruta, sentido y parada con la hora fija; otras horas (por ejemplo 06:15) y el sentido de vuelta no se probaron.
