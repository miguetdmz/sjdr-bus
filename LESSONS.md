# LESSONS — SJDR Bus (solo activas, máx. 60 líneas)

Formato: `- [N/3] AAAA-MM-DD — Qué pasó (regla breve que lo evita).`
Al llegar a `[3/3]` (o si es crítica en `[1/3]`): RCA con Antigravity → convertir en test/hook y borrar de aquí.

Aquí solo están las que aún no tienen control automático. Las que ya lo tienen (cero Google/OSRM/Nominatim
en `scripts/reglas.mjs`, secretos con gitleaks, hora con el hook de reloj, dos navegadores en la CI) se
quitaron. El detalle histórico de cada una está en `git show 3b6f0ca:CLAUDE.md` (lecciones 1 a 20) y en
`docs/FALLAS-PENDIENTES.md` (F-01 a F-04).

## Activas
- [1/3] 2026-11-20 — Claude cambió en la maqueta algo que Miguel no pidió (se cambia solo lo pedido; si choca con algo aprobado, se pregunta antes). Antes: lección 14.
- [1/3] 2026-11-22 — Una prueba nueva pasaba con el defecto puesto (toda prueba nueva de un defecto se corre una vez con el defecto y debe fallar). Antes: lección 15.
- [2/3] 2026-11-25 — Una validación corrió contra un estado viejo: compilación anterior y datos generados en otra rama (tras cambiar de rama se regenera con `npm run build`; la compilación sale con código 0 antes de probar). Antes: lección 17.
- [1/3] 2026-11-24 — Un chat de consulta terminó construyendo fuera del plan (un chat de consulta no construye; un solo chat escribe en la carpeta a la vez). Antes: lección 18.
- [1/3] 2026-11-25 — Las ramas vivían días y chocaban al integrar (una sola rama viva, de un día como máximo, integrada en cuanto pasa la CI; D-73). Antes: lección 19.
- [1/3] 2026-11-28 — Se borraron dos pruebas y con ellas salieron funciones aprobadas (ninguna prueba se borra ni pierde casos sin el sí de Miguel). Antes: lección 20.
- [1/3] 2026-11-25 — Se pidió un sí solo con texto para algo que se ve en un mapa (toda aprobación de algo visible lleva capturas a 390 y 1280 px, aunque no cambie la app). Antes: F-01, sin revisar con Miguel.
- [1/3] 2026-11-26 — Un guion que pone defectos a propósito restauró mal y dejó uno puesto (restaurar en orden inverso y comparar la huella sha256 de cada archivo al terminar). Antes: F-02, sin revisar con Miguel.
- [2/3] 2026-11-27 — Una pieza se dio por buena probándola en un arnés y a 390×844, no en la app real ni en el alto visible del teléfono (solo cuenta la prueba en la app integrada, recorrida como usuario, a 390×664). Antes: F-03 y F-04, sin revisar con Miguel.
