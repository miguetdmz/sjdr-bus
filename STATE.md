# STATE — SJDR Bus

**Última actualización:** 2026-12-24 (hora de México)

Foto actual del proyecto. Se sobrescribe al cerrar cada tarea; el historial lo guarda Git.
Decisiones: `docs/DECISIONES.md`. Plan y relevos anteriores: `docs/archivo/` (no se lee salvo que se pida).

## Estado actual
- **v0.13 publicada en `main`** (PR #17 «Look & Feel MIDOT Lab completo · Claro y Oscuro · Pill Style»):
  paleta papel `#e4e1d6` / carbón `#171613`, geometría redondeada / pill style en toda la app, 5 franjas
  de marca MIDOT, CTA principal mostaza `#e2b100`, 12 fuentes locales SIL OFL (`Fraunces`, `Instrument Sans`,
  `Space Mono`) cacheadas en `sw.js`, colores de rutas SJR Bus intactos y pie `developed by MIDOT Lab`.
- **Versiones previas en `main`:** `chore/migrar-lean` (PR #16 `a67c795`), `v0.12` (PR #15 `05d461b`),
  `v0.11` (PR #14 `3189c25`).
- **Sitio publicado:** https://sjdrbus-sjr.vercel.app (despliegue automático de Vercel desde `main`).

## Cómo se inspecciona hoy (presupuesto \$0)
- **GitHub Actions:** minutos mensuales de cómputo temporalmente agotados (repo privado).
- **Equivalente 100 % CI en Antigravity (verificado antes de liberar v0.13):**
  `npm run verificar` (6/6: reglas, licencias, Biome, 19/19 unitarias, build Vite, PWA/SW),
  `npm run test:gtfs` (2/2 validador oficial MobilityData) y `npm run navegador:todo`
  (8/8 en Chrome Móvil y Safari iPhone WebKit) + auditoría visual real en `390×664` y `1280×800`.

## Siguiente paso
1. Recibir datos reales de tiempos de choferes (D-82, empezando por R24) y cargarlos en `estimador.json`.
2. Definir alcance de `v0.14` (p. ej. B13/datos de campo o mejoras que surjan del uso diario en producción).

## Bloqueos / Decisiones pendientes
- **Minutos de GitHub Actions agotados:** se renuevan al inicio del ciclo mensual (o son ilimitados gratis
  si Miguel decide hacer público el repositorio open source).
- **`docs/DECISIONES.md`:** última entrada D-84 (v0.10–v0.13 pendientes de registrar si Miguel decide hacerlo).
- **D-82 (datos de choferes, ruta 24):** esperando respuestas de campo `[sin verificar si ya llegaron]`.
- **`docs/FALLAS-PENDIENTES.md` (F-01 a F-04):** activas en `LESSONS.md` hasta cierre de Miguel.
- **Ramas viejas en remoto/local:** limpieza solo con el sí de Miguel.
