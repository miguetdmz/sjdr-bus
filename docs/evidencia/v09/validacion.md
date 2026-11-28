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

## Parte 3 · autobús (`pruebas-navegador/v09-parte3.spec.mjs`, 18 pruebas)
Todas con la compilación en código 0 antes de correr las pruebas. Cada defecto hizo fallar **1 de 18**:
| Defecto puesto | Prueba que lo atrapó |
|---|---|
| P3-A · el camión del mapa sin la palabra ESTIMADO | p3-a |
| P3-B · la ficha del camión dice EN VIVO en vez de ESTIMADO | p3-b |
| P3-C · el latido salta al reiniciar (el último cuadro no es el primero) | p3-d (diferencia de píxeles primer vs último cuadro) |
| P3-D · el latido con resorte (`cubic-bezier` que se pasa) | p3-d |
| P3-F · el camión ignora «reducir movimiento» | p3-f |
| P3-G · la ficha del camión es más alta que la de parada | p3-c |
| P3-H · los minutos de la próxima parada con el cálculo equivocado | p3-b |
| P3-I · la vuelta usa el sentido de la ida | p3-l |
| P3-K · tocar el camión consulta la red | p3-m |
| P3-L · el detalle calla cuando falta el dato | p3-i |
| P3-M · el camión que terminó no se desvanece | p3-h |
| P3-N · el camión que termina salta al inicio del trazo | p3-h |

Lección 5 medida: con la animación pausada, el primer cuadro del latido y el último (2399.9 ms de 2400) dan **0 bytes de
diferencia** en la captura de la celda del camión; a mitad del ciclo (1200 ms) sí difieren (la prueba no está vacía).
Con «reducir movimiento»: latido, camión llegando y desvanecer sin animación, y el camión del mapa quieto.
Oráculo de los números: calculados a mano (encabezado de la prueba): a las 11:55 el camión de la R1 ida va al 68.75 %
(parada 20 pasada, 21 siguiente, «≈ 1 min»); a las 11:58, al 84 % (parada 24).

Límite dicho: con la explicación abierta la ficha crece hasta ~85 % del alto (como la maqueta) y en 320 × 658 cubre el
zoom y «mi ubicación» mientras se lee; cerrada no tapa nada (p3-n lo revisa solo cerrada).

## Parte 4 · lista de paradas (`pruebas-navegador/v09-parte4.spec.mjs`, 10 pruebas)
Todas con la compilación en código 0 antes de correr las pruebas:
| Defecto puesto | Antes del arreglo fallaban |
|---|---|
| P4-A · se ve el código de parada en cada fila | 2 de 10 (p4-a, p4-e) |
| P4-B · vuelve el encabezado «Paradas en orden · N» | 1 de 10 (p4-a) |
| P4-C · tocar una fila no abre la ficha | 2 de 10 (p4-d, p4-f) |
| P4-D · la vuelta lista las paradas de la ida | 2 de 10 (p4-a, p4-e) |
| P4-E · los nombres del medio sin achicar (13 px) | 1 de 10 (p4-c) |
| P4-F · el estado «aproximado» se dibuja como «ubicado» | 1 de 10 (p4-b) |
| P4-G · los nombres largos no se parten (se salen) | 4 de 10 (p4-g en 390, 320, 844 × 280 y 1280) |
| P4-H · tocar una fila consulta la red | 1 de 10 (p4-f) |

## Prueba vieja que se ajustó con una excepción anotada
`scripts/pruebas/selector.test.mjs` («áreas táctiles de al menos 44 px») exigía 44 px a todo `min-height`. Las filas de la
lista de paradas de la maqueta aprobada miden **36 px** (D-77, ajuste 2.3: «para ver más paradas con menos scroll»). La
prueba ahora exige que la única excepción sea `.parada-fila` con exactamente 36 px (su inicio y fin siguen en 44 px) y
sigue exigiendo 44 px a todo lo demás. Validada: otra fila a 30 px falla (N8) y la lista a 30 px falla (N9).
**Pregunta para Miguel** (lección 14): ¿se acepta la excepción, o las filas suben a 44 px (menos paradas por pantalla)?

## Resumen del lote 1 (partes 1 a 4)
- `npm run verificar`: **código 0**, «PUERTA DE CALIDAD: TODO PASÓ»: reglas en orden; licencias en orden (5 directas, sin
  dependencias nuevas); pruebas de código 236 (235 pasan, 0 fallan, 1 omitida); compilación y empaque en orden; navegador
  (Chromium, 390 px) **163 de 163**; gitleaks sin hallazgos (historial y archivos).
- Antes del lote el navegador tenía 111 pruebas; las 52 nuevas son: parte 1, 12; parte 2, 12; parte 3, 18; parte 4, 10.
- Primera pantalla en teléfono a 390 × 844 contra v0.8 (main, 603a63c) construida aparte: **0 píxeles de diferencia**
  (PNG idénticos byte a byte, sha256 `6a53d98b…` con la bienvenida cerrada y `e8c17869…` con la bienvenida abierta), medido
  después de cada parte con `primera-pantalla.mjs`.
- Lección 16 (se agregaron dos archivos al arranque: `trazos.json` y `estimador.json`, pedidos después de `rutas.json`):
  d61 y d62 (las que vigilan la red) corridas con `--repeat-each=5`: 70 de 70.
- Extra, fuera de la puerta: las 52 pruebas nuevas en WebKit con el perfil iPhone 13 de Playwright
  (`playwright.webkit.config.mjs`): **52 de 52**. Es emulación (motor y tamaño, no el teléfono físico, D-78).

## Parte 0 · consistencia del lote 1 (`pruebas-navegador/v09-parte0.spec.mjs`, 2 pruebas)
Hallazgo: las dos diferencias que se veían (falta «¿Qué lo mueve?» y falta el camión con la ficha abierta) **ya no existían en
la app compilada**: la captura `parte-2-parada-390x844.jpg` es de la parte 2 (antes de que la parte 3 agregara el enlace y
el camión); la parte 3 los trajo. Con la misma hora fija (11:55) la app y la maqueta se ven igual en ese renglón
(`parte-0-parada-*` contra `maqueta-parte0-parada-*`). No había defecto que corregir; se agregaron las pruebas para que no
vuelva a pasar. Cada defecto se puso a propósito con la compilación en código 0:
| Defecto puesto | Compilación | Antes del arreglo fallaban |
|---|---|---|
| P0-A · la ficha de parada sin «¿Qué lo mueve?» | OK (código 0) | 1 de 2 (p0-a) |
| P0-B · abrir una parada quita el camión del mapa | OK (código 0) | 1 de 2 (p0-b) |

## Parte 5 · «Calcula tu ruta» (`pruebas-navegador/v09-parte5.spec.mjs`, 19 pruebas; `scripts/pruebas/calcula-app.test.mjs`, 4 pruebas)
Todas con la compilación en código 0 antes de correr (`validar-defecto.mjs`; ahora también corre pruebas de node). Salida cruda en
`validacion-salida.txt`.
| Defecto puesto | Compilación | Antes del arreglo fallaban |
|---|---|---|
| P5-A · la salida arranca con una ubicación de EJEMPLO (Pedregoso) | OK (código 0) | 2 de 19 (p5-d, p5-i) |
| P5-B · el siguiente camión usa los datos de la IDA en una ruta de VUELTA | OK | 1 de 19 (p5-h) |
| P5-C · el siguiente camión es un texto propio, no el componente de la ficha de parada | OK | 4 de 19 (p5-b, p5-e, p5-f, p5-h) |
| P5-D · Calcula consulta Nominatim en vivo al calcular | OK | 1 de 19 (p5-c) |
| P5-E · sin el ajuste de ≤ 340 px (pasos juntos) | OK | 2 de 19 (p5-m a 320 y 340 px) |
| P5-F · «Ver en el mapa» manda siempre la IDA | OK | 1 de 19 (p5-h) |
| P5-G · la caminata sale sin la palabra ESTIMADO | OK | 1 de 19 (p5-a) |
| P5-H · la lista de lugares enseña 10 en vez de 5 | OK | 1 de 19 (p5-l) |
| N8 · se acepta bajarse a más de 1 km del destino | OK | 2 de 4 (`calcula-app.test.mjs`) |
| N9 · se puede bajar antes de subir | OK | 2 de 4 (`calcula-app.test.mjs`) |

Hallazgo de la propia validación (lección 15): la primera versión de p5-j (el siguiente camión a la vista a 320 px) **no
fallaba con el defecto P5-E (0 de 15)**: con el desplazamiento automático de la hoja el borde queda a la vista aun sin el ajuste
de 340 px, y el flujo corto (el ejemplo) no llegaba al límite. Se reescribió con el flujo de la prueba de usuario de D-78
(Pedregoso → «centro» → R1 a las 10:15) y se agregó p5-m, que mide el ajuste mismo (separación de 2 px a ≤ 340 px y de 5 px
más ancho); con el defecto puesto falla 2 de 19. p5-j se queda como vigilancia del resultado (pasa a 390, 360, 320 × 658 y 320 × 640).
Medida (no es defecto): a 320 px el bloque «≈ N min» queda a la vista (616 contra 622 px de borde de la hoja) pero los dos
enlaces de abajo («¿Cómo se calcula?», «Ver en el mapa») quedan ~82 px abajo y se llegan con el scroll de la hoja; es igual en la
maqueta aprobada (misma medida con su propio flujo).

Oráculo: `calcula-app.test.mjs` compara la lógica de la app con la de la maqueta en más de 1 500 parejas de lugares (todas las
zonas contra 40 salidas) y revisa la regla (sentido y orden propios, se baja después de subir, ≤ 1 km, sin directa no hay
transbordo). Los números de las pruebas del navegador salen de la fórmula de HANDOFF §5.2 y de la maqueta.

### Pruebas viejas que se actualizaron o se retiraron (la maqueta aprobada manda; D-72 A llama defecto al flujo de D-56 fase 2)
- **Retiradas:** `d56f2.spec.mjs` (12 pruebas ×2 anchos + 1 de computadora) y `d57.spec.mjs` (5 pruebas): revisaban el flujo que
  reemplaza la parte 5 («Buscar mi parada», «Salgo de otro lugar» con su línea de parada, «Resultados», parada del destino, repetidos
  con distancia al Centro, leyendas viejas). Lo que sigue valiendo de ellas está en `v09-parte5.spec.mjs`: lugares guardados con
  tipo y fuente (p5-c), «Ver 5 más · quedan N» (p5-l), salida elegida de la lista (p5-e, p5-h), tu ubicación con y sin permiso (p5-i),
  sin red (p5-c), 320 px (p5-j, p5-m).
  **Lo que NO tiene reemplazo (se declara):** el orden «repetidos con su distancia» y la parada más cercana al destino de D-56 fase 2
  ya no existen en la maqueta aprobada de Calcula.
- **Actualizadas:** `d53.spec.mjs` (d1–d4: sin la leyenda vieja `#leyendas-destino`; e1–e6 reescritas para el campo `#calc-destino`
  y el botón de ubicación de Calcula; el aviso de «ubicarte» de D-57 ya no existe), `d55.spec.mjs` (b2 y b3: el campo listo es
  `#calc-destino`), `d58.spec.mjs` (k1–k3: píldoras de lugares, de «Tu parada» y círculo de ubicación de Calcula).
- `scripts/pruebas/tarjetas.test.mjs` (regla 9): los dos únicos campos de texto ahora los arma `calcula.ts` y el HTML no trae ninguno.

## Parte 6 · cabecera de computadora, icono, «Así funciona» y búsqueda angosta (`pruebas-navegador/v09-parte6.spec.mjs`, 10 pruebas)
Todas con la compilación en código 0 antes de correr. Cada defecto hizo fallar la(s) prueba(s) indicada(s):
| Defecto puesto | Compilación | Antes del arreglo fallaban |
|---|---|---|
| P6-A · la barra de computadora sigue verde | OK (código 0) | 1 de 10 (p6-a) |
| P6-B · la búsqueda vuelve a 208 px | OK | 1 de 10 (p6-a) |
| P6-C · el botón de paradas encendido deja de ser mostaza | OK | 1 de 10 (p6-a) |
| P6-D · el menú flotante mide 380 px | OK | 1 de 10 (p6-b) |
| P6-E · el encuadre no deja espacio para el menú flotante | OK | 1 de 10 (p6-c) |
| P6-F · los tres pasos de «Así funciona» con el mismo tono | OK | 1 de 10 (p6-d) |
| P6-G · sin la letra más chica en teléfonos angostos | OK | 3 de 10 (p6-e a 320, 360 y 374 px) |
| P6-H · la letra chica también a 390 px (cambiaría la primera pantalla de D-53) | OK | 2 de 10 (p6-e a 375 y 390 px) |
| P6-I · el menú del teléfono sin el icono nuevo | OK | 1 de 10 (p6-f) |
| P6-J · el icono de la cápsula apunta a un archivo que no existe | OK | 1 de 10 (p6-a) |

El icono de la maqueta es solo `comun/icono-sjdr-bus.svg` (la carpeta `icono/` solo trae la hoja de comparación en PNG, no versiones
para instalar): se copió a `web/public/iconos/icono-sjdr-bus.svg` para la cápsula y el menú. **No se tocaron** `icono.svg`,
`icono-maskable.svg`, los PNG ni `manifest.webmanifest` (la maqueta no trae esas versiones; un icono maskable propio sería diseñar
algo no aprobado, lección 14). Queda como pregunta.

La maqueta aprobada manda sobre v0.8 en computadora (el menú ahora flota sobre el mapa y no lo recorre; el mapa llega hasta arriba;
la cabecera ya no es una barra verde): se actualizaron `b2a` («menú integrado»), `d50` (criterio 2), `d53` (a4 de computadora),
`d58` (k1: el logo es el icono nuevo), `d59` (c1: cabecera) y `d62` (c1–c3: el zoom a 16 px del borde de arriba).

## Parte 7 · D-79 «Tu parada más cercana» (`pruebas-navegador/v09-parte7.spec.mjs`, 18 pruebas)
Todas con la compilación en código 0 antes de correr. Cada defecto hizo fallar lo indicado (de 18):
| Defecto puesto | Compilación | Antes del arreglo fallaban |
|---|---|---|
| P7-A · la app lee la posición al abrir aunque el permiso no esté concedido | OK (código 0) | 1 (p7-a) |
| P7-B · la cápsula rotula el tiempo como «EN VIVO» en vez de ESTIMADO | OK | 1 (p7-e) |
| P7-C · menos de 1 minuto sale «≈ 0 min» en vez de «llegando» | OK | 1 (p7-h) |
| P7-D · las filas se ordenan de la más lejana a la más próxima | OK | 4 (p7-e, p7-h, p7-i, p7-o) |
| P7-E · tocar una fila abre siempre la IDA | OK | 1 (p7-o) |
| P7-F · curva con resorte en el CSS del tablero | OK | 1 (p7-j) |
| P7-G · curva con resorte en la animación de las filas (JS) | OK | 1 (p7-j) |
| P7-H · el último cuadro de la entrada de una fila no es el reposo | OK | 1 (p7-j) |
| P7-I · el zoom y «mi ubicación» no bajan con la cápsula | OK | 1 (p7-k) |
| P7-J · la pastilla no hace nada | OK | 2 (p7-b, p7-d) |
| P7-K · en computadora la cápsula sigue visible con el menú abierto | OK | 1 (p7-m) |
| P7-L · acostado, la tarjeta no se aparta con la ficha de una parada abierta | OK | 1 (p7-l) |
| P7-M · el encuadre de la ruta ignora el tablero (teléfono parado) | OK | 1 (p7-p, con la ruta ALTA R8) |
| P7-N · el código de parada (P-xxxx) sale a la vista en la cápsula | OK | 2 (p7-b, p7-e) |
| P7-O · las filas usan los datos de la IDA aunque sea la vuelta | OK | 1 (p7-o) |

Hallazgos de la propia validación (lección 15):
- La primera versión de p7-p (ruta elegida y tablero abierto) usaba la R1 y **pasaba con el defecto P7-M puesto (0 de 18)**: la R1 es
  ancha y baja y queda bajo el tablero aunque el encuadre lo ignore. Se reescribió con la R8 (la ruta más alta contra ancha, 3.28) y entonces falla.
- p7-p con la R8 falló la primera vez **con el código bueno**: no era del app sino de la prueba. Con la hora congelada (`fijarHora` con
  `corre: false`) el desplazamiento suave de Leaflet no termina nunca (mide el tiempo con `Date`) y el mapa no se movía al abrir el tablero.
  Las pruebas de re-encuadre (p7-l y p7-p) corren con el reloj andando (`corre: true`).
- p7-o usa otra ubicación (el Centro) porque en la coordenada de la maqueta las dos filas son IDA; con el Centro una es la VUELTA de la R11
  (el oráculo lo calcula con las paradas y la fórmula, no con el código de la app).

Oráculo de los números: la parada más cercana y los ruta-sentidos que pasan (`trazos.json` con el mismo criterio de la maqueta: mismo número de parada o misma
coordenada) y los minutos (HANDOFF §5.2) se calculan dentro de la prueba, no con el código de la app. A las 11:55 en [20.38529, -99.96639]:
«AV. RÍO MOCTEZUMA-GRAL. VÍCTOR HERNÁNDEZ COBARUBIAS», ~150 m, 2 min a pie, R11 ida «≈ 12 min» y R14 ida «≈ 13 min», «+10 rutas más» (la maqueta dice lo mismo).

### Primera pantalla a 390 px contra v0.8 (D-79: v0.8 + la pastilla, nada más)
`docs/evidencia/v09/primera-pantalla.mjs`, v0.8 = `main` en 603a63c construida aparte (`git worktree`, `npm run build`, `vite preview` en el puerto 4319)
contra la app de ahora (puerto 4318), 390 × 844, teselas bloqueadas, sin ubicación. Salida real en `primera-pantalla-salida.txt`:
- bienvenida cerrada: píxeles distintos **fuera de la caja de la pastilla (+ 40 px por su sombra): 0**; dentro: 17 210.
- bienvenida abierta (primera visita): fuera de la pastilla y de los 3 círculos de «Así funciona» (cambian a tres tonos por el ajuste 4.2 aprobado): **0**.
- Con la medida puesta a prueba (lección 15): con un defecto a propósito (la letra chica de la búsqueda también a 390 px) dio **391 píxeles distintos fuera** (la medida no está vacía); se restauró y se volvió a medir en 0.
Nota: la caja usada es la de la pastilla más 40 px de margen porque su sombra (`0 10px 30px`) se extiende hasta ahí; los 10 199 píxeles entre la caja y el margen son solo esa sombra.

## Cierre del lote 2 (partes 0, 5, 6 y 7 y matriz de teléfonos)
- `npm run verificar`: **PUERTA DE CALIDAD: TODO PASÓ** (código 0): reglas en orden; licencias en orden; pruebas de node 240 (239 pasan, 0 fallan,
  1 omitida); compilación; pruebas de navegador a 390 px **188 de 188**; gitleaks.
- WebKit con el perfil «iPhone 13» (`npx playwright test -c docs/evidencia/v09/playwright.webkit.config.mjs`, las pruebas v09 de las partes 0 a 7): **101 de 101**.
- Matriz de 6 teléfonos de la app construida (`bash docs/evidencia/v09/probar-telefonos.sh`, salida en `probar-telefonos-salida.txt`): **6 de 6 sin fallas**,
  20 pasos por teléfono (10 pasos a su ancho y los mismos 10 a 320 px). Con el defecto puesto (`DEFECTO=1`: un código de parada y «EN VIVO» a la vista) el
  guion dio «pasan 0, fallan 20» en el Pixel 7.
- Aviso de WebKit «ResizeObserver loop completed with undelivered notifications»: lo da también v0.8 (el observador del aviso de la ruta, D-58); no es del lote y la matriz lo deja fuera a propósito.
