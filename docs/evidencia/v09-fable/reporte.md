# Auditoría de tercera parte · SJDR Bus v0.9 (D-80)

Auditor: agente Fable (no construyó la app). Rama `b3/d77-integral`, commit `c75ebc7`. App compilada (`npm run build`, código 0) y servida con `npx vite preview --port 4331`. 28 nov 2026, de las 2:17 a las 3:00 am, hora de México. No se arregló nada.

> Nota del orquestador (corregida el 28 nov 2026): el auditor no pudo escribir este archivo (su herramienta lo bloquea a un subagente); lo devolvió como texto y el orquestador lo copió con retoques: cambió la primera persona, ajustó las tablas del inicio y quitó una nota (un intento de borrar capturas que el candado bloqueó; no se borró nada). Los hallazgos no cambian. Las copias duplicadas que menciona al final se movieron a `referencias/` (fuera de git).

Analogía: es el reporte de no conformidades de una auditoría de producto. Cada hallazgo trae la pantalla, la regla que no cumple, cómo repetirlo y cuántas veces salió.

## Resumen

| Gravedad | Cuántos |
|---|---|
| Crítico | 1 |
| Mayor | 5 |
| Menor | 10 |
| Observación | 12 |

Los 6 primeros (H-01 a H-06) tocan las reglas 1 y 2 o dejan a la persona con un dato falso o una ficha que no cierra; los 10 menores son de pulido.

**Lo que sí pasó (sin hallazgo):**
- Red vigilada en todas las corridas: 0 peticiones a Google, OSRM, Nominatim u Overpass, y 0 a cualquier otro servidor. Los mosaicos de OpenStreetMap se bloquearon a propósito.
- En ninguna pantalla apareció un código P-xxxx, «EN VIVO», «tiempo real» ni la marca Qrobús.
- Las 42 rutas × 2 sentidos (84 de 84): ninguna línea continua, el número de paradas del detalle es el que lista, ninguna vuelta copia la ida, y las 39 rutas sin datos no muestran ningún número.
- T62 y T23: sin trazo, sin línea, con etiquetas de inicio y fin, sin camión y sin número.
- Animaciones medidas cuadro por cuadro (tablero, filas, menú, bienvenida, ficha): no se pasan del destino, no retroceden y el último cuadro es el reposo (lección 5).
- Sin parpadeos: en 20 s sin tocar nada, la ficha, el aviso de la ruta y el detalle no se rehacen.
- Girar en cada estado (6 teléfonos): no se pierde ruta, sentido, ficha, tablero ni resultado de Calcula.
- Toques rápidos (11 cambios de sentido, 12 abrir/cerrar menú, 7 toques a la cápsula mientras se reacomoda, parada y camión seguidos): el estado final quedó coherente.
- Sin red después de cargar (Pixel 7, con service worker): rutas, fichas, Calcula y recarga funcionan.
- 24 textos raros en la búsqueda (vacío, emojis, 200 caracteres, HTML, comillas): sin errores, sin desborde, nada se ejecuta.
- Tablero contra la ficha que abre cada fila, en 8 horas: 14 de 16 iguales; las 2 distintas son H-01.
- Consola: sin errores de la app; solo el aviso conocido de WebKit.

## Qué se recorrió (personas × teléfonos)

| Persona | Dónde | Guion |
|---|---|---|
| 1 · Adulto mayor, letra grande | Zoom de página 125 % y 150 % (ventanas de 288, 260 y 240 px, motor real: iPhone 13 WebKit, Galaxy S24 Chromium); letra ×1.3, ×1.5 y ×2 emulada; computadora con zoom 150 % y 200 % (853×533, 640×400) | `05-matriz.mjs` con `VISTA`, `08-letra-grande.mjs` |
| 2 · Estudiante con prisa | Pixel 7, iPhone 13 | `02-prisa-atras-red.mjs`, `09-repros.mjs b` |
| 3 · Niega la ubicación / nunca la da | Galaxy S24, iPhone 13 | `06-ubicacion.mjs`, `00-explorar.mjs`, `03-calcula.mjs` |
| 4 · Android angosto | Galaxy S9+ (320×658) | `05-matriz.mjs`, `09-repros.mjs` |
| 5 · iPhone grande | iPhone 17 Pro Max (440×763) | `05-matriz.mjs` |
| 6 · Computadora | Chromium 1280×800 y 1024×700, y cambiando el tamaño de ventana | `07-compu.mjs` |
| 7 · Teléfono horizontal | Los 6 teléfonos, 15 giros de ida y vuelta cada uno | `05-matriz.mjs` |
| 8 · Ruta sin datos y sin trazo | R2, T62 y T23 en iPhone 13 y Galaxy S9+; las 42 rutas en Pixel 7 | `04-rutas.mjs`, `09-repros.mjs d` |
| 9 · Madrugada y horas límite | iPhone 13 a las 05:29, 05:30, 05:35, 06:46, 07:09, 21:59, 22:00, 22:03, 22:15, 00:10 y a la hora real (2:19 am) | `01-horas.mjs`, `00-explorar.mjs` |
| 10 · Lejos de San Juan | Galaxy S24 en Querétaro, CDMX, Tequisquiapan, Palmillas y 0,0 | `06-ubicacion.mjs` |
| 11 · Se mueve a mitad de uso | Galaxy S24 | `06-ubicacion.mjs` D |
| 12 · Sin red, recargar, «atrás» | Pixel 7, iPhone 13 | `02-…`, `13-atras.mjs` |
| 13 · Solo teclado / lector de pantalla | Chromium 1280×800; nombres accesibles en iPhone 13 y Pixel 7 | `07-compu.mjs`, `11-animacion-a11y.mjs` |
| 14 · Teléfono chico y viejo (320×460 visibles) | WebKit | `05-matriz.mjs` con `VISTA=320x460` |

Matriz D-78 completa (iPhone 13, iPhone 17, iPhone 17 Pro Max con WebKit; Pixel 7, Galaxy S24, Galaxy S9+ con Chromium): 45 estados por teléfono, cada uno revisado contra reglas, desborde y cosas encimadas o fuera de pantalla. Todo desde cero y solo con toques y teclado. 14 guiones, unas 190 capturas.

## Crítico

**H-01 · Sale «≈ 0 min» en la ficha de parada (y la cápsula dice «llegando» a la misma hora)**
- **Persona y teléfono:** cualquiera; repetido en iPhone 13, iPhone 17 Pro Max, Pixel 7, Galaxy S24 y Galaxy S9+.
- **Pasos:** hora de la app 06:46, ubicación de la maqueta (20.38529, -99.96639) → cerrar bienvenida → tocar la cápsula → tocar la fila R11. Sin ubicación: ☰ → R1 → parada 1 de la lista a las 05:30, 07:09 o 22:00.
- **Esperaba:** nunca «≈ 0 min» (encargo de D-80; `proximo.ts` «nunca ≈ 0 min»; prueba P7-C: menos de un minuto es «llegando»). El mismo dato igual en todos lados (lección 3).
- **Pasó:** la ficha dice «≈ 0 min ESTIMADO EJEMPLO» y, en la misma pantalla, la cápsula dice «R11 llegando».
- **Calcula:** su «siguiente camión» usa la misma pieza (`crearProximo`), así que hereda el defecto; lo afirmo por lectura de código, no lo vi ahí en pantalla.
- **Por qué no lo vio el equipo:** sus pruebas usan las 11:55, hora en la que ninguna parada cae en cero.
- **Cuántas veces:** 5 de 5 teléfonos a las 06:46; 3 de 3 horas en iPhone 13; 2 de 8 horas en `12-consistencia.mjs` (06:46 y 17:33). Con el estimador de la app tal cual (`10-cuenta-cero-min.mjs`): 3 807 de 189 041 combinaciones parada × minuto = 2.0 %. Como un 2 % fuera de especificación: no sale en una muestra de una pieza, pero sale a diario.
- **Capturas:** `capturas/H-01-b-ficha-0-min-0646-iphone13.png` (las dos cosas juntas), `capturas/H-01-b-ficha-0-min-0646-galaxys9.png`, `capturas/H-01-a-tablero-llegando-0646.png`.

## Mayor

**H-02 · El horario de EJEMPLO se muestra sin la palabra EJEMPLO**
- **Persona y teléfono:** quien abre la app de noche; iPhone 13.
- **Pasos:** hora 00:10 → ☰ → R1 → tocar una parada. También con ubicación, abrir el tablero.
- **Esperaba:** regla 1 y D-77 («EJEMPLO junto a cada valor de muestra»). El horario 05:30–22:00 de la R1 y 05:00–22:30 de la R11 son EJEMPLO en `estimador.json`.
- **Pasó:** la ficha dice «Fuera del horario de servicio (05:30–22:00)» sin EJEMPLO ni ESTIMADO; las filas del tablero igual. EJEMPLO solo aparece al abrir «¿Cómo se calcula?».
- **Cuántas veces:** siempre fuera de horario (4 de 4 horas: 05:29, 22:03, 22:15, 00:10; y a la hora real, 2:19 am).
- **Capturas:** `capturas/H-02-ficha-fuera-de-horario-sin-EJEMPLO.png`, `capturas/H-02-tablero-fuera-de-horario-sin-EJEMPLO.png`.

**H-03 · «Tu parada más cercana» no tiene límite de distancia**
- **Persona y teléfono:** quien abre la app fuera de San Juan o con el GPS mal; Galaxy S24.
- **Pasos:** dar la ubicación estando en CDMX (19.4326, -99.1332) → cerrar bienvenida → leer la cápsula.
- **Esperaba:** un aviso de que no hay paradas cerca, como hace Calcula con la misma ubicación («ninguna parada con punto a 1500 m o menos»).
- **Pasó:** «LIC. JUAN MARÍA WENCESLAO SÁNCHEZ DE LA BARQUERA Y MORALES-AV. ANA PATRICIA CONCHELLO · 132,4 km · 1654 min · dato por capturar». Con 0,0: «11039,4 km · 137993 min». Tequisquiapan: «11,8 km · 148 min». Esos minutos a pie no llevan ESTIMADO en la cápsula plegada.
- **Cuántas veces:** 5 de 5 ubicaciones lejanas.
- **Captura:** `capturas/H-03-tablero-a-132-km.png`.

**H-04 · Con zoom o letra grande, la cápsula recorta primero ESTIMADO y EJEMPLO**
- **Persona y teléfono:** adulto mayor. iPhone 13 con zoom 150 % (260×443, WebKit); Galaxy S24 con zoom 125 % (288 px); Galaxy S24 con letra ×1.3 emulada.
- **Pasos:** dar la ubicación → mirar la cápsula plegada.
- **Esperaba:** regla 2: todo tiempo calculado dice ESTIMADO; si no cabe, que se corte otra cosa.
- **Pasó:** se lee «R11 ≈ 12 min» y las etiquetas quedan cortadas (38 px fuera a 260 px; 8 px a 288 px; «ESTI» y «EJEM» con letra ×1.3). El nombre de la parada queda en «A…».
- **Cuántas veces:** 3 de 3 anchos menores a 300 px; 4 de 4 corridas con letra agrandada.
- **Límite:** el zoom de página es exacto; la letra ×1.3 es emulación y falta verla en un teléfono físico.
- **Capturas:** `capturas/H-04-capsula-zoom-150-260px.jpg`, `capturas/H-04-capsula-letra-x1.3-emulada.jpg`.

**H-05 · Teléfono parado con 500 px o menos de alto visible: la app lo trata como acostado y la ficha se sale**
- **Persona y teléfono:** adulto mayor con zoom 150 % en iPhone 13 (260×443); teléfono chico tipo iPhone SE de 1.ª generación (320×460 visibles, ESTIMADO del alto de Safari).
- **Pasos:** elegir una ruta → tocar una parada.
- **Esperaba:** nada se sale de la pantalla y todo se puede tocar.
- **Pasó:** el modo «acostado» se decide solo por el alto (`max-height: 500px`), así que la ficha toma su ancho fijo de 320 px. A 260 px la ✕ queda fuera de la pantalla y la ficha no se puede cerrar. A 320×460 se sale 12 px y tapa el zoom y «mi ubicación».
- **Cuántas veces:** 2 de 2 tamaños.
- **Capturas:** `capturas/H-05-ficha-fuera-de-pantalla-260x443.jpg`, `capturas/H-05-ficha-320x460.jpg`.

**H-06 · Calcula dice que R5, R11 y R28 «no te acercan» a la Central de Autobuses**
- **Persona y teléfono:** cualquiera; iPhone 13 a las 11:55 y 06:46.
- **Pasos:** ubicación de la maqueta → «¿A dónde quieres ir?» → «central» → «Central de Autobuses» → «Tu parada» → «Ver 11 rutas que pasan aquí sin acercarte a tu destino».
- **Esperaba:** el mismo dato en todos lados; el tablero de esa parada dice «R11 Loma Alta – Central de Autobuses → Central de Autobuses».
- **Pasó:** Calcula ofrece solo la R38 y lista «R11 … IDA · hacia Hidalgo · Pasa aquí, pero no te acerca a tu destino». Igual R5 y R28, las tres «hacia Hidalgo», la misma parada final que la R38.
- **Causa (leyendo `trazos.json`):** las últimas paradas de la R11 ida (32, 34 y 35 «HIDALGO») están SIN PUNTO; la última con punto queda a 783 m de la terminal. La app no sabe dónde baja, pero afirma que no acerca.
- **Cuántas veces:** 2 de 2.
- **Captura:** `capturas/H-06-calcula-R11-no-acerca-a-la-Central.png`.

## Menor

**H-07 · Después del cierre hay un camión en el mapa y las paradas dicen «Fuera del horario»**
- **Dónde:** iPhone 13, 22:03 y 22:15, R1 ida. Pasos: ☰ → R1 → parada 10 de la lista.
- **Esperaba:** que el camión y el número de la parada cuadren (`estimador.ts`, lección 3).
- **Pasó:** el detalle dice «1 autobús ESTIMADO en este sentido a las 22:03», el camión va por la parada 5, y la ficha de la parada 10 dice «Fuera del horario de servicio». La ficha del camión sí da «≈ 1 min».
- **Cuántas veces:** 2 de 2 horas después del cierre; dura lo que el recorrido (20 min en la R1, 45 a 50 en la R11).
- **Captura:** `capturas/H-07-camion-con-fuera-de-horario-2203.png`.

**H-08 · De madrugada la cápsula plegada da otro motivo que el tablero**
- **Dónde:** iPhone 13, 00:10, con ubicación.
- **Pasó:** plegada: «… 150 m · 2 min · dato por capturar». Abierta: «Fuera del horario de servicio». «2 min» a pie queda sin ESTIMADO en la cápsula plegada.
- **Cuántas veces:** 1 de 1.
- **Captura:** `capturas/H-08-capsula-dato-por-capturar-0010.png`.

**H-09 · Al abrir las explicaciones, la ✕ de la ficha se va de la vista**
- **Dónde:** los 6 teléfonos y computadora a 1024×700. Pasos: tocar una parada → «¿Cómo se calcula?» → «¿Qué lo mueve?».
- **Pasó:** la ficha crece y se desplaza sola; la ✕ queda de 36 a 101 px fuera de la vista. La ficha se mete 25 a 34 px bajo la cápsula y, acostado, 8 px bajo la barra. El equipo ya declaró que tapa el zoom; lo de la ✕ no estaba dicho.
- **Cuántas veces:** 6 de 6 teléfonos; 1 de 2 tamaños de computadora.
- **Capturas:** `capturas/H-09-ficha-sin-cerrar-a-la-vista.jpg`, `capturas/H-09-ficha-sin-cerrar-computadora-1024.png`.

**H-10 · El pie legal queda encima del menú y sus enlaces sacan de la app**
- **Dónde:** iPhone 13 y Galaxy S9+. Pasos: ☰ → tocar «Leaflet» en el renglón de abajo.
- **Pasó:** el pie (z 1250) se dibuja sobre el menú (z 1200) y se encima con las tarjetas y con el resultado de Calcula. Un toque en «Leaflet» abre leafletjs.com en la misma pestaña. El sitio externo se simuló; no se salió a internet.
- **Cuántas veces:** 2 de 2.
- **Captura:** `capturas/H-10-pie-encima-del-menu.png`.

**H-11 · Recargar o tocar «atrás» borra lo elegido**
- **Dónde:** Pixel 7 e iPhone 13.
- **Pasos:** elegir R1, Vuelta, parada 5 → recargar. O llegar desde un enlace, elegir R1, abrir una parada → «atrás».
- **Pasó:** al recargar se pierden ruta, sentido, ficha y destino de Calcula; quedan «Tus rutas recientes» y la ubicación. «Atrás» no cierra la ficha ni el menú: saca de la app, y al volver todo empieza de cero.
- **Cuántas veces:** 2 de 2 en cada caso.
- **Capturas:** `capturas/H-11-despues-de-recargar.png`, `capturas/H-atras-pixel7.png`.

**H-12 · Acostado, la ficha del camión tapa al camión que se tocó**
- **Dónde:** los 6 teléfonos en horizontal. Pasos: R11 → tocar un camión → girar.
- **Pasó:** la ficha queda encima del camión elegido y de su etiqueta; el mapa no se recorre. Con dos camiones no se sabe de cuál habla.
- **Cuántas veces:** 6 de 6.
- **Captura:** `capturas/H-12-ficha-tapa-al-camion-acostado.jpg`.

**H-13 · Mensajes que una persona de San Juan no entendería**
- Fuera de horario la ficha agrega «No hay número hasta tener el dato: no se inventa» y la explicación dice «Faltan datos para calcular: Fuera del horario de servicio». No falta ningún dato: no hay servicio a esa hora.
- En 39 de 42 rutas el titular de la ficha es «Dato por capturar: unidades, vueltas al día, horario de servicio, duración de IDA, duración de REGRESO»: lista interna, no mensaje para el pasajero.
- **Capturas:** `capturas/H-13-faltan-datos-fuera-de-horario.png`, `capturas/H-13-dato-por-capturar-titular.png`.

**H-14 · «Tu parada más cercana» no sigue a la persona cuando se mueve**
- **Dónde:** Galaxy S24. Pasos: dar la ubicación, abrir el tablero, moverse 1,5 km (posición emulada), esperar 17 s, tocar «mi ubicación».
- **Pasó:** el tablero sigue con la parada anterior, también tras tocar «mi ubicación»: la app lee la posición una vez y acepta una lectura de hasta 60 s. Es coherente con «no se pregunta sola» (D-79), pero quien camina ve una parada que ya no es la más cercana.
- **Cuántas veces:** 1 de 1.
- **Captura:** `capturas/H-14-ubicacion-no-se-actualiza.png`.

**H-15 · Solo teclado y lector de pantalla**
- **Dónde:** Chromium 1280×800.
- **Pasó:** con la bienvenida abierta el foco empieza en el mapa y la barra; la bienvenida es la parada 10 a 12 del tabulador (sin `aria-modal`, no recibe el foco). Al elegir ruta con Enter el foco se pierde. Escape cierra el menú pero no la ficha. El menú abierto no retiene el foco.
- **Sí funciona:** todo es alcanzable con tabulador (21 de 21 paradas y el camión), el foco se ve y los botones tienen nombre.
- **Captura:** `capturas/H-15-teclado.png`.

**H-16 · En el tablero abierto el nombre de la parada sigue cortado**
- **Dónde:** los 6 teléfonos, incluido el iPhone 17 Pro Max (440 px).
- **Esperaba:** D-79 aprobada: «se corta en la cápsula plegada y va completo en el tablero».
- **Pasó:** dice «AV. RÍO MOCTEZUMA-GRAL. VÍ…». A 320 px también se cortan las rutas: «Loma Alt…», «→ Central …». La maqueta aprobada hace lo mismo (`cercana.css`); la app sigue a la maqueta y no al texto de la decisión. Miguel decide cuál manda.
- **Cuántas veces:** 6 de 6.
- **Capturas:** `capturas/H-16-tablero-440-parada-cortada.jpg`, `capturas/H-16-tablero-320-nombres-cortados.jpg`.

## Observaciones

- **O-01** · «+10 rutas más» parece enlace y no hace nada.
- **O-02** · El paso 2 de la bienvenida describe el Calcula de antes (igual que la maqueta).
- **O-03** · «Vuelta» y «REGRESO» en la misma pantalla de Calcula (duda ya abierta en D-77).
- **O-04** · Búsqueda: solo espacios o doble espacio responden «No está entre los lugares guardados»; el mensaje no dice qué sí se puede buscar.
- **O-05** · Doble toque a 60 ms o menos en «¿A dónde quieres ir?» de la bienvenida deja el menú cerrado (9 de 9); a 150 y 300 ms no pasa (0 de 18).
- **O-06** · Acostado, el campo de destino abre el teclado; «Gira para escribir» (D-72 D) sigue en PROPUESTA.
- **O-07** · Intermunicipales: «Sin trazo: solo 0 paradas con punto de 12» y texto repetido para el lector de pantalla.
- **O-08** · R4: la tarjeta dice «Col. Industrial Nuevo San Juan» y el sentido «Nuevo Parque Industrial».
- **O-09** · Calcula dice «a 70 m de ti» aunque se salga de un lugar elegido; usa «~» donde el resto usa «≈».
- **O-10** · Aviso de WebKit «ResizeObserver loop…» en 5 de 18 corridas (ya declarado, viene de v0.8).
- **O-11** · `user-scalable=no` (D-59) quita el pellizco a quien ve poco.
- **O-12** · Con letra ×1.5 emulada el aviso de la ruta se tapa con el pie y la insignia se encima con el nombre en las tarjetas. Capturas: `capturas/O-12-letra-x1.5-chip-de-ruta.jpg`, `capturas/O-12-letra-x1.5-tarjetas.jpg`.

## Límites (lo que no se pudo probar)
- **Es emulación:** motor y tamaño reales, no el teléfono físico. No se vieron teclados en pantalla, barras del navegador que se esconden, la muesca ni la letra de cada marca.
- **Letra grande del sistema:** Playwright no trae ese ajuste. El zoom de página es exacto; la letra ×1.3 a ×2 es emulación.
- **Recargar sin red en iPhone:** WebKit de Playwright dio error interno; solo quedó confirmado en Chromium (Pixel 7).
- **Primera pantalla a 390 px contra v0.8:** no se volvió a medir píxel por píxel; se toma la medición del equipo; a la vista coincide.
- **Lector de pantalla real** (VoiceOver, TalkBack): se revisaron nombres, roles y orden del foco, no la lectura en voz.
- **Mosaicos del mapa:** bloqueados a propósito; no se revisó la ruta sobre las calles.
- **Tamaños de toque:** la pastilla mide 40 px con zona de toque de 44 (correcto); las filas de la lista miden 36 px (excepción ya anotada); los enlaces del pie miden 11 px de alto.

## Cómo repetir
```
npm run build && npx vite preview --port 4331 --strictPort      # en otra terminal
node docs/evidencia/v09-fable/09-repros.mjs a                   # H-01 en 5 teléfonos
node docs/evidencia/v09-fable/10-cuenta-cero-min.mjs            # H-01: 2.0 %
HORAS="22:03,00:10" node docs/evidencia/v09-fable/01-horas.mjs  # H-02, H-07, H-08
node docs/evidencia/v09-fable/06-ubicacion.mjs                  # H-03, H-14
VISTA=260x443 DISPOSITIVO="iPhone 13" node docs/evidencia/v09-fable/05-matriz.mjs   # H-04, H-05
node docs/evidencia/v09-fable/12-consistencia.mjs               # H-06 y tablero contra ficha
DISPOSITIVO="Galaxy S9+" node docs/evidencia/v09-fable/05-matriz.mjs               # H-09, H-12, H-16
node docs/evidencia/v09-fable/09-repros.mjs c                   # H-10
node docs/evidencia/v09-fable/13-atras.mjs                      # H-11
node docs/evidencia/v09-fable/07-compu.mjs                      # H-15
```

## Notas sobre la carpeta
- Guiones: `lib.mjs`, `00-explorar`, `01-horas`, `02-prisa-atras-red`, `03-calcula`, `04-rutas`, `05-matriz`, `06-ubicacion`, `07-compu`, `08-letra-grande`, `09-repros`, `10-cuenta-cero-min`, `11-animacion-a11y`, `12-consistencia`, `13-atras`.
- Salidas crudas en `salidas/`; capturas en `capturas/` (las de cada hallazgo empiezan con `H-`; `matriz/` y `letra/` traen el recorrido completo).
- En `02-prisa-atras-red.mjs` el paso «atrás» falla por un error del guion; lo cubre `13-atras.mjs`.
- Las salidas crudas de `01-horas`, `03-calcula`, `06-ubicacion` y `07-compu` solo se imprimieron en pantalla; hay que volver a correr esos guiones para tenerlas en archivo.
- En `capturas/` quedan copias duplicadas con nombres viejos (`H-madrugada-*`, `H-lejos-*`, `H-camion-*`, `H-pie-*`, `H-calcula-*`); este reporte cita las numeradas `H-01` a `H-16`.
