# STATE — SJDR Bus

**Última actualización:** 2026-12-30 (hora de México)

Foto actual del proyecto. Se sobrescribe al cerrar cada tarea; el historial lo guarda Git.
Decisiones: `docs/DECISIONES.md`. Plan y relevos anteriores: `docs/archivo/` (no se lee salvo que se pida).

## Estado actual
- **v0.20 (D-96, en Draft PR):** PWA pantalla completa (*edge-to-edge* detrás de la barra de estado iOS/Android con degradado superior solo en `standalone`) + Reporte ciudadano 100 % anónimo en 2 toques (iconos SVG MIDOT Lab, cero emojis, 4 categorías con cuadritos rápidos dinámicos, anti-spam honeypot + 30 s, envío a Google Sheet vía `VITE_FEEDBACK_URL`).
- **Versiones publicadas en `main`:** `v0.19` Look MIDOT completo (D-95, PR #24 `758c5e6`), `v0.18` cero encimes y ruta visible acostado (D-93/D-94, PR #23 `63390f4`), `v0.17` ícono oficial MIDOT (PR #21 `ac61c63`, favicon PR #22 `9c7939b`), `v0.16` mapa vectorial OpenFreeMap (PR #20 `15552fa`), `v0.15` (PR #19 `1efcd3d`), `v0.14` (PR #18 `5e9e417`), `v0.13` MIDOT Lab (PR #17 `c76e2d0`).
- **Sitio publicado:** https://sjdrbus-sjr.vercel.app (despliegue automático de Vercel desde `main`).

## Cómo se inspecciona hoy
- **En local / Antigravity:** `npm run verificar` (6/6: reglas, licencias, Biome, 19/19 unitarias, build Vite + worker MapLibre, PWA/SW) y `npm run navegador:todo` (120 casos: 60 en Chrome Móvil y 60 en Safari iPhone WebKit; incluye `feedback.spec.mjs`, `encimes.spec.mjs` y `legible.spec.mjs`).
- **En GitHub Actions (`verificar`):** suite completa incluyendo MobilityData GTFS, Playwright Chrome + Safari iPhone y Gitleaks.

## Siguiente paso
1. Conectar `VITE_FEEDBACK_URL` en Vercel (Google Apps Script → Google Sheet de 5 columnas) y revisar el Preview de `v0.20` en iPhone real (incluyendo botón Compartir y PWA instalada pantalla completa).
2. A partir del 4 ene 2027: presentar solicitud de transparencia a la AMEQ (`docs/gestiones/solicitud-transparencia-ameq.md`) y recopilar horarios reales con choferes (D-82, empezando por R24).
3. Siguientes bloques de producto (Bloque 2: alertas/desvíos comunitarios; Bloque 3: mejoras de accesibilidad/offline).

## Bloqueos / Decisiones pendientes
- **Solicitud AMEQ (PNT):** pausada por días inhábiles hasta el 4 ene 2027.
- **D-82 (datos de choferes, ruta 24):** esperando respuestas de campo.
