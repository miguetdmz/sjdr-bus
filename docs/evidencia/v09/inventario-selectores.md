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
