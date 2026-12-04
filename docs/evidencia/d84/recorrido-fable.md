# D-84 · Prueba de usuario de SJDR Bus (recorrido de Fable)

- **Fecha y hora de la corrida:** miércoles 2 de diciembre de 2026, de 11:16 pm a 11:38 pm, hora de México (`TZ=America/Mexico_City date` al empezar: 23:16:34; al terminar la última corrida completa: 23:38:32).
- **Sitio:** https://sjdrbus-sjr.vercel.app (el publicado).
- **Dispositivos:** iPhone 13 (WebKit, 390 px, con toques) y computadora (Chromium, 1280 × 800, con clics). Playwright 1.63.
- **Quién prueba:** un vecino que nunca ha usado la app. Sin leer código; solo lo que se ve y se toca.
- **Ubicación:** no se concedió permiso. La app lo dice bien: «Activa tu ubicación» en el mapa y «UBICACIÓN DE EJEMPLO» en Calcula.
- **Efecto de la hora:** la corrida fue después de las 10:00 pm. La R1 muestra «Fuera del horario de servicio (05:30–22:00) · EJEMPLO» (`20-iphone-calcula-R1-elegida.jpg`), así que no vi ningún camión estimado moviéndose ni un «próximo camión». La R24 y la R2 no dependen de la hora: dicen «dato por capturar» a cualquier hora. **Lo que haya que ver con camión en movimiento no quedó probado en esta corrida.**
- **Guion:** `docs/evidencia/d84/recorrido.mjs` y `docs/evidencia/d84/pasos.mjs` (21 pasos, los mismos en los dos dispositivos). Se corre con `node docs/evidencia/d84/recorrido.mjs iphone` o `pc`.
- **Capturas:** 73 (37 de iPhone y 36 de computadora; la 16 solo existe en iPhone porque en computadora el mapa ya estaba a la vista).

Notas de método (no son hallazgos de la app):
- Para «bajar» o «subir» en el panel usé el desplazamiento automático hasta el elemento, que equivale a deslizar el dedo o girar la rueda.
- El botón «Vuelta» lo toqué en el punto donde se ve en la captura, porque la herramienta no podía tocar su texto (a un usuario con dedo o ratón le funciona normal).

---

## 1. Recorrido paso a paso

### (a) Rutas

| Paso | Qué intenté | Qué pasó y qué entendí | iPhone | Computadora |
|---|---|---|---|---|
| 1 | Abrir la app | Mapa completo, ayuda «Así funciona» con 3 pasos y dos botones. Se entiende. | `01-iphone-abrir-app.jpg` | `01-pc-abrir-app.jpg` |
| 2 | Tocar «Elegir ruta» | Sale la lista de tarjetas de colores. Clara. En computadora la R24 alcanza a verse en el último renglón; en iPhone hay que bajar. | `02-iphone-lista-de-rutas.jpg` | `02-pc-lista-de-rutas.jpg` |
| 3 | Bajar a la R24 y tocarla | Se abre «Tu ruta · R24 Praderas del Sol – Centro» con Ida/Vuelta y la lista de 34 paradas ya abierta. En iPhone **el panel tapa todo el mapa**: no supe que la ruta ya estaba dibujada atrás. | `03-iphone-lista-en-R24.jpg`, `04-iphone-R24-recien-elegida.jpg` | `03-pc-lista-en-R24.jpg`, `04-pc-R24-recien-elegida.jpg` |
| 4 | Ver el mapa de la ida | iPhone: tuve que cerrar el menú con la ✕. La ruta queda chica, solo puntos blancos y un «34» rojo; no se ve dónde empieza. Computadora: se ve con números. | `05-iphone-R24-ida-mapa.jpg` | `05-pc-R24-ida-mapa.jpg` |
| 5 | Alejar el mapa (2 veces) | Solo puntos amontonados. No se distingue qué es parada. | `06-iphone-R24-ida-alejado.jpg` | `06-pc-R24-ida-alejado.jpg` |
| 6 | Acercar el mapa (4 veces) | Solo círculos con número. El acercamiento va al centro del mapa, no a la ruta: en computadora quedaron 3 paradas a la vista. | `07-iphone-R24-ida-acercado.jpg` | `07-pc-R24-ida-acercado.jpg` |
| 7 | Tocar una parada numerada | Sale una ficha con el nombre de la parada y «18/34». Lo grande de la ficha es «Dato por capturar: unidades, vueltas al día, horario de servicio, duración de IDA, duración de REGRESO». No entendí qué me quería decir. | `08-iphone-R24-tocar-parada-en-mapa.jpg` | `08-pc-R24-tocar-parada-en-mapa.jpg` |
| 8 | Ver la vuelta | iPhone: con la ficha abierta ya no estaba «Ver detalle»; entré por ☰. Toqué «Vuelta»: 21 paradas (la ida tiene 34), bien separadas por sentido. En la lista de la vuelta hay una parada llamada «SIN REFERENCIA». | `09-iphone-R24-detalle-antes-de-vuelta.jpg`, `10-iphone-R24-vuelta-panel.jpg` | `09-pc-R24-detalle-antes-de-vuelta.jpg`, `10-pc-R24-vuelta-panel.jpg` |
| 9 | Bajar al final de la lista y tocar «¿Qué lo mueve?» | Al fondo ya no se ve «Cambiar ruta». Ahí está la leyenda de los puntos y el texto largo de validación. «¿Qué lo mueve?» habla de «el camión del mapa», pero en el mapa no hay camión. En iPhone, además, cierra el panel. | `11-iphone-R24-vuelta-panel-al-fondo.jpg`, `12-iphone-R24-que-lo-mueve.jpg` | `11-pc-R24-vuelta-panel-al-fondo.jpg`, `12-pc-R24-que-lo-mueve.jpg` |
| 10 | Cambiar a la R1 desde donde estaba | iPhone: al reabrir el menú, el panel sigue al fondo; no hay «Cambiar ruta» a la vista. Tuve que subir todo. Ya con el botón, cambiar a R1 fue fácil. | `13-iphone-R24-buscar-cambiar-ruta.jpg`, `14-iphone-cambiar-ruta-tarjetas.jpg`, `15-iphone-R1-recien-elegida.jpg`, `16-iphone-R1-ida-mapa.jpg` | `13-pc-R24-buscar-cambiar-ruta.jpg`, `14-pc-cambiar-ruta-tarjetas.jpg`, `15-pc-R1-recien-elegida.jpg` |

### (b) Calcula tu ruta

| Paso | Qué intenté | Qué pasó y qué entendí | iPhone | Computadora |
|---|---|---|---|---|
| 11 | Ir a «Calcula tu ruta» | Pestaña clara. Dos botones redondos sin texto junto a «Sales de». En computadora **la R1 sigue dibujada en el mapa**. | `17-iphone-calcula-inicio.jpg` | `17-pc-calcula-inicio.jpg` |
| 12 | Elegir «Pedregoso → Centro» | Sale «Tu parada: Pedregoso-Cirón a 120 m» e indicaciones. Las rutas no se ven: hay que tocar la parada. En el mapa la etiqueta dice «Tu parada» y tapa el número 4. | `18-iphone-calcula-pedregoso-centro.jpg` | `18-pc-calcula-pedregoso-centro.jpg` |
| 13 | Tocar «Tu parada» | Se abre la lista de rutas (R4, R1, R31, R5) con «Te deja a 120 m de tu destino». Son píldoras, distintas a las tarjetas de Rutas. Las indicaciones se van hacia abajo. | `19-iphone-calcula-rutas-de-la-parada.jpg` | `19-pc-calcula-rutas-de-la-parada.jpg` |
| 14 | Elegir la R1 | Indicaciones completas: camina 120 m, toma la R1, bájate en «Calle Francisco Javier Mina-Emiliano Carranza» (23 paradas), camina 120 m. Muy claro en texto. En computadora **el mapa no se mueve**: la bajada y el destino quedan fuera de la vista. En iPhone sí encuadra, pero «Bájate» y «Destino» salen tapadas. | `20-iphone-calcula-R1-elegida.jpg`, `21-iphone-calcula-R1-indicaciones.jpg`, `22-iphone-calcula-R1-mapa.jpg` | `20-pc-calcula-R1-elegida.jpg`, `21-pc-calcula-R1-indicaciones.jpg`, `22-pc-calcula-R1-mapa.jpg` |
| 15 | Borrar la consulta | Sí hay una ✕ dentro de la caja del destino. Borra el texto y las indicaciones. En el mapa **la R1 sigue dibujada** y «Sales de Pedregoso» se queda. | `23-iphone-calcula-antes-de-borrar.jpg`, `24-iphone-calcula-consulta-borrada.jpg` | `23-pc-calcula-antes-de-borrar.jpg`, `24-pc-calcula-consulta-borrada.jpg` |
| 16 | Escribir «Galerías» | Dos sugerencias: «Galerías San Juan del Río · Plaza comercial» y «Centro comercial "Galerías San Juan del Río" · Tienda». No supe cuál es la buena; elegí la primera. | `25-iphone-calcula-escribir-galerias.jpg` | `25-pc-calcula-escribir-galerias.jpg` |
| 17 | Elegir Galerías y abrir «Tu parada» | Parada «Av. Lomas del Pedregoso-Pedregoso a 260 m». R2 recomendada («Te deja a 820 m»), y debajo otras con «Pasa aquí; su final aún no está en el mapa». | `26-iphone-calcula-galerias-resultado.jpg`, `27-iphone-calcula-galerias-rutas.jpg` | `26-pc-calcula-galerias-resultado.jpg`, `27-pc-calcula-galerias-rutas.jpg` |
| 18 | Elegir la R2 | Indicaciones: bájate en «Av. Ayuntamiento-Av. Júarez Poniente · 30 paradas», camina 820 m. En computadora **el mapa sigue mostrando la R1** (con sus números), no la R2. | `28-iphone-calcula-galerias-R2-elegida.jpg` | `28-pc-calcula-galerias-R2-elegida.jpg` |
| 19 | Buscar en el mapa el recorrido y la bajada | Encontré «Ver en el mapa» al fondo de la tarjeta de la R2 (en computadora sale cortado). Al tocarlo: me **saca de Calcula a la pestaña Rutas**, dibuja la R2 y abre la ficha de «2 · Calle Cuarzo-Pedregoso», que no es el nombre de mi parada. En computadora tuve que alejar 2 veces para hallar «Bájate» y «Destino», y salen tapadas («Báj●e»). | `29-iphone-calcula-R2-antes-de-ver-en-mapa.jpg`, `30-iphone-calcula-R2-ver-en-el-mapa.jpg`, `31-iphone-calcula-R2-mapa-alejado-1.jpg`, `32-iphone-calcula-R2-mapa-alejado-2.jpg` | `29-pc-calcula-R2-antes-de-ver-en-mapa.jpg`, `30-pc-calcula-R2-ver-en-el-mapa.jpg`, `31-pc-calcula-R2-mapa-alejado-1.jpg`, `32-pc-calcula-R2-mapa-alejado-2.jpg` |
| 20 | Volver a Rutas y elegir la R1 | Ya aparece «Tus rutas recientes» con botón «Borrar». Con la R1 puesta, en el mapa siguen «Bájate» y «Destino» de la consulta de Galerías. En computadora «Tu parada» tapa el 5. | `33-iphone-despues-de-ver-en-mapa-panel.jpg`, `34-iphone-tarjetas-con-rutas-recientes.jpg`, `35-iphone-R1-ida-con-ubicacion-de-ejemplo.jpg`, `36-iphone-R1-ida-acercado.jpg` | `33-pc-despues-de-ver-en-mapa-panel.jpg`, `34-pc-tarjetas-con-rutas-recientes.jpg`, `35-pc-R1-ida-con-ubicacion-de-ejemplo.jpg`, `36-pc-R1-ida-acercado.jpg` |
| 21 | Tocar el camión de arriba | Con una ruta puesta, las paradas numeradas desaparecen. La ayuda decía que era «para ver las paradas». | `37-iphone-boton-camion.jpg` | `37-pc-boton-camion.jpg` |

---

## 2. Comprobación de M-1 a M-10

| Id | Lo que reportó Miguel | ¿Lo veo igual? | Captura que lo muestra | Nota |
|---|---|---|---|---|
| M-1 | Alejado solo puntos, acercado solo números; falta el icono de camión | **SÍ** (iPhone y computadora) | `06-pc-R24-ida-alejado.jpg`, `07-pc-R24-ida-acercado.jpg`, `05-iphone-R24-ida-mapa.jpg`, `07-iphone-R24-ida-acercado.jpg` | En iPhone es peor: al cerrar el menú la ruta sale ya en «solo puntos». |
| M-2 | Al bajar en el panel se pierde «Cambiar ruta» | **SÍ** (iPhone y computadora) | `11-pc-R24-vuelta-panel-al-fondo.jpg`, `11-iphone-R24-vuelta-panel-al-fondo.jpg`, `13-iphone-R24-buscar-cambiar-ruta.jpg` | En iPhone, al cerrar y reabrir el menú, el panel se queda al fondo. |
| M-3 | La lista de paradas sale abierta de entrada | **SÍ** (iPhone y computadora) | `04-pc-R24-recien-elegida.jpg`, `04-iphone-R24-recien-elegida.jpg` | 34 renglones en la ida de la R24. |
| M-4 | El texto de validación debería ir dentro de «¿Qué lo mueve?» | **SÍ** (iPhone y computadora) | `11-pc-R24-vuelta-panel-al-fondo.jpg`, `11-iphone-R24-vuelta-panel-al-fondo.jpg` | En iPhone ocupa media pantalla. |
| M-5 | En el mapa dice «Tu parada» y no el nombre | **SÍ** (iPhone y computadora) | `18-pc-calcula-pedregoso-centro.jpg`, `22-iphone-calcula-R1-mapa.jpg` | Lo mismo con «Bájate» y «Destino»: tampoco llevan nombre. |
| M-6 | Las rutas de la parada salen distinto que en Rutas | **SÍ** (iPhone y computadora) | `19-pc-calcula-rutas-de-la-parada.jpg` contra `02-pc-lista-de-rutas.jpg`; `19-iphone-calcula-rutas-de-la-parada.jpg` contra `02-iphone-lista-de-rutas.jpg` | Píldora horizontal en Calcula, tarjeta de color en grupos de 3 en Rutas. |
| M-7 | Computadora: opciones e indicaciones no caben juntas | **SÍ** en computadora; en iPhone también hay que bajar | `19-pc-calcula-rutas-de-la-parada.jpg`, `28-pc-calcula-galerias-R2-elegida.jpg`, `19-iphone-calcula-rutas-de-la-parada.jpg` | Con la lista abierta, «Indicaciones» queda fuera de la vista. |
| M-8 | Falta un botón para borrar la consulta | **PARCIAL** | `23-pc-calcula-antes-de-borrar.jpg`, `24-pc-calcula-consulta-borrada.jpg`, `15-pc-R1-recien-elegida.jpg` | En Calcula sí hay una ✕ dentro de la caja y borra el texto, pero la ruta sigue dibujada en el mapa. En Rutas no hay botón para quitar la ruta; solo «Cambiar ruta». |
| M-9 | Galerías + R2: no se dibuja la R2 ni dónde bajarse | **PARCIAL** | `28-pc-calcula-galerias-R2-elegida.jpg`, `30-pc-calcula-R2-ver-en-el-mapa.jpg`, `32-pc-calcula-R2-mapa-alejado-2.jpg`, `30-iphone-calcula-R2-ver-en-el-mapa.jpg` | Al elegir la R2 no se dibuja (igual que Miguel; en mi caso se quedó la R1 de antes). Sí se dibuja, con «Bájate», si tocas «Ver en el mapa», que está al fondo de la tarjeta. La etiqueta no trae el nombre y sale tapada. |
| M-10 | R1 ida: «Tu parada» tapa el número 5 («Tu pa5a») | **SÍ** en computadora; **PARCIAL** en iPhone | `35-pc-R1-ida-con-ubicacion-de-ejemplo.jpg`, `18-pc-calcula-pedregoso-centro.jpg`, `35-iphone-R1-ida-con-ubicacion-de-ejemplo.jpg` | En computadora también tapa el 4 en Calcula. En iPhone a ese acercamiento no hay números; la etiqueta tapa los puntos. |

---

## 3. Hallazgos nuevos

Gravedad: ALTA = impide terminar la tarea · MEDIA = se termina con esfuerzo o con una idea equivocada · BAJA = detalle.

| Id | Qué se ve | Por qué confunde | Gravedad | Dispositivo | Captura |
|---|---|---|---|---|---|
| F-1 | En Calcula, al elegir la R2, el mapa sigue mostrando el trazo y los números de la R1 (la última ruta vista en Rutas). | El panel dice R2 y el mapa enseña otra ruta. El usuario cree que ese es el recorrido de la R2. | MEDIA (la más seria) | Computadora | `28-pc-calcula-galerias-R2-elegida.jpg` (también `27-pc-calcula-galerias-rutas.jpg`) |
| F-2 | «Ver en el mapa» saca al usuario de «Calcula tu ruta» y lo deja en la pestaña «Rutas»; las indicaciones desaparecen. | Pidió ver su viaje en el mapa y perdió su viaje. Para releer dónde bajarse hay que volver a Calcula. | MEDIA | iPhone y computadora | `30-pc-calcula-R2-ver-en-el-mapa.jpg`, `33-iphone-despues-de-ver-en-mapa-panel.jpg` |
| F-3 | Tras «Ver en el mapa» se abre la ficha de «2 · Calle Cuarzo-Pedregoso», pero Calcula llamó a mi parada «Av. Lomas del Pedregoso-Pedregoso». | Dos nombres para lo que el mapa marca como «Tu parada». No sé si es la misma. | MEDIA | iPhone y computadora | `30-iphone-calcula-R2-ver-en-el-mapa.jpg` contra `28-iphone-calcula-galerias-R2-elegida.jpg` |
| F-4 | Tras «Ver en el mapa», en computadora el mapa no encuadra la bajada; hay que alejar 2 veces para encontrarla. | La pregunta era «¿dónde me bajo?» y no está a la vista. | MEDIA | Computadora | `30-pc-calcula-R2-ver-en-el-mapa.jpg`, `32-pc-calcula-R2-mapa-alejado-2.jpg` |
| F-5 | Las etiquetas «Bájate» y «Destino» salen tapadas por los círculos de parada («Báj●e», «Báj29», «Dest●no») y la ficha de parada tapa parte del recorrido. | Lo más importante del viaje es lo que peor se lee. | MEDIA | iPhone y computadora | `22-iphone-calcula-R1-mapa.jpg`, `30-iphone-calcula-R2-ver-en-el-mapa.jpg`, `32-pc-calcula-R2-mapa-alejado-2.jpg` |
| F-6 | En Calcula con la R1 elegida, el mapa de computadora no se mueve: la bajada y el destino quedan fuera de la vista. | El texto dice dónde bajarse y el mapa no lo acompaña. | MEDIA | Computadora | `20-pc-calcula-R1-elegida.jpg` |
| F-7 | En Rutas, con la R1 puesta, siguen en el mapa «Bájate» y «Destino» de la consulta de Galerías. | Parecen ser de la R1 y no lo son. | MEDIA | iPhone | `35-iphone-R1-ida-con-ubicacion-de-ejemplo.jpg` |
| F-8 | Después de borrar el destino, la ruta sigue dibujada y «Sales de Pedregoso» se queda. | Creí que había limpiado todo y el mapa dice otra cosa. | MEDIA | Computadora | `24-pc-calcula-consulta-borrada.jpg` |
| F-9 | Al elegir una ruta en iPhone, el panel tapa todo el mapa. Nada avisa que la ruta ya está dibujada atrás; hay que cerrar con la ✕. | La app promete un mapa y lo primero que veo es una lista. Cerrar «el menú» parece salir, no «ver el mapa». | MEDIA | iPhone | `04-iphone-R24-recien-elegida.jpg` |
| F-10 | Ya en el mapa, la ruta ocupa una franja chica de la pantalla, solo con puntos blancos. | No se lee nada sin acercar a mano. | MEDIA | iPhone | `05-iphone-R24-ida-mapa.jpg` |
| F-11 | En la ida de la R24 no se ve dónde empieza: no aparece el «1» (sí aparece el «34» en rojo). | El final se distingue y el inicio no. En la R1 sí se ve el «1». | MEDIA | iPhone y computadora | `04-pc-R24-recien-elegida.jpg`, `05-iphone-R24-ida-mapa.jpg` |
| F-12 | La ficha de una parada tiene como texto principal «Dato por capturar: unidades, vueltas al día, horario de servicio, duración de IDA, duración de REGRESO». | Es lenguaje interno. El usuario quiere saber cuándo pasa el camión; bastaría «Aún no tenemos el horario de esta ruta». | MEDIA | iPhone y computadora | `08-iphone-R24-tocar-parada-en-mapa.jpg`, `08-pc-R24-tocar-parada-en-mapa.jpg` |
| F-13 | «¿Qué lo mueve?» explica «El camión del mapa se mueve con…», pero en la R24 no hay camión en el mapa. | Explica algo que no existe en esa pantalla. | MEDIA | iPhone y computadora | `12-pc-R24-que-lo-mueve.jpg`, `12-iphone-R24-que-lo-mueve.jpg` |
| F-14 | Los números del mapa tienen huecos (en la vuelta de la R24: 1, 3, 5, 8, 9, 10, 13…) y la explicación está hasta el fondo de la lista. | Parece que faltan paradas o que el mapa está mal. | MEDIA | Computadora | `10-pc-R24-vuelta-panel.jpg` (la explicación, en `11-pc-R24-vuelta-panel-al-fondo.jpg`) |
| F-15 | En Calcula las rutas están escondidas hasta tocar «Tu parada». La indicación 2 las nombra («Ahí puedes tomar: R4 · R1 · R31 · R5»), pero se eligen en otro lado. | Lo natural es tocar la ruta donde la leo. | MEDIA | iPhone y computadora | `18-iphone-calcula-pedregoso-centro.jpg`, `18-pc-calcula-pedregoso-centro.jpg` |
| F-16 | El camión de arriba, con una ruta puesta, esconde las paradas numeradas. La ayuda dice «Toca el camión de arriba para ver las paradas». | Hace lo contrario de lo que dice la ayuda. | BAJA | iPhone y computadora | `37-iphone-boton-camion.jpg` contra `36-iphone-R1-ida-acercado.jpg`; `37-pc-boton-camion.jpg` |
| F-17 | La vuelta de la R24 tiene una parada llamada «SIN REFERENCIA». | Parece un error de la app. | BAJA | Computadora | `10-pc-R24-vuelta-panel.jpg` |
| F-18 | Junto a «Sales de» hay dos botones redondos solo con icono. | No se sabe qué hacen sin tocarlos. | BAJA | iPhone y computadora | `17-iphone-calcula-inicio.jpg` |
| F-19 | El texto de ejemplo de la caja sale cortado: «Escribe el lugar (Centro, Hospital (». | Detalle de acabado. | BAJA | iPhone | `17-iphone-calcula-inicio.jpg` |
| F-20 | «Duración: dato por capturar» lleva al lado la etiqueta «POR CAPTURAR» (lo mismo dos veces), y lo mismo con «Horario». | Ruido; en iPhone son 4 renglones para decir «no hay dato». | BAJA | iPhone y computadora | `04-iphone-R24-recien-elegida.jpg` |
| F-21 | En la ficha, el sentido es solo una flecha («←» para la vuelta). | No se entiende que significa «vuelta». | BAJA | iPhone y computadora | `12-iphone-R24-que-lo-mueve.jpg` |
| F-22 | Con la ficha de parada abierta desaparece la barra «R24 · Ver detalle». | Para volver al detalle hay que cerrar la ficha o ir por ☰. | BAJA | iPhone | `08-iphone-R24-tocar-parada-en-mapa.jpg` contra `07-iphone-R24-ida-acercado.jpg` |
| F-23 | Acercar con «+» va al centro del mapa, no a la ruta ni a mi parada. | Con 4 toques la ruta casi sale de la pantalla. | BAJA | Computadora | `07-pc-R24-ida-acercado.jpg` |

No encontré ningún hallazgo ALTA: las dos tareas se pudieron terminar en los dos dispositivos, con esfuerzo.

### Ideas (opinión, sin captura que lo pruebe)
- En la lista de la ida de la R24 hay nombres repetidos (paradas 9 y 10 «Av. Gandhi-Calle Dalai Lama»; 13 y 16 «Río Caribe-Avenida Universidad»). Lo leí en el texto de la pantalla, no quedó en una captura. Convendría distinguirlas («lado norte», «frente a…»).
- Al escribir «Galerías» salen dos resultados casi iguales (plaza y tienda). Un usuario no sabe cuál elegir; con uno basta.
- «Te deja a 820 m de tu destino» son unos 10 minutos a pie. Valdría decirlo desde la lista («≈ 10 min caminando») para decidir sin abrir la ruta.
- «Un resultado ya calculado, para verlo» suena raro. «Prueba con un ejemplo» se entiende a la primera.
- Las paradas de la lista están en MAYÚSCULAS y las de Calcula en minúsculas. Un solo estilo ayudaría a reconocerlas.
- No probé nada con camión en movimiento por la hora (fuera de servicio).

---

## 4. Mejoras propuestas

Ordenadas por lo que más ayuda a un usuario nuevo. Cada una dice de qué hallazgo sale.

### Rutas
1. **«Cambiar ruta» fijo arriba del panel**, junto con la píldora de la ruta y el Ida/Vuelta; solo se desplaza lo de abajo. En iPhone, al reabrir el menú, el panel empieza arriba. (M-2)
2. **Lista de paradas plegada**: un renglón «34 paradas · ver lista» que se abre al tocar. Así el detalle cabe en una pantalla. (M-3, F-20)
3. **Icono de camión en cada parada, con el número chico dentro**, igual en Rutas y en Calcula; alejado, el mismo icono más chico en vez de puntos. (M-1, F-10)
4. **Inicio y fin siempre visibles**: «1 · Inicio» y «34 · Fin» encima de cualquier otro marcador. (F-11)
5. **En iPhone, al elegir ruta, mostrar el mapa con la barra de abajo** («R24 · Ver detalle»), o dejar el panel a media altura. El mapa primero, el detalle a un toque. (F-9, F-10)
6. **Botón con icono para quitar la ruta** (✕ en la píldora de la ruta). Al quitarla, el mapa queda limpio. (M-8, F-8)
7. **Ficha de parada en lenguaje de usuario**: «Aún no tenemos el horario de esta ruta» como texto principal; el detalle técnico, dentro de «¿Cómo se calcula?». El sentido con palabra: «Ida» o «Vuelta». (F-12, F-21)
8. **Texto de validación dentro de «¿Qué lo mueve?»**, dejando a la vista solo la etiqueta ESTIMADO. Y cuando la ruta no tiene camión estimado, que ese texto no hable de «el camión del mapa». (M-4, F-13)
9. **Explicar los huecos donde se ven**: junto al contador, «34 paradas · 28 en el mapa», y la leyenda de puntos arriba de la lista. (F-14)
10. **«Tu parada» sin tapar números**: etiqueta desplazada a un lado con una línea al punto. (M-10)
11. **El camión de arriba**: que su estado se entienda (encendido = paradas a la vista) y que la ayuda diga lo que hace con una ruta puesta. (F-16)
12. **«+» y «−» centrados en la ruta** cuando hay una elegida. (F-23)
13. Revisar el nombre «SIN REFERENCIA» en los datos de la vuelta de la R24. (F-17)

### Calcula tu ruta
14. **Al elegir una ruta, dibujarla en ese momento** y quitar del mapa cualquier otra. Encuadrar de «Tu parada» a «Bájate» y al destino, sin salir de Calcula. (M-9, F-1, F-4, F-6)
15. **«Ver en el mapa» se queda en Calcula**: el mapa se mueve y las indicaciones siguen a la mano. (F-2)
16. **Etiquetas con nombre y sin tapar**: «Sube: Pedregoso-Cirón», «Baja: Av. Ayuntamiento-Av. Juárez Pte.», «Destino: Galerías», con prioridad sobre los círculos. Un solo nombre por parada en toda la app. (M-5, F-3, F-5)
17. **Las rutas de la parada con la misma tarjeta que en Rutas** (grupos de 3), abiertas de entrada y con «te deja a X m». (M-6, F-15)
18. **En computadora, opciones e indicaciones lado a lado** o las rutas en una fila compacta, para no bajar. (M-7)
19. **Borrar la consulta limpia también el mapa**, y lo que se calcule en Calcula no deja marcas en Rutas. (M-8, F-7, F-8)
20. **Texto en los dos botones de «Sales de»**: «Mi ubicación» y «Otro lugar». Acortar el texto de ejemplo de la caja en teléfono. (F-18, F-19)

---

## 5. Cómo verificar este reporte
- Abrir las capturas en `docs/evidencia/d84/` por su nombre exacto (cada hallazgo cita la suya).
- Repetir el recorrido: desde la raíz del proyecto, `node docs/evidencia/d84/recorrido.mjs iphone` y `node docs/evidencia/d84/recorrido.mjs pc`. Vuelve a generar las 73 capturas contra el sitio publicado.
- Para probar lo del camión en movimiento, repetirlo entre 5:30 am y 10:00 pm.
