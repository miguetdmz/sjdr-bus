# STATE — SJDR Bus

**Última actualización:** 2026-12-25 (hora de México)

Foto actual del proyecto. Se sobrescribe al cerrar cada tarea; el historial lo guarda Git.
Decisiones: `docs/DECISIONES.md`. Plan y relevos anteriores: `docs/archivo/` (no se lee salvo que se pida).

## Estado actual
- **v0.17 lista en PR #21 (`v0.17/icono-midot`)** — Ícono oficial SJDR Bus con identidad MIDOT Lab:
  - Opción 1 (**Papel Editorial MIDOT**): fondo `#efede4`, 5 franjas de marca arriba, autobús en tinta `#151412` con parabrisas teal `#0b837d` y faros mostaza `#e2b100`.
  - Actualizados los 3 SVG maestros (`icono.svg`, `icono-maskable.svg`, `icono-sjdr-bus.svg`), los 4 PNG PWA (`apple-touch-icon.png` 180 px, `icono-192.png`, `icono-512.png`, `icono-maskable-512.png`) y los colores de arranque en `manifest.webmanifest`.
- **Versiones publicadas en `main`:** `v0.16` Mapa Vectorial OpenFreeMap 3× Retina + pulido móvil (PR #20 `15552fa`), `v0.15` (PR #19 `1efcd3d`), `v0.14` (PR #18 `5e9e417`), `v0.13` MIDOT Lab (PR #17 `c76e2d0`), `v0.12` (PR #15), `v0.11` (PR #14).
- **Sitio publicado:** https://sjdrbus-sjr.vercel.app (despliegue automático de Vercel desde `main`).

## Cómo se inspecciona hoy
- **En local / Antigravity:** `npm run verificar` (6/6: reglas, licencias, Biome, 19/19 unitarias, build Vite + worker MapLibre, PWA/SW) y `npm run navegador:todo` (10/10 Chrome Móvil + Safari iPhone WebKit).
- **En GitHub Actions (`verificar`):** suite completa (~1 min 48 s) incluyendo MobilityData GTFS, Playwright Chrome + Safari iPhone y Gitleaks.

## Siguiente paso
1. Revisar el nuevo ícono en **PR #21** / Vercel Preview y fusionar `v0.17` a `main`.
2. Al recibir datos reales de choferes (D-82, empezando por R24), cargar horarios y frecuencias reales en `estimador.json` para pasar de `EJEMPLO` a `DATO`.
3. Prueba real en calle en San Juan del Río (iPhone + Android como PWA instalada).

## Bloqueos / Decisiones pendientes
- **D-82 (datos de choferes, ruta 24):** esperando respuestas de campo `[sin verificar si ya llegaron]`.
