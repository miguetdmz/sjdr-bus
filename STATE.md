# STATE — SJDR Bus

**Última actualización:** 2026-12-07 (7:55 pm, hora de México)

Foto actual del proyecto. Se sobrescribe al cerrar cada tarea; el historial lo guarda Git.
Decisiones: `docs/DECISIONES.md`. Plan y relevos anteriores: `docs/archivo/` (no se lee salvo que se pida).

## Estado actual
- **v0.12 publicada en `main`** (commit `05d461b`, PR #15 «Modo Oscuro Pizarra Teal, limpieza de barra y
  CTA Ver camiones cerca de mí», integrado el 7 dic 2026). Antes: v0.11 «Rediseño Transit» (PR #14) y
  v0.10 «Recorrido de usuario» (PR #13).
- **CI de `main` en verde** tras el PR #15: corrida 47953751309 de «Puerta de calidad», 1 min 42 s.
- **Sitio publicado:** https://sjdrbus-sjr.vercel.app responde 200 (revisado el 7 dic 2026, 7:55 pm).
- **En curso:** PR en borrador `chore/migrar-lean` (toques finales del cambio Lean: `AGENTS.md`,
  `STATE.md`, `LESSONS.md`, `pre-commit` con gitleaks, CI que salta lo pesado en cambios de puros
  documentos, y `PLAN.md`, `RELEVO.md` y `COLA-NOCTURNA.md` archivados en `docs/archivo/`).

## Cómo se inspecciona hoy
- **En la Mac:** `pre-commit` (gitleaks) y `pre-push` (`npm run verificar`, ~8 s).
- **En GitHub Actions:** suite completa (reglas, licencias, Biome, unitarias, validador GTFS, build,
  PWA, Chrome y Safari iPhone, gitleaks). El check `verificar` es obligatorio para integrar a `main`.

## Siguiente paso
1. Miguel revisa e integra el PR `chore/migrar-lean`. Terminado cuando: CI en verde y `main` contiene
   `AGENTS.md`, `STATE.md` y `LESSONS.md`.
2. Miguel define el alcance de la siguiente versión (v0.13). Terminado cuando: hay un plan corto con
   criterio verificable y su sí.

## Bloqueos / Decisiones pendientes
- **`docs/DECISIONES.md` va atrasado:** su última entrada es D-84 y su encabezado aún dice «PROPUESTA
  (sin construir)», aunque v0.10 ya se integró (PR #13). v0.11 y v0.12 no tienen entrada. Falta que
  Miguel decida si se registran (lo cosecha Second Brain).
- **D-82 (datos de choferes, ruta 24):** PROPUESTA sin construir; al 3 dic 2026 esperaba respuestas
  del chofer `[sin verificar si ya llegaron]`.
- **`docs/FALLAS-PENDIENTES.md` (F-01 a F-04):** la revisión del domingo 29 nov no quedó registrada;
  las cuatro están como activas en `LESSONS.md` hasta que Miguel decida.
- **Ramas locales ya integradas o viejas** (`b3/…`, `b4/…`, 6 en total): limpieza solo con el sí de
  Miguel.
