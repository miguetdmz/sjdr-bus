# D-86 · Notas de la fase 0 (4 dic 2026, chat de arranque)

Lo que se verificó y se encontró antes de la especificación, para que el chat siguiente no lo repita (estándar 16).

## Estado verificado (4 dic, 1:02 am)
- `main` = `origin/main` en 9a927e5 (merge del PR 13, v0.10, D-84; git: 3 dic 2026 19:10:21 −0600).
- `git branch --no-merged origin/main`: vacío (ninguna rama local fuera de `main`).
- Rama de trabajo: `b4/d86-maqueta-transit` (local, sin subir). Commit c47f79c: encabezado de D-84 al día, D-85, D-86 y D-87
  registradas (PROPUESTA) y «Estado actual» de PLAN.
- Otro chat en la carpeta: «Recorrido usuario sanjuanense Fable v0.10» (idle, PR 13 integrado). Nadie más escribe aquí.
- Se leyeron: «Estado actual» y «Relevo» de PLAN, D-79 y D-84 completas, CLAUDE.md, CLAUDE.local.md,
  `referencias/transit-2026-12-04/LEEME.md` y sus 6 capturas. Todo cuadra con el arranque.
- Dato aparte (no pedido, no se tocó): el encabezado de D-79 sigue diciendo «PR 12, sin integrar»; el PR 12 ya se integró.

## Hora fija para las capturas: 10:10 (no 10:00)
Con el estimador (`web/src/estimador.ts`, `posicionesBuses`) y `web/public/datos/estimador.json`, fracción del recorrido de cada
camión ESTIMADO (0 = inicio, 1 = fin):

| Hora | R1 (U-001) ida / vuelta | R11 (U-011) ida / vuelta | R14 (U-014) ida / vuelta |
|---|---|---|---|
| 10:00 | ninguno / ninguno | 0,83 y 0,19 / 0,75 y 0,17 | 0 / 0 |
| 10:10 | 0,39 / 0,43 | 0,41 / 0,95 y 0,37 | 0,40 / 0,37 |

A las 10:00 la R1 está entre salidas (frecuencia 24,75 min, viaje 20 min): por eso el detalle de la R1 dice «Ningún autobús
ESTIMADO en este momento» con la hora que usaron las pruebas de D-84. **Para que se vean camiones en movimiento, las capturas de
D-86 usan las 10:10** (27 nov 2026, con el reloj andando, `fijarHora` de `pruebas-navegador/v09-ayuda.mjs`). Solo R1, R11 y R14
tienen valores en el estimador (R1 DATO; R11 y R14 EJEMPLO); las otras 39 rutas dicen «Sin tiempo estimado todavía».

## Lo que ya hay en v0.10 y toca a cada renglón (visto a 390 px, WebKit, ubicación de PRUEBA de D-79)
- **Renglón 1 (cerca de ti):** el tablero de D-79 (`web/src/cercana.ts`): pastilla «Activa tu ubicación»; ya ubicado, cápsula con la
  parada más cercana («Av. Río Moctezuma-Gral. Víctor Hernández Cobarubias · 150 m · 2 min»), 2 rutas (R1 y R14, «→ Centro»,
  «≈ 8 min», ESTIMADO y EJEMPLO) y «+10 rutas más». Ocupa ~40 % de la pantalla abierta.
- **Renglón 2 (sentido):** en el detalle de Rutas, el segmento Ida / Vuelta (`#segmento`, con «Pedregoso → Centro»). No hay
  deslizar ni control de dos puntos.
- **Renglón 3 (detalle):** encabezado de la ruta (pastilla «R1 Pedregoso – Centro» con ×), «Ver mapa», «Cambiar ruta», datos (29
  paradas, 20 min, horario, EJEMPLO), «¿Qué lo mueve?». No hay siguiente camión destacado ni «a pie N min».
- **Renglón 4 (línea de paradas):** «Paradas (N)» plegable (D-84 renglón 13). No hay hora estimada por parada ni rutas que
  conectan.
- **Renglón 5 (mapa):** paradas como círculos verdes con camión blanco (D-84 renglón 6); el inicio rojo «29» y el fin «1»; barra de
  abajo «R1 Pedregoso – Centro · Ida · ESTIMADO · Ver detalle»; botones +, − y «mi ubicación» a la derecha. El camión ESTIMADO
  se dibuja con `web/src/autobus.ts`.
- **Renglón 6 (aspecto):** sin medir todavía (áreas de toque ≥ 44 px es parte de la especificación).

## Herramienta
`docs/maquetas/d86/mirar.mjs <carpeta compilada> <salida> [HH:MM]`: capturas de referencia para Claude (no para Miguel), fuera de
git la salida (usar el scratchpad). Va en `docs/maquetas/d86/` porque desde fuera del repositorio no encuentra `@playwright/test`.

## Fase 1 (chat «Maqueta inspirada en Transit», 2.º chat)
- `docs/maquetas/d86/ESPEC.md` escrita: 6 renglones con criterio medible, opciones A (A1 hoja asomando / A2 tablero de D-79
  rediseñado) y B (B1 monocromo / B2 color de la ruta) por parámetro `?a=&b=` en la misma compilación.
- **Hallazgo (medido con get_usage):** este chat abrió en 28 % de contexto (110 212 de 400 000 tokens) antes de trabajar: ~20 % es
  fijo (herramientas, memoria, sistema) y la lectura de la fase 0 con las 6 capturas suma ~8 %. Al terminar la especificación iba en
  38 % (150 100). Con el aviso al 30 % y el paro al 40 % (umbrales ESTIMADOS del 17 nov, «se revisan con datos a las dos semanas»), un
  chat nuevo tiene ~10 % útil: la maqueta no cabe en un solo chat si el orquestador lee o construye él mismo. Pregunta para Miguel.
- Uso semanal del plan al terminar la fase 1: 87 % de «todos los modelos» (se reinicia el sáb 5 dic a las 10:00 am).
