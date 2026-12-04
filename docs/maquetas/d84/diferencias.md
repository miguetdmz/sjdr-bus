# Maqueta D-84 · diferencias contra v0.9 (parte A: Calcula tu ruta; parte B: Rutas, al final)

Rama `b4/d84-recorrido`, base `4b5e42d`. Renglones 1, 2, 3, 4, 5, 8 y 9 de `ESPEC.md`. Cada diferencia dice su renglón o va como
**PREGUNTA** (lección 14: lo que no sale del pedido es una pregunta, no un cambio). `web/` no se tocó.

Hora de las pruebas y capturas: 10:00 am del 27 nov 2026 (hora fija de la app, con el reloj andando: `fijarHora` de
`pruebas-navegador/v09-ayuda.mjs`). Es la hora simulada dentro del servicio de la R1 (05:30 a 22:00, EJEMPLO), no una hora real.

## Causa del renglón 2 (dos nombres para la misma parada) — escrita antes del arreglo

Medido con `planear()` de `web/src/calcula-plan.ts` sobre `web/public/datos/trazos.json` (salida de Pedregoso, destino «Galerías San
Juan del Río», Plaza comercial):

- Calcula no busca «la parada de la R2»: busca una **esquina agrupada**. `agruparParadas()` junta en un grupo todas las paradas con
  punto que quedan a 60 m o menos (`MISMA_PARADA_M`) y le pone al grupo **el nombre que más se repite entre sus miembros**.
- El grupo elegido tiene 21 miembros con 4 nombres: «AV. LOMAS DEL PEDREGOSO-PEDREGOSO» 8 veces (R39, R40, R41 y R43, en sus dos
  sentidos), «AV. LOMAS DE SAN JUAN-AV. LOMAS DEL PEDREGOSO» 7, «PEDREGOSO-CUARZO» 5 y «CALLE CUARZO-PEDREGOSO» 1. Gana el primero.
- La R2 ida **no para ahí**: según su lista oficial sube en la parada 2, «CALLE CUARZO-PEDREGOSO» (20.37812, -99.96453), que está a
  41.6 m de la parada que da nombre al grupo y a 33.0 m del centro del grupo. Por eso Calcula decía «Av. Lomas del Pedregoso-Pedregoso»
  y «Ver en el mapa» abría la ficha de la parada 2 de la R2, «Calle Cuarzo-Pedregoso»: son dos paradas distintas de la misma esquina.
- La distancia también salía del centro del grupo (258.9 m de Pedregoso) y no de la parada donde se sube (228.2 m).

**Arreglo (renglón 2):** con una ruta elegida, «Tu parada», la indicación 1, la etiqueta del mapa y la ficha usan la parada donde de
verdad se sube a esa ruta (su nombre, su punto y su distancia). La indicación 1 dice a cuál caminar: «camina 230 m a tu parada, Calle
Cuarzo-Pedregoso». Sin ruta elegida se sigue mostrando la esquina agrupada (no hay otra parada que mostrar todavía).

- Diferencia de forma: la ficha de la parada escribe el nombre como viene en la lista oficial (MAYÚSCULAS) y Calcula lo escribe en
  formato normal («Calle Cuarzo-Pedregoso»), como ya era en v0.9. La prueba compara sin distinguir mayúsculas.
- **PREGUNTA 1:** al elegir la R2, el nombre de «Tu parada» cambia de «Av. Lomas del Pedregoso-Pedregoso» (la esquina) a «Calle
  Cuarzo-Pedregoso» (donde sube la R2). Es lo que pide el renglón, pero el cambio se ve al tocar la ruta. ¿Así, o prefieres que antes de
  elegir ya muestre la parada de la ruta recomendada?

## Diferencias por renglón

### Renglón 1 · la ruta elegida se dibuja en Calcula
- Al elegir una ruta en Calcula se dibuja esa ruta, en el sentido que se toma, con todas sus paradas con punto (mismo icono que en
  Rutas). El tramo de tu parada a la bajada va resaltado (punteado grueso) y el resto del sentido tenue (punteado delgado y paradas
  a media opacidad). Tu parada y la bajada con su número resaltado. Siempre punteado (regla 8).
- El mapa encuadra la salida, tu parada, la bajada y el destino descontando lo que tapa (en computadora, el menú; en teléfono, la barra
  de arriba, la cápsula de D-79 y la barra de abajo).
- Antes de dibujar, se quita del mapa la ruta que hubiera en Rutas (y Rutas regresa a sus tarjetas): una sola cosa en el mapa a la vez.
  Esto pasa ya al calcular la consulta (al elegir destino), no solo al elegir la ruta: si no, la R1 de Rutas seguía bajo «Tu parada»
  como en la captura 19 de Fable.
- **PREGUNTA 6:** como consecuencia, si tenías una ruta abierta en Rutas y escribes un destino en Calcula, la pestaña Rutas regresa a
  sus tarjetas (la ruta ya no está en el mapa). ¿De acuerdo, o prefieres que Rutas conserve su ruta aunque no esté dibujada?
- Si eliges una ruta que no te acerca, también se dibuja; el tramo resaltado va de tu parada al final del sentido y no hay «Bájate».
- La R2 ida tiene 40 paradas en su lista oficial; 33 tienen punto y se dibujan (las 7 sin punto no se inventan). El conteo «40 paradas ·
  33 en el mapa» es el renglón 15 (parte B).

### Renglón 2 · un solo nombre para tu parada
Ver la causa arriba.

### Renglón 3 · borrar la consulta borra todo
- Calcula: el botón con icono es la × del campo de destino (ya existía; ahora se llama «Borrar la consulta»). Quita destino, ruta,
  «Tu parada», «Bájate» y «Destino» del mapa; la salida («Sales de Pedregoso») se queda. En v0.9 la × sí limpiaba las marcas de Calcula,
  pero la ruta que seguía dibujada era la de Rutas (la abría «Ver en el mapa»): con el renglón 1 la ruta vive en Calcula y se borra.
- **PREGUNTA 2:** ¿basta la × del campo como «borrar consulta», o quieres un botón aparte (por ejemplo, un bote de basura junto a
  «Destino»)? Se dejó la × para no poner dos botones que hacen lo mismo.
- Rutas: junto a la ruta elegida hay un botón redondo con × («Quitar la ruta del mapa»): la quita del mapa y regresa a las tarjetas.
  «Cambiar ruta» se queda arriba, igual que en v0.9 (hace lo mismo; el botón nuevo está junto a la ruta, donde se busca).
- Elegir una ruta en Rutas (tarjetas, recientes o el tablero de D-79) quita del mapa las marcas de la consulta. La consulta sigue en
  Calcula; «Ver en el mapa» la vuelve a dibujar.

### Renglón 4 · «Ver en el mapa» no te saca de Calcula
- Computadora: se queda en Calcula con las indicaciones a la vista y encuadra el viaje (ya no abre la ficha de la parada).
- Teléfono: el menú baja y queda la barra de abajo con la ruta («R2 · Pedregoso – Universidad Tecnológica (UTSJR) · Calcula tu ruta ·
  Ida · ESTIMADO») y el botón «Ver indicaciones», que regresa a Calcula.
- La ficha de tu parada (con su próximo camión, el mismo número que Calcula: lección 3) se abre tocando tu parada o su etiqueta en el
  mapa.

### Renglón 5 · etiquetas legibles
- Tu parada: nombre de la parada y abajo, más chico, «tu parada». Bájate: nombre de la bajada y abajo «bájate». Sin ruta directa:
  nombre y «parada cercana».
- Las etiquetas se acomodan solas (`src/etiquetas.ts`): cada una prueba 8 posiciones alrededor de su punto y, si no cabe, más lejos con
  una guía; se queda en la primera que no tapa ningún marcador de parada, ni otra etiqueta, ni los controles del mapa. Se vuelven a
  acomodar al mover o acercar el mapa. Con ruta dibujada, la etiqueta ya no lleva su propio punto: el punto es el marcador de la parada.
- **PREGUNTA 3:** «Destino» se dejó igual (solo la palabra), porque el renglón no lo pide. ¿Quieres también el nombre del lugar
  («Galerías San Juan del Río» y abajo «destino»)?

### Renglón 8 · Calcula de un vistazo
- Las rutas que pasan por tu parada se ven en cuanto hay resultado; «Tu parada» ya no es un botón que se despliega (es una tarjeta).
  Se quitó el texto «Toca la parada para ver qué rutas pasan».
- **PREGUNTA 4 (lección 20):** en v0.9 la lista de rutas se podía plegar tocando «Tu parada». Ahora siempre está abierta, así que esa
  acción ya no existe. ¿De acuerdo en quitarla?
- Computadora: con resultado, el menú se ensancha a dos columnas (760 px a 1280 de ancho): izquierda salida, destino, tu parada y las
  rutas; derecha indicaciones, la ruta elegida con su próximo camión y sus datos. El mapa queda a la derecha del menú.
- Teléfono: una columna, en este orden: destino, tu parada, indicaciones, la ruta elegida, sus datos y al final las rutas que pasan.

### Renglón 9 · las rutas de Calcula con la misma tarjeta de Rutas
- La tarjeta de Rutas (tarjeta partida de D-55) pasó a ser un componente (`src/tarjeta-ruta.ts`) que usan Rutas y Calcula. En Calcula va
  en grupos de 3 y abajo dice «Te deja a 820 m» (o «Pasa aquí; su final aún no está en el mapa» / «Pasa aquí, pero no te acerca a tu
  destino») y la marca «★ Recomendada» en la recomendada. La elegida lleva un anillo oscuro.
- Única diferencia de marcado en Rutas: la insignia va en `<strong>` (antes `<span>`), con la misma clase y el mismo estilo (misma
  letra, tamaño y color; lo mide la prueba R9).
- **PREGUNTA 5 (lección 20):** la fila larga de v0.9 decía «IDA · hacia 5 de Mayo-Prof. Mercedes Camacho». En la tarjeta no cabe; el
  sentido sigue en la ruta elegida («Ida») y en lo que lee el lector de pantalla, pero «hacia …» ya no se ve. ¿Lo quieres de vuelta
  (por ejemplo, en la ruta elegida, junto a «Ida»)?

## Resultado de la prueba de usuario de la parte A (`probar-a.mjs`)
13 pasos (uno o más por criterio de los renglones 1, 2, 3, 4, 5, 8 y 9) en 3 equipos: iPhone 13 (WebKit, 390 px), computadora
(Chromium, 1280 × 800) y 320 × 658 (Chromium, teléfono). Solo toques y escritura. Compilación con código 0 antes de cada corrida.

| Corrida | Resultado | Archivo |
|---|---|---|
| v0.9 (`npm run build`), «con el defecto» (lección 15) | **0 de 39 pasan · 39 fallan** (cada paso falla en los 3 equipos) | `prueba-a-v09.txt` |
| Maqueta (`SALIDA=web/dist npx vite build -c docs/maquetas/d84/vite.config.mjs`) | **39 de 39 pasan** | `prueba-a-maqueta.txt` |
| Maqueta en Linux con la letra de GitHub (DejaVu Sans, Docker: `bash docs/maquetas/d84/probar-a-linux.sh maqueta`; lección 5) | **39 de 39 pasan** (misma compilación: huella `3464561015b5`) | `prueba-a-maqueta-linux.txt` |

Por paso (v0.9 → maqueta, en los 3 equipos): R1 3 fallan → 3 pasan · R1b 3 → 3 · R2 3 → 3 · R3a 3 → 3 · R3b 3 → 3 · R3c 3 → 3 ·
R4 3 → 3 · R5a 3 → 3 · R5b 3 → 3 · R5c 3 → 3 · R8a 3 → 3 · R8b 3 → 3 · R9 3 → 3.

Límite declarado: R5c (Rutas con la R1 después de una consulta) pasa en la maqueta porque ya no queda ninguna etiqueta de la consulta
(0 etiquetas = 0 traslapes); lo que mide de verdad las etiquetas son R5a y R5b. La captura final de R9 en computadora se tomó con el
guion ya ajustado para no desplazar el menú cuando la tarjeta ya se ve (R9 pasó 3 de 3 antes y después del ajuste).

## Defectos de la maqueta vistos al revisar capturas (corregidos)
Cada uno se corrigió primero en la prueba (que debía fallar con el defecto puesto, lección 15) y después en la maqueta.
1. **El encuadre se hacía antes de que el menú se ensanchara** (computadora): con Pedregoso → Centro, «Destino» quedó bajo el menú.
   Arreglo: el encuadre espera a que se pinte el resultado. Lo mide R1 («Destino se ve»).
2. **La esquina de la tarjeta de Calcula era de 18 px y la de Rutas de 22 px**: lo atrapó R9 («estilo base distinto»). Arreglo: 22 px.
3. **El punto rojo de «Destino» tapaba el número de la parada 26** (Centro + R1, captura `A5-…-centro-r1`), y **las guías de las
   etiquetas cruzaban el número de otras paradas** (parada 1 de la R2, parada 29 de la R1). La prueba medía solo las cajas de texto y
   pasaba con el defecto (6 de 6). Se cambió la medida: 9 puntos sobre el dibujo de cada parada y lo que se ve encima. Con el defecto:
   fallan 4 de 6. Arreglo: el punto y la guía de cada etiqueta van debajo de los marcadores de parada (la caja de texto sigue arriba):
   6 de 6.
4. **Con el menú ancho, la ficha de la parada quedaba medio debajo del menú** (computadora): seguía centrada para un menú de 416 px.
   Medida nueva (la ficha se ve completa: 9 puntos sin nada encima): con el defecto fallan 2 de 4; arreglo (la ficha y los avisos se
   centran en el mapa que queda, y la ficha se angosta si no cabe): 4 de 4.

5. **El texto de la tarjeta pegaba la insignia con el nombre** («R1Pedregoso – Centro»): lo atrapó la prueba existente p5-j (busca «R1»
   seguido de un espacio) en sus 4 tamaños. Arreglo: un espacio entre las dos partes (no se dibuja; la tarjeta se ve igual). p5-j pasa.

6. **«★ Recomendada» se cortaba en el iPhone** («Recomendad», captura `A9-…-390`), y a 320 px también «Te deja a 820 m». La prueba R9
   no medía cortes. Medida nueva (lo que la maqueta agrega abajo de la tarjeta queda dentro de ella): con el defecto fallan 3 de 3;
   arreglo (letra de 9 px y, si no cabe, «★» y «Recomendada» en dos renglones): 3 de 3.

## Pruebas existentes contra la maqueta (ninguna se editó ni se borró)
`bash scripts/navegador.sh` (Playwright, todas las pruebas de `pruebas-navegador/`) con `web/dist` = maqueta. Salida completa:
`pruebas-existentes-maqueta.txt` (ese archivo ahora guarda la corrida final con la parte B; ver «Parte B · pruebas existentes»). **Resultado
de la parte A: 295 pasan · 3 fallan (298 pruebas).** En una corrida anterior, antes del
arreglo 5, fallaban 7 (las mismas 3 más p5-j en 4 tamaños). Cada falla:

| Prueba | Qué espera | Por qué falla | Tipo |
|---|---|---|---|
| p5-b (`v09-parte5.spec.mjs`) | «Ver en el mapa» abre la ficha de la parada y su número es el de Calcula (lección 3) | «Ver en el mapa» ya no abre la ficha: se queda en Calcula y encuadra el viaje | cambio pedido (renglón 4) |
| p5-h | «Ver en el mapa» cierra el menú, abre la ficha de la parada de subida en su sentido (vuelta) | igual: ya no abre la ficha ni va a Rutas | cambio pedido (renglón 4) |
| p5-k | en computadora, «Ver en el mapa» deja el menú abierto **con la ficha** | igual | cambio pedido (renglón 4) |
| p5-j (4 tamaños) | — | era el defecto 5 de arriba; ya pasa | defecto de la maqueta (arreglado) |

Lo que vigilaban p5-b y p5-h no se pierde: el guion `probar-a.mjs` lo mide por el camino nuevo (tocar tu parada en el mapa): R2 y R5b
revisan que la ficha dé el mismo próximo camión que Calcula (lección 3) y R1b que la R11 se dibuje y abra en su vuelta (regla 10).

## Sin cambio (visto, no tocado)
- A 320 px de ancho, v0.9 ya corta el nombre de 25 tarjetas en Rutas (la letra baja hasta su mínimo de 7.5 px y aun así no cabe;
  medido sobre la compilación de v0.9). La tarjeta de Calcula es la misma, así que hace lo mismo; la prueba R9 revisa que Calcula no
  corte donde Rutas no corta.
- La tarjeta de la R2 elegida sigue con el titular «Dato por capturar: unidades, vueltas al día…» en letra grande: es el renglón 10
  (parte B).

---

# Parte B (Rutas) · diferencias contra v0.9

Renglones 6, 7, 10, 11, 12, 13, 14 y 15 de `ESPEC.md`, construidos encima de la parte A (misma carpeta, mismas reglas). `web/` no se
tocó. Archivos nuevos copiados de `web/src/` (con su huella en `base.json`): `proximo.ts` y `ficha-est.ts`. Cambiados: `rutas-mapa.ts`,
`main.ts`, `etiquetas.ts` y `d84.css`. Hora de las pruebas y capturas: la misma de la parte A, 10:00 am del 27 nov 2026 (hora simulada
de la app con `fijarHora` de `pruebas-navegador/v09-ayuda.mjs`, reloj andando), dentro del servicio de la R1 (05:30 a 22:00, EJEMPLO).

## Investigación del renglón 15 (escrita antes del arreglo)

Medido sobre `web/public/datos/trazos.json` (lista oficial por sentido; el punto de cada parada es el de los datos, no se movió nada):

- **Los huecos en los números son paradas SIN PUNTO.** R24 ida: 34 paradas, 28 con punto; no tienen punto la 3, 19, 24, 26, 27 y 28.
  R24 vuelta: 21 paradas, 15 con punto; no tienen punto la 2, 4, 6, 7, 11 y 20. Una parada sin punto no se dibuja (no se inventa), así
  que en el mapa de la vuelta se salta del 1 al 3, del 3 al 5, del 5 al 8… (lo que vio Fable).
- **El «1» de la ida sí tiene punto, pero queda debajo de la 14.** La parada 1 (PROF. MERCEDES CAMACHO-AVENIDA UNIVERSIDAD, P-3436)
  y la 14 (AV. UNIVERSIDAD-PROF. MERCEDES CAMACHO, P-3118) están a 6.8 m: es el mismo cruce, una al salir y otra al regresar. Leaflet
  pone encima el marcador que queda más al sur (o el último dibujado si empatan): la 14. Alejado, la 14 es un punto de 11 px encima
  del centro del «1» de 22 px; acercado, el círculo de la 14 tapa al de la 1.
- **Hay otros números escondidos por marcadores encimados (no por falta de punto).** R24 ida: la 9 y la 10 tienen exactamente el
  mismo punto (0 m; códigos distintos, P-3048 y P-3047, con el mismo nombre «AV. GANDHI-CALLE DALAI LAMA»); la 13, la 16 y la 17 están a
  3.5 m o menos (la 13 y la 16 son la misma parada, P-3458, por la que la ruta pasa dos veces). R24 vuelta: la 12 (P-3010) y la 13
  (P-3104) tienen el mismo punto (0 m) con nombres distintos. En todas las rutas hay 87 pares de paradas con punto a 20 m o menos.
- **Hallazgo de datos (no se toca en la maqueta):** dos paradas distintas con el mismo punto exacto (R24 ida 9 y 10; vuelta 12 y 13)
  parecen ubicadas por el nombre del cruce y no por su lado de la calle. Es dato, no pantalla: va a revisión en campo como POR VERIFICAR
  (lección 4: no se corrige a ojo).

**Arreglo (renglón 15):**
1. Junto al número de paradas dice cuántas están en el mapa: «34 paradas · 28 en el mapa» (vuelta: «21 paradas · 15 en el mapa»). El
   «28» se cuenta igual que lo que se dibuja (paradas con punto) y la prueba lo compara con los marcadores.
2. Inicio y fin van encima de sus vecinas (la «1» ya no queda bajo la 14), y la parada elegida encima de todas (al tocar la 12 de la
   vuelta en la lista, se ve la 12 aunque la 13 esté en el mismo punto).
3. **PROPUESTA (abanico):** las paradas a 20 m o menos entre sí abren la cabeza del pin hacia los lados al acercar; la punta de la guía
   sigue en su punto real (no se mueve ningún dato). Así, acercado, la 1 y la 14 se ven las dos, cada una con su número. Alejado no se
   abren (a esa escala casi todo se encima y el número no se muestra).

## Diferencias por renglón

### Renglón 6 · icono de camión en cada parada
- Cada parada de la ruta (Rutas y Calcula: el mismo `iconoParada()`) es el pin de la app (círculo levantado con el camión de frente,
  D-53) con el número chiquito dentro (9 px). Una guía de puntitos baja a la punta, que es el punto exacto de la parada.
- **PROPUESTA aplicada:** alejado (zoom menor a 15) el pin es más chico (18 px) y sin número; desde zoom 15, con número (30 px).
- Los colores siguen el código de v0.9: parada normal blanca con borde verde; inicio verde; fin terracota; elegida tinta; en Calcula tu
  parada verde, la bajada tinta y las de fuera de tu tramo a media opacidad (parte A).
- La caja de toque sigue de 44 × 44 centrada en el punto (como v0.9; las pruebas existentes la usan). Lo que recibe el toque es la cabeza
  con un área de 44 px alrededor y 16 px alrededor de la punta: la caja transparente de una parada ya no tapa la cabeza de su vecina
  (renglón 15).
- **PREGUNTA 7:** alejado, la PROPUESTA decía «sin número»; se dejaron con número (26 px) inicio, fin, la parada elegida y, en Calcula,
  tu parada y la bajada, como ya estaban en v0.9 (lección 14). ¿Así, o también ellas sin número al alejar?
- **PREGUNTA 8:** el pin de las paradas de OpenStreetMap (botón del camión) es verde lleno; en la ruta se dejó blanco con borde verde para
  no perder la diferencia con el inicio (verde lleno). ¿Así, o todas verdes llenas y el inicio con otra marca?
- **PREGUNTA 9:** los números salen desde zoom 15 (el mismo umbral de v0.9). A zoom 15 las cabezas de dos paradas a ~100 m se tocan (en la
  R24 ida, la 1 y la 15 a 106 m); desde zoom 16 ya no. ¿Se deja en 15 o se sube a 16? Además, alejado, los pines de 18 px tapan
  parte del trazo donde las paradas están juntas (`B6-despues-390-calcula-galerias-r2`); v0.9 usaba puntos de 11 px para que se viera el
  trazo. ¿Pines más chicos alejado (p. ej. 14 px) o así?

### Renglón 7 · «Cambiar ruta» siempre a la vista
- La cabecera del detalle («Tu ruta», «Ver mapa» en teléfono, «Cambiar ruta», la ruta y su ×) se queda fija arriba al bajar en el panel,
  con una sombra abajo. Lo que se toca en la lista ya no queda debajo de ella (el panel deja ese alto libre al traer algo a la vista).
- En pantallas bajas (560 px de alto o menos: teléfono acostado, teléfonos chicos o con zoom de página) solo se queda fija la fila de
  «Cambiar ruta» (y «Ver mapa»); la ruta sube con lo demás. Con la cabecera completa fija no quedaba lugar para la lista (defecto 7, abajo).
- Teléfono, con la ficha de una parada abierta: la ficha lleva «Ver detalle» junto a «¿Cómo se calcula?» y «¿Qué lo mueve?»; cierra la
  ficha y abre el detalle de la ruta. En computadora no sale (el detalle sigue abierto junto a la ficha).
- **PREGUNTA 10:** «Ver detalle» de la ficha solo sale para la ruta de Rutas. En Calcula (ficha abierta desde tu parada en el mapa) no
  sale; al cerrar la ficha vuelve la barra «Ver indicaciones». ¿Lo quieres también ahí, como «Ver indicaciones»?

### Renglón 10 · sin «Dato por capturar» de titular
- Cuando falta un dato, el «próximo camión» (ficha de parada y tarjeta de la ruta en Calcula: el mismo componente) dice de titular «Sin
  tiempo estimado todavía» (15 px) y abajo, en 12 px y gris, el mismo texto de v0.9 «Dato por capturar: unidades, vueltas al día…» (no se
  quitó: se achicó). «No hay número hasta tener el dato: no se inventa» y «¿Cómo se calcula?» siguen igual.
- Fuera de horario («Fuera del horario de servicio (05:30–22:00)» con EJEMPLO) y «Ya no hay más salidas hoy» siguen de titular: no son
  «dato por capturar».
- Visto, no tocado (fuera del renglón): en el detalle de la ruta, «Duración: dato por capturar» y «Horario: dato por capturar» siguen en
  letra grande (es el renglón 16, BAJA, no elegido), y la línea «Sin autobús ESTIMADO: dato por capturar (…)» sigue en 12 px.

### Renglón 11 · «¿Qué lo mueve?» dice la verdad de cada ruta
- Si a la ruta le falta un dato (la R24: todos), dice: «Esta ruta todavía no tiene camión en el mapa: falta el dato de unidades, vueltas al
  día, horario de servicio, duración de IDA, duración de REGRESO. Sin ese dato no se calcula dónde va el camión, y no se inventa.» y
  «Cuando se capture, el camión se moverá con la configuración de esta ruta (…), no con un GPS: será una posición calculada, no medida
  (ESTIMADA).» Ya no dice «El camión del mapa se mueve».
- Con sus datos y camión en el mapa: el texto de v0.9, igual (medido en la prueba R11 con la R11, que a las 10:00 tiene 2 camiones
  ESTIMADOS por sentido).
- **PREGUNTA 11:** con sus datos pero sin camión a esa hora (fuera del horario o entre salidas) se agregó: «A esta hora no hay camión de
  esta ruta en el mapa (fuera del horario de servicio o entre salidas). Cuando lo haya, se moverá con…». Sale del mismo renglón (si no hay
  camión, decir por qué), pero no es el caso de la R24. Es lo que se ve con la R1 a las 10:00 (su camión de las 9:37 llegó a las 9:57 y el
  siguiente sale a las 10:02, con los valores EJEMPLO). ¿De acuerdo?

### Renglón 12 · en teléfono se sabe que la ruta ya está en el mapa
- En la cabecera fija, en teléfono, el botón «Ver mapa» (icono de mapa) cierra el panel y deja la barra «R24 · Ver detalle»; el mapa ya
  tiene la ruta dibujada. En computadora no sale (el mapa se ve junto al menú).
- **PREGUNTA 12:** a 360 px de ancho o menos «Ver mapa» queda solo con el icono (su nombre sigue para el lector de pantalla): con el texto
  no cabe junto a «Tu ruta» y «Cambiar ruta». ¿Así, o prefieres otro lugar para el botón en teléfonos chicos?

### Renglón 13 · lista de paradas desplegable
- La lista de paradas (con su leyenda «En el mapa · Aproximado · Sin punto») nace plegada bajo un botón «Paradas (34)» con flecha; un toque
  la abre y otro la cierra. Tocar una parada de la lista abre su ficha como en v0.9.
- **PREGUNTA 13:** si la abres y cambias de sentido, se queda abierta (con las paradas del otro sentido); al elegir otra ruta nace plegada.
  ¿Así, o plegada también al cambiar de sentido?

### Renglón 14 · el aviso de datos dentro de «¿Qué lo mueve?»
- El aviso «Datos en proceso de validación · paradas oficiales por sentido; el punto en el mapa es ESTIMADO (OpenStreetMap). Las de círculo
  hueco gris (sin punto) no se dibujan.» ya no va suelto al fondo del detalle: está al final de «¿Qué lo mueve?» (en la ficha que abre el
  enlace del detalle y en la de la parada).
- La etiqueta ESTIMADO se queda a la vista al fondo del detalle. Su detalle (el mismo aviso) aparece flotando arriba de ella al pasar el
  cursor (computadora) o al tocarla (teléfono; otro toque lo quita). La leyenda general del pie de la app («… datos en proceso de
  validación …», D-52) sigue igual.
- Las rutas sin trazo (zonas de D-50) no tienen «¿Qué lo mueve?»: para ellas el aviso queda tras ESTIMADO y lo que falta de sus zonas
  («… FALTANTE») sigue a la vista al fondo, como en v0.9.

### Renglón 15 · números con huecos explicados
Ver la investigación arriba.

### Lo que se movió de la parte A (inventario de selectores, lección 13)
El renglón 6 cambió el dibujo de la parada (ya no hay `span`), así que las reglas de la parte A sobre el marcador se reescribieron para el
pin; ninguna regla de `estilos.css` se tocó:
- `.parada-num.sube span` → `.parada-num.sube .pin84` · `.parada-num.baja span` → `.parada-num.baja .pin84` ·
  `.parada-num.tenue span` → `.parada-num.tenue .pin84, .parada-num.tenue .pin84-guia`.
- `.mapa.zoom-lejos .parada-num.sube…/.baja…:not(.inicio):not(.fin):not(.elegida) span` →
  `.mapa.zoom-lejos .parada-num:is(.inicio, .fin, .elegida, .sube, .baja) .pin84` (y su `b`).
- `src/etiquetas.ts` (`obstaculos`) sigue midiendo el primer hijo de la parada (ahora la cabeza con el número) y además la punta.
  `probar-a.mjs` no se cambió: mide el primer hijo (la cabeza, donde está el número).

## Defectos de la maqueta encontrados en la parte B (corregidos) y cómo se validó cada arreglo
Lección 15: cada prueba nueva se corrió con el defecto puesto y debía fallar; lección 17: cada corrida con defecto, con compilación en 0.
1. **La caja transparente de 44 px de una parada tapaba la cabeza de su vecina en abanico.** Al acercar junto a la 1 de la R24, la cabeza de
   la 14 (a su lado) recibía el toque de la caja de la 1 (que va encima): la 14 «no se veía» para el dedo. Lo atrapó R15 (antes del
   arreglo: falló en los 3 equipos, «la parada 14 no se ve con su número»). Arreglo: reciben el toque solo la cabeza (con un área de 44 px
   alrededor, como la caja de v0.9) y la punta (16 px). Después: R15 pasa en computadora y 320.
2. **En el iPhone no se podía acercar junto a una parada en la prueba**: WebKit de Playwright entrega el toque como clic de ratón y no hay
   doble toque (ni rueda en móvil). No es defecto de la app; la prueba manda, en ese punto, el «dblclick» que daría el doble toque
   (excepción declarada en el guion).
3. **Con el pin de camión, la etiqueta «Bájate» tapaba la parada 29 a 320 px** (Pedregoso → Centro + R1, prueba R5b de la parte A: 38 de
   39). Causa: el pin alejado (18 a 26 px) ocupa más que el punto de 11 px de v0.9 y en un mapa de 320 px ninguna de las 8 posiciones
   quedaba libre. Arreglo (`src/etiquetas.ts`): se prueban 8 posiciones intermedias más (cada 22.5°). Con el defecto: R5b a 320 falló 3
   de 3 corridas; con el arreglo, R5a, R5b y R5c a 320 pasaron 3 de 3 corridas (9 de 9).
4. **El detalle de ESTIMADO se abría debajo, fuera de la vista** (iPhone: quedaba abajo del borde del panel; computadora: al pasar el
   cursor empujaba «¿Qué lo mueve?» hacia abajo y al mover el cursor volvía a subir). La prueba R14 solo revisaba que el texto existiera.
   Medida nueva: el texto se ve (en pantalla y sin nada encima). Con el defecto (detalle debajo, en la misma columna): falla en iPhone y
   320 (2 de 3; en computadora cabe). Arreglo: el detalle flota arriba de la etiqueta y no empuja nada.
5. **R6 (validación con el defecto):** con el dibujo de v0.9 (círculo con número, sin camión) puesto en la maqueta, R6a y R6b fallan 6 de 6
   («28 de 28 paradas sin icono de camión»; «33 de 33 paradas del viaje sin icono de camión»).
6. **R15 (validación con el defecto):** sin el orden encima de inicio, fin y la elegida y sin abanico, R15 falla 3 de 3 («la parada 1 de
   la ida queda debajo de otro marcador» y 3 criterios más: la 1 y la 14 acercadas y la 12 de la vuelta).
7. **En pantallas bajas la cabecera fija tapaba la lista** (260 × 443 y 240 × 520): al tocar una parada de la lista, la cabecera fija (o el
   pie legal) quedaba encima de la fila. Lo atrapó la prueba existente fd-01 (`v09-fable-d.spec.mjs`) al correrla con la lista abierta (ver
   «Pruebas existentes»): fallaron 4 de 13 tamaños, los dos más bajos con y sin ubicación. Arreglo: con 560 px de alto o menos solo la fila
   de «Cambiar ruta» se queda fija. Validación en «Pruebas existentes».

## Resultado de la prueba de usuario de la parte B (`probar-b.mjs`)
11 pasos (uno o más por criterio de los renglones 6, 7, 10, 11, 12, 13, 14 y 15) en 3 equipos: iPhone 13 (WebKit, 390 px), computadora
(Chromium, 1280 × 800) y 320 × 658 (Chromium, teléfono). Solo toques y escritura, con tres excepciones declaradas en el guion (bajar el
panel en teléfono, el cursor sobre ESTIMADO en computadora y «acercar junto a una parada» en el iPhone). R7b y R12 son solo de teléfono:
en computadora salen como NO APLICA y no cuentan (31 = 11 × 3 − 2). Compilación con código 0 antes de cada corrida (lección 17).

| Corrida | Resultado | Archivo |
|---|---|---|
| v0.9 (`npm run build`, index.html `0d77d51e1032`), «con el defecto» (lección 15) | **0 de 31 pasan · 31 fallan** | `prueba-b-v09.txt` |
| Maqueta final (index.html `099c83821c1d`) | **31 de 31 pasan** | `prueba-b-maqueta.txt` |
| Maqueta final en Linux con la letra de GitHub (DejaVu Sans, Docker: `bash docs/maquetas/d84/probar-b-linux.sh maqueta`) | **31 de 31 pasan** (misma huella `099c83821c1d`) | `prueba-b-maqueta-linux.txt` |
| Regresión parte A (`probar-a.mjs`) contra la maqueta final, Mac | **39 de 39 pasan** | `prueba-a-maqueta-final.txt` |
| Regresión parte A en Linux (`PRUEBA=a bash docs/maquetas/d84/probar-b-linux.sh maqueta`) | 1.ª corrida **38 de 39** (R4 a 320 falló una vez: «Cannot read properties of null (reading 'x')»); R4 a 320 repetida **5 de 5**; 2.ª corrida completa **39 de 39** | `prueba-a-maqueta-final-linux.txt` |

**Hueco declarado (lección 16, carrera):** R4 de la parte A a 320 px en Linux falló 1 vez en 7 corridas de ese paso, sin cambios entre
ellas. El guion encontró «Ver indicaciones» visible y 150 ms después Playwright ya no le dio caja (la barra estaba oculta o se rehízo en
ese instante). Candidatos, sin confirmar: la barra se rehace cada vez que Calcula redibuja el viaje (`alViaje` → `ponerChip`), o se
aparta un momento (`chip-aparta`, cada 250 ms) si choca con los controles. No se reprodujo en la Mac ni en las 5 repeticiones; no se
arregló porque no se pudo reproducir. Para atraparlo: retrasar a propósito el redibujo (lección 16) y repetir R4 a 320 con `--repeat`.

Por paso (v0.9 → maqueta; iPhone, computadora, 320): R6a 3 fallan → 3 pasan · R6b 3 → 3 · R7a 3 → 3 · R7b 2 → 2 (solo teléfono) ·
R10a 3 → 3 · R10b 3 → 3 · R11 3 → 3 · R12 2 → 2 (solo teléfono) · R13 3 → 3 · R14 3 → 3 · R15 3 → 3.

Por qué falla cada paso en v0.9 (salida real): R6a «28 de 28 paradas sin icono de camión»; R6b «0 paradas de la R2 dibujadas» (en v0.9
Calcula no dibuja la ruta: es el renglón 1; lo que mide R6b, el icono, se validó con el defecto puesto en la maqueta, abajo); R7a «“Cambiar
ruta” no está a la vista con el panel al fondo»; R7b «con la ficha abierta no hay ningún control a la vista para volver al detalle»; R10a y
R10b «“Dato por capturar…” con letra de 15 px»; R11 «la R24 dice “El camión del mapa se mueve”»; R12 «no hay ningún control a la vista que
lleve al mapa»; R13 «la lista de paradas nace abierta»; R14 «el aviso “Paradas oficiales por sentido…” sigue suelto en el detalle»; R15 «el
detalle dice “Paradas 34 paradas”, no “34 paradas · 28 en el mapa”» (y 5 criterios más).

Capturas (`capturas/B<renglón>-<antes|despues>-<390|1280>-<qué>.jpg`, 63 archivos: 30 antes y 33 después; 15 973 334 bytes). Las de
«después» se tomaron con la compilación `b64c120cfda3`; la final (`099c83821c1d`) solo agrega la regla de pantallas bajas (560 px de alto
o menos, defecto 7), que no aplica a 390 × 844 ni a 1280 × 800: no se volvieron a tomar. «antes» es v0.9 y «después» la maqueta, en el
mismo momento del recorrido. En `B13-antes-…-lista-plegada` la lista de v0.9 sale abierta (es el mismo momento: recién elegida la R24).
A 320 px y con la letra de Linux no hay capturas: lo que cambia de posición o tamaño (renglones 6, 7, 12 y 13) se midió ahí con las
mismas pruebas (las corridas de 320 y de Linux de arriba). La R12 mide además que «Ver mapa» cabe en la cabecera sin desbordar ni
partirse.

## Parte B · pruebas existentes contra la maqueta final (ninguna se editó ni se borró)
`bash scripts/navegador.sh` (Playwright, las 298 pruebas de `pruebas-navegador/`) con `web/dist` = maqueta final (`099c83821c1d`). Salida
completa: `pruebas-existentes-maqueta.txt`. **Resultado: 257 pasan · 41 fallan (298 pruebas).** La corrida anterior (`b64c120cfda3`,
antes del defecto 7) dio la misma lista de 41 fallas.

| Pruebas que fallan | Cuántas | Qué hacen | Por qué fallan | Tipo |
|---|---|---|---|---|
| fa-01 (5 horas), fa-02, fa-02b, fa-07 (`v09-fable-a`) | 8 | eligen una ruta y tocan una parada de la lista (`.parada-fila`) | la lista nace plegada: la fila existe pero no se ve hasta tocar «Paradas (N)» | cambio pedido (renglón 13) |
| fb-01 (2 tamaños), fb-01b, fb-02 (6 tamaños), fb-06 (`v09-fable-b`) | 10 | igual: abren la ficha tocando una fila de la lista | igual | cambio pedido (renglón 13) |
| fd-01 (13 tamaños, `v09-fable-d`) | 13 | igual | igual | cambio pedido (renglón 13) |
| p4-d, p4-f (`v09-parte4`) | 2 | tocar una fila de la lista abre la ficha / sin red | igual | cambio pedido (renglón 13) |
| p4-c | 1 | mide la letra y el ancho de los círculos de la lista | con la lista plegada los círculos miden 0 de ancho (la letra sí cuadra) | cambio pedido (renglón 13) |
| p4-g (4 tamaños) | 4 | revisa que la leyenda «En el mapa · Aproximado · Sin punto» se vea al fondo del detalle | la leyenda va dentro de la lista plegada | cambio pedido (renglón 13) |
| p5-b, p5-h, p5-k (`v09-parte5`) | 3 | «Ver en el mapa» abre la ficha de la parada | ya no la abre: se queda en Calcula (parte A) | cambio pedido (renglón 4) |

**¿Fallan solo por la lista plegada?** Para saberlo se corrieron las 4 pruebas de la lista (`v09-fable-a`, `-b`, `-d` y `v09-parte4`, 84
pruebas) contra una variante de la maqueta con la lista **abierta** de entrada (solo para esta medición; lo entregado nace plegada). Salida:
`pruebas-existentes-lista-abierta.txt`. Primera vez: **80 pasan · 4 fallan**: fd-01 a 260 × 443 y 240 × 520, con y sin ubicación, porque la
cabecera fija tapaba la fila (defecto 7 de la maqueta). Con el arreglo: **84 de 84 pasan**. Es decir, las 38 fallas del renglón 13 son
solo por la lista plegada: con la lista abierta todo lo demás que revisan (fichas, tamaños, red, Escape) sigue en orden.

**PREGUNTA 14 (lección 20):** las 38 pruebas de arriba tocan la lista tal como era en v0.9 (abierta). Si apruebas el renglón 13, hay que
decidir con tu sí cómo quedan (abrir antes la lista con «Paradas (N)» o tocar la parada en el mapa); no se tocaron.

## Revisión del orquestador (3 dic 2026, 4:35 am)
- **PREGUNTA 15 (lección 3, mismo dato, dos textos):** con el renglón 10, la ficha de la parada y la tarjeta de Calcula dicen «Sin tiempo
  estimado todavía», pero el detalle de la ruta en Rutas sigue diciendo al fondo «Sin autobús ESTIMADO: dato por capturar (unidades…)»
  (`B6-despues-1280-R24-ida-alejado.jpg`, `B7-despues-390-panel-al-fondo.jpg`). El renglón 10 solo pedía la ficha y la tarjeta, por eso
  no se cambió. ¿Se unifica también ahí a «Sin tiempo estimado todavía» con el detalle en letra chica?
- Revisado contra captura: R1 (R2 dibujada, sin R1), R2 (mismo nombre en tarjeta, indicación, etiqueta y ficha), R3, R4, R5, R8, R9 y
  B6, B7, B10 a B15 a 390 y 1280. La etiqueta «Tu parada» ya no sale en Rutas: en v0.9 solo la dibujaba Calcula (`web/src/calcula.ts:152`),
  así que en Rutas era resto de la consulta (renglón 3), no una función de D-79.
