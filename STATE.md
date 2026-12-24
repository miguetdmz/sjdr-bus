# STATE — SJDR Bus

**Última actualización:** 2026-12-24 (hora de México)

Foto actual del proyecto. Se sobrescribe al cerrar cada tarea; el historial lo guarda Git.
Decisiones: `docs/DECISIONES.md`. Plan y relevos anteriores: `docs/archivo/` (no se lee salvo que se pida).

## Estado actual
- **v0.15 en PR #19 (`v0.15/compartir-acerca-y-orden`):**
  - Enlaces compartibles de ruta (`?ruta=U-001&sentido=ida`) + botón `Compartir` en el detalle (menú nativo móvil o copia al portapapeles con confirmación).
  - Modal **«Acerca de SJDR Bus»** (iniciativa ciudadana, tiempos estimados, privacidad total y uso offline) abierto desde el pie legal + aviso automático **`Sin conexión · usando datos guardados`**.
  - Higiene completada: `docs/DECISIONES.md` al día (`D-84` a `D-90`), `F-03`/`F-04` cerradas en CI y retiradas de `LESSONS.md`, y ramas viejas borradas (`origin/b4/d86-maqueta-transit`, `v0.14/pulido-midot`).
- **En `main`:** `v0.14` (PR #18 `5e9e417`), `v0.13` MIDOT Lab (PR #17 `c76e2d0`), `chore/migrar-lean` (PR #16), `v0.12` (PR #15), `v0.11` (PR #14).
- **Sitio publicado:** https://sjdrbus-sjr.vercel.app (despliegue automático de Vercel desde `main`).

## Cómo se inspecciona hoy
- **En local / Antigravity:** `npm run verificar` (6/6: reglas, licencias, Biome, 19/19 unitarias, build Vite, PWA/SW), `npm run navegador:todo` (Chrome Móvil + Safari iPhone WebKit) y auditoría visual real.
- **En GitHub Actions (`verificar`):** suite completa (~1 min 40 s) incluyendo MobilityData GTFS, Playwright Chrome + Safari iPhone y Gitleaks.

## Siguiente paso
1. Miguel valida `v0.15` en Vercel Preview e integra PR #19 a `main`.
2. Al recibir datos reales de choferes (D-82, empezando por R24), cargar horarios y frecuencias reales en `estimador.json` para pasar de `EJEMPLO` a `DATO`.

## Bloqueos / Decisiones pendientes
- **D-82 (datos de choferes, ruta 24):** esperando respuestas de campo `[sin verificar si ya llegaron]`.
