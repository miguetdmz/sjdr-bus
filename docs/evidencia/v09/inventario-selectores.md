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
