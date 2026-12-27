# STATE — SJDR Bus

**Última actualización:** 2026-12-26 (hora de México)

Foto actual del proyecto. Se sobrescribe al cerrar cada tarea; el historial lo guarda Git.
Decisiones: `docs/DECISIONES.md`. Plan y relevos anteriores: `docs/archivo/` (no se lee salvo que se pida).

## Estado actual
- **Look MIDOT v0.19 (D-95):** construidos en un solo bloque los 22 hallazgos que faltaban de la auditoría. Sin publicar hasta integrar su PR.
- **Criterios del look (D-93):** sin Silkscreen; botones «se ve 36, se toca 44»; letra mínima 13 px para decidir y 11 px en etiquetas y pie; franjas con los tonos de la app. Los vigila `pruebas-navegador/legible.spec.mjs`.
- **Versiones publicadas en `main`:** `v0.18` nada se encima y la ruta siempre a la vista acostado (D-93 y D-94, PR #23 `63390f4`), `v0.17` ícono oficial MIDOT (PR #21 `ac61c63`, y favicon en PR #22 `9c7939b`), `v0.16` mapa vectorial OpenFreeMap (PR #20 `15552fa`), `v0.15` (PR #19 `1efcd3d`), `v0.14` (PR #18 `5e9e417`), `v0.13` MIDOT Lab (PR #17 `c76e2d0`), `v0.12` (PR #15), `v0.11` (PR #14).
- **Sitio publicado:** https://sjdrbus-sjr.vercel.app (despliegue automático de Vercel desde `main`).

## Cómo se inspecciona hoy
- **En local / Antigravity:** `npm run verificar` (6/6: reglas, licencias, Biome, 19/19 unitarias, build Vite + worker MapLibre, PWA/SW) y `npm run navegador:todo` (106 casos: 53 en Chrome Móvil y 53 en Safari iPhone WebKit; incluye encimes en 10 tamaños y legibilidad en 4). En la Mac falla 1, «Compartir» en WebKit, también en la v0.18; en GitHub Actions pasa `[causa por confirmar]`.
- **En GitHub Actions (`verificar`):** suite completa incluyendo MobilityData GTFS, Playwright Chrome + Safari iPhone y Gitleaks.

## Siguiente paso
1. Integrar el PR de la v0.19 (D-95) y revisar la página 404 en el preview de Vercel.
2. Al recibir datos reales de choferes (D-82, empezando por R24), cargar horarios y frecuencias reales en `estimador.json` para pasar de `EJEMPLO` a `DATO`.
3. Prueba real en calle en San Juan del Río (iPhone + Android como PWA instalada).

## Bloqueos / Decisiones pendientes
- **D-82 (datos de choferes, ruta 24):** esperando respuestas de campo `[sin verificar si ya llegaron]`.
