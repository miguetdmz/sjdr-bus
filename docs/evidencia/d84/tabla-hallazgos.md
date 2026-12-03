# D-84 · Tabla única de hallazgos (M-1 a M-10 + Fable), revisada contra captura

Armada el 2 dic 2026, 11:43 pm (hora de México), por Claude (Opus, orquestador). Fuente: recorrido de Fable del 2 dic, de
11:16 pm a 11:38 pm, sobre https://sjdrbus-sjr.vercel.app (`recorrido-fable.md`), y las 3 capturas de Miguel
(`referencias/recorrido-miguel-2026-12-02/`, fuera de git). Cada renglón se revisó viendo su captura; lo que no se ve se
descartó (abajo). **Miguel elige qué entra; nada se maqueta ni se construye sin su sí (D-54).**

**Gravedad** (la de Fable, con un ajuste mío que Miguel puede revertir): **ALTA** = el usuario se queda con una idea equivocada
de qué camión tomar o dónde bajarse; **MEDIA** = termina la tarea, pero con esfuerzo; **BAJA** = detalle. Fable no puso nada en
ALTA porque las dos tareas se terminaron; subí a ALTA lo que muestra una ruta o una parada que no es la que el usuario eligió.

**Límite:** la corrida fue después de las 10 pm (R1 «Fuera del horario de servicio»), así que nada con camión estimado en
movimiento quedó probado.

| # | Gravedad | Hallazgo (se juntan los que son lo mismo) | Dónde | Captura |
|---|---|---|---|---|
| 1 | ALTA | **M-9 + F-1 + F-6.** En Calcula, al elegir la R2 recomendada no se dibuja la R2: el mapa sigue con lo que había antes (Miguel: sin trazo; Fable: la R1 de Rutas, 29 paradas, aunque la R2 tiene 40). Tampoco se mueve el mapa a la bajada. | PC (en iPhone igual) | `28-pc-calcula-galerias-R2-elegida.jpg`, `20-pc-calcula-R1-elegida.jpg`; Miguel 2 |
| 2 | ALTA | **F-3.** Calcula dice que tu parada es «Av. Lomas del Pedregoso-Pedregoso», pero «Ver en el mapa» abre la ficha «2 · Calle Cuarzo-Pedregoso». Dos nombres para la misma parada. | Ambos | `28-pc-calcula-galerias-R2-elegida.jpg` contra `30-pc-calcula-R2-ver-en-el-mapa.jpg` |
| 3 | ALTA | **M-8 + F-7 + F-8.** La consulta no se borra del todo: la ✕ borra el texto, pero la ruta sigue dibujada; y en Rutas, ya con la R1, siguen «Bájate» y «Destino» de la consulta de Galerías. En Rutas no hay botón para quitar la ruta. | Ambos | `24-pc-calcula-consulta-borrada.jpg`, `35-iphone-R1-ida-con-ubicacion-de-ejemplo.jpg` |
| 4 | MEDIA | **F-2 + F-4.** «Ver en el mapa» (al fondo de la tarjeta de la R2) te saca de Calcula a Rutas: desaparecen las indicaciones, y la bajada queda fuera de la vista (hay que alejar 2 veces). | Ambos | `30-pc-calcula-R2-ver-en-el-mapa.jpg`, `32-pc-calcula-R2-mapa-alejado-2.jpg`, `33-iphone-despues-de-ver-en-mapa-panel.jpg` |
| 5 | MEDIA | **M-5 + M-10 + F-5.** Etiquetas del mapa: «Tu parada» sin el nombre de la parada y tapando su número («Tu pa5a», «Tu p4da»); «Bájate» y «Destino» tapados por círculos («Báj●e», «Báj29»). | Ambos | `35-pc-R1-ida-con-ubicacion-de-ejemplo.jpg`, `18-pc-calcula-pedregoso-centro.jpg`, `32-pc-calcula-R2-mapa-alejado-2.jpg`, `22-iphone-calcula-R1-mapa.jpg`; Miguel 3 |
| 6 | MEDIA | **M-1 (+ F-10).** Las paradas son puntos (alejado) o números (acercado), sin icono de camión. En iPhone la ruta queda chica y con puntos blancos. | Ambos | `06-pc-R24-ida-alejado.jpg`, `07-pc-R24-ida-acercado.jpg`, `05-iphone-R24-ida-mapa.jpg` |
| 7 | MEDIA | **M-2 (+ F-22).** Al bajar en el panel se pierde «Cambiar ruta»; en iPhone, con la ficha de una parada abierta, también desaparece la barra «R24 · Ver detalle». | Ambos | `11-pc-R24-vuelta-panel-al-fondo.jpg`, `13-iphone-R24-buscar-cambiar-ruta.jpg`, `08-iphone-R24-tocar-parada-en-mapa.jpg` |
| 8 | MEDIA | **M-7 + F-15.** En Calcula hay que bajar para ver opciones e indicaciones; las rutas de la parada están escondidas hasta tocar «Tu parada» («Toca la parada para ver qué rutas pasan»), aunque la indicación 2 ya las nombra. | Ambos | `28-pc-calcula-galerias-R2-elegida.jpg`, `18-iphone-calcula-pedregoso-centro.jpg` |
| 9 | MEDIA | **M-6.** En Calcula las rutas salen como renglones largos con insignia chica; en Rutas, como tarjetas de color en grupos de 3. Dos formas de reconocer la misma ruta. | Ambos | `19-pc-calcula-rutas-de-la-parada.jpg` contra `02-pc-lista-de-rutas.jpg` |
| 10 | MEDIA | **F-12.** El titular de la ficha de parada y de la tarjeta de la R2 es «Dato por capturar: unidades, vueltas al día…», en letra grande (es H-13 de D-80). | Ambos | `08-pc-R24-tocar-parada-en-mapa.jpg`, `08-iphone-R24-tocar-parada-en-mapa.jpg`; Miguel 2 |
| 11 | MEDIA | **F-13.** «¿Qué lo mueve?» explica «el camión del mapa», pero la R24 no tiene camión en el mapa. | Ambos | `12-pc-R24-que-lo-mueve.jpg`, `12-iphone-R24-que-lo-mueve.jpg` |
| 12 | MEDIA | **F-9.** En iPhone, al elegir ruta, el panel tapa todo el mapa y nada avisa que la ruta ya está dibujada atrás. | iPhone | `04-iphone-R24-recien-elegida.jpg` |
| 13 | MEDIA | **M-3.** La lista de todas las paradas sale abierta de entrada. | Ambos | `04-pc-R24-recien-elegida.jpg`, `04-iphone-R24-recien-elegida.jpg` |
| 14 | MEDIA | **M-4.** «Datos en proceso de validación · paradas oficiales por sentido…» queda suelto al fondo, fuera de «¿Qué lo mueve?». | Ambos | `11-pc-R24-vuelta-panel-al-fondo.jpg`, `13-iphone-R24-buscar-cambiar-ruta.jpg` |
| 15 | MEDIA | **F-14 + F-11.** Los números del mapa tienen huecos (vuelta R24: 1, 3, 5, 8, 9, 10, 13…) y en la ida no se ve el «1» de inicio; la explicación (paradas sin punto) está al fondo de la lista. | Ambos | `10-pc-R24-vuelta-panel.jpg`, `04-pc-R24-recien-elegida.jpg` |
| 16 | BAJA | **F-20.** «Duración: dato por capturar» + etiqueta «POR CAPTURAR»: lo mismo dos veces (igual en Horario). | Ambos | `04-iphone-R24-recien-elegida.jpg` |
| 17 | BAJA | **F-18.** Dos botones redondos sin texto junto a «Sales de». | Ambos | `17-iphone-calcula-inicio.jpg` |
| 18 | BAJA | **F-19.** Texto de ejemplo de la caja cortado («…Hospital (»). | iPhone | `17-iphone-calcula-inicio.jpg` |
| 19 | BAJA | **F-21.** En la ficha el sentido es solo una flecha («←»). | Ambos | `12-iphone-R24-que-lo-mueve.jpg` |
| 20 | BAJA | **F-23.** El «+» acerca al centro del mapa, no a la ruta: con 4 toques quedan 3 paradas a la vista. | PC | `07-pc-R24-ida-acercado.jpg` |
| 21 | BAJA | **F-17.** La vuelta de la R24 tiene una parada llamada «SIN REFERENCIA». Es dato, no pantalla: se revisa contra la fuente oficial de paradas. | PC | `10-pc-R24-vuelta-panel.jpg` |

## Descartado al revisar contra la captura
- **F-16** («el botón del camión, con ruta puesta, esconde las paradas; la ayuda dice que es para ver las paradas»): en
  `37-*-boton-camion.jpg` sí se ve la ruta sin paradas, pero la ayuda que cita Fable no aparece en ninguna captura. Sin prueba
  completa, sale de la tabla; si Miguel quiere, se vuelve a probar.
- **F-8, la mitad «Sales de Pedregoso se queda»:** el origen es aparte del destino; que se quede no es defecto. La otra mitad (la
  ruta sigue dibujada) está en el renglón 3.
- **F-10 y F-6** no salen como renglón propio: son lo mismo que M-1 (renglón 6) y M-9 (renglón 1).

## Lo que funcionó (Miguel y Fable coinciden)
Indicaciones a pie hasta la parada, qué ruta tomar y en qué parada bajarse; la etiqueta ESTIMADO; «UBICACIÓN DE EJEMPLO» y
«Activa tu ubicación» cuando no hay permiso.
