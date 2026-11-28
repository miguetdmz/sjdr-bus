# Inventario de selectores · v0.9 (lección 13)

Regla: antes de borrar o mover un bloque de `web/src/estilos.css`, listar sus selectores. En v0.9 **solo se agrega al
final del archivo**; ninguna regla existente se borró, se movió ni se editó (comprobado con `git diff --numstat`:
borradas 0). Cada parte agrega su bloque, con la maqueta aprobada (`docs/maquetas/integral/app.css`) como fuente.

## Parte 1 · rutas punteadas (agregados)
`.etiqueta.ejemplo`, `.etiqueta.captura`, `.etiqueta.dato`, `.etiqueta.esq`, `.etiqueta.osrm`, `.etiqueta.pegada`,
`#detalle-datos > *`, `.detalle > *`, `.detalle-filas .fila dd`, `.en-verificacion`, `.en-verificacion p`, `.trazo-info`,
`.trazo-fila`, `.trazo-pill`, `.trazo-explica`, `.trazo-explica p`, `.trazo-etiquetas`, `.detalle-filas .etiqueta`, `.enlace`,
`.enlace:focus-visible`, `.parada-num`, `.parada-num span`, `.mapa.zoom-lejos .parada-num…`, `.parada-num.inicio span`,
`.parada-num.fin span`, `.parada-num.elegida span`.

Cambia el aspecto de lo que ya existía (como en la maqueta aprobada): `.detalle-filas .fila dd` (14 px) y
`.detalle-filas .etiqueta` (9 px) afectan al detalle de la ruta; no tocan la primera pantalla.

## Parte 2 · ficha de parada con «próximo camión» (agregados al final)
`.proximo`, `.proximo-fila`, `.proximo-anim`, `.px-via`, `.px-parada`, `.px-bus`, `.px-bus svg`, `@keyframes px-llega`,
`.px-bus` (reducir movimiento), `.proximo-num`, `.proximo-num b`, `.px-aprox`, `.px-min`, `.proximo-chips`, `.px-chip`,
`.px-estimado`, `.px-ejemplo`, `.proximo-motivo`, `.ficha-est`, `.ficha-est > *`, `.ficha-est-cab`, `.ficha-orden`,
`.ficha-est-titulo`, `.ficha-est-titulo b`, `.ficha-est .cerrar`, `.formula`, `.formula ol`, `.formula small`,
`.formula-frec, .formula-rango`, `.ficha-est.expl`, `.ficha-enlaces`, `.ficha-minis`, `.mini-orden`, `.mini-orden b`,
`.mini-sentido`, `.mini-insignia`, `.insumos`, `.insumo-nota`, y dos `@media` (computadora y teléfono acostado) para
`.ficha-est`, `.ficha-est.expl` y `.app.menu-abierto .ficha-est`.
Diferencia con la maqueta (a propósito): con el menú abierto en computadora la ficha se centra en lo que queda de mapa
a partir de 400 px (el menú de v0.8), no de 416 px (el panel flotante de la maqueta, que es la parte 6).
Borradas: 0 (`git diff --numstat web/src/estilos.css`).

## Parte 3 · autobús y su ficha compacta (agregados al final)
`.mueve`, `.mueve p`, `.bus-estado`, `.bus-estado > span`, `.bus-mosaico`, `.bus-mosaico svg`, `.ficha-bus-id`,
`.ficha-bus-id .etiqueta`, `.cam`, `.cam > *`, `.cam-celda`, `.cam-celda .bus-mosaico`, `.cam-celda .bus-mosaico svg`,
`.cam-halo`, `@keyframes cam-latido`, `.cam-halo` (reducir movimiento), `.cam-cab`, `.cam .cerrar`, `.cam-rotulo`,
`.cam-nombre`, `.cam-prox`, `.cam-prox[hidden]`, `.cam-min`, `.cam-min .cam-aprox`, `.cam-min b`, `.cam-min .cam-u`,
`.cam-min.corto`, `.cam-chips`, `.cam-chips .etiqueta`, `.cam-pie`, `.cam-pie b`, `.cam-pie .cam-ins`,
`.cam-pie .cam-destino`, `.ficha-bus-pie`, `.ficha-bus-pie .ficha-enlaces`, `@media (max-width: 340px)` para `.cam-min`,
`.bus-mapa`, `.bus-mosaico-mapa`, `.bus-mosaico-mapa svg`, `.bus-rotulo`, `.bus-mapa` (reducir movimiento).
Borradas: 0.

## Parte 4 · lista de paradas vertical (agregados al final)
`.linea-paradas`, `.linea-paradas li`, `.linea-paradas li::before`, `.linea-paradas li.primera::before`,
`.linea-paradas li.ultima::before`, `.linea-paradas li.primera.ultima::before`, `.parada-fila`, `.parada-fila:focus-visible`,
`.parada-fila[aria-current]`, `.pf-nombre`, `.primera .pf-nombre, .ultima .pf-nombre`, `.pf-nodo`, `.pf-nodo.ubicado`,
`.pf-nodo.aprox`, `.pf-nodo.sinpunto`, `.primera .parada-fila, .ultima .parada-fila`, `.primera .pf-nodo, .ultima .pf-nodo`,
`.primera .pf-nodo.sinpunto, .ultima .pf-nodo.sinpunto`, `.lp-leyenda`, `.lp-ley-item`, `.lp-ley-item .pf-nodo`.
Borradas: 0 (`git diff --numstat web/src/estilos.css` por parte: solo líneas agregadas).

## Parte 5 · «Calcula tu ruta» (agregados al final; `git diff --numstat web/src/estilos.css` de la parte: solo líneas agregadas)
Copia de `docs/maquetas/integral/modulos/calcula.css`, todo colgado de `.calc`: `.calc` (y sus variables `--calc-*`),
`.calc *`, `.calc button`, `.calc b, .calc strong`, `.calc small`, `.calc p`, `.calc-mini`, `.calc-nota`, `.calc-gris`, `.calc-etq`
(`.ej`, `.dato`, `.mini`), `.calc-fila-salida`, `.calc-salida-texto` (`.calc-etq`, `b`), `.calc-redondo` (`.borde`), `.calc-aviso`,
`.calc-bloque`, `.calc-campo` (`.salida`, `svg`, `input`, `input::placeholder`), `.calc-quitar`, `.calc-lugares`, `.calc-ejemplos`,
`.calc-lugar`, `.calc-ejemplo`, `.calc-lugar-ic`, `.calc-vermas`, `.calc-resultado`, `.calc-destino-ok`, `.calc-tarjeta` (`.aviso`),
`.calc-h`, `.calc-parada` (`.abierta`), `.calc-parada-ic`, `.calc-parada-txt`, `.calc-chev`, `.calc-toca`, `.calc-rutas`, `.calc-ruta`
(`.sel`, `.no`), `.calc-camion`, `.calc-ruta-txt`, `.calc-pasos`, `.calc-num`, `.calc-paso-ic`, `.calc-paso`, `.calc-pend`,
`.calc-ficha`, `.calc-ruta-ficha`, `.calc-ruta-cab`, `.calc-insignia`, `.calc-insignia-bus`, `.calc-iconos`, `.calc-sig`
(`> .proximo`, `> .calc-enlace[open]`, `.proximo-fila`, `.proximo-num b`), `.calc-enlace-mapa`, `.calc-rango`, `.calc-enlace`
(`summary`, `ul`, `p`), `.calc-leyendas`, `.calc-pin` (`span`, `i`, `.abajo`), `.calc-yo`, y `@media (max-width: 340px) { .calc-pasos }`.
Borradas: 0. **Código sin uso que queda a propósito:** las reglas viejas de D-56 fase 2 / D-57 en `estilos.css` (`.mi-parada`,
`.fila-salida`, `.ubicacion`, `.parada-hallada`, `.ver-parada`, `.otra`, `.resultado`, `.lista-lugares`, `.elegir-salida`, `.campo`,
`.bloque`, `.nota-parada`…) ya no tienen elementos en el HTML (los reemplazó `.calc-*`, como en la maqueta, que las trae igual).
No se borraron: borrar un bloque sin inventario fue la lección 13; se retiran todas juntas en una limpieza aparte, con su prueba.

## Parte 6 · cabecera de computadora, icono nuevo, «Así funciona» en tres tonos, búsqueda en teléfonos angostos
Aquí SÍ se editó texto que ya existía (la maqueta aprobada los reemplaza en el mismo lugar). Cada edición se hizo por texto exacto
(nunca por número de línea) y se listan los selectores de lo que salió y dónde queda cada uno:
- **Bloque `@media (min-width: 768px) and (min-height: 501px)` (computadora) reemplazado completo** por el de la maqueta. Salieron y
  su destino: `.barra` (fondo verde, 60 px de alto, de lado a lado → cápsulas flotantes: `top: 16px; left: 16px; right: auto`),
  `.boton-menu` (fondo transparente y blanco, 48 px → vuelve al círculo blanco de 52 px del teléfono: sin regla propia),
  `.boton-menu:focus-visible` (sin regla: usa el foco del teléfono), `.marca-barra` (texto blanco suelto → cápsula blanca con icono y
  «SJDR Bus»), `.buscar` (460 px, 44 px de alto → 260 px de ancho, 52 de alto del teléfono), `.boton-paradas` y
  `.boton-paradas[aria-pressed="true"]` (44 px, verde y blanco, mostaza solo al encender → mostaza siempre, con aro oscuro al encender),
  `.leaflet-top.leaflet-right` (`margin-top: 0` → `4px`), `.mapa { top: 60px; transition: left }` (el mapa llega hasta arriba: sin regla),
  `.app.menu-abierto .mapa { left: 400px }` (el mapa ya no se recorre: sin regla), `.app.menu-abierto .aviso-mapa` (400 → 416 px),
  `.hoja` (pegada a la izquierda y sin esquina → tarjeta flotante: `top: 84px; bottom: 40px; left: 16px; border-radius: 22px; overflow: hidden`).
  Se quedan igual (están en el mismo bloque, copiados sin cambio): `.pie`, `.aviso-mapa { bottom }`, `.chip-ruta`, `.velo`, `.hoja-cabeza`,
  `.pestanas button`, `.rejilla`, `.rejilla.cerca`, `.tarjeta-ruta.partida`, `.bienvenida`, `.bienvenida h2`.
- **Nuevo** `.marca-barra img`, `.logo img`, y `@media (max-width: 374px) { .buscar }` (ajuste 3.3).
- **Reemplazadas en el mismo lugar:** `.logo` (círculo verde de 34 px → icono de 36 px sin fondo) y `.pasos li:nth-child(3) .num`
  (acento mostaza) por las tres reglas `.pasos li:nth-child(1|2|3) .num` (tres tonos del verde).
- **Parte 2:** `.app.menu-abierto .ficha-est { left }` de computadora: `400px` → `416px` (el panel flotante; la parte 2 había dejado dicho que era a propósito).
Prueba de que no se perdió ningún selector en uso: la suite completa de navegador (ver `validacion.md`, parte 6).

## Parte 7 · D-79 «Tu parada más cercana» (agregados al final; `git diff --numstat web/src/estilos.css` de la parte: solo líneas agregadas)
Copia de `docs/maquetas/integral/modulos/cercana.css`: `.cercana` (`> *`, `[hidden]`, `.cn-tapada`, `.cn-tapada > *`), `.app.menu-abierto .cercana`,
`.cn-pill` (`::before`, `[hidden]`), `.cn-pill:focus-visible, .cn-cab:focus-visible, .cn-fila:focus-visible`, `.cn-caja` (`[hidden]`), `.cn-cab`,
`.cn-ico` (`svg`), `.cn-nombre`, `.cn-pie` (`svg`), `.cn-primera`, `.cn-mini-ins`, `.cn-mini-t`, `.cn-mini-sin`, `.cn-chev`, `.cercana[data-abierto="true"] .cn-primera`,
`.cercana[data-abierto="true"] .cn-chev`, `.cn-chips` (`i`, `.est`, `.eje`), `.cn-cuerpo`, `.cercana[data-abierto="true"] .cn-cuerpo`, `.cn-cuerpo-in`, `.cn-lista`,
`.cn-fila`, `.cn-ins`, `.cn-ruta`, `.cn-nom`, `.cn-sen`, `.cn-tiempo`, `.cn-valor`, `.cn-aprox`, `.cn-num` (`b`), `.cn-min`, `.cn-llegando` (`.cn-aprox`, `.cn-min`, `.cn-num`),
`.cn-sin`, `.cn-pie-panel`, `.cn-mas` (`[hidden]`), `.cn-nota`, `@container (max-width: 399px) .cn-apie`, `@container (max-width: 330px)` (`.cn-cab`, `.cn-pie svg`, `.cn-nombre`,
`.cn-mini-t`, `.cn-ico`, `.cn-mini-ins`, `.cn-fila`, `.cn-sin`), `.app.cercana-con .leaflet-top.leaflet-right` (teléfono parado), `@media (min-width: 768px) and (min-height: 501px)`
(`.cercana`, `.cn-ico`, `.cn-mas`, `.cn-cab`), `@media (max-height: 500px)` (`.cercana`, `.cn-fila`, `.cn-ins`, `.cn-num`, `.cn-lista`, `.cn-pie-panel`) y
`@media (prefers-reduced-motion: reduce)` (`.cercana *, .cercana`). **No se copiaron** (a propósito): `.alt-abierto .cn-chev`, `.alt-abierto .cn-cab`,
`.alt-hoja` y sus hijos (alternativas A, B y C del chat de D-79, que Miguel descartó) ni `.cn-yo`, `.cn-yo-punto`, `.cn-yo-leyenda` (el punto de «ubicación de EJEMPLO»:
la app real usa el punto «Tú» de la ubicación del teléfono). Borradas: 0.

## D-80 · correcciones de la auditoría de tercera parte (lección 13)
Todo se **agregó al final** de `web/src/estilos.css`; ninguna regla se borró (`git diff --numstat web/src/estilos.css`: borradas 0 por regla; las
4 líneas cambiadas son las condiciones de `@media`, listadas abajo).
- **Condiciones de `@media` cambiadas (mismos selectores adentro, ninguno se movió ni se borró), H-05:** los tres
  `@media (max-height: 500px)` (teléfono acostado: zoom/«mi ubicación» abajo, chip vertical, ficha de 320 px, tarjeta de «tu parada más cercana»)
  pasan a `@media (max-height: 500px) and (orientation: landscape)`; el `@media (max-width: 767px) and (min-height: 501px)` (el zoom baja lo que mide
  la cápsula) pasa a `(max-width: 767px) and (min-height: 501px), (max-width: 767px) and (orientation: portrait)`. En `main.ts` los tres
  `matchMedia('(max-height: 500px)')` usan la constante `ACOSTADO` con la misma condición.
- **Agregados:** `.proximo-llegando b`, `.proximo > .proximo-chips`, `.formula-fuera`, `.formula-fuera .px-chip`, `.cn-pie` (`display: inline-grid`),
  `.cn-pie-fila`, `.cn-pie-txt`, `.cn-nombre { min-width: 0 }`, `.cn-cab.cn-sin-dist .cn-dist`, `.cn-cab.cn-sin-ico .cn-ico`, `.cn-lejos` (`[hidden]`),
  `.cercana[data-abierto="true"]` (`.cn-cab`, `.cn-ico`, `.cn-nombre`, `.cn-chev`, `.cn-pie`, `.cn-primera`), `.cn-mas { color }` (de primario a suave),
  `.ficha-est { display: flex }`, `.ficha-est > .ficha-est-cab, .ficha-est > .cam`, `.ficha-est > .ficha-cuerpo`, `.ficha-cuerpo > *`,
  `.app.cercana-con .ficha-est.expl` (teléfono) y `.app.cercana-con .ficha-est, … .expl` (computadora),
  `.bienvenida:focus, .enc-ruta:focus`, `.calc-ruta small.incierta`.
- **Se quedan igual (siguen en uso):** `.ficha-est`, `.ficha-est > *`, `.ficha-est.expl`, `.ficha-est-cab`, `.ficha-enlaces`, `.cam`, `.cam-pie`, `.ficha-bus-pie`, `.pie`,
  `.cn-pie svg`, `.cn-apie`, `.cn-sin`, `.cn-chips`. La comprobación de que ninguno se perdió es la suite completa de navegador (ver `correcciones-fable.md`).
- **Segunda ronda (D-80), agregados al final:** `.ficha-est > .ficha-cuerpo` (fondo con sombras de desplazamiento), `.ficha-est > .proximo { flex: none }`, y dentro de
  `@media (max-width: 767px) and (max-height: 500px) and (orientation: portrait)`: `.app.cercana-con .ficha-est` y `.app.cn-abierta .chip-ruta`. Ninguna regla se borró.
