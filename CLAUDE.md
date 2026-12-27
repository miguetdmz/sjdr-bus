# SJDR Bus · Guía del repositorio (Claude Code / Antigravity / contribuidores)

> Reglas globales en `AGENTS.md` (cargadas en Claude Code vía `~/.claude/standards.md`; no usar `@AGENTS.md` para no duplicar contexto). Estado vigente en `STATE.md` y lecciones activas en `LESSONS.md`.

App ciudadana y de código abierto para consultar rutas y tiempos **estimados** de autobús urbano en San Juan del Río, Querétaro.

## 1. Stack real y arquitectura

- **No usa React ni Next.js.** Es una **PWA estática en TypeScript puro + Vite + Leaflet** sin servidor backend ni APIs en vivo.
- **Fuente de verdad de datos (`datos/`):** feed `datos/gtfs-sjr/`, fichas `datos/fichas/`, parámetros `datos/estimador/` y cachés guardadas en `datos/cache/`.
- **Pipeline en tiempo de build:** `scripts/datos-app.mjs` compila `datos/` hacia `web/public/datos/*.json`.
- **Frontend (`web/`):**
  - [web/index.html](web/index.html) y [web/src/estilos.css](web/src/estilos.css) (hoja única con *design tokens* del look MIDOT Lab, D-88 a D-95: papel / carbón, tinta, mostaza y 5 franjas, más el teal de las rutas).
  - [web/src/main.ts](web/src/main.ts) (orquestador), [web/src/mapa-base.ts](web/src/mapa-base.ts) (Leaflet, encuadres, GPS y paradas de referencia), [web/src/panel-nav.ts](web/src/panel-nav.ts) (Bottom Sheet móvil / cajón escritorio + filtro de rutas).
  - [web/src/cercana.ts](web/src/cercana.ts) (Bottom Sheet A1 «Cerca de ti»), [web/src/transit-ui.ts](web/src/transit-ui.ts) (insignias B2, swipe/2 puntos, próximas 3 salidas, conexiones y rutas fijadas), [web/src/rutas-mapa.ts](web/src/rutas-mapa.ts), [web/src/autobus.ts](web/src/autobus.ts), [web/src/ficha-est.ts](web/src/ficha-est.ts), [web/src/calcula.ts](web/src/calcula.ts) + [web/src/calcula-plan.ts](web/src/calcula-plan.ts), [web/src/estimador.ts](web/src/estimador.ts) y [web/src/hora.ts](web/src/hora.ts).
  - Utilidades compartidas: [web/src/geo.ts](web/src/geo.ts), [web/src/dom.ts](web/src/dom.ts), [web/src/datos.ts](web/src/datos.ts), [web/src/iconos.ts](web/src/iconos.ts).
- **Despliegue (`vercel.json`):** `"framework": null`, corre `npm run build` y sirve `web/dist/` como sitio estático con Service Worker (`web/sw-plantilla.js`).

## 2. Principios que no se negocian

1. **Honestidad del dato:** nunca se inventan coordenadas, recorridos ni tiempos en tiempo real. Todo tiempo calculado lleva etiqueta `ESTIMADO` (y `EJEMPLO` cuando usa parámetros de muestra).
2. **Costo \$0 y cero Google:** mapa con Leaflet + OpenStreetMap (atribución visible siempre en `#pie`). La app **nunca** llama en vivo a Google Maps, Google Fonts, OSRM, Nominatim ni Overpass (`scripts/reglas.mjs` lo bloquea).
3. **Privacidad:** sin cookies de rastreo ni servidores propios. La ubicación GPS y las rutas fijadas/recientes se quedan solo en el dispositivo.
4. **Licencias open source:** dependencias directas solo MIT, BSD, ISC o Apache-2.0, documentadas en `docs/LICENCIAS.md` (`scripts/licencias.mjs` lo verifica).
5. **Seguridad:** nunca subir secretos, archivos `.env`, llaves CSRF ni la carpeta ignorada `referencias/`.

## 3. Plan de Control (pruebas rápidas y pragmáticas)

No agregues pruebas por número de ticket ni atadas a `docs/maquetas/` ni a clases CSS internas. El Plan de Control protege 5 pilares reales:

1. **Reglas y licencias:** `npm run reglas && npm run licencias`
2. **Linter (Biome):** `npm run lint` (`biome.json`)
3. **Pruebas unitarias rápidas (`npm test`, ~2 s):**
   - `scripts/pruebas/datos-contrato.test.mjs`
   - `scripts/pruebas/estimador.test.mjs` (motor de tiempos + reloj de San Juan `ahoraSJR`)
   - `scripts/pruebas/calcula-plan.test.mjs` (planeador de viajes)
   - `scripts/pruebas/reglas.test.mjs` y `scripts/pruebas/licencias.test.mjs`
4. **Build + revisión PWA Android/iOS:** `npm run build && node scripts/revisar-compilacion.mjs`
5. **E2E en navegador móvil (Chrome + Safari iPhone WebKit) y GTFS oficial:**
   - `npm run navegador` (Chrome móvil; incluye `encimes.spec.mjs`, que nada se tape, y `legible.spec.mjs`, letra, contraste, zona de toque y avisos de falla)
   - `npm run navegador:safari` (Safari iPhone WebKit)
   - `npm run navegador:todo` (ambos, incluye 320 px, 390 px, acostado y computadora)
   - `npm run test:gtfs` (validador oficial MobilityData en Java; corre en GitHub Actions CI)

## 4. Comandos del día a día

| Comando | Qué hace |
|---|---|
| `npm run dev` | Regenera JSONs y abre servidor local de Vite |
| `npm run verificar` | Puerta local rápida (~8 s, corre en `pre-push`): reglas, licencias, Biome, unitarias, build y PWA |
| `npm run navegador` | Recorridos E2E en Chrome móvil |
| `npm run navegador:todo` | Recorridos E2E en Chrome móvil + Safari iPhone (WebKit) |
| `npm run format` | Formatea el código con Biome |

## 5. Forma de trabajar (compatible con Antigravity y Claude Code)

- Trabajar siempre en ramas (`git checkout -b ...`) e integrar a `main` mediante Pull Request revisado por Miguel.
- No hace falta llevar archivos de relevo ni duplicar `web/src/` dentro de `docs/maquetas/`: usa ramas de Git y commits pequeños y claros.
- **En local corre solo `npm run verificar` (~8 s):** lo dispara `.githooks/pre-push`; `.githooks/pre-commit` revisa secretos con `gitleaks` (< 1 s). Ambos se activan una vez con `git config core.hooksPath .githooks`.
- **La suite completa de navegadores (`npm run navegador:todo`) y el validador GTFS corren en GitHub Actions**, no en la Mac. Antes de pedir revisión, confirmar que la CI del PR esté en verde.
- Los cambios solo de `**/*.md` o `docs/**` saltan en la CI Java, build y Playwright; siempre corren `gitleaks` y `npm run reglas`.
