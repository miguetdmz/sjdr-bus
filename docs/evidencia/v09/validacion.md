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

## Parte 2 · ficha de parada (`pruebas-navegador/v09-parte2.spec.mjs`, 12 pruebas; `scripts/pruebas/estimador.test.mjs`, 5 pruebas)
| Defecto puesto | Compilación | Antes del arreglo fallaban |
|---|---|---|
| P2-A · el próximo se trunca en vez de redondear (`floor`) | OK (código 0) | 3 de 12 (p2-a, p2-b, p2-f) |
| P2-B · el rango «Puede variar de 0 a N min» sale a la vista | OK | 2 de 12 (p2-c, p2-i a 320 px) |
| P2-C · sin dato sale «≈ 0 min» | OK | 2 de 12 (p2-d, p2-e) |
| P2-D · se ve el código de parada (P-xxxx) | OK | 2 de 12 (p2-a, p2-i a 320 px) |
| P2-E · la vuelta usa la duración de la ida | OK | 1 de 12 (p2-b) |
| N5 · el rango se redondea hacia arriba | (script) | 2 de 5 (`estimador.test.mjs`) |
| N6 · a las 22:00 en punto ya no hay servicio | (script) | 1 de 5 |
| N7 · las posiciones usan una unidad de más | (script) | 1 de 5 |

Dos defectos mal puestos que la validación destapó (lección 15), ya corregidos:
- P2-C, primera versión: no compilaba (código 2): **la corrida no contó**; se reescribió para que compile y entonces falló 2 de 12.
- P2-E, primera versión: pasaba 0 de 12 con el defecto puesto porque la parada elegida (la 3) daba el mismo minuto con 18
  que con 20 min de duración (12.8 y 13.0 redondean a 13). La prueba p2-b ahora elige una parada donde los 18 min de la
  vuelta se noten contra los 20 de la ida y exige que exista; con el defecto falla 1 de 12.

Oráculo de los números: calculados a mano con la fórmula de HANDOFF §5.2 (en el encabezado de la prueba), no con el
código de la app; además `estimador.test.mjs` compara la app contra la maqueta aprobada en 6 552 combinaciones.
