# Correcciones de la auditoría de tercera parte (Fable, D-80) · v0.9

Rama `b3/d77-integral`. Reporte del auditor: `docs/evidencia/v09-fable/reporte.md` (no se tocó). Cada corrección lleva una prueba nueva que **falló con el
código de antes** y pasa con el arreglo (lecciones 15 y 17: antes de cada corrida «antes» la compilación salió con código 0; el código de antes es el de
`c588b8c` para el grupo A y el de `5de7bed` para el B y C). «Antes fallaban N de M» cuenta solo las pruebas nuevas de ese hallazgo; las que dicen
«guarda» pasaban antes a propósito (vigilan que lo que no se pidió cambiar no cambie).

Pruebas nuevas: `scripts/pruebas/fable-estimador.test.mjs` (3), `scripts/pruebas/fable-calcula.test.mjs` (1), `pruebas-navegador/v09-fable-a.spec.mjs` (27),
`v09-fable-b.spec.mjs` (23), `v09-fable-c.spec.mjs` (3). Antes del arreglo: node 4 de 4 fallaban; navegador 25 de 27 (a), 21 de 26 (b y c juntas; 18 de 23 en b
y 3 de 3 en c).

| Hallazgo | Causa | Arreglo | Prueba y «antes fallaban» | Confirmación con el guion de Fable |
|---|---|---|---|---|
| **H-01** «≈ 0 min» | `crearProximo` y la ficha del camión mostraban el minuto redondeado sin la regla «menos de 1 min = llegando»; solo el tablero la tenía | una sola función en `estimador.ts` (`esLlegando`, `textoMinutos`) usada por la ficha de parada, Calcula (mismo componente), la ficha del camión («llegando», ya no «menos de 1 min»), el tablero y la cápsula | `fa-01` a las 06:46, 17:33, 05:30, 07:09 y 22:00 + `fa-01b` (camión): **6 de 6**; node «todas las paradas × 1 440 minutos»: **1 de 1** (guarda `fa-03b`) | `09-repros a`: la ficha pasa de «≈ 0 min» a «llegando» en los 5 teléfonos y en Calcula; `12-consistencia`: 06:46 y 17:33 pasan de «DISTINTO» a «igual» (8 de 8 horas iguales) |
| **H-02** horario sin EJEMPLO | el horario del motivo «Fuera del horario…» no llevaba etiqueta | chip EJEMPLO junto al horario en la ficha, la explicación, la cápsula y las filas del tablero | `fa-02`, `fa-03`: **2 de 2** | `01-horas` 22:03 y 00:10: «Fuera del horario de servicio (05:30–22:00) EJEMPLO» |
| **H-03** sin límite de distancia | `masCercanaA` no tenía tope | tope `RADIO_SALIDA_M` (1500 m, el de Calcula); más lejos: «Ninguna parada a menos de 1.5 km», sin nombre, distancia ni minutos; los minutos a pie llevan ESTIMADO también plegada | `fa-04` (CDMX, 0,0, Tequisquiapan) y `fa-04b` (1.4 km sí, 1.6 km no): **4 de 4** | `06-ubicacion`: en las 5 ubicaciones lejanas la cápsula ya no da parada, km ni minutos (el guion lee el botón oculto y muestra «a pie ESTIMADO»: ver «Dudoso») |
| **H-04** se recortan las etiquetas | la cápsula tenía las etiquetas al final y se cortaba por la derecha | `ajustar()`: primero se corta el nombre (con «…»), luego la distancia y al final el icono; las etiquetas, nunca | `fa-05` a 260, 288, 320 px, letra ×1.3 y a las 00:10: **6 de 6** | `05-matriz` a 260×443 (iPhone 13): ya no hay etiquetas fuera de la cápsula |
| **H-05** «acostado» solo por el alto | `max-height: 500px` sin mirar la orientación | acostado = `(max-height: 500px) and (orientation: landscape)` en los 3 `@media` y los 3 `matchMedia` de `main.ts`; el zoom baja con la cápsula también en parado bajito | `fb-01` a 260×443 y 320×460: **2 de 2** (guarda `fb-01b`: 844×390, 740×360 y 667×375 siguen acostados) | `05-matriz` 260×443: desaparece «FUERA DE PANTALLA #ficha-est». Capturas acostadas antes/después (844×390, 932×430, 740×360, 667×375; 7 estados): iguales salvo el pie legal bajo el menú (H-10) y el cuadro de la animación del camioncito (663 px) |
| **H-06** «no te acerca» sin saberlo | las paradas finales sin punto no se contaban | `Opcion.sinPuntoDespues`; esas rutas salen aparte: «Pasa aquí; su final aún no está en el mapa» | `fb-11`, `fb-11b` (R11, R5 y R28): **2 de 2**; node (cuenta exacta en 1 600+ pares): **1 de 1** | `12-consistencia`: «Ver 11 rutas que pasan aquí sin acercarte» deja de listar R11, R5 y R28 y aparece «Pasan aquí; su final aún no está en el mapa» |
| **H-07** camión después del cierre | `estimar` cortaba a las 22:00; `posicionesBuses` no | `estimar` sigue dando «≈ N min» mientras le falte un camión que salió antes del cierre (mismo supuesto); misma edición en la maqueta (`comun/estimador.js`) para que la prueba de equivalencia compare igual con igual | node (parada × minuto hasta 60 min después del cierre, contra `posicionesBuses`): **2 de 2**; `fa-07`: **1 de 1** | `01-horas` 22:03: ya no hay camión con «Fuera del horario» en una parada que le falta |
| **H-08** motivos distintos de madrugada | la cápsula decía «dato por capturar» fijo | la cápsula usa el motivo de la primera fila («Fuera del horario» + EJEMPLO) y «2 min» a pie lleva ESTIMADO | `fa-03` (mismo caso que H-02): **1 de 1** | `01-horas` 00:10: cápsula y tablero dicen «Fuera del horario» |
| **H-09** la ✕ se va | la ficha entera se desplazaba | cabecera fija (con la ✕) y solo el cuerpo con scroll; con la explicación abierta la ficha no pasa bajo la barra ni la cápsula (`--cercana-alto`) | `fb-02` en 390×844, 320×658, 360×780, 260×443, 844×390 y computadora 1024×700: **6 de 6** (con la comprobación de la barra en acostado agregada después, 1 de 1 en 844×390) (guarda `fb-02b`, la del camión) | `05-matriz` 260×443: en parado ya no hay «ENCIMADO #barra ∩ #ficha-est»; acostado (8 px bajo la barra) se corrigió con `max-height` propio y lo vigila `fb-02` en 844×390 |
| **H-10** pie sobre el menú | `z-index` 1250 contra 1200 | **A medias:** enlaces con `target="_blank" rel="noopener"`. El z-index del pie se revirtió (la regla 6 manda); el encimado del pie sobre el menú queda como pregunta para Miguel | `fb-04` en 390, 320 y 1280 px: **1 de 1** | `09-repros c`: z del pie 1250 → 1140; el toque ya no saca de la app |
| **H-12** la ficha tapa al camión | el mapa no se recorría | acostado, al tocar el camión el mapa se recorre para dejarlo a la derecha de la ficha (`asegurarVisible(punto, true)`) | `fb-03` (R1 y R11 en 844×390, 932×430, 740×360): **3 de 6** (en los otros 3 el camión ya quedaba libre) | — (guion de matriz completo no repetido: ver «Dudoso») |
| **H-13** (solo horario) | texto de «faltan datos» en fuera de horario | «A esta hora no hay servicio: el horario de esta ruta es …» + EJEMPLO; sin «no se inventa». El titular «Dato por capturar…» de las 39 rutas **no se tocó** | `fa-02`: **1 de 1** (guarda `fa-02b`: el titular sigue igual) | `01-horas`: la ficha ya no dice «no se inventa» fuera de horario |
| **H-14** (solo tocar «mi ubicación») | `maximumAge: 60000` | `maximumAge: 0` al tocar el círculo o la pastilla; sin seguimiento continuo | `fa-08`: **1 de 1** | — |
| **H-15** teclado | sin foco, sin `aria-modal`, sin trampa | bienvenida `aria-modal="true"`, recibe el foco (ella misma, sin recuadro), Tab/Mayús+Tab y Escape; Escape cierra la ficha; al elegir ruta el foco va al detalle; el menú abierto retiene el foco | `fb-05` a `fb-08`: **4 de 4** | `07-compu`: «foco al cargar: BODY» pasa a la bienvenida y los 8 Tab se quedan dentro |
| **H-16** nombre cortado en el tablero | `white-space: nowrap` también abierto | abierto: hasta 2 renglones y la distancia baja a su propio renglón; plegada se sigue cortando. Se actualizó `p7-n` (pedía «…» también abierto) | `fa-06` a 390, 440, 360 y 320 px: **4 de 4** | captura a 390 px |
| **O-01** «+N rutas más» | color de enlace | color de texto normal | `fa-07b`: **1 de 1** | — |
| **O-05** doble toque | el segundo toque caía en el velo | el velo no cierra el menú en los primeros 120 ms | `fb-09` (0, 30 y 60 ms entre toques): **1 de 1** | — |
| **O-07** «solo 0 paradas…» | texto de los datos | «Ninguna de sus 12 paradas tiene punto aún: no hay con qué trazar…» (sin repetir «Sin trazo», que ya dice la pastilla) | `fb-10`: **1 de 1** | — |
| **O-09** «~» y «de ti» | texto fijo | «≈»; «a N m de ti» solo con tu ubicación, si no «de <lugar>» | `fb-12`: **1 de 1** | `12-consistencia`: «a 120 m de Pedregoso» |

## Lo que no se tocó (lo decide Miguel)
H-11, el titular «Dato por capturar…» de H-13, el seguimiento continuo de H-14, O-02, O-03, O-04, O-06, O-08, O-10, O-11, O-12, filas de 36 px, la leyenda
«Tu ubicación no sale del teléfono», la salida vacía de Calcula y el centrado con permiso concedido. En Calcula, el botón de ubicación propio (círculo
«Usar mi ubicación» dentro del menú) sigue aceptando una lectura de hasta 60 s: H-14 pedía solo el círculo «mi ubicación» del mapa.

## Choques con lo aprobado (pregunta para Miguel, no decidida)
1. **H-10 contra la regla 6.** Se revirtió la parte del z-index: la atribución de OSM sigue visible con el menú abierto (regla 6) y b2a y d53 d2 quedaron como estaban. H-10 queda corregido a medias (solo el enlace abre en otra pestaña). Pregunta para Miguel: el pie se dibuja encima del menú y de sus tarjetas; ¿se acepta, o se reserva una franja libre abajo en el menú?
2. **H-16 contra la maqueta aprobada de D-79** (`cercana.css` corta el nombre también abierto): se siguió el texto de D-79 («va completo en el tablero»),
   como indicó el encargo.

## Dudoso, fuera de alcance o no confirmado
- **H-02** el chip EJEMPLO del horario sale cuando *cualquier* valor de la ruta es EJEMPLO (`Estimado.tipo`), no solo el horario. Hoy las 3 rutas con horario
  lo tienen EJEMPLO, así que es exacto; si un horario pasa a DATO con otros valores aún de EJEMPLO, el chip sobraría (error hacia el lado seguro).
- **H-03** el guion `06-ubicacion` de Fable lee `#cercana-cab` (ahora oculto en «lejos») y muestra «a pie ESTIMADO»: es el botón oculto, no lo que se ve; lo
  que se ve lo mide `fa-04` (texto «Ninguna parada a menos de 1.5 km», sin nombre ni minutos).
- **H-04** la letra ×1.3 es emulación (como la del auditor); falta verla en un teléfono con letra grande del sistema.
- **H-05** a 320×460 y a 260×443 la ficha todavía cubre en parte el círculo «mi ubicación» (11 y 38 px; el zoom a 260×443 con tablero y ficha). No se
  pidió y no hay lugar sin dejar la ficha en ~140 px. La ✕ y todo lo demás de la ficha quedan a la vista y tocables.
- **H-12** en 3 de los 6 casos probados el camión ya quedaba libre antes del arreglo; los otros 3 fallaban. La matriz de 6 teléfonos de Fable (`05-matriz`)
  se repitió solo a 260×443 y las 6 pruebas de `probar-telefonos.sh`; H-09 y H-12 en los 6 teléfonos quedan cubiertos por las pruebas nuevas en Chromium
  (390, 360, 320, 260, 844×390, 932×430, 740×360 y computadora), no por WebKit.
- **H-16** nombres de más de 2 renglones (p. ej. «LIC. JUAN MARÍA WENCESLAO SÁNCHEZ…», 83 letras) se cortan con «…» al segundo renglón. Los nombres de ruta
  del tablero a 320 px siguen cortándose («Loma Alt…»): el hallazgo pedía solo el de la parada.
- **O-05** la ventana de 120 ms es un criterio de trabajo (ESTIMADO): cubre los toques de ≤ 60 ms del hallazgo.
- **O-07** se entendió «sin repetir texto al lector» como «no decir “Sin trazo” dos veces (pastilla y párrafo)»; el reporte no detalla qué texto se repetía.
- Primera pantalla a 390 px contra `main` 603a63c (`primera-pantalla.mjs`): bienvenida cerrada **0** píxeles fuera de la pastilla; bienvenida abierta **0**
  (con la primera versión de H-15, que enfocaba la ✕ de la bienvenida, daba 655: el recuadro de foco; se cambió a enfocar la bienvenida misma).

## Errores y retrabajo de esta tarea
1. La prueba `app.test.mjs` (sin «≈ N min» en el código) falló porque un comentario al final de una línea de `proximo.ts` decía «≈ 0 min»; se reescribió el comentario.
2. `fa-07` y `fb-03` pasaban o fallaban por la prueba y no por el defecto la primera vez (menú tapando la lista; reloj congelado que detiene el desplazamiento de
   Leaflet; la R1 no basta, se agregó la R11). Se corrigieron y se repitió la corrida «antes».
3. La primera versión de H-16 usaba `-webkit-box` y no recortaba; además a 390 px el nombre de 51 letras no cabía en 2 renglones junto a la distancia: se pasó la
   distancia a su propio renglón.
4. H-05 dejó con el tablero abierto a 260×443 el círculo «mi ubicación» 10 px bajo la pantalla (lo midió el guion de matriz); se limitó el margen.
5. Con `p7-b` el nombre de la distancia salía en dos renglones en `innerText`; se dejó `.cn-pie-txt` en línea.

## Segunda ronda (re-auditoría de Fable, `docs/evidencia/v09-fable/re-auditoria.md`)
Mismas reglas: la prueba nueva falló con el código de antes (compilación en código 0) y pasa con el arreglo. Pruebas: `pruebas-navegador/v09-fable-d.spec.mjs` (17),
`v09-fable-c.spec.mjs` (fb-11 reescrita), `v09-fable-a.spec.mjs` (fa-04) y `scripts/pruebas/fable-calcula.test.mjs`.

| Punto | Causa | Arreglo | Prueba y «antes fallaban» |
|---|---|---|---|
| **R-01** frase falsa en 8 de 11 rutas | la condición era «le faltan paradas con punto después de la mía» | `Opcion.finalSinPunto`: «Pasa aquí; su final aún no está en el mapa» solo si la ÚLTIMA parada del sentido no tiene punto; si faltan solo intermedias la ruta se evalúa como antes (el grupo «sin acercarte» se vuelve a llenar) | `fb-11` con la Central de Autobuses (solo R5, R11 y R28 llevan la frase; ≥ 5 en «sin acercarte»): **1 de 1**; node (exactitud de `finalSinPunto` en 1 600+ pares): **1 de 1** |
| **R-02** ESTIMADO bajo el scroll a 260×443 | el «próximo camión» iba dentro del cuerpo desplazable | el número con ESTIMADO/EJEMPLO va fijo (fuera del scroll); el cuerpo muestra una sombra cuando se puede deslizar; parado y bajito la ficha usa el alto que deja la cápsula | `fd-01` en 260×443, 240×520, 320×460 y 6 teléfonos (390×844, 402×874, 440×763, 412×915, 360×780, 320×658), cerrada y con la explicación abierta: **1 de 9** (solo 260×443 fallaba, como dice el hallazgo) |
| **R-03** controles sobre «Ver detalle» | el tablero abierto baja el zoom y «mi ubicación» hasta el aviso | parado y bajito (≤ 500 px de alto, vertical) con el tablero abierto el aviso de la ruta se aparta (`visibility: hidden`) y vuelve al plegar; los teléfonos altos no cambian | `fd-02` en 320×460 y 260×443: **2 de 2** (guarda `fd-02b`: 390×844 igual) |
| **H-12** (parcial) girar con la ficha del camión | solo se recorría el mapa al tocar el camión | al girar (cambio de «acostado») con la ficha del camión abierta se vuelve a recorrer el mapa | `fd-03` (R1 y R11, 6 teléfonos): **2 de 6** fallaban en esta corrida (en otras 4 el camión ya quedaba libre) |
| **O-R2** «1.5 km» | punto decimal | «1,5 km» (coma, como «42,9 km») | `fa-04` ×3: **3 de 3** |
No se tocó O-R1 ni el pie sobre el menú. Dudoso: a 260×443 con el tablero abierto el zoom aún roza 8 px el borde del tablero (no hay lugar para los dos controles sin encimarse).

## Tercera ronda (`docs/evidencia/v09-fable/re-auditoria-2.md`)
Pruebas: `v09-fable-d.spec.mjs` (24). Antes del arreglo (compilación en código 0) fallaban **4 de 18** de las pruebas de R-02 y R-03 corridas contra el código de la segunda ronda.
| Punto | Causa | Arreglo | Prueba y «antes fallaban» |
|---|---|---|---|
| **R-02** sin ubicación | el alto que deja la pastilla solo se aplicaba con la cápsula (`.app.cercana-con`); sin ubicación valía el 236 fijo | la regla de parado y bajito vale con y sin ubicación | `fd-01` SIN ubicación en 260×443, 240×520, 320×460 y 390×844 (más las 9 con ubicación): **1 de 13** (260×443) |
| **R-03** por espacio real | el aviso se apartaba con un umbral de alto (≤ 500) | `acomodarEncimados()` en `main.ts` mide las cajas cada 250 ms: si el aviso de la ruta se encima con el zoom, «mi ubicación» o el tablero, el aviso se aparta; si los controles se encimarían con el tablero abierto, los controles se apartan hasta plegarlo | `fd-02` en 320×460, 260×443, 240×520 y 280×560 (el zoom no roza el tablero y nada visible se encima): **3 de 4** (260×443, 240×520, 280×560) |
Guion de Fable `R2-15-ficha-variantes.mjs` (copiado al scratchpad): 12 de 12 variantes con número, ESTIMADO, EJEMPLO y ✕ «A LA VISTA» (ficha 122..399 sin ubicación a 260×443).
Compromiso declarado: a 260×443 (y 240×520) el aviso de la ruta mide ~160 px y choca con los controles incluso con el tablero plegado; ahí se aparta y se llega al detalle por ☰. Con el tablero abierto a 260×443 el zoom y «mi ubicación» se apartan (no hay lugar para los dos).
