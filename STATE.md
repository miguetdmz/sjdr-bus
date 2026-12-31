# STATE — SJDR Bus

**Última actualización:** 2026-12-30 (hora de México)

Foto actual del proyecto. Se sobrescribe al cerrar cada tarea; el historial lo guarda Git.
Decisiones: `docs/DECISIONES.md`. Plan y relevos anteriores: `docs/archivo/` (no se lee salvo que se pida).

## Estado actual
- **v0.21 (D-97, en Draft PR):** Mega-Bloque de movilidad de 4 piezas con auditoría estricta MIDOT D-93/D-95: (1) Avisos/desvíos comunitarios en vivo con caducidad automática (`datos/avisos.json` + `avisos.ts`); (2) Alerta de último camión ≤ 60 min antes del cierre en detalle y «Cerca de ti» (`alertaUltimoCamion`); (3) Buscador por alias cotidianos de SJR (`UAQ`, `terminal`, `seguro`, `itsjr`, `ut`, `galerias`, `ayuntamiento`, `zocalo`) sobre lugares reales de OSM/zonas; (4) Modo Viaje paso a paso 100 % local (`modo-viaje.ts`) con alerta ámbar 1 parada antes y soporte D-94 acostado.
- **Versiones publicadas en `main`:** `v0.20` PWA pantalla completa + reporte anónimo en 2 toques conectado en vivo a Google Sheets (`HTTP 200 ok`, D-96, PR #25 `cd66f2f`), `v0.19` Look MIDOT completo (D-95, PR #24 `758c5e6`), `v0.18` cero encimes y ruta visible acostado (D-93/D-94, PR #23 `63390f4`), `v0.17` ícono oficial MIDOT (PR #21 `ac61c63`, favicon PR #22 `9c7939b`), `v0.16` mapa vectorial OpenFreeMap (PR #20 `15552fa`).
- **Sitio publicado:** https://sjdrbus-sjr.vercel.app (despliegue automático de Vercel desde `main`).

## Cómo se inspecciona hoy
- **En local / Antigravity:** `npm run verificar` (6/6: reglas, licencias, Biome, 21/21 unitarias, build Vite + worker MapLibre, PWA/SW) y `npm run navegador:todo` (126 casos: 63 Chrome Móvil + 63 Safari iPhone WebKit; incluye `v021-movilidad.spec.mjs`, `feedback.spec.mjs`, `encimes.spec.mjs` y `legible.spec.mjs`).
- **En GitHub Actions (`verificar`):** suite completa incluyendo MobilityData GTFS, Playwright Chrome + Safari iPhone y Gitleaks.

## Siguiente paso
1. Valorar el Preview de `v0.21` (las 4 piezas juntas) en celular y escritorio, y fusionar su PR a `main`.
2. Bloque final (`v0.22`): activar Analítica anónima sin cookies (Vercel Web Analytics gratuito).
3. A partir del 4 ene 2027: presentar solicitud de transparencia a la AMEQ (`docs/gestiones/solicitud-transparencia-ameq.md`) y recopilar horarios reales con choferes (D-82, empezando por R24).

## Bloqueos / Decisiones pendientes
- **Solicitud AMEQ (PNT):** pausada por días inhábiles hasta el 4 ene 2027.
- **D-82 (datos de choferes, ruta 24):** esperando respuestas de campo.
