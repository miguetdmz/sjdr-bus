# STATE — SJDR Bus

**Última actualización:** 2026-12-26 (hora de México)

Foto actual del proyecto. Se sobrescribe al cerrar cada tarea; el historial lo guarda Git.
Decisiones: `docs/DECISIONES.md`. Plan y relevos anteriores: `docs/archivo/` (no se lee salvo que se pida).

## Estado actual
- **Look MIDOT, Entrega 1 «Que nada se encime» (D-93) y «La ruta siempre a la vista» acostado (D-94):** construidas en la rama `claude/entrega-1-nada-se-encime-1b4f1f`, sin integrar. Corrige 8 hallazgos de la auditoría de la v0.17 y agrega la prueba `pruebas-navegador/encimes.spec.mjs`.
- **Criterios fijados (D-93):** sin Silkscreen; botones «se ve 36, se toca 44»; letra mínima 13 px para decidir y 11 px en etiquetas y pie; franjas con los tonos de la app.
- **Versiones publicadas en `main`:** `v0.17` ícono oficial MIDOT (PR #21 `ac61c63`, y favicon en PR #22 `9c7939b`), `v0.16` mapa vectorial OpenFreeMap (PR #20 `15552fa`), `v0.15` (PR #19 `1efcd3d`), `v0.14` (PR #18 `5e9e417`), `v0.13` MIDOT Lab (PR #17 `c76e2d0`), `v0.12` (PR #15), `v0.11` (PR #14).
- **Sitio publicado:** https://sjdrbus-sjr.vercel.app (despliegue automático de Vercel desde `main`).

## Cómo se inspecciona hoy
- **En local / Antigravity:** `npm run verificar` (6/6: reglas, licencias, Biome, 19/19 unitarias, build Vite + worker MapLibre, PWA/SW) y `npm run navegador:todo` (52 casos: Chrome Móvil + Safari iPhone WebKit, con la prueba de encimes en 9 tamaños). En la Mac falla 1, «Compartir» en WebKit, también en la v0.17: ahí existe la hoja de compartir del sistema y la prueba espera que no exista `[causa por confirmar]`.
- **En GitHub Actions (`verificar`):** suite completa (~1 min 48 s) incluyendo MobilityData GTFS, Playwright Chrome + Safari iPhone y Gitleaks.

## Siguiente paso
1. Integrar la Entrega 1 (D-93 y D-94) y seguir con las entregas 2 (contraste, letra y toque), 3 (estados de error) y 4 (tarjeta única, etiquetas del mapa y movimiento).
2. Al recibir datos reales de choferes (D-82, empezando por R24), cargar horarios y frecuencias reales en `estimador.json` para pasar de `EJEMPLO` a `DATO`.
3. Prueba real en calle en San Juan del Río (iPhone + Android como PWA instalada).

## Bloqueos / Decisiones pendientes
- **D-82 (datos de choferes, ruta 24):** esperando respuestas de campo `[sin verificar si ya llegaron]`.
