# STATE — SJDR Bus

**Última actualización:** 2026-12-30 (hora de México)

Foto actual del proyecto. Se sobrescribe al cerrar cada tarea; el historial lo guarda Git.
Decisiones: `docs/DECISIONES.md`. Plan y relevos anteriores: `docs/archivo/` (no se lee salvo que se pida).

## Estado actual
- **v0.22 (D-98, en Draft PR):** Desambiguación automática por sector de SJR (`Zona Oriente`, `Paseo Central`, `Centro`, `Poniente · Galerías`) + 35+ reglas de alias cotidianos y búsqueda multi-palabra (`Soriana Oriente`, `Aurrera Central`, `Elektra Oriente`, `Cine Oriente`, `IMSS 7`, `COBAQ 10`, `Comercial Mexicana`, `HEB`, `Farmacia Guadalajara`) + botón *«Sugerir lugar»* precargado al reporte anónimo cuando falta un lugar en OSM + Analítica anónima sin cookies (`/_vercel/insights/script.js`, \$0, respeta DNT).
- **Versiones publicadas en `main`:** `v0.21` Mega-Bloque movilidad 4 piezas con auditoría MIDOT (D-97, PR #26 `b20fcaf`), `v0.20` PWA pantalla completa + reporte anónimo en 2 toques conectado en vivo a Google Sheets (`HTTP 200 ok`, D-96, PR #25 `cd66f2f`), `v0.19` Look MIDOT completo (D-95, PR #24 `758c5e6`), `v0.18` cero encimes y ruta visible acostado (D-93/D-94, PR #23 `63390f4`), `v0.17` ícono oficial MIDOT (PR #21 `ac61c63`, favicon PR #22 `9c7939b`).
- **Sitio publicado:** https://sjdrbus-sjr.vercel.app (despliegue automático de Vercel desde `main`).

## Cómo se inspecciona hoy
- **En local / Antigravity:** `npm run verificar` (6/6: reglas, licencias, Biome, 22/22 unitarias, build Vite + worker MapLibre, PWA/SW) y `npm run navegador:todo` (126 casos: 63 Chrome Móvil + 63 Safari iPhone WebKit).
- **En GitHub Actions (`verificar`):** suite completa incluyendo MobilityData GTFS, Playwright Chrome + Safari iPhone y Gitleaks.

## Siguiente paso
1. Revisar Preview de `v0.22` (probar `Soriana Oriente`, `Aurrera Central`, `Sugerir Coppel`), activar **Web Analytics** en el panel de Vercel (1 clic, \$0) y fusionar el PR a `main`.
2. A partir del 4 ene 2027: presentar solicitud de transparencia a la AMEQ (`docs/gestiones/solicitud-transparencia-ameq.md`) y recopilar horarios reales con choferes (D-82, empezando por R24).
3. Opcional desde la Mac: consulta Overpass a OSM para sumar `Coppel`, `Home Depot` y `Sam's Club` con `osm_id` oficial.

## Bloqueos / Decisiones pendientes
- **Solicitud AMEQ (PNT):** pausada por días inhábiles hasta el 4 ene 2027.
- **D-82 (datos de choferes, ruta 24):** esperando respuestas de campo.
