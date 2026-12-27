# Licencias de dependencias

Regla: dependencias directas solo con licencia MIT, BSD, ISC o Apache-2.0. Cada una
se anota aquí con su versión y para qué se usa. `scripts/licencias.mjs` lo
comprueba en cada `npm run verificar`: falla si una dependencia directa de
`package.json` tiene otra licencia o no aparece en esta tabla (primera
columna, con el nombre exacto del paquete).

| Dependencia | Versión | Licencia | Uso |
|---|---|---|---|
| leaflet | 1.9.4 | BSD-2-Clause | Mapa de la app (D-04) |
| vite | 8.3.8 | MIT | Servidor de desarrollo y compilación de la app (solo desarrollo) |
| typescript | 5.9.3 | Apache-2.0 | Revisión de tipos del código de la app (solo desarrollo) |
| @types/leaflet | 1.9.22 | MIT | Tipos de Leaflet para TypeScript (solo desarrollo) |
| @playwright/test | 1.63.0 | Apache-2.0 | Pruebas en navegador a 390 px (M-08) y conversión de los íconos a PNG (M-07). Solo desarrollo. Trae `playwright` y `playwright-core` (Apache-2.0) |
| @biomejs/biome | 2.6.10 | MIT OR Apache-2.0 | Linter y formateador de código TypeScript/JS/CSS (solo desarrollo) |
| maplibre-gl | 6.23.1 | BSD-3-Clause | Motor vectorial WebGL para mapas nítidos 3× Retina (Camino 1 · OpenFreeMap) |
| @maplibre/maplibre-gl-leaflet | 0.1.4 | ISC | Capa de enlace para montar teselas vectoriales MapLibre dentro de Leaflet |

Herramientas que no son dependencias de `package.json` (se descargan o instalan
aparte; no se suben al repositorio):

| Herramienta | Versión | Licencia | Uso |
|---|---|---|---|
| Validador GTFS de MobilityData (`gtfs-validator-cli.jar`) | 8.0.1 | Apache-2.0 | Revisa el feed GTFS-SJR en la puerta de calidad. Lo descarga `scripts/validar-gtfs.mjs` de la página oficial de versiones de MobilityData en GitHub y comprueba su huella SHA-256 |
| Java (OpenJDK) | 21 en GitHub Actions; 27 en la computadora de Miguel (Homebrew, `brew install openjdk`) | GPL-2.0 con «Classpath Exception» | Solo para correr el validador. No se distribuye con el proyecto |
| gitleaks | 8.x | MIT | Busca secretos en la puerta de calidad |
| Chromium de Playwright | el que pide @playwright/test 1.63.0 | BSD-3-Clause | Navegador de las pruebas de M-08 y de `scripts/iconos-pwa.mjs`. Se instala gratis con `npx playwright install chromium`; no se sube al repositorio |

Servicios y datos de terceros (no son dependencias de código):

| Servicio | Licencia o política | Uso |
|---|---|---|
| OpenFreeMap (`tiles.openfreemap.org`) | MIT (servidor y estilos); datos OpenStreetMap (ODbL); gratuito sin API key con atribución | Teselas vectoriales `positron` (claro) y `dark` (oscuro) para nitidez Retina y carga rápida |
| OpenStreetMap (datos y teselas) | ODbL; política de uso de teselas | Base de datos y trazos; respaldo automático raster si el navegador no tiene WebGL |
| OSRM público | Servicio de cortesía, sin garantía | Solo al construir el dato (HANDOFF §11.6) |
| Nominatim | Política de uso: máximo 1 petición por segundo | Solo al construir el dato |
| Overpass API | Política de uso justa | Solo al construir el dato |

Tipografías locales empaquetadas en `web/public/fuentes/` (archivos `.woff2`, cero peticiones a Google Fonts en vivo; aprobadas por Miguel para el look MIDOT Lab v0.13):

| Tipografía | Peso(s) | Licencia | Uso |
|---|---|---|---|
| Fraunces (Undercase Type) | 900 | SIL OFL 1.1 | Títulos y cifras destacadas (minutos) |
| Instrument Sans (Rodrigo Fuenzalida / Instrument) | 400, 600, 700 | SIL OFL 1.1 | Texto general e interfaz |
| Space Mono (Colophon Foundry) | 400, 700 | SIL OFL 1.1 | Etiquetas técnicas, botones y chips (`ESTIMADO`, `EJEMPLO`) |
