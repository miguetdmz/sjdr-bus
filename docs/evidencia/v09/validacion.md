# Validación con el defecto puesto · v0.9 (D-77, lecciones 15 y 17)

Cada prueba nueva se corrió una vez con el defecto puesto y **debía fallar**. En cada corrida la compilación
(`npm run build`) salió con código 0 antes de correr las pruebas (lo hace `docs/evidencia/v09/validar-defecto.mjs`, que
además restaura el archivo y recompila). Salida cruda: `validacion-salida.txt`.

## Parte 1 · rutas punteadas (`pruebas-navegador/v09-parte1.spec.mjs`, 12 pruebas; `scripts/pruebas/trazos-app.test.mjs` y `estimador-app.test.mjs`, 10 pruebas)
| Defecto puesto | Compilación | Antes del arreglo fallaban |
|---|---|---|
| A · trazo continuo (sin `dashArray`) | OK (código 0) | 1 de 12 (p1-a) |
| B · los dos sentidos con los datos de la IDA | OK | 2 de 12 (p1-b, p1-f) |
| C · «21 de 29 paradas con punto» en el mapa | OK | 1 de 12 (p1-c) |
| F · la pastilla dice «Trazo» sin ESTIMADO | OK | 1 de 12 (p1-c) |
| H · la app consulta OSRM en vivo | OK | 1 de 12 (p1-g) |
| I · el detalle desborda a 320 px (`min-width: 600px`) | OK | 2 de 12 (p1-h a 390 y a 320 px) |
| J · el mapa se encuadra en otro lugar | OK | 3 de 12 (p1-i parado, acostado y computadora) |
| N1 · rutas en otro orden que `routes.txt` | (script) | 1 de 5 (`trazos-app.test.mjs`) |
| N2 · la vuelta copia el trazo de la ida | (script) | 1 de 5 |
| N3 · un DATO sin fuente se acepta | (script) | 1 de 5 (`estimador-app.test.mjs`) |
| N4 · la unidad de la R1 deja de ser DATO | (script) | 3 de 5 |

Hallazgo de la propia validación (lección 15): la primera versión del defecto C **no falló** (0 de 12) porque el texto
que se ponía lo borraba la línea siguiente del código; el defecto estaba mal puesto, no la prueba. Se reescribió el
defecto para que sobreviva y entonces falló 1 de 12 (la fila C de arriba es la corrida válida).

## Pruebas viejas que se actualizaron (la maqueta aprobada manda sobre v0.8)
Nueve pruebas de v0.8 revisaban cosas que la maqueta aprobada cambia o que solo pasan en el camino «sin trazo»:
- `b2a`: «detalle por sentido» (ahora paradas oficiales por sentido y duración EJEMPLO, no cifras de Moovit),
  «solo inventario» (ahora «dato por capturar»), «sin restos» (ninguna línea CONTINUA, no ninguna línea).
- `d50` (criterio 6 ×2, criterio 2 de computadora), `d53` (a5, d1–d4), `d60` (e5): las zonas de D-50 se dibujan solo
  cuando el sentido no tiene trazo; esas pruebas usan `conZonas()` (`pruebas-navegador/v09-ayuda.mjs`), que sirve los
  mismos datos reales con todos los sentidos «sin trazo». Así el camino de las zonas sigue vigilado.
- `scripts/pruebas/detalle.test.mjs`: revisa el nuevo lugar del código (`rutas-mapa.ts`) y que toda línea sea punteada.
