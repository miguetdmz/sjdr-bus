# STATE — SJDR Bus

**Última actualización:** 2026-12-25 (hora de México)

Foto actual del proyecto. Se sobrescribe al cerrar cada tarea; el historial lo guarda Git.
Decisiones: `docs/DECISIONES.md`. Plan y relevos anteriores: `docs/archivo/` (no se lee salvo que se pida).

## Estado actual
- **v0.16 lista en PR #20 (`v0.16/mapa-gris-neutro`)** — Mapa vectorial OpenFreeMap 3× Retina + pulido móvil:
  - Mapa vectorial **OpenFreeMap** (`positron` claro / `dark` oscuro, Cloudflare CDN, \$0, sin API key, sin límites) sobre Leaflet mediante `maplibre-gl` (`BSD-3-Clause`) + `@maplibre/maplibre-gl-leaflet` (`ISC`), con respaldo automático a OSM raster si no hay WebGL.
  - Pulido móvil: eliminado el flash inicial del canvas de `MIDOT Lab`, barra de acciones del detalle simétrica (`← Rutas`, `Compartir`, `Fijar`, `×` a `36 px` en 1 línea), hoja de detalle más compacta (`44vh`) y tarjeta `Próximo` proporcionada para mostrar más mapa y dejar visible `Ida / Vuelta`.
- **Versiones publicadas en `main`:** `v0.15` (PR #19 `1efcd3d`), `v0.14` (PR #18 `5e9e417`), `v0.13` MIDOT Lab (PR #17 `c76e2d0`), `v0.12` (PR #15), `v0.11` (PR #14).
- **Sitio publicado:** https://sjdrbus-sjr.vercel.app (despliegue automático de Vercel desde `main`).

## Cómo se inspecciona hoy
- **En local / Antigravity:** `npm run verificar` (6/6: reglas, licencias, Biome, 19/19 unitarias, build Vite + worker MapLibre, PWA/SW), `npm run navegador:todo` (10/10 Chrome Móvil + Safari iPhone WebKit) y auditoría visual 3× Retina.
- **En GitHub Actions (`verificar`):** suite completa (~1 min 45 s) incluyendo MobilityData GTFS, Playwright Chrome + Safari iPhone y Gitleaks.

## Siguiente paso
1. Validar **PR #20** en Preview móvil y fusionar `v0.16` a `main`.
2. Al recibir datos reales de choferes (D-82, empezando por R24), cargar horarios y frecuencias reales en `estimador.json` para pasar de `EJEMPLO` a `DATO`.
3. Prueba real en calle en San Juan del Río (iPhone + Android como PWA instalada).

## Bloqueos / Decisiones pendientes
- **D-82 (datos de choferes, ruta 24):** esperando respuestas de campo `[sin verificar si ya llegaron]`.
