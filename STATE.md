# STATE — SJDR Bus

**Última actualización:** 2026-12-24 (hora de México)

Foto actual del proyecto. Se sobrescribe al cerrar cada tarea; el historial lo guarda Git.
Decisiones: `docs/DECISIONES.md`. Plan y relevos anteriores: `docs/archivo/` (no se lee salvo que se pida).

## Estado actual
- **En `main`:** `v0.12` (PR #15, Modo Oscuro + limpieza de barra + CTA inferior) y migración Lean (PR #16 `a67c795`: `AGENTS.md`, `STATE.md`, `LESSONS.md`, `pre-commit` con gitleaks).
- **En curso (Draft PR #17 · rama `v0.13/look-midot`):** rediseño completo **MIDOT Lab × SJR Bus** (Claro y Oscuro) en todas las pantallas (pantalla principal, Menú de Rutas, Detalle de Ruta, Calcula tu ruta, Ficha de parada/autobús, Chip inferior y Bienvenida), manteniendo geometría moderna redondeada (`pill style`), 5 franjas de marca MIDOT, tipografía local SIL OFL (`Fraunces`, `Instrument Sans`, `Space Mono`), colores de rutas SJR Bus y pie `developed by MIDOT Lab`.
- **Preview en vivo:** https://sjdrbus-sjr-git-v013-look-midot-miguetdmz.vercel.app

## Cómo se inspecciona hoy (presupuesto \$0)
- **GitHub Actions:** minutos mensuales de cómputo temporalmente agotados; las corridas en GitHub quedan `pending` hasta renovación o cambio a repo público.
- **Equivalente 100 % CI en Antigravity (sin costo):** `npm run verificar` (reglas, licencias, Biome, 19/19 unitarias, build Vite, PWA/SW) + `npm run test:gtfs` (validador oficial MobilityData si hay Java) + `npm run navegador:todo` (8/8 E2E en Chrome Móvil y Safari iPhone WebKit) + revisión visual real en `390×664` y `1280×800`.

## Siguiente paso
1. Miguel valida el **Vercel Preview** completo de `v0.13/look-midot` (todas las pantallas en Claro y Oscuro en iPhone).
2. Con el sí de Miguel, sacar PR #17 de Draft e integrar a `main` (Vercel publica producción automático).
3. Siguiente bloque pendiente de datos: D-82 (tiempos reales de choferes, empezando por R24) y decisión sobre actualizar `docs/DECISIONES.md` y ramas viejas.

## Bloqueos / Decisiones pendientes
- **Minutos de GitHub Actions agotados:** mientras no se renueven (o el repo sea público), el check obligatorio `verificar` puede requerir validación local + bypass de administrador al integrar a `main`.
- **`docs/DECISIONES.md`:** última entrada D-84 (v0.10–v0.13 pendientes de registrar si Miguel decide hacerlo).
- **D-82 (datos de choferes, ruta 24):** esperando respuestas de campo `[sin verificar si ya llegaron]`.
- **`docs/FALLAS-PENDIENTES.md` (F-01 a F-04):** activas en `LESSONS.md` hasta cierre de Miguel.
