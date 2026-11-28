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
