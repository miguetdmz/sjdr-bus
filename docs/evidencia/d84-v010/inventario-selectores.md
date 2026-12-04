# D-84 · v0.10 · inventario de selectores (lección 13)

Cómo se integró `docs/maquetas/d84/d84.css`: se copió tal cual a `web/src/d84.css` (archivo importado por `web/src/main.ts`
después de `estilos.css`, igual que en la maqueta), más dos bloques nuevos al final (respuestas 5 y 15 de Miguel) y dos comentarios
actualizados. **De `web/src/estilos.css` no se borró ni se movió ninguna regla**: `git diff --stat HEAD -- web/src/estilos.css` sale
vacío. Por eso ningún selector desaparece de los estilos; lo que cambia es qué reglas siguen aplicando.

Medido con un guion sobre los dos archivos (selectores separados por coma, sin comentarios): `estilos.css` 568 selectores,
`d84.css` 99.

## Selectores que están en los dos archivos (gana `d84.css` por cargarse después)
| Selector | En `estilos.css` | En `d84.css` | Efecto |
|---|---|---|---|
| `.parada-num` | caja de 44 × 44 del marcador | `overflow: visible` (renglón 6) | se suma; lo demás de `estilos.css` sigue |
| `.app` | variables de la app | `--hoja-calc` (renglón 8, dentro de `@media (min-width: 768px) and (min-height: 501px)`) | se suma una variable |
| `.detalle-pie` | pie del detalle | `position: relative` (renglón 14) | se suma |

## Reglas de `estilos.css` que se quedan pero ya no aplican (su marcado cambió con la maqueta aprobada)
| Selector(es) | Por qué ya no aplica | Dónde queda lo que hacía |
|---|---|---|
| `.parada-num span`, `.parada-num.inicio span`, `.parada-num.fin span`, `.parada-num.elegida span`, `.mapa.zoom-lejos .parada-num:not(.inicio):not(.fin):not(.elegida) span`, `.mapa.zoom-lejos .parada-num.inicio span`, `.mapa.zoom-lejos .parada-num.fin span` | renglón 6: la parada es el pin con camión (`.pin84`), ya no lleva `span` | `d84.css` líneas del renglón 6 (`.parada-num .pin84`, `.parada-num.inicio .pin84`, `.parada-num.fin .pin84`, `.parada-num.elegida .pin84`, `.mapa.zoom-lejos .parada-num …`) |
| `.calc-toca` | renglón 8: se quitó «Toca la parada para ver qué rutas pasan» (las rutas se ven sin tocar) | no se necesita |
| `.calc-camion`, `.calc-camion svg` | renglón 9: la fila larga de v0.9 se cambió por la tarjeta de Rutas (`tarjeta-ruta.ts`) | `.calc .tarjeta-ruta.calc-ruta` y `.calc-tr-pie` en `d84.css` |
| `.calc-ruta-txt`, `.calc-ruta-txt b`, `.calc-ruta-txt small`, `.calc-ruta-txt small.si` | renglón 9, igual | igual; «hacia …» que estaba en esa fila vuelve junto a «Ida»/«Vuelta» (`.calc-iconos .calc-hacia`, respuesta 5) |

Clases de `estilos.css` que el código de v0.9 usaba y el de v0.10 ya no (búsqueda en `web/src/*.ts` e `index.html`, antes contra
después): `calc-toca`, `calc-camion`, `calc-ruta-txt`. Ninguna otra.

## Bloques nuevos de `d84.css` (no estaban en la maqueta)
- Respuesta 5: `.calc-iconos .calc-hacia`.
- Respuesta 15: `.bus-estado.bus-falta84 > span`, `.bus-estado .bus-titular84`, `.bus-estado .bus-detalle84`.

Las reglas que ya no aplican no se borraron: borrarlas no lo pidió nadie y la lección 13 pide inventario antes de borrar. Quitarlas
sería una limpieza aparte, con su propio sí.
