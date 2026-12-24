# STATE — SJDR Bus

**Última actualización:** 2026-12-24 (hora de México)

Foto actual del proyecto. Se sobrescribe al cerrar cada tarea; el historial lo guarda Git.
Decisiones: `docs/DECISIONES.md`. Plan y relevos anteriores: `docs/archivo/` (no se lee salvo que se pida).

## Estado actual
- **v0.14 publicada en `main`** (PR #18 «Pulido MIDOT Lab»):
  «Todas las rutas» en 2 columnas editoriales limpias (papel/carbón + placa de color SJR Bus por ruta),
  bloque de paradas `.detalle` armonizado en carbón/papel MIDOT (sin caja verdosa), pie legal más legible
  y firma retro Apple rayada `DEVELOPED BY [MIDOT Lab]` en píldora mostaza (ref. Tiny).
- **Versiones previas en `main`:** `v0.13` Look & Feel MIDOT Lab completo (PR #17 `c76e2d0`),
  `chore/migrar-lean` (PR #16 `a67c795`), `v0.12` (PR #15 `05d461b`), `v0.11` (PR #14 `3189c25`).
- **Sitio publicado:** https://sjdrbus-sjr.vercel.app (despliegue automático de Vercel desde `main`).

## Cómo se inspecciona hoy
- **En local / Antigravity:** `npm run verificar` (6/6: reglas, licencias, Biome, 19/19 unitarias, build Vite,
  PWA/SW), `npm run navegador:todo` (8/8 Chrome Móvil + Safari iPhone WebKit) y auditoría visual real.
- **En GitHub Actions (`verificar`):** suite completa (~1 min 42 s) incluyendo MobilityData GTFS, Playwright
  Chrome + Safari iPhone y Gitleaks.

## Siguiente paso
1. Recibir datos reales de tiempos de choferes (D-82, empezando por R24) y cargarlos en `estimador.json`.
2. Definir alcance de `v0.15` (datos de campo o mejoras que surjan del uso diario en producción).

## Bloqueos / Decisiones pendientes
- **`docs/DECISIONES.md`:** última entrada D-84 (v0.10–v0.14 pendientes de registrar si Miguel decide hacerlo).
- **D-82 (datos de choferes, ruta 24):** esperando respuestas de campo `[sin verificar si ya llegaron]`.
- **`docs/FALLAS-PENDIENTES.md` (F-01 a F-04):** activas en `LESSONS.md` hasta cierre de Miguel.
- **Ramas viejas en remoto/local:** limpieza solo con el sí de Miguel.
