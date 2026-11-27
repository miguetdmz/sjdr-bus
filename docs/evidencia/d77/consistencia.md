# D-77 · Consistencia de la maqueta integral (fase C, probador)

Fecha de las corridas: 26 nov 2026; la corrida final terminó antes de las 4:55 pm (`date` de México a esa hora: 16:55:01). Salida cruda en
`docs/evidencia/d77/iphone/consistencia.json`; la produce el bloque «CONSISTENCIA» de `probar-iphone.mjs`.
Datos: `datos/rutas-trazos.js` (42 rutas, 84 ruta-sentidos). WebKit, iPhone 13 (390 px) y ventana de 1280×800.

Regla de lectura: **=** es lo mismo; **≠** es una diferencia real o una medición con causa explicada.

## 1. «Próximo camión» de la ficha de parada vs «Siguiente camión» de Calcula (R1 · IDA · parada 3 «Pedregoso-Cirón»)

La parada 3 es la que Calcula recomienda desde «Pedregoso» hacia «Centro» (`window.__ultimaRuta` = U-001 · IDA · orden 3).

| # | Qué se comparó | Ficha de parada (app.html) | Calcula | Resultado |
|---|---|---|---|---|
| 1 | Próximo camión, `?hora=10:00`, Calcula en el arnés `prueba-calcula.html?datos=trazos` | ≈ 10 min | ≈ 10 min | = |
| 2 | **Rango**, mismo caso (10:00) | «Rango ESTIMADO: de 1 a 32 min» | «Rango por frecuencia: 0–31 min» | **≠** (1 min en cada extremo) |
| 3 | Ficha a 390 px vs 1280 px (10:00) | 10 min · 1 a 32 min | 10 min · 1 a 32 min | = |
| 4 | **Dentro de app.html** con el catálogo inyectado a mano (ver nota), `?hora=10:00`, 390 px | ≈ 10 min (reloj de la app 10:00) | ≈ 1 min (reloj real) | **≠** |
| 5 | Igual, 1280 px | ≈ 10 min (10:00) | ≈ 0 min (reloj real) | **≠** |
| 6 | Igual, 390 px, `?hora=06:15` | ≈ 18 min (06:15) | ≈ 30 min (reloj real) | **≠** |
| 7 | Igual, 390 px, **sin** `?hora` (los dos con hora real, 4:53 pm) | ≈ 30 min | ≈ 29 min | **≠** (1 min) |

Notas:
- Filas 4 a 7: `app.html` llama `window.montarCalcula(c, { mapa, rutas, config, est, irARuta })` **sin `ahora`**, así que
  `calcula.js` usa `new Date()` (reloj real), mientras la ficha de parada usa `RELOJ.ahora()` (el reloj de la demostración).
  Con `?hora=` o con el control «Reloj de la demostración» los dos números dejan de cuadrar. En otras corridas de la fila 4
  el valor de Calcula fue 9, 5 y 1 min según la hora real del momento (corridas entre las 4:4x y las 4:5x pm, hora aproximada): el defecto es que depende de la hora real.
- Fila 7 (sin `?hora`): causa aparente, Calcula calcula una sola vez al tocar la ruta y no se refresca; la ficha se recalcula
  cada segundo. No se verificó más allá de la diferencia de 1 min.
- Fila 2: la ficha muestra `total` (espera + el tramo «en ruta a tu parada», 2.9 min) y Calcula muestra solo `espera`
  (0 a la frecuencia). Dos rangos distintos para el mismo dato, con etiquetas distintas («Rango ESTIMADO» y «Rango por frecuencia»).
- **Calcula no se puede usar dentro de `app.html`** (hallazgo 1 del reporte): para medir las filas 4 a 7 hubo que inyectar
  `window.SJDR_ZONAS` (de `datos/prueba-calcula.js`) y `window.LUGARES` (de `../d56f2-resultados/lugares-maqueta.js`) con
  `addInitScript`, es decir, simular cómo se vería con el catálogo cargado. No es un camino del usuario.

## 2. Conteo de paradas y duración por sentido

| Qué se comparó | Fuente A | Fuente B | Resultado |
|---|---|---|---|
| R1 IDA: paradas en `rutas-trazos.js` vs detalle del menú (390 y 1280) | 29 | 29 / 29 | = |
| R1 IDA: duración del detalle, 390 vs 1280 | 20 min | 20 min | = |
| R1 IDA: «Paradas de este sentido» de Calcula (arnés `?datos=trazos`) vs detalle | 29 | 29 | = |
| R1 IDA: duración que dice Calcula vs detalle | 20 min | 20 min | = |
| R1 vuelta en la prueba de usuario (paso d): conteo y duración distintos de la ida (regla 10) | IDA 29 paradas · 20 min | VUELTA 21 paradas · 18 min | = a los datos (21 filas en la lista) |
| Barrido de **84 ruta-sentidos** (42 rutas × IDA/REGRESO): conteo del detalle, filas de la lista y número del resumen «Paradas en orden · N» vs `rutas-trazos.js`; chip y encabezado con insignia y nombre | | | **0 diferencias de 84** |

## 3. Insignia y nombre de la ruta en todas partes

| Dónde | Revisado | Resultado |
|---|---|---|
| Tarjeta del menú (`aria-label`) vs `rutas-trazos.js` | 42 de 42 | 0 diferencias |
| Chip de ruta y encabezado del menú vs `rutas-trazos.js` | 84 lecturas (2 por ruta-sentido) | 0 diferencias |
| `ficha.html` (lista escrita a mano dentro del archivo): id, insignia, nombre y orden | 42 de 42 | 0 diferencias |
| Ficha de parada: insignia en la cabecera («… · Ida · R1») | R1 y R2 vistas | coincide |
| Calcula: tarjeta «R1 Pedregoso – Centro» y encabezado «LA RUTA R1» | R1 | coincide |

## 4. 390 px vs 1280 px

- Ficha de parada R1 IDA parada 3 a las 10:00: 10 min y rango 1 a 32 min en los dos anchos (fila 3 de la tabla 1).
- Conteo de paradas (29) y duración (20 min) iguales en los dos anchos.
- Con la fórmula desplegada la ficha crece y a 390 px el ✕ queda debajo de los botones +/− del mapa (hallazgo 3); no se midió a 1280 px.

## Resumen
5 diferencias reales: rango distinto (fila 2), reloj distinto en Calcula (filas 4, 5, 6) y deriva de 1 min sin `?hora` (fila 7).
Conteos, duraciones, insignias y nombres: 0 diferencias en 84 ruta-sentidos y 42 rutas.
