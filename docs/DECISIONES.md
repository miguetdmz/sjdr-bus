# Bitácora de decisiones

Registro de cada decisión que completa o se aparta de `docs/HANDOFF.md`. Una
decisión registrada aquí **manda sobre el HANDOFF**. Cada línea del HANDOFF
que se corrigió lleva la marca `[CORREGIDO → D-xx]`.

Formato: número · fecha · qué se decidió · por qué · quién lo decidió · dónde
impacta. Estado: **VIGENTE**, **PROPUESTA** (Claude la propone; rige
provisionalmente solo donde se indica) o **PENDIENTE** (falta la decisión de
Miguel).

---

## D-01 · 16 nov 2026 · El trabajo de la práctica es referencia, no base · VIGENTE
- **Decisión:** el handoff de la práctica es el contrato de origen (`docs/HANDOFF.md`)
  y su mockup es referencia visual y de datos. No se reutiliza su código como
  base. Todo dato que venga de la práctica se cruza contra `docs/REVISION-HANDOFF.md`.
- **Por qué:** la inspección encontró 21 hallazgos, 6 críticos.
- **Decidió:** Miguel (tomar el trabajo de la práctica "como si fuera un intern"), al aprobar el
  plan de B0.
- **Impacta:** todo el proyecto.

## D-02 · 16 nov 2026 · Nombre de trabajo «SJDRbus»; sin la marca Qrobús · CERRADA por D-28 (nombre visible «SJDR Bus»)
- **Decisión:** el proyecto se llama provisionalmente SJDRbus (repositorio
  `sjdrbus-sjr`). La app no usa «Qrobús» en su nombre ni en su interfaz.
- **Por qué:** Qrobús es marca del Gobierno del Estado; la regla 5 del HANDOFF
  prohíbe dar a entender que existe un "Qrobús SJR".
- **Decidió:** Claude propone; Miguel elige el nombre visible.
- **Impacta:** README, interfaz (B2), repositorio de GitHub.

## D-03 · 16 nov 2026 · Un solo repositorio con datos y app · VIGENTE
- **Decisión:** un repositorio con `datos/gtfs-sjr/` (el feed) y `web/` (la
  app). El feed se separa a su propio repositorio cuando se publique para
  terceros (Google Maps).
- **Por qué:** con un solo responsable, dos repositorios duplican la
  administración sin beneficio todavía. Las licencias se separan por carpeta.
- **Decidió:** Miguel, al aprobar el plan de B0.
- **Impacta:** estructura del repositorio.

## D-04 · 16 nov 2026 · App web estática: Vite + TypeScript + Leaflet · VIGENTE (stack, D-21; hosting Vercel, D-26)
- **Decisión:** PWA estática, sin framework pesado ni backend hasta la Fase 4.
  Hosting gratuito (Vercel, como Avisos SJDR, o Cloudflare Pages); se decide en
  B2.
- **Por qué:** la app solo lee archivos del feed ya construidos; no necesita
  servidor. Leaflet directo, sin envoltorios.
- **Decidió:** Claude propone; Miguel confirmó el stack el 17 nov 2026
  (D-21). El hosting sigue sin decidir: nada se despliega todavía.
- **Impacta:** `web/`.

## D-05 · 16 nov 2026 · Licencias: MIT para código, ODbL para datos · VIGENTE
- **Decisión propuesta:** código bajo MIT (`LICENSE`); datos del GTFS-SJR
  bajo ODbL 1.0 (`datos/LICENSE`).
- **Por qué:** los trazos se calculan sobre OpenStreetMap, y la ODbL obliga a
  compartir con la misma licencia lo que se derive de ella.
- **Decidió:** Miguel, 17 nov 2026 (aprobó el paquete recomendado de
  decisiones para destrabar B1).
- **Impacta:** `LICENSE`, `datos/LICENSE`, README.

## D-06 · 16 nov 2026 · Rutas piloto: 001, 002, 005, 012 y 040 · VIGENTE
- **Decisión:** las que se propusieron en la práctica: 001, 002, 005, 012 y 040.
- **Decidió:** Miguel, 17 nov 2026 (paquete recomendado).
- **Impacta:** B3 (trazos nivel B).

## D-07 · 16 nov 2026 · Moovit solo como guía de campo · VIGENTE · AJUSTADA por D-22
- **Decisión:** las listas de paradas de Moovit **no** se copian al
  repositorio. Sirven para planear el trabajo de campo y para revisar. Al
  repositorio solo entran las cifras resumen por sentido de HANDOFF §5.1
  (conteo de paradas, duración y horario), con la etiqueta «referencia
  Moovit» y su fecha. El inventario de 42 rutas sale del listado oficial
  (qrobus.gob.mx/Rutas). Paradas y trazos salen de OSM, de recorridos de
  campo o de la AMEQ.
- **Medida provisional (vigente):** `referencias/` está en `.gitignore`.
- **Por qué:** los términos de uso de Moovit restringen extraer sus datos; el
  mockup trae listas completas de 39 rutas. No es opinión legal: se puede
  sumar a la revisión del abogado de Avisos SJDR.
- **Decidió:** Miguel, 17 nov 2026 (paquete recomendado).
- **Impacta:** B1 (qué entra a `stops.txt`), README.

## D-08 · 16 nov 2026 · Claves distintas para la 23 urbana y la 023 intermunicipal · VIGENTE
- **Decisión:** el número visible (`route_short_name`) se conserva tal como
  en el inventario; el identificador interno (`route_id`) lleva prefijo de tipo
  para que nunca choquen: `U-` para urbanas e `I-` para intermunicipales,
  seguido del número tal como aparece en el inventario (`U-001`, `U-009B`,
  `U-23`, `I-062`, `I-023`).
- **Por qué:** «23» y «023» son el mismo número; además JavaScript ordena las
  claves numéricas antes que las de texto, lo que desordenaría el selector.
- **Decidió:** Miguel, 17 nov 2026 (paquete recomendado).
- **Impacta:** `routes.txt`, selector.

## D-09 · 16 nov 2026 · Fechas en hora de México · VIGENTE
- **Decisión:** toda fecha del proyecto (fichas, changelog, reportes) se
  anota en hora de la Ciudad de México.
- **Por qué:** el mockup de la práctica anotó «17 nov» un 16 nov por usar hora UTC.
- **Decidió:** Claude, como regla de forma.

## D-10 · 16 nov 2026 · Turno nocturno con PR en borrador · VIGENTE
- **Decisión:** el trabajo autónomo corre como rutina programada en la nube.
  Toma una tarea **APROBADA** de `docs/COLA-NOCTURNA.md`, trabaja en una rama
  y deja un PR en borrador. Nunca integra, publica, despliega ni gasta.
- **Por qué:** Miguel quiere que el proyecto avance de noche sin perder el
  control de calidad: nada llega a `main` sin su revisión.
- **Decidió:** Miguel, al aprobar el plan de B0.
- **Configuración (16 nov 2026):** rutina en la nube «Turno nocturno SJDRbus»,
  todos los días a las 12:00 am hora de México (cron `0 6 * * *` en UTC; antes 1:00 am, adelantado por Miguel el 17 nov 2026),
  modelo Opus 5.5, sin conectores. Se administra en
  https://claude.ai/code/routines/trig_01TQ5dA2RtFfQaYGVmwgvYJY (pausar,
  editar o borrar). La Claude GitHub App está instalada solo en este
  repositorio (GitHub → Settings → Applications → Claude → Configure).

## D-11 · 16 nov 2026 · Puerta de calidad desde el primer día · VIGENTE
- **Decisión:** `npm run verificar` corre las reglas automáticas del proyecto
  (`scripts/reglas.mjs`) y gitleaks. Corre antes de cada push y en GitHub
  Actions. Crece con cada bloque (pruebas, validador GTFS).
- **Por qué:** convertir las lecciones de la práctica en pruebas (a prueba de
  errores).
- **Decidió:** Miguel, al aprobar el plan de B0.

## D-12 · 17 nov 2026 · Turno nocturno por lotes · VIGENTE
- **Decisión:** Miguel aprueba un bloque completo de tareas de una vez. Cada
  noche el turno avanza en orden por las tareas APROBADAS, con un commit por
  tarea; no empieza tareas después de las 3:30 am, cierra antes de las 4:00 am
  (o al terminar el bloque) y deja **un PR por
  noche**. Si el PR de la noche anterior sigue abierto, trabaja encima de él
  (máximo 3 noches encadenadas sin revisión; luego se pausa). Al terminar el
  bloque se detiene hasta que Miguel apruebe el siguiente.
- **Por qué:** que el proyecto avance sin consultar a Miguel por cada tarea,
  sin perder su aprobación por bloque.
- **Decidió:** Miguel, 17 nov 2026.
- **Impacta:** `docs/COLA-NOCTURNA.md`, rutina de las 12:00 am.

## D-13 · 17 nov 2026 · Inspección de salida a las 4:15 am · VIGENTE
- **Decisión:** una segunda rutina, independiente de la que construye, revisa
  cada mañana el PR de la noche: corre la puerta de calidad, compara el
  trabajo contra las reglas y deja un comentario LIBERADO o RETENIDO que
  empieza con el reporte de 5 líneas para Miguel. No cambia código ni
  integra nada.
- **Por qué:** el operador no se inspecciona a sí mismo; Miguel encuentra el
  reporte listo temprano (horario ajustado por Miguel el 17 nov 2026: el turno
  cierra a las 4:00 am y el inspector entra a las 4:15 am).
- **Decidió:** Miguel, 17 nov 2026.
- **Configuración (17 nov 2026):** rutina «Inspector matutino SJDRbus», todos
  los días a las 4:15 am hora de México (cron `15 10 * * *` en UTC), Opus 5.5,
  sin conectores y sin herramientas para editar archivos:
  https://claude.ai/code/routines/trig_01F8RbVpgf3NtuUeMe63nZa7

## D-14 · 17 nov 2026 · Orden: B1 por lotes, después el mockup navegable · VIGENTE
- **Decisión:** primero se terminan los datos de B1; después se construye el
  mockup navegable (B2a) ya con esos datos. La app será primero web
  instalable (PWA) y después se empaquetará para iOS y Android con
  Capacitor (MIT). Publicar en tiendas tiene costo y queda fuera del
  presupuesto $0 hasta que Miguel lo decida.
- **Por qué:** un mockup con datos de demostración no sería completo ni
  cercano a lo real (Miguel).
- **Decidió:** Miguel, 17 nov 2026.

## D-15 · 17 nov 2026 · «Calcula tu ruta» es parte integral de la app · VIGENTE (alcance) · PROPUESTA (lugar en el plan)
- **Decisión (Miguel):** la app debe incluir un calculador de viajes: la
  persona dice dónde está y a dónde va (p. ej. Loma Alta → Central de
  Autobuses) y la app le dice qué ruta o qué combinación de rutas tomar y
  dónde transbordar, también cuando no hay camión directo. No es un extra:
  es parte integral de la app. El HANDOFF no lo contemplaba.
- **Por qué:** es lo que hoy no existe para San Juan del Río (Miguel).
- **Propuesta de Claude (falta el sí de Miguel):**
  - Bloque propio **B6 · Calcula tu ruta** en `docs/PLAN.md`, después de B4.
  - Se calcula en el teléfono, sobre el GTFS-SJR ya guardado: sin servidor,
    sin servicios en vivo y sin costo (reglas 3 y 7).
  - Insumo que hoy falta: las paradas de cada ruta **en orden y por
    sentido**. Sin ese dato no se puede saber dónde se cruzan dos rutas. Por
    eso las paradas (pregunta 1 de la cola) pasan a ser el dato crítico.
  - Primera versión honesta: «qué rutas tomar y dónde transbordar», con
    tiempos en ruta **ESTIMADO**. Sin frecuencia verificada no se calcula la
    espera en el transbordo (HANDOFF §5.2).
  - El mockup navegable (B2a) reserva su lugar como segundo modo, sin quitar
    la primera pantalla de mapa + selector + sentido (regla 5).
- **Decidió:** Miguel, 17 nov 2026 (alcance). Lugar en el plan: pendiente.
- **Impacta:** `docs/PLAN.md` (B6), B2a (navegación), prioridad de las
  paradas en B1.

## D-16 · 17 nov 2026 · Paradas desde OpenStreetMap, en cuarentena · VIGENTE
- **Decisión:** se aprueba la tarea N-08: traer de OpenStreetMap (Overpass,
  una sola consulta acotada a San Juan del Río, guardada en caché en el
  repositorio) las paradas de autobús que ya existen y armar `stops.txt`.
  Cada parada lleva su identificador de OSM, fuente, fecha y la marca **POR
  VERIFICAR EN CAMPO**. No se asignan a rutas, no se ordenan y no se mueve
  ninguna coordenada.
- **Por qué:** las paradas son el dato crítico (D-15) y esperar al campo o a
  la AMEQ puede tardar semanas. Entran como materia prima en cuarentena: en
  el almacén, pero sin liberar.
- **Decidió:** Miguel, 17 nov 2026 (pregunta 1 de B1).
- **Impacta:** `docs/COLA-NOCTURNA.md` (N-08 pasa a APROBADA),
  `datos/gtfs-sjr/stops.txt`, B2a.

## D-17 · 17 nov 2026 · Vigencia del feed: 6 meses · VIGENTE
- **Decisión:** el feed v0.1 vale del 17 nov 2026 al 16 may 2027, igual en
  `feed_info.txt` y `calendar.txt`. Corrige el año completo que había puesto
  el turno nocturno (al 16 nov 2027). Cada versión nueva del feed renueva la
  vigencia.
- **Por qué:** Miguel prefiere una caducidad corta que obligue a revisar el
  dato antes.
- **Riesgo anotado:** si el feed no se renueva antes del 16 may 2027, las
  aplicaciones que lo lean lo tratarán como caducado.
- **Decidió:** Miguel, 17 nov 2026 (pregunta 2 de B1).
- **Impacta:** `datos/gtfs-sjr/feed_info.txt`, `datos/gtfs-sjr/calendar.txt`,
  `scripts/pruebas/fichas.test.mjs`.

## D-18 · 17 nov 2026 · Sentido 0 = ida, sentido 1 = vuelta · VIGENTE
- **Decisión:** en GTFS (`direction_id`), el sentido 0 es la **ida**: sale
  del origen escrito en el inventario (HANDOFF §4, «origen – destino»). El
  sentido 1 es la **vuelta**. Vale para las 42 rutas.
- **Por qué:** fijar el punto cero antes de medir, para que las fichas, el
  mockup y «Calcula tu ruta» usen la misma referencia.
- **Decidió:** Miguel, 17 nov 2026 (pregunta 3 de B1).
- **Impacta:** `trips.txt` cuando exista, B2a (control de sentido), B6.

## D-19 · 17 nov 2026 · Agencia propia, por verificar, para la 062 y la 023 · VIGENTE
- **Decisión:** las intermunicipales `I-062` e `I-023` salen de la agencia
  `SJR-CONC` y pasan a una segunda agencia, `SJR-INTER`, «Operador
  intermunicipal QroVan (por verificar)». Las 40 urbanas siguen en
  `SJR-CONC`.
- **Fuente:** HANDOFF §7: «Las intermunicipales 023 y 062 operan con 47
  unidades de QroVan (AMEQ, mar 2025)». No se ha confirmado con la AMEQ: por
  eso el nombre dice «por verificar» y se pregunta en la solicitud de
  transparencia (N-03).
- **Por qué:** el feed contradecía al propio HANDOFF (observación del
  inspector, 17 nov 2026). No toca la regla 4: no se afirma que la AMEQ opere
  las unidades de San Juan.
- **Decidió:** Miguel, 17 nov 2026 (pregunta 4 de B1).
- **Impacta:** `datos/gtfs-sjr/agency.txt`, `datos/gtfs-sjr/routes.txt`,
  `scripts/pruebas/routes.test.mjs`, `scripts/pruebas/fichas.test.mjs`.

## D-20 · 17 nov 2026 · El turno nocturno arranca a las 11:30 pm, donde se quedó Miguel · VIGENTE (horario cambiado por D-44: arranca con la bandera ENTREGADO)
- **Decisión (Miguel):** Miguel trabaja hasta las 11:30 pm. A esa hora deja
  la computadora y arranca el turno nocturno, que termina a las 5:00 am.
  Miguel revisa los resultados después de las 5:00 am. Las actividades del
  turno dependen de **dónde se quedó el trabajo del día**: el turno continúa
  desde ahí, no desde un estado viejo de `main`.
- **Cómo se cumple (Claude):**
  - Horario: arranque 11:30 pm; no empieza tareas después de las 4:30 am;
    PR listo antes de las 5:00 am; inspector a las 5:15 am (antes 12:00 am,
    3:30, 4:00 y 4:15). El corte de las 4:30 y el inspector a las 5:15 los
    propuso Claude para conservar los márgenes anteriores.
  - **Relevo de turno:** antes de las 11:30 pm la sesión del día sube su
    rama a GitHub con PR en borrador y deja la cola y el plan al día
    (`docs/COLA-NOCTURNA.md`, «Relevo de turno»).
  - El turno sale de la rama del PR abierto más reciente (`cierre/…` del día
    o `noche/…` anterior); si no hay, de `main`.
  - La rama nocturna lleva la fecha de la mañana en que termina, para que el
    inspector la encuentre con la fecha del día.
- **Por qué:** que no se pierda una noche por trabajo del día sin integrar
  (Miguel: «eso es súper importante»).
- **Límite que no cambia:** el turno solo toma tareas APROBADA; nunca
  integra, publica ni decide por Miguel (D-10, D-12).
- **Corrige:** los horarios de D-12 y D-13.
- **Impacta:** `CLAUDE.md`, `docs/COLA-NOCTURNA.md`, rutinas
  `trig_01TQ5dA2RtFfQaYGVmwgvYJY` (cron `30 5 * * *` en UTC) y
  `trig_01F8RbVpgf3NtuUeMe63nZa7` (cron `15 11 * * *` en UTC).

## D-21 · 17 nov 2026 · Lote B2a aprobado; empieza encadenado sobre B1 · VIGENTE
- **Decisión (Miguel):** se aprueba completo el lote B2a, mockup navegable
  con los datos de B1: tareas M-01 a M-08 de `docs/COLA-NOCTURNA.md`. El
  turno las toma después de N-03 y N-08, en la misma tabla y en orden.
- **Incluye:**
  - D-04 pasa a VIGENTE en el stack: Vite + TypeScript + Leaflet.
  - Ajuste a D-14: B2a ya no espera a que B1 esté **integrado** a `main`;
    puede empezar sobre la rama que ya trae los datos de B1 (D-20). El orden
    no cambia: primero los datos, después el mockup.
- **Criterio del lote:** a 390 px la primera pantalla muestra mapa real +
  selector + sentido, sin scroll; 42 rutas en el desplegable; ningún dato
  inventado, ningún tiempo calculado y ningún trazo continuo (nivel C).
- **Fuera del lote:** trazos por calles (B3), estimador y autobús animado
  (B4), desplegar o publicar. Costo: $0.
- **Por qué:** al turno le sobraba tiempo con solo N-03 y N-08; el cuello de
  botella era la aprobación (Miguel quiere seguir avanzando).
- **Riesgo anotado:** si N-03 o N-08 salen mal, el mockup queda construido
  encima; lo cubren el inspector y la firma de Miguel antes de integrar.
- **Decidió:** Miguel, 17 nov 2026.
- **Impacta:** `docs/COLA-NOCTURNA.md`, `web/`, `docs/PLAN.md`.

## D-22 · 18 nov 2026 · Sin recorridos de campo: datos por investigación de escritorio, contrastados con Moovit · VIGENTE
- **Decisión (Miguel):** no habrá recorridos de campo con GPS de teléfono ni
  voluntarios que compartan su ubicación: Miguel no tiene tiempo ni manera de
  organizarlos. Los recorridos, paradas y tiempos de las 42 rutas salen de
  investigación de escritorio y son **ESTIMADO**.
- **Proceso por ruta (Miguel, 18 nov 2026):**
  1. Reconstruir el recorrido con **fuentes abiertas u oficiales**
     (documentos de la AMEQ, el estudio técnico de diciembre de 2022 que
     citan, el periódico oficial del estado, noticias, el listado oficial de
     rutas, OpenStreetMap).
  2. Compararlo contra Moovit.
  3. Si no coincide, **ajustar** el tramo.
  4. La ficha lista las fuentes abiertas usadas y, **solo en los tramos
     ajustados**, la etiqueta «ajustado con referencia Moovit, consulta
     [fecha]». Nunca se atribuye a una fuente abierta lo que salió de Moovit
     (regla 1).
- **Lo que no se hace:** copiar las listas de paradas de Moovit tal cual, ni
  mover sus coordenadas para disimular el origen (propuesta descartada el 18
  nov 2026: el dato seguiría siendo de Moovit y quedaría mal a propósito).
  Las paradas se ubican en la esquina real de OpenStreetMap.
- **Riesgo aceptado por Miguel:** los tramos ajustados son dato derivado de
  Moovit y quedan a la vista en el repositorio público (D-07). Se reemplazan
  cuando aparezca una fuente abierta. No es opinión legal.
- **Sustituye al campo:** la corrección ciudadana (B5) pasa a ser un botón
  de reporte («esta ruta no pasa por aquí»), sin compartir GPS.
- **Plataformas:** primero app web instalable; después Play Store y, en el
  futuro, App Store, empaquetando la misma app con Capacitor (D-14). Las dos
  tiendas cobran (Play Store pago único; App Store cuota anual; montos
  [sin verificar]): se avisa con monto antes de esa fase.
- **Decidió:** Miguel, 18 nov 2026.
- **Impacta:** D-07, D-16 (las paradas de OSM siguen «por verificar»; ya no
  se verifican en campo, sino contra fuentes y reportes), HANDOFF §8 y
  §11.7 (el nivel A por GPX de campo queda fuera de alcance por ahora),
  `docs/PLAN.md` (B3, B5 y fase de investigación).

## D-23 · 19 nov 2026 · Lote de investigación aprobado; la solicitud de transparencia espera · VIGENTE
- **Decisión (Miguel):** se aprueba el lote de investigación I-01 a I-04 y la
  revisión de tres fuentes oficiales: el GTFS de Qrobús v25 y dos números de
  «La Sombra de Arteaga» (5 sep 2022 y 24 oct 2025). La solicitud de
  transparencia a la AMEQ (estudio técnico de dic 2022) **sí se hará, pero
  todavía no**: queda como tarea abierta de Miguel.
- **Cómo se cumple (Claude):** los archivos descargados se guardan solo en la
  computadora de Miguel (`referencias/fuentes-2026-11-19/`, fuera de git) con
  su huella sha256 en `datos/investigacion/fuentes.json`. Al repositorio solo
  entran las cifras transcritas con fuente y página. El GTFS de Qrobús no
  declara licencia: no se copia, solo se comparan nombres.
- **Hallazgos:** el Programa Estatal de Transporte 2021-2027 trae km, minutos
  y vehículos por sentido de 41 rutas urbanas (ESTIMADO de 2022, oficial); el
  GTFS de Qrobús trae las 40 urbanas solo con nombre; ninguna fuente abierta
  trae el itinerario por calles. 7 rutas tienen conflicto con el inventario y
  no se suponen iguales.
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** `docs/COLA-NOCTURNA.md` (I-01 a I-04), `datos/investigacion/`,
  `docs/investigacion/pareto-cobertura.md`, B3.

## D-24 · 19 nov 2026 · Lote R aprobado: recorridos estimados de las 42 rutas a la vez · VIGENTE
- **Decisión (Miguel):** se aprueba completo el lote R (R-01 a R-06): las 42
  rutas y sus dos sentidos se trabajan de una vez, como ESTIMADO nivel C, y
  se corrigen conforme llegue información real. Tolerancia de 20 % entre el
  largo estimado y los km oficiales (PET 2022 o La Sombra 2025).
- **Abierta:** si se usa el trazo oficial interno de qrobus.gob.mx/Rutas
  (`/Rutas/rutaMostrar`). Mientras no se decida, R-01 usa solo las listas de
  calles visibles en la página.
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** `docs/COLA-NOCTURNA.md` (lote R), `datos/`, `web/`, B3.
- **Cerrada por D-25** (19 nov 2026): solo las calles visibles.

## D-25 · 19 nov 2026 · Lote R: solo las calles visibles de la página oficial de rutas · VIGENTE
- **Decisión (Miguel, 19 nov 2026, ~1:30 am):** no se usa el trazo oficial
  interno de qrobus.gob.mx/Rutas (`/Rutas/rutaMostrar`, `/Rutas/paradasTimeline`).
  El lote R parte solo de las listas de calles que la página muestra.
- **Por qué:** esa consulta es para uso de la propia página, no un servicio
  publicado, y no declara licencia; si se reclama o cambia, habría que retirar
  los trazos del repositorio público. La lista visible es texto público con
  fuente y fecha; el recorrido sale menos exacto y lo completa OSRM (R-04).
- **Cómo se cumple (Claude, R-01):** una sola descarga de la página (19 nov
  2026, 1:36 am). La página trae una llave de sesión (`csrf-token`), así que la
  copia completa se queda en `referencias/` (fuera de git, como en D-23) y al
  repositorio entran solo los 42 renglones de San Juan copiados tal cual, con
  su huella sha256 (`datos/cache/qrobus/`).
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** `docs/COLA-NOCTURNA.md` (R-01, R-03, pregunta 1),
  `datos/investigacion/calles-oficiales.json`, `datos/investigacion/fuentes.json`.
- **Cambiada por D-69** (25 nov 2026): también la lista visible de paradas por sentido.

## D-26 · 19 nov 2026 · Hosting: Vercel, con una vista previa ya · VIGENTE
- **Decisión (Miguel, 19 nov 2026, ~2:30 am):** el hosting es Vercel (cierra
  la parte PROPUESTA de D-04) y la vista previa va **antes** de R-03, para
  que Miguel use la app en su teléfono desde ahora. Cada sesión de día deja
  algo visible en el teléfono, no solo datos.
- **Por qué:** en 3 días había 1,429 líneas de documentos y 418 de app, y
  nada que Miguel pudiera tocar. La dirección (web → Play Store → App Store
  con Capacitor, D-14 y D-22) no cambia.
- **Cómo:** el despliegue lo hace Claude desde la Mac de Miguel con la
  línea de comandos de Vercel: `vercel build` compila aquí y
  `vercel deploy --prebuilt` sube **solo** la compilación (`web/dist`: página,
  estilos, código y `rutas.json`). `.vercelignore` es la segunda barrera para
  que `referencias/` y los secretos nunca salgan.
- **Lo que pasó al desplegar (19 nov 2026, 6:45 am, Vercel CLI 66.2.0):**
  - Proyecto `sjdrbus-sjr` creado en la cuenta Hobby de Miguel. Primer
    despliegue en **https://sjdrbus-sjr.vercel.app**, que responde **público**
    (HTTP 200, sin inicio de sesión). Solo está la compilación: `/docs/` y
    `/referencias/` dan 404.
  - Al vincular, la línea de comandos **conectó sola el repositorio de
    GitHub** (no estaba en el plan). Con eso, cada push a una rama crea una
    vista previa en Vercel y cada integración a `main` publica en producción.
    Queda para que Miguel decida si se mantiene.
  - Vercel creó en la raíz una llave temporal de su plataforma (archivo de
    entorno local, ya ignorado por git) y agregó dos líneas a `.gitignore`.
- **Costo:** $0. Plan Hobby de Vercel: «Hobby is free»; al llegar a un límite
  se pausa la función, no se cobra, porque Hobby no puede comprar uso extra
  (vercel.com/pricing y vercel.com/docs/plans/hobby, consultadas el 19 nov
  2026). Si Hobby se limita a uso no comercial: [sin verificar]; la app es
  gratuita y ciudadana.
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** D-04, `vercel.json`, `.vercelignore`, `.gitignore`, `docs/PLAN.md`.

## D-27 · 19 nov 2026 · La app en Vercel se queda pública · VIGENTE
- **Decisión (Miguel, 19 nov 2026, ~6:50 am):** https://sjdrbus-sjr.vercel.app
  se queda abierta, sin inicio de sesión, aunque el nombre visible (D-02)
  siga pendiente y el repositorio siga privado.
- **Por qué:** así Miguel la prueba en su teléfono sin pasos extra. La app ya
  dice «nombre provisional» e «Iniciativa ciudadana independiente», y cada
  cifra lleva su fuente y la aclaración «no es fuente oficial».
- **Riesgo aceptado:** quien tenga el link ve el avance tal como está; las
  cifras de referencia de Moovit quedan a la vista, como ya se aceptó en D-22.
  Se puede cerrar en cualquier momento desde Vercel (Settings → Deployment
  Protection).
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** D-26, D-07.

## D-28 · 19 nov 2026 · Nombre visible: «SJDR Bus» · VIGENTE
- **Decisión (Miguel, 19 nov 2026, ~7:10 am):** el nombre visible de la app
  es **SJDR Bus** (San Juan del Río Bus). Cierra la parte pendiente de D-02.
  Sigue sin usar la marca Qrobús.
- **Pendiente:** cambiar «SJDRbus (nombre provisional)» en la app, el
  manifiesto de M-07 y el README; nombre del repositorio público según la
  decisión sobre el correo en los commits (D-29).
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** D-02, `web/`, M-07, README.

## D-29 · 19 nov 2026 · Repositorio público nuevo y limpio: `miguetdmz/sjdr-bus` · VIGENTE
- **Decisión (Miguel, 19 nov 2026, ~7:20 am):** el proyecto pasa a un
  repositorio **público nuevo**, `miguetdmz/sjdr-bus`, que arranca con una
  foto limpia del trabajo al 19 nov 2026. El repositorio actual
  (`miguetdmz/sjdrbus-sjr`) se queda **privado** como archivo, con todo su
  historial y los PR #1 a #9.
- **Por qué:** los 60 commits del repositorio actual llevan el correo personal
  de Miguel, y las copias de los PR en GitHub no se pueden reescribir. Abrirlo
  rompería la regla 7 de los estándares. Ninguno de los repositorios de Miguel
  es público (revisado el 19 nov 2026), así que no hay precedente.
- **Cómo:**
  - Los commits nuevos usan el correo anónimo de GitHub
    (`<id>+miguetdmz@users.noreply.github.com`), configurado solo en este
    repositorio.
  - Con el repositorio público, GitHub permite el candado de `main` (sin
    costo): no se integra un PR si la puerta de calidad no pasa (opción b del
    diseño de estaciones, 19 nov 2026).
  - Vercel y los dos turnos automáticos se mueven al repositorio nuevo.
  - `feed_info.txt` apunta al repositorio nuevo.
- **Riesgo aceptado:** el historial anterior no es público; quien quiera la
  trazabilidad completa la pide. `referencias/` nunca entró a git (revisado en
  todo el historial).
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** D-02, D-26, D-28, `datos/gtfs-sjr/feed_info.txt`, rutinas del
  turno y del inspector, `docs/PLAN.md`.


## D-30 · 19 nov 2026 · Estilo visual aprobado: la muestra patrón · VIGENTE
- **Decisión (Miguel, 19 nov 2026, ~1:15 pm):** la app se construye con el
  estilo de la **muestra patrón** (`web/muestra-patron.html`, capturas en
  ancho de teléfono). Miguel: «Me encanta… se ve espectacular».
- **Qué fija:**
  - Mapa a pantalla completa con teselas de OpenStreetMap en tonos suaves
    (filtro gris en el navegador; mismas teselas, sin proveedor nuevo).
  - Barra superior flotante con «SJDR Bus» y la leyenda de iniciativa
    independiente.
  - Hoja inferior que se desliza: en el inicio, buscador de ruta y
    control de sentido (regla 5: sin scroll); con ruta elegida, tiempo
    estimado grande con sello ESTIMADO y línea de tiempo de paradas;
    deslizada hacia arriba, lista de paradas con su tiempo.
  - Recorrido punteado (regla 8) y camión ámbar que avanza sobre la línea,
    siempre ESTIMADO, nunca «en vivo» (regla 2).
  - Paleta propia, sin colores oficiales (regla 4): tinta `#12262d`,
    verde azulado `#0d7a72`, ámbar `#f0a032`, fondo `#f4f2ec`. Letra del
    sistema (regla 6: sin fuentes de Google).
  - Dos pestañas abajo: «Rutas» y «Calcula tu ruta» (D-15, M-06).
- **Lo que NO es dato:** la muestra es ESQUEMÁTICA. Ruta «00X», paradas con
  letra y tiempos son de ejemplo. La línea es un tramo de una relación de
  OpenStreetMap (consulta única del 19 nov 2026, guardada fuera del
  repositorio) usado solo para que el dibujo siga calles reales; no se usa
  como trazo de ninguna ruta.
- **Pendiente:** una tarea nueva para aplicar el estilo a la app (Miguel
  decide cuándo y si va al turno nocturno). El tiempo estimado y el camión
  necesitan B3 (trazos) y B4 (estimador): mientras falten, la app no muestra
  tiempos.
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** `web/`, M-05 a M-08, R-06, B2, B4.

## D-31 · 19 nov 2026 · De día se avanza en sesión; el turno toma lo que quede · VIGENTE
- **Decisión (Miguel, 19 nov 2026, 1:36 pm):** mientras Miguel esté
  trabajando, las tareas aprobadas se hacen **en la sesión de día**, sin
  esperar al turno nocturno. A partir de las **10:30 pm** Claude le avisa que
  puede dejar de trabajar y hace el relevo antes de las 11:30 pm (D-20); el
  turno toma lo APROBADA que quede.
- **Primera aplicación:** E-01 (estilo de D-30) se hace en la sesión del
  19 nov 2026 por la tarde.
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** D-20, `docs/COLA-NOCTURNA.md`, `docs/PLAN.md`.

## D-32 · 19 nov 2026 · R-03: una consulta a Overpass con nombres y trazos de calles · VIGENTE
- **Decisión (Miguel, 19 nov 2026, ~2:37 pm; pregunta a de R-03):** se
  aprueba **una sola consulta** a Overpass con los nombres y los trazos de las
  calles del municipio de San Juan del Río, para (1) separar los cruces de
  las listas oficiales de R-01, que vienen pegados solo con espacios, y (2)
  ubicar cada cruce en el mapa como punto de paso para R-04.
- **Cómo:** sesión de día, desde la computadora de Miguel, $0. La respuesta
  completa va a `referencias/` (fuera de git, lección 8); al repositorio entra
  solo lo extraído (nombre y trazo de cada calle) con la huella sha256 de la
  respuesta. La app nunca consulta Overpass (regla 7).
- **Regla de calidad:** un cruce que no coincida con un nombre de calle queda
  «sin separar» o POR VERIFICAR; nunca se adivina (lección 4). Las calles que
  falten en OpenStreetMap dejan la ruta incompleta, a la vista.
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** R-03, R-04, `datos/cache/overpass/`.

## D-33 · 19 nov 2026 · R-03: las 21 listas mezcladas con Querétaro no se usan · VIGENTE
- **Decisión (Miguel, 19 nov 2026, ~2:48 pm; pregunta b de R-03):** las 21
  listas oficiales marcadas REVISAR en `datos/investigacion/calles-oficiales.json`
  (empiezan con calles de la ciudad de Querétaro, p. ej. Hércules, Blvd. de las
  Américas, TAQ) **no se usan** para la secuencia de R-03.
- **Por qué:** lo más probable es que la página oficial mezcle rutas de
  Querétaro con el mismo número. Muchas calles se llaman igual en las dos
  ciudades (Hidalgo, Benito Juárez, Manzano, Fresno): usar «los trozos que
  parezcan de San Juan» pondría puntos falsos que parecen verdaderos.
- **Cómo:** esas 21 rutas se trabajan con las otras fuentes (relaciones de
  OpenStreetMap, extremos de R-02; Moovit solo para contrastar, D-22) y su
  ficha dice «lista oficial descartada: mezcla calles de Querétaro». Ninguna
  se oculta del menú (regla 9); sin dato suficiente siguen «en verificación».
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** R-03, R-05, R-06, fichas de las 21 rutas.

## D-34 · 19 nov 2026 · R-03: extremos sin coordenada, OSM propone y Miguel confirma · VIGENTE
- **Decisión (Miguel, 19 nov 2026, ~3:14 pm; pregunta c de R-03):** los 28
  extremos sin coordenada de `datos/investigacion/extremos.json` se ubican
  así: **una consulta más a Overpass** ($0, sesión de día, guardada igual que
  D-32) trae los lugares que OpenStreetMap ya tiene en el municipio (central
  de autobuses, escuelas, hospitales, penal, colonias y localidades); un
  programa propone el candidato de cada extremo, y **Miguel lo aprueba, lo
  mueve o lo rechaza** en una página con mapa. Se empieza por la Central de
  Autobuses (Blvd. Hidalgo #4, HANDOFF §11.3).
- **Regla de calidad (poka-yoke):** ninguna propuesta entra sin la
  confirmación de Miguel. Lo aprobado queda «ubicado por Miguel, POR
  VERIFICAR EN CAMPO» con su fuente; lo rechazado queda sin coordenada. El
  punto de una colonia es su centro en OSM, no el lugar donde da vuelta el
  camión: se dice así en la ficha.
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** R-02, R-03, R-04, `datos/investigacion/extremos.json`.

## D-35 · 19 nov 2026 · Extremos: «Nuevo Parque Industrial» y La Rueda sin duplicado · VIGENTE
- **Decisión (Miguel, 19 nov 2026, ~5:25 pm; conocimiento local):**
  - El extremo de la ruta 004 no es «Col. Industrial Nuevo San Juan»: es
    **Nuevo Parque Industrial**.
  - «La Rueda» y «Fracc. La Rueda» son el mismo lugar: queda uno solo,
    **Fracc. La Rueda** (rutas 009B y 047).
- **Cómo:** `scripts/extremos.mjs` aplica las dos correcciones (tabla
  `CORRECCIONES`) y deja la marca D-35 en cada ruta corregida. El nombre de la
  ruta en `routes.txt` no cambia: es el del inventario y de la página oficial.
  Quedan 39 lugares, 27 sin coordenada.
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** `datos/investigacion/extremos.json`, `extremos-propuestas.json`,
  página de confirmación, R-03.

## D-36 · 19 nov 2026 · Rutas 031 y 044 dadas de baja: ya no existen · VIGENTE (la 044 se corrigió en D-40)
- **Decisión (Miguel, 19 nov 2026, ~7:30 pm; conocimiento local):** las rutas
  **031 «Pedregoso – PITSA»** y **044 «Valle Dorado II – Centro»** ya no
  operan. Se quitan del GTFS-SJR y de todo lo que se deriva de él: quedan
  **40 rutas (38 urbanas + 2 intermunicipales)**.
- **Fuente:** Miguel (campo). La página oficial qrobus.gob.mx todavía las
  listaba el 19 nov 2026 (R-01): la baja queda [sin verificar] con fuente
  oficial.
- **No contradice la regla 9:** la regla prohíbe ocultar una ruta por falta de
  datos; aquí se quita porque no existe.
- **Cómo:** lista de bajas en `scripts/lib/handoff.mjs`; una prueba falla si
  031 o 044 reaparecen. Con ellas salen PITSA y Valle Dorado II de los extremos.
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** `routes.txt`, fichas, datos de la app, matriz I-02, extremos,
  regla 9 de CLAUDE.md (ahora dice 40).

## D-37 · 19 nov 2026 · «Visthá (CERESO)» es «Visthá» · VIGENTE
- **Decisión (Miguel, 19 nov 2026, ~7:30 pm):** el nombre correcto es
  **Visthá**; «Visthá (CERESO)» no es un lugar aparte. La ruta 036 queda con
  origen «Visthá», el mismo lugar que la 032.
- **Punto:** Miguel había movido el punto de «Visthá (CERESO)» a
  [20.44656, -99.97522] (página de extremos, 19 nov 2026). Se conserva en
  `extremos-decisiones.json` como su confirmación de Visthá, POR VERIFICAR EN
  CAMPO; queda a ~80 m del punto de Nominatim que ya tenía Visthá.
- **Nombre de la ruta (Miguel, 19 nov 2026, 7:40 pm):** la 036 también cambia
  de nombre: **«Visthá – 5 de Mayo»** (antes «Visthá (CERESO) – 5 de Mayo», el
  nombre del inventario y de la página oficial).
- **Cómo:** `NOMBRES_CORREGIDOS` en `scripts/lib/handoff.mjs` (único punto de
  lectura del inventario) y `routes.txt`; la tabla `CORRECCIONES` de
  `scripts/extremos.mjs` se queda como resguardo. Una prueba falla si vuelve
  «CERESO» a `routes.txt`.
- **Decidió:** Miguel, 19 nov 2026.

## D-38 · 19 nov 2026 · La página de extremos guarda en un archivo, con el mapa de siempre · VIGENTE
- **Problema:** las respuestas se guardaban en el navegador (localStorage):
  abiertas en otro navegador «faltaban todas». Se probó un artifact privado
  con guardado en Claude, pero ahí no cargan las teselas de OpenStreetMap y a
  Miguel el mapa de solo calles le dificultaba encontrar los lugares.
- **Decisión:** la página `web/confirmar-extremos.html` (mapa normal de
  OpenStreetMap) guarda cada respuesta en
  `datos/investigacion/extremos-decisiones.json` a través del servidor de
  desarrollo (`vite.config.mjs`, solo en desarrollo). Da igual el navegador; el
  archivo es la única fuente. El artifact queda retirado.
- **Decidió:** Miguel (pidió el mapa de antes), 19 nov 2026.
- **Ajuste (Miguel, 19 nov 2026, 8:05 pm):** Miguel prefiere seguir en el
  artifact dentro del chat, aunque su mapa sea solo de calles. Se reactiva con
  los 23 lugares vigentes (D-36 a D-39) y colonias visibles desde zoom 14. Sus
  respuestas viven en la base del artifact; Claude las copia a
  `extremos-decisiones.json` al cerrar. La página local queda de respaldo.

## D-39 · 19 nov 2026 · Ruta 024C dada de baja: ya no existe · VIGENTE
- **Decisión (Miguel, 19 nov 2026, ~7:41 pm; conocimiento local):** la ruta
  **024C «Las Torres – Central de Autobuses»** ya no opera. Se quita igual que
  D-36: quedan **39 rutas (37 urbanas + 2 intermunicipales)** y el extremo
  «Las Torres» sale de la lista por confirmar (23 lugares).
- **Fuente:** Miguel (campo); la página oficial la listaba el 19 nov 2026, así
  que la baja queda [sin verificar] con fuente oficial.
- **Cómo:** `RUTAS_DADAS_DE_BAJA` de `scripts/lib/handoff.mjs`; la prueba de
  bajas cubre 024C, 031 y 044.
- **Decidió:** Miguel, 19 nov 2026.

## D-40 · 19 nov 2026 · La 044 sí existe y la 042 también; la 018 ya no · VIGENTE
- **Decisión (Miguel, 19 nov 2026, ~8:35 pm; confirmó con conocimiento
  local):**
  - **044 «Valle Dorado II – Centro» sí existe:** vuelve al GTFS-SJR (corrige
    D-36 en esa ruta; la 031 sigue de baja).
  - **042 «Manantiales / Nogales – Centro» sí existe:** se queda.
  - **018 «Nuevo San Isidro – Centro» ya no existe:** se da de baja como D-36.
- **Efecto:** siguen **39 rutas (37 urbanas + 2 intermunicipales)**. Los
  extremos «Valle Dorado II» y «Manantiales / Nogales» vuelven a pendiente (sus
  rechazos se borraron de `extremos-decisiones.json` porque sus rutas existen y
  necesitan punto); «Nuevo San Isidro» sale de la lista.
- **Fuente:** Miguel (campo); [sin verificar] con fuente oficial.
- **Decidió:** Miguel, 19 nov 2026.

## D-41 · 19 nov 2026 · Lanzar con faltantes visibles; la gente ayuda a completar · VIGENTE
- **Decisión (Miguel, 19 nov 2026, ~8:45 pm):** la información que falta no
  detiene el avance. Hay una versión de lanzamiento y después se mejora: el
  proyecto es abierto y lo que falte se completa con la retroalimentación de
  quien use la app.
- **Cómo se aplica:**
  - Lo que nadie ubicó queda marcado **FALTANTE (D-41)** en los datos y se
    muestra así en la app. Nunca se rellena con un dato supuesto (reglas 1 y 9).
  - Hoy faltan 3 extremos: Manantiales / Nogales (042), Valle Dorado II (044) y
    Ezequiel Montes (023, fuera del municipio).
  - `datos/investigacion/extremos-finales.json` (script
    `scripts/extremos-finales.mjs`) junta lo automático de R-02 con los puntos
    de Miguel: 32 de 35 lugares con punto, 21 de ellos de Miguel, POR VERIFICAR
    EN CAMPO.
  - **Canal de reporte en la app (idea aprobada por Miguel, 19 nov 2026,
    9:10 pm):** que la gente pueda decir «esto está mal» o «esto falta». Va en
    B5 (Participa); su diseño y alcance se presentan a Miguel antes de
    construirlo.
- **Decidió:** Miguel, 19 nov 2026.

## D-42 · 19 nov 2026 · R-03: primero se arregla el dato con evidencia; POR VERIFICAR solo lo que no la tiene · VIGENTE
- **Decisión (Miguel, 19 nov 2026, ~9:40 pm; hallazgo a de R-03):** no quiere
  que la app quede «por verificar» en todo. Antes de marcar un cruce POR
  VERIFICAR se arregla el dato: unir nombres partidos («CARR. SAN JUAN DEL
  RÍO»), corregir abreviaturas y erratas, reconocer negocios. La meta es el
  mejor MVP posible para mostrarlo a posibles dueños de camiones y a la gente.
- **Cómo (`scripts/cruces.mjs` → `datos/investigacion/cruces.json`):**
  - Corte de cada cruce por programación dinámica: gana el corte que mejor
    coincide con calles de OSM y con nombres que la misma lista repite.
  - Toda corrección (abreviatura, errata, nombre de pila de sobra, calle que
    en OSM sigue en línea recta con otro nombre) se acepta **solo si las dos
    calles se tocan en OSM** (≤ 30 m) y dentro del corredor de la ruta (sus
    extremos + 3 km). Cada una queda anotada en «correcciones».
  - Ubicación elegida para toda la ruta a la vez (saltos ≤ 3 km): una calle
    homónima en otro pueblo ya no arrastra a los cruces siguientes.
  - Negocio que OSM no tiene: REFERENCIA (confirma la calle, sin punto propio).
- **Resultado (19 nov 2026, 19 listas usables, 954 cruces):** 600 ubicados
  (63 %), 156 referencias de calle (16 %) y 198 POR VERIFICAR (21 %). En la
  001: 34 de 50 ubicados (antes 22 de 49 con nombre en OSM). El 27 % de lo
  POR VERIFICAR se concentra en 4 nombres (Pareto): Paseo Central, Vicente
  Rivapalacio, Benito Juárez Oriente y Carr. San Juan del Río.
- **No cambia:** nada se rellena con dato supuesto (D-41, lección 4); el
  sentido no se asigna todavía (hallazgo c, regla 10). Todo punto es ESTIMADO
  a partir de OSM.
- **Prueba:** `scripts/pruebas/cruces.test.mjs`.
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** R-03, R-04, `datos/investigacion/cruces.json`.

## D-43 · 19 nov 2026 · Alias locales de calles confirmados por Miguel · VIGENTE
- **Qué es:** nombres que la lista oficial usa y que la gente conoce, pero que
  en OpenStreetMap se llaman distinto. Miguel los confirma uno por uno, en orden
  de Pareto (los que más cruces dejan POR VERIFICAR primero).
- **Alias confirmados:**
  | Nombre en la lista oficial | Calle en OSM | Confirmó |
  |---|---|---|
  | Paseo Central | Avenida Central | Miguel, 19 nov 2026, 10:05 pm |
  | Independencia (junto al Jardín Independencia) | Avenida Juárez | Miguel, 19 nov 2026, 10:10 pm |
  | Carr. San Juan del Río (dentro de la ciudad) | Avenida Central | Miguel, 19 nov 2026, 10:12 pm |
  | Jurica | Avenida Belisario Domínguez | Miguel, 20 nov 2026, 12:47 am |
  | Av. Río Moctezuma (al llegar a la Av. Central) | sigue como Calle General Francisco Villa (continuación, no reemplazo) | Miguel, 20 nov 2026, 12:55 am |
  | Sagitario (sobre la Av. Hidalgo, en el centro) | es un **negocio**, no una calle (REFERENCIA, sin punto) | Miguel, 20 nov 2026, 1:00 am |
  | Sierra Paracaima y Sierra Tezonco (con la Av. Lomas de San Juan) | **laterales** de la avenida, no cruces: Paracaima del lado oriente, Tezonco del poniente (REFERENCIA, sin punto) | Miguel, 20 nov 2026, 1:41 am |
  | Uruguay (ruta 015B, entre Veracruz y Av. Francia) | Cerrada de Uruguay (OSM la dibuja corta: queda a 31 m de Veracruz y 44 m de Av. Francia; tolerancia de 50 m solo para ella) | Miguel, 20 nov 2026, 1:39 am |
  | Mexican Federal Hwy 120 (ruta 032) | San Juan del Río - Xilitla (Carretera Federal 120) | Miguel, 20 nov 2026, 2:25 am |
  | Carretera San Juan del Río-Tequisquiapan km 3.2 – Walmart (009B, 016 y 030) | una sola parada: el Walmart (negocio) sobre el Paseo Central = Avenida Central (REFERENCIA, sin punto) | Miguel, 20 nov 2026, 2:34 am |
  | Av. Universidad – Cto. Querétaro Norte (011B y 015B) | sí se tocan: OSM las deja a 32 m; tolerancia de 40 m solo para ese par | Miguel, 20 nov 2026, 2:39 am |
  | Car. Estatal 122 (ruta 032) | el mismo «Acceso a Visthá» (toca la Calle Francisco Villa de Visthá a 0 m) | Miguel, 20 nov 2026, 1:04 pm |
  | El Cerezo / Cerezo (ruta 032) | el CERESO de Visthá (D-37): camino «Acceso a Visthá», que toca Salinas y José Ballesteros López (0 m) y la carretera a Xilitla (8 m) | Miguel, 20 nov 2026, 11:01 am |
  | Carretera Querétaro 300 (ruta 002) | Carretera Panamericana a Querétaro, desde la glorieta donde termina la Av. Benito Juárez Poniente; el «300» es el número de la Secretaría de Finanzas | Miguel, 20 nov 2026, 9:47 am |
- **Cómo:** tabla `ALIAS_MIGUEL` de `scripts/cruces.mjs`. El alias también
  pasa por la prueba del mapa (las dos calles se tocan dentro del corredor de la
  ruta); si no, el cruce sigue POR VERIFICAR.
- **Efecto:** «Paseo Central»: 41 de 44 cruces ya confirman la calle (18 con
  punto). «Independencia – Vicente Rivapalacio»: 13 de 13 ubicados. Total:
  625 de 956 ubicados (65 %), 168 referencias de calle (18 %), 163 POR
  VERIFICAR (17 %).
- **Jurica (20 nov 2026):** la «Privada Jurica» de OSM está a 4–9 km de la
  ruta, así que no servía. La única calle de OSM que toca Av. Benito Juárez
  Oriente, Fernando de Tapia y Av. Central es la Av. Belisario Domínguez (0, 0
  y 8 m); Miguel confirmó que es esa. De paso, dos limpiezas con evidencia
  (D-42): «SIN REFERENCIA» es la casilla vacía de la lista y se quita del
  texto, y «MONUMENTO» cuenta como lugar (confirma la calle, sin punto
  propio). Efecto en Jurica: 27 de 36 ubicados, 7 referencias, 2 POR
  VERIFICAR. Total: 656 de 974 con punto (67 %), 186 referencias de calle
  (19 %), 132 POR VERIFICAR (14 %; antes 166).
- **Números con letra (20 nov 2026):** «AV. 1 PONIENTE» es «Avenida Uno
  Poniente» en OSM (toca la Av. Central a 0 m). El programa ya trata igual un
  número con cifra y con letra (uno a diez, dieciséis y veinte), siempre con
  la prueba del mapa. Efecto: 9 cruces nuevos con punto y 1 que se pierde
  (032 #53, Venustiano Carranza – Miguel Hidalgo: punto suelto a 5.5 km de sus
  vecinos, que ahora sí se ubican; el salto máximo es 3 km). Total: 664 de 974
  con punto (68 %), 183 referencias (19 %), 127 POR VERIFICAR (13 %).
- **Río Moctezuma (20 nov 2026):** en OSM termina 305 m antes de la Av.
  Central y el trazo sigue como Gral. Francisco Villa (la ruta 004 sigue por
  ella). Miguel confirmó la continuación. Tabla `CONTINUACION_MIGUEL`: se
  agrega como opción, no reemplaza el nombre, y pasa la prueba del mapa.
  Efecto: 6 cruces nuevos con punto, ninguno movido ni perdido. Total: 670 de
  974 con punto (69 %), 183 referencias (19 %), 121 POR VERIFICAR (12 %).
- **Sagitario (20 nov 2026):** la «Calle Sagitario» de OSM está a 3 km (colonia
  de los signos). Miguel confirmó que la de la lista es un negocio sobre la Av.
  Hidalgo (tabla `NEGOCIOS_MIGUEL`). Efecto: 5 cruces pasan a REFERENCIA.
  Total: 670 de 974 con punto (69 %), 188 referencias (19 %), 116 POR
  VERIFICAR (12 %).
- **Rumbo suelto (20 nov 2026, 1:28 am; arreglo con evidencia, D-42):** en
  «CALLE 5 PONIENTE C. CONSTITUYENTES» el programa cortaba después del «5» y
  pegaba «PONIENTE» al cruce siguiente, porque «Poniente Constituyentes» sin
  el rumbo parecía la Av. Constituyentes. Ahora un rumbo al principio es la
  cola del nombre anterior, salvo «PONIENTE 2» (Avenida Dos Poniente escrita
  al revés) o una calle de OSM con ese nombre exacto («Calle Norte 5»). Un
  rumbo solo nunca es calle suelta y un nombre no termina en «A»
  («MONUMENTO A | BENITO JUÁREZ»). Efecto: 7 cruces nuevos con punto (032 y
  047 con 4 Poniente, Epigmenio González y Santa Fe; 030 con Calle 4 Poniente,
  Santa Cruz Nieto y Av. 1 Poniente), ninguno movido ni perdido. Total: 677 de
  974 con punto (70 %), 190 referencias (20 %), 107 POR VERIFICAR (11 %).
  **Sigue POR VERIFICAR:** Constituyentes con Calle Tres, Calle 5 y Av. 9
  Poniente (6 cruces): OSM no tiene esas calles con nombre junto a la Av.
  Constituyentes (sí tiene Uno, Dos, 4 Poniente y 8 Oriente). No se
  interpolan (D-41).
- **Uruguay (20 nov 2026, 1:39 am):** la «Calle Uruguay» de OSM está a 10 km,
  en otra localidad. En el circuito de la 015B (Veracruz → Uruguay → Francia →
  Brasil) OSM solo tiene la «Cerrada de Uruguay», de unos 40 m, a 31 m de
  Veracruz y 44 m de Av. Francia. Miguel confirmó que es esa y que sí une las
  dos calles. Tabla `TOLERANCIA_MIGUEL`: para esa calle el umbral sube de 30 a
  50 m y la evidencia de cada cruce dice la distancia real. Efecto: 8 cruces
  nuevos con punto, ninguno movido ni perdido. Total: 685 de 974 con punto
  (70 %), 190 referencias (20 %), 99 POR VERIFICAR (10 %).
- **Laterales de Lomas de San Juan (20 nov 2026, 1:41 am):** en OSM, Sierra
  Paracaima y Sierra Tezonco corren paralelas a la avenida unos 700 m, a ~50 m
  (oriente y poniente); nunca la cruzan. Miguel confirmó que son sus laterales.
  Tabla `LATERALES_MIGUEL`: el cruce queda como REFERENCIA, sin punto. **Pista
  para el hallazgo c (regla 10):** la lista nombra Paracaima en el tramo de ida
  (hacia el norte) y Tezonco en el de vuelta (hacia el sur), cada una a la
  derecha del camión. Efecto: 6 cruces pasan de POR VERIFICAR a REFERENCIA;
  ningún punto nuevo, movido ni perdido. Total: 685 de 974 con punto (70 %),
  196 referencias (20 %), 93 POR VERIFICAR (10 %).
- **Misma calle dos veces seguidas (20 nov 2026, 1:43 am; arreglo con
  evidencia, D-42):** en «…-20 DE NOVIEMBRE 20 DE NOVIEMBRE-…» y «…-LA PALMA LA
  PALMA-…» la misma calle cierra un cruce y abre el siguiente. El programa
  veía ahí un nombre partido falso («20 DE NOVIEMBRE 20», parecido por errata
  a la «Privada 20 De Noviembre 37») y marcaba el corte como dudoso. Ahora ese
  corte a la mitad es seguro. Efecto: 8 cruces nuevos con punto (046: Maurilio
  Morelos y 5 de Mayo con 20 de Noviembre, en el mismo punto que la 008; 002:
  La Palma con Mandarina, Tamarindo e Higuera), ninguno movido ni perdido.
  Total: 693 de 974 con punto (71 %), 196 referencias (20 %), 85 POR
  VERIFICAR (9 %). **Sigue POR VERIFICAR:** en la 046, «C.MIGUEL
  HIDALGO-20 DE NOVIEMBRE PONIENTE 2-ÁLVARO OBREGÓN» (4 cruces): el corte puede
  ir antes o después de «PONIENTE»; la 008, con el mismo texto, sí los ubica.
  La Palma con Chabacano (002 #47): no se tocan en OSM.
- **Pedazo repetido idéntico (20 nov 2026, 2:03 am; arreglo con evidencia,
  D-42):** en la 046 el pedazo «20 DE NOVIEMBRE PONIENTE 2» sale dos veces igual
  (la misma parada en ida y en vuelta). El programa contaba cada vez sus
  principios y finales, así que «20 DE NOVIEMBRE PONIENTE» parecía un nombre
  que la lista repite y los 4 cortes posibles quedaban dudosos; en la 008 sale
  una vez y el corte sí cae («20 DE NOVIEMBRE | PONIENTE 2»). Ahora un pedazo
  idéntico a otro ya visto cuenta una sola vez. Efecto: 10 cruces nuevos con
  punto, ninguno movido ni perdido. En la 046, #34, #35, #52 y #53 quedan en
  los mismos dos puntos que la 008 (Av. Miguel Hidalgo × 20 de Noviembre y Av.
  Dos Poniente × Álvaro Obregón). De paso, en la 23 y en la 023, Sillar ×
  Plaza de la Piedra, Av. de la Cantera × De la Piedra y De la Cantera × Del
  Granito (3 en cada una). Total: 703 de 974 con punto (72 %), 196
  referencias (20 %), 75 POR VERIFICAR (8 %). **Hallazgos que quedan
  abiertos:** (1) Calle del Granito hace un circuito y toca dos veces la Calle
  de la Cantera, a 116 m una de otra; la 23 y la 023 eligen esquinas distintas
  para el mismo texto. Es el cuarto caso de «mismo texto, distinto punto»
  (lección 3); los otros tres ya existían: Hidalgo – C. Miguel Hidalgo en la
  039, Hacienda Los Arrayanes – Hacienda Piedras Negras en la 022 y la 039, y
  C. Miguel Hidalgo – Ing. Luis Romero Soto, que difiere en 10 m. (2) **La 23
  y la 023 traen el mismo texto en la página oficial** (renglones 428 y 441,
  atributo `data-buscar`, consulta del 19 nov 2026): dos bloques, en distinto
  orden, 1,581 caracteres en cada una y las mismas palabras. Un bloque son
  calles de Lomas del Pedregal con guiones (Del Abedul, De la Laja, De la
  Cantera); el otro, 551 caracteres de lugares sin guiones (Las Crucitas,
  Club de Golf, Termas del Rey, La Redonda). A qué ruta va cada bloque es
  decisión de Miguel; mientras, los puntos de Lomas del Pedregal que salen en
  la 023 son POR VERIFICAR.
- **Lista mezclada de la 23 y la 023 (Miguel, 20 nov 2026, 2:14 am: «Sí,
  sepáralas así»):** la 23 se queda con el bloque de calles de Lomas del
  Pedregal y la 023 con el de lugares. El bloque de lugares no trae guiones,
  así que no se parte en cruces: la 023 queda como «lista de lugares sin
  cruces», con el texto completo y POR VERIFICAR. Candado: si la página deja de
  traer los mismos dos bloques, `npm run cruces` se detiene con error. Efecto:
  la 23 conserva sus 22 puntos (su cruce #1 ya no trae pegado el bloque de
  lugares) y la 023 deja 35 cruces que no eran suyos, 21 de ellos con punto en
  Lomas del Pedregal. Ninguna otra ruta cambia. De paso se cierra el caso
  De la Cantera – Del Granito de «mismo texto, distinto punto» (quedan 3), y
  Jurica pasa de 27 a 25 cruces ubicados: los 2 de diferencia eran la copia de
  la 023. Total: 18 listas con cruces más la de lugares de la 023; 682 de 939
  con punto (73 %), 183 referencias (19 %), 74 POR VERIFICAR (8 %).
- **Federal 120 (Miguel, 20 nov 2026, 2:25 am):** la lista de la 032 escribe
  «MEXICAN FEDERAL HWY 120», el nombre en inglés de los mapas. En OSM es «San
  Juan del Río - Xilitla», que arranca en el norte de la ciudad, donde
  termina el Paseo Central. Sus cruces son negocios que OSM no tiene (Camsol,
  Distribuidora Moyel, Sertek, Centro Expositor): 4 cruces pasan de POR
  VERIFICAR a REFERENCIA, sin punto nuevo, movido ni perdido. **Sigue POR
  VERIFICAR:** «MÉXICO 120 – BENITO JUÁREZ» (032 #49): en OSM la carretera no
  toca ninguna Benito Juárez. Total: 682 de 939 con punto (73 %), 187
  referencias (20 %), 70 POR VERIFICAR (7 %).
- **Matamoros sigue como Fundadores (20 nov 2026, 2:31 am; arreglo con
  evidencia, D-42):** «MIGUEL HIDALGO NTE.-MARIANO MATAMOROS» (002, 030 y 047)
  quedaba sin cruce. En OSM la Calle Mariano Matamoros termina a 48 m de la Av.
  Hidalgo y ese último tramo se llama Calle Fundadores, que sí la toca (0 m).
  El programa solo probaba la continuación si no había ningún cruce directo en
  todo el mapa, y había uno en otro pueblo, a 6 km, fuera del corredor. Dos
  cambios: (1) la continuación se prueba cuando no hay cruce directo dentro
  del corredor de la ruta; (2) dos cruces seguidos que nombran la misma calle
  de la lista van por la misma calle de OSM o su continuación (cambiar cuesta
  lo mismo que 1 km de salto). Sin (2), la 047 saltaba a la «General Mariano
  Matamoros», otro tramo de OSM que sigue como 20 de Noviembre, aunque su
  cruce anterior (Matamoros × 15 de Mayo) ya está sobre la Calle Mariano
  Matamoros. El número de casa que OSM pega a un nombre («Calle Águila Blanca
  112») no cuenta como otra calle. Efecto: 3 cruces nuevos con punto, los tres
  en Av. Hidalgo × Fundadores; 3 movidos, revisados uno por uno: 001 #33 (3 m)
  y 032 #3 (8 m) usan el mismo tramo de OSM que su vecino, y 039 #24
  «HIDALGO-C. MIGUEL HIDALGO» pasa al punto que usan las otras 5 rutas con ese
  texto (antes caía en la unión de dos tramos de OSM casi homónimos, no en un
  cruce real). Ninguno perdido. «Mismo texto, distinto punto»: quedan 2
  casos (Romero Soto, que difiere en 10 m, y Hacienda Los Arrayanes –
  Hacienda Piedras Negras en la 022 y la 039, a 330 m). Total: 685 de 939 con
  punto (73 %), 187 referencias (20 %), 67 POR VERIFICAR (7 %).
- **Walmart del km 3.2 (Miguel, 20 nov 2026, 2:34 am):** en «…CARRETERA SAN
  JUAN DEL RÍO-TEQUISQUIAPAN KM 3.2-WALMART…» el primer guion es parte del
  nombre de la carretera, así que el programa partía una sola parada en dos
  cruces POR VERIFICAR. Miguel confirmó que ese Walmart está sobre el Paseo
  Central. Tabla `UNIDOS_MIGUEL`: el guion de ese nombre se cambia por una
  raya (–) antes de separar; la parada queda como REFERENCIA sobre la Avenida
  Central (Walmart no está en OSM, tabla `NEGOCIOS_MIGUEL`). Efecto: en la
  009B, la 016 y la 030, dos POR VERIFICAR se vuelven una REFERENCIA (3 cruces
  menos en total); ningún punto nuevo, movido ni perdido (comparado por texto,
  porque el orden se recorre un lugar). Total: 685 de 936 con punto (73 %),
  190 referencias (20 %), 61 POR VERIFICAR (7 %).
- **Universidad – Circuito Querétaro Norte (Miguel, 20 nov 2026, 2:39 am):**
  en OSM quedan a 32 m, apenas arriba del umbral de 30 m. Miguel confirmó que
  la Av. Universidad sí llega. La tabla `TOLERANCIA_MIGUEL` ahora acepta pares
  («A|B»): la tolerancia de 40 m vale solo para ese par, no para todos los
  cruces del Circuito. Efecto: 2 cruces nuevos con punto (011B #41 y 015B #58,
  en el mismo punto; la evidencia dice 32 m); ninguno movido ni perdido.
  Total: 687 de 936 con punto (73 %), 190 referencias (20 %), 59 POR
  VERIFICAR (6 %).
- **Salto que crece con los huecos (20 nov 2026, 7:47 am; arreglo con
  evidencia, D-42):** «C. CONSTITUYENTES-SANTA FE» salía UBICADO en la 032 y la
  047 y POR VERIFICAR en la 009B, con el mismo texto (lección 3). En la 009B el
  cruce ubicado anterior (Benito Juárez × Av. Central, #9) queda a 3.1 km, con
  5 cruces sin ubicar en medio, y el tope fijo de 3 km lo dejaba fuera. Ahora
  cada cruce sin ubicar en medio suma 300 m al salto permitido (la mediana entre
  cruces seguidos ubicados es 277 m; ESTIMADO). Dos cruces seguidos conservan el
  tope de 3 km, así que un punto suelto lejos de sus vecinos sigue fuera.
  Efecto: 1 cruce nuevo con punto (009B #15, en el mismo punto que la 032 y la
  047); 1 movido, revisado: 009B #36 «PASEO CENTRAL-CAMINO A SANTA CRUZ», 222 m.
  OSM tiene dos ramales de la Carretera a Santa Cruz Nieto que tocan la Av.
  Central (way 288677415 y way 288677416, ambos a 0 m); el punto pasa al que usa
  la 030 para la misma esquina. Cuál de los dos toma el camión no se sabe con el
  mapa: sigue ESTIMADO. Ninguno perdido. Total: 688 de 936 con punto (74 %),
  190 referencias (20 %), 58 POR VERIFICAR (6 %).
- **Tres lecturas de la lista (20 nov 2026, 7:50 am; arreglos con evidencia,
  D-42):** (1) la 008, la 011 y la 011B abren con la primera calle escrita dos
  veces («HIDALGO HIDALGO-…», «PASEO LOMA ALTA PASEO LOMA ALTA-LOMA DEL RIO»):
  ahora es una sola calle. Paseo Loma Alta toca la Calle Loma Del Río a 0 m;
  la 008 #1 cae en el mismo punto que las otras 6 rutas con «HIDALGO-C. MIGUEL
  HIDALGO». (2) «ARTICULO 3O» (022): la «O» pegada al número es el «º» de
  «3º»; OSM tiene la Calle Artículo Tercero, que toca la Prolongación Fernando
  de Tapia a 0 m, entre los cruces #24 y #26 de la misma ruta. «3O» solo sale
  una vez en todas las listas. (3) «PROL. BENITO JUÁRREZ» (015B): OSM trae el
  nombre completo, «Prolongación Benito Juárez García», y la lista tiene una
  errata; ahora se acepta un nombre contenido con una sola errata en una
  palabra de 6 letras o más (puntaje menor, «contenido con errata»). Toca la
  Calle Guadalupe Victoria a 0 m, entre Jalisco (#7) y Veracruz (#9). Efecto:
  5 cruces nuevos con punto; ninguno movido ni perdido (comparado por texto,
  porque 3 textos cambian). Total: 693 de 936 con punto (74 %), 190
  referencias (20 %), 53 POR VERIFICAR (6 %).
- **Decidió:** Miguel, 19 nov 2026.
- **Impacta:** R-03, `datos/investigacion/cruces.json`.

## D-44 · 20 nov 2026 · Relevo por bandera: día → turno → inspector · VIGENTE
- **Problema (20 nov 2026):** el turno arranca a hora fija (11:39 pm) y el
  inspector también (5:15 am). Anoche el turno acabó a las 11:58 pm y el PR
  esperó más de 5 horas sin inspección (muda de espera). Además, Miguel quiere
  trabajar sin hora fija de cierre (PLAN, Relevo, punto 5, 19 nov 2026).
- **Defecto encontrado de paso:** el inspector busca `noche/<fecha de hoy>`.
  Si revisa antes de medianoche, la fecha no coincide con la de la rama (que
  lleva la fecha de la mañana) y no encuentra nada.
- **Propuesta: dos banderas, como tarjetas kanban entre estaciones.**
  1. **Bandera 1 · día → turno.** Archivo `docs/RELEVO.md` en la rama de
     trabajo, con una sola línea de estado:
     - `EN SESIÓN` (Miguel trabaja) o
     - `ENTREGADO · AAAA-MM-DD HH:MM · para noche/AAAA-MM-DD`.
     La sesión del día, al cerrar, sube todo y **en el último commit** marca
     ENTREGADO (la bandera no puede subir sin el trabajo: poka-yoke). Luego
     dispara el turno al momento (RemoteTrigger `run`) si son las 6:00 pm o
     después.
  2. **Turno.** Se asoma cada hora como respaldo: 11:39 pm, 12:39, 1:39, 2:39
     y 3:39 am (cron UTC `39 5-9 * * *`). Arranca **solo** si la rama de
     partida dice ENTREGADO **para la rama de esta noche**. Bandera vieja, EN
     SESIÓN o sin archivo: sale en segundos con «Sin relevo». Si ya existe su
     rama `noche/…`, sale (ya trabajó). Al crear su rama la sube **de
     inmediato**, antes de la primera tarea: así la vuelta de la hora
     siguiente la ve ocupada y no arranca un segundo turno. Sin bandera a las 3:39 am, esa noche
     no hay turno (falla segura). Los límites siguen igual: ninguna tarea
     nueva después de las 4:30 am y PR listo antes de las 5:00 am.
  3. **Bandera 2 · turno → inspector.** Como último paso, con GitHub Actions
     en verde, el turno escribe en `docs/RELEVO.md`
     `TURNO TERMINADO · AAAA-MM-DD HH:MM · noche/AAAA-MM-DD` y lo sube.
  4. **Inspector.** Se asoma cada hora: 12:15, 1:15, 2:15, 3:15, 4:15 y
     5:15 am (cron UTC `15 6-11 * * *`). Busca el PR `noche/…` abierto más
     reciente **por la bandera, no por la fecha**. Inspecciona si dice TURNO
     TERMINADO y si aún no comentó ese commit; su comentario lleva «Commit
     inspeccionado: abc1234» para no repetir. A las 5:15 am inspecciona lo que
     haya aunque falte la bandera y lo reporta como «turno incompleto».
- **Criterio de aceptación (medible, antes de construir):**
  1. Sin bandera o con bandera vieja: el turno sale sin crear rama (se ve en
     su registro).
  2. Con ENTREGADO a las 6:00 pm o después: el turno arranca en menos de 5
     minutos (disparo directo).
  3. Entre TURNO TERMINADO y el comentario del inspector: 75 minutos como
     máximo (60 de la vuelta + 15 de inspección).
  4. Un solo comentario del inspector por commit.
  5. Prueba automática en `npm run verificar`: `docs/RELEVO.md` tiene un
     estado válido y bien escrito.
- **Costo:** $0. Hasta 11 arranques por noche; los vacíos salen en segundos y
  gastan muy poco del límite semanal del plan Pro (ESTIMADO, sin medir). Se
  mide la primera semana.
- **Cambia, si se aprueba:** las dos rutinas (turno e inspector), las reglas 2
  y 5 y el «Relevo de turno» de `docs/COLA-NOCTURNA.md`, la sección «Turno
  nocturno» de `CLAUDE.md` y D-20 (la hora fija pasa a ser respaldo).
- **Decidió:** Miguel, 20 nov 2026, 12:27 am («Sí, apruebo D-44»).
- **Ajuste al aplicarla:** la rama del turno se sube al crearla (ver punto 2).
- **Prueba:** `scripts/pruebas/relevo.test.mjs` (formato de `docs/RELEVO.md`).

## D-45 · 20 nov 2026 · Cruces APROXIMADOS: lo más cercano hoy, verificado con el uso · VIGENTE
- **Problema:** con la regla «no se interpola» (D-41), 53 de 936 cruces
  quedaban POR VERIFICAR, sin punto. Miguel quiere el menor número de POR
  VERIFICAR: hoy, la mejor aproximación; con el uso de la app, la verificación.
- **Decisión (Miguel, 20 nov 2026, 8:03 am: «Sí, apruebo D-45»):** estado
  nuevo **APROXIMADO**. Modifica D-41 solo en esto: un cruce sin evidencia
  exacta sí lleva punto si un método de la lista lo calcula con datos de OSM.
  1. El punto lleva etiqueta **ESTIMADO**, nivel de precisión **C** (HANDOFF
     §11.4: un tramo C nunca se dibuja como línea continua) y el **método** con
     que se calculó. Nunca se presenta como verificado.
  2. Métodos permitidos, en este orden:
     - **cercanía:** las dos calles existen en OSM y no se tocan, pero pasan a
       ≤ 300 m una de otra; el punto es el de la calle por donde va el camión
       más cercano a la otra.
     - **numeración:** la calle de cruce es numerada («Calle 5 Poniente») y la
       avenida ya tiene ubicados cruces con otras numeradas; el punto se
       interpola por número sobre la avenida (o se extiende un solo número más
       allá del último conocido).
     - **entre vecinos:** la calle existe en OSM; el punto es el de esa calle
       más cercano a la mitad entre los cruces ubicados de antes y de después,
       si queda a ≤ 300 m de esa mitad.
     Todo punto aproximado pasa también el salto máximo entre cruces
     ubicados (3 km + 300 m por cruce sin ubicar en medio).
  3. Se verifica con el uso: cuando alguien lo confirme o corrija (canal de
     reporte de D-41 o visita de campo), pasa a VERIFICADO.
  4. POR VERIFICAR queda solo para lo que ningún método alcanza.
  5. **Google Maps no se usa como fuente** ni para «ver y pasar a mano»: los
     datos salen con licencia ODbL y Google no permite copiar sus mapas.
- **Criterio de aceptación (medible):** (a) ningún cruce APROXIMADO sin
  `metodo`, `precision: "C"` y `etiqueta: "ESTIMADO"`; (b) ningún punto
  aproximado a más del salto máximo de sus vecinos ubicados; (c) ningún punto
  UBICADO cambia; (d) POR VERIFICAR baja de 53 y cada uno que quede dice por
  qué no se pudo aproximar.
- **Impacta:** R-03, `scripts/cruces.mjs`, `datos/investigacion/cruces.json`,
  B5 (canal de reporte).
- **Aplicada (20 nov 2026, 8:08 am):** paso `aproximarTodo` de
  `scripts/cruces.mjs`. Además de los tres métodos, dos candados que salieron
  de revisar cada punto: (1) **sin ir y regresar**: con vecinos cercanos en la
  lista (≤ 3 cruces sin ubicar en medio), pasar por el punto no alarga más de
  300 m el camino entre ellos; Corregidora × San José caía 300 m más allá de
  Matamoros y ahora queda entre Zaragoza y Matamoros. (2) **la misma calle que
  el vecino**: «LA PALMA» después de cuatro cruces sobre la Avenida La Palma no
  puede ser la «Avenida de las Palmas» (queda POR VERIFICAR). Y un cuarto
  método, **mismo texto** (lección 3): si otra ruta ya tiene punto para ese
  mismo texto y el salto cuadra, se usa ese punto. «Entre vecinos» solo con ≤ 3
  cruces sin ubicar en medio.
- **Efecto:** 26 cruces APROXIMADOS (12 por numeración: Constituyentes con la
  3, 5 y 9 Poniente; 7 por cercanía; 7 entre vecinos). Ningún UBICADO cambió
  (690). Total: 693 con punto exacto (74 %), 26 aproximados (3 %), 190
  referencias (20 %), **27 POR VERIFICAR (3 %; antes 53)**, cada uno con la
  razón en su nota. Los que quedan: calles que no están en OSM (Carretera
  Querétaro 300, «49 Norte. 4», La Tota Carbajal – Maquío), cortes dudosos
  (022, Jurica – San Juan del Río), vecinos demasiado lejos en la lista (032,
  tramo de la Federal 120) y calles de OSM lejos de sus vecinos (Paseo del
  Molino de la 016 y la 030, en otra colonia; 046 #38, que salta 4 km: pista
  para el hallazgo c).
- **Falta:** la app todavía no lee `cruces.json`; la etiqueta ESTIMADO y el
  trazo de nivel C en pantalla se cumplen al construir R-04/R-05.
- **Prueba:** `scripts/pruebas/cruces.test.mjs`, «APROXIMADO (Miguel, D-45)».
- **Carretera Querétaro 300 (Miguel, 20 nov 2026, 9:47 am; nota de D-43 y
  D-45):** en OSM la Av. Benito Juárez Poniente termina en una glorieta donde
  se juntan la Carretera Panamericana a Querétaro y la salida a Amealco (0 m),
  que sigue hasta la Av. La Palma. Miguel confirmó que la «Carretera Querétaro»
  de la 002 es la Panamericana. Efecto: 002 #33 (Secretaría de Finanzas) pasa
  de POR VERIFICAR a REFERENCIA. 002 #48 sigue POR VERIFICAR: la lista dice
  «…QUERÉTARO 300-ANTIGUO CAMINO A OJO DE AGUA A. AMEALCO-LÁZARO CÁRDENAS…» y
  OSM no tiene ningún camino a Ojo de Agua ni una Lázaro Cárdenas cerca de la
  carretera a Amealco (siguiente pregunta). Total: 26 POR VERIFICAR.
- **Calle compartida entre dos guiones (20 nov 2026, 9:49 am; arreglo con
  evidencia, D-42):** la 022 escribe «JURICA-SAN JUAN DEL RÍO-MERCADO JUÁREZ»,
  con «San Juan del Río» una sola vez para dos cruces; el programa la partía en
  «SAN JUAN | DEL RÍO» y dejaba los dos cruces dudosos. Otras 5 rutas escriben
  el mismo cruce como «CARR. SAN JUAN DEL RÍO-JURICA» (Av. Central × Av.
  Belisario Domínguez). Ahora, si el pedazo de en medio es entero un nombre que
  la lista repite y que OSM tiene tal cual, cierra un cruce y abre el
  siguiente. Efecto: 022 #12 «JURICA-SAN JUAN DEL RÍO» UBICADO (a 4 m del punto
  de las otras 5 rutas: el punto medio depende de qué calle va primero) y 022
  #13 «SAN JUAN DEL RÍO-MERCADO JUÁREZ» REFERENCIA sobre la Av. Central.
  Ninguna otra ruta cambia. Total: 24 POR VERIFICAR.
- **Amealco (Miguel, 20 nov 2026, 11:01 am):** Miguel no sabe dónde cruza la carretera
  a Amealco con Lázaro Cárdenas. 002 #34, #48 y #49 siguen POR VERIFICAR (uso
  de la app o campo).
- **El Cerezo = CERESO de Visthá (Miguel, 20 nov 2026, 11:01 am) y circuito
  anclado en su origen (arreglo con evidencia, D-42):** con el alias se ubican
  032 #5 (Salinas) y #52 (José Ballesteros López) sobre el Acceso a Visthá. Al
  revisar la 032 salió un **defecto en dos puntos UBICADOS**: #2 «MIGUEL
  HIDALGO-VENUSTIANO CARRANZA» y #3 «VENUSTIANO CARRANZA-FRANCISCO VILLA» caían
  a 5 km al poniente, en calles homónimas de otra zona, mientras la ruta sale de
  Visthá. La lista de la 032 empieza y termina con el mismo cruce al revés
  («FRANCISCO VILLA-CAR. ESTATAL 122» … «CAR. ESTATAL 122-FRANCISCO VILLA»): es
  un circuito desde el origen. Ahora una lista así ancla su principio en el
  extremo de origen (vale como un cruce ubicado antes del #1). Efecto: #5 nuevo;
  #2 y #3 pierden su punto equivocado y quedan POR VERIFICAR (la Venustiano
  Carranza de OSM cerca de Visthá no toca Miguel Hidalgo ni Francisco Villa:
  queda a 824 y 337 m). Ninguna otra ruta cambia. Total: 694 con punto exacto,
  26 aproximados, 192 referencias, 24 POR VERIFICAR (dos de ellos ya no son un
  punto falso).
- **«MÉXICO 120» = Federal 120 (20 nov 2026, 11:04 am; extensión con evidencia
  del alias de Miguel de las 2:25 am):** «CARR. MÉXICO 120» y «MÉXICO 120» son
  la misma Carretera Federal 120 (MEX-120) escrita en español. Dentro de la
  ciudad sigue en línea recta como Avenida Central (continuación, ya probada
  por el programa). Efecto: 032 #49 «MÉXICO 120-BENITO JUÁREZ» UBICADO en Av.
  Central × Av. Benito Juárez (el mismo punto que la 009B #9); 009B #38 «CARR.
  MÉXICO 120-AV. 8 ORIENTE» pasa de APROXIMADO a UBICADO (6 m), y la 032 #47 y
  la 047 #51 se mueven 14 m al mismo punto: las tres rutas usan ahora un solo
  punto para Ocho Oriente × Av. Central (lección 3). Total: 696 con punto
  exacto, 25 aproximados, 192 referencias, 23 POR VERIFICAR.
- **Car. Estatal 122 = Acceso a Visthá (Miguel, 20 nov 2026, 1:04 pm):** además,
  «CAR.» se lee como «Carretera» (ya se leían «CARR.» y «CARRET.»; en las listas
  aparece en «CAR. ESTATAL 122», «CAR. QUERÉTARO» y «CAR. A CERRO GORDO»; solo
  cambió la 032). Efecto: 032 #1 y #54, las dos puntas del circuito, UBICADAS en
  el mismo punto (Francisco Villa × Acceso a Visthá); con esa ancla, #3 y #4
  pasan a APROXIMADO entre vecinos, junto a Visthá. Total: 698 con punto exacto,
  27 aproximados, 191 referencias, 20 POR VERIFICAR.

## D-46 · 20 nov 2026 · Extremos como zona probable (mapa de calor), no como punto · PROPUESTA
- **Idea (Miguel, 20 nov 2026, 1:04 pm):** mientras no estén confirmados los
  puntos exactos de origen y fin de cada ruta, la app los muestra como una
  **zona** («la parada está posiblemente por aquí»), estilo mapa de calor, en
  vez de un punto que aparenta exactitud.
- **Por qué encaja:** reglas 1 y 2 (nada estimado se presenta como exacto) y
  D-41 (32 de 35 extremos son puntos de Miguel POR VERIFICAR EN CAMPO; 3
  FALTANTES). Lo mismo puede valer para los cruces APROXIMADOS de D-45.
- **Falta antes de construir (bloque de la app, R-04/B4):** criterio de
  aceptación medible — radio de la zona por nivel de confianza (por ejemplo,
  punto de Miguel sin campo vs. aproximado vs. faltante), cómo se ve en ancho de
  teléfono sin tapar el mapa, y que la zona diga ESTIMADO. Sin librerías de
  pago (Leaflet ya dibuja círculos).
- **Decide:** Miguel, al diseñar la pantalla del trazo.

## D-47 · 20 nov 2026 · Todo se nombra Bloque · Tarea · Versión · VIGENTE
- **Decisión (Miguel, 20 nov 2026, 1:44 pm):** la rama, el PR, el chat y el
  «Estado actual» de `docs/PLAN.md` dicen en qué parte del plan vamos, con tres
  niveles:
  - **Bloque:** la fase del plan (B0 a B6). Ejemplo: B3 Trazos.
  - **Tarea:** el entregable dentro del bloque. Ejemplo: R-03 cruces.
  - **Versión:** lo integrado en `main` y publicado en
    https://sjdrbus-sjr.vercel.app. Sube un número con cada integración a
    `main`: v0.1, v0.2…
- **Versiones al 20 nov 2026:** v0.1 = la foto inicial del 19 nov
  (`06efa8c`, único commit de `main`). v0.2 = lo que trae el PR 1 (39 rutas,
  mockup navegable, estilo D-30, nombre SJDR Bus); se vuelve la versión
  publicada cuando Miguel integre el PR 1.
- **Ramas:** las de día se llaman `bN/tarea-tema` (ejemplo: `b3/r03-cruces`),
  ya no `cierre/fecha`. Las del turno nocturno siguen `noche/AAAA-MM-DD`
  (D-44). La rama abierta `cierre/2026-11-19-publico` no se renombra: el PR 1
  y su vista previa dependen de ella; se cierra al integrar el PR 1 y el
  trabajo sigue en una rama nueva con el nombre de este esquema.
- **Reportes:** todo «integrado» dice a qué rama entró (el PR 2 entró a la
  rama de cierre, no a `main`, y el reporte no lo aclaraba).
- **Por qué:** Miguel no sabía en qué parte del proyecto íbamos; el PR 1 juntó
  70 commits sin integrarse a `main` (lección 12 de `CLAUDE.md`).
- **Para todos los proyectos:** Miguel la quiere como aprendizaje general; la
  cosecha del Second Brain la lleva a la bóveda y propone subirla a
  `standards.md` (no se sube sin el sí de Miguel).
- **Decidió:** Miguel, 20 nov 2026.
- **Impacta:** `CLAUDE.md` (lección 12), `docs/PLAN.md` («Estado actual»),
  `docs/COLA-NOCTURNA.md` (sin cambio: el turno ya usa `noche/AAAA-MM-DD`).

## D-48 · 20 nov 2026 · Pantalla con mapa completo: «¿A dónde vas?» arriba y menú lateral · EN REVISIÓN
- **Pedido (Miguel, 20 nov 2026, 2:09 pm), al ver la pantalla de D-30:** la
  hoja de abajo ocupa casi la mitad de la pantalla del teléfono (captura
  `docs/evidencia/e03/0-antes-390.jpg`) y el título roba espacio. La búsqueda
  va **arriba**, con una invitación del tipo «¿A dónde vas?»; el título sale
  cuando se abre el menú; el menú se esconde y se muestra con animación y el
  mapa siempre ocupa toda la pantalla. Referencia de estilo: capturas de otra
  app de Miguel (no se abrió su código: regla 4 de standards). Que sea
  intuitiva y fácil de volver a usar.
- **Diseño (Claude, con el encargo de Miguel de definirlo):**
  - Arriba, flotando sobre el mapa: el **mismo `<select>` nativo** de las 39
    rutas con aspecto de buscador y la invitación «¿A dónde vas? Elige tu
    ruta» (regla 9: menú desplegable, ninguna ruta oculta), el botón ☰ a su
    izquierda y el control Ida / Vuelta. Así la primera pantalla sigue siendo mapa + selector +
    sentido sin tocar nada (regla 5).
  - **Menú lateral izquierdo** en teléfono y computadora: entra y sale con
    animación; cerrado al cargar. En computadora abre debajo de la barra, para
    que el buscador y el sentido sigan a la mano. Dentro: nombre «SJDR Bus», detalle de la
    ruta, «Calcula tu ruta». Se cierra con su botón, con Esc o tocando el mapa.
  - Con ruta elegida aparece abajo un botón chico «Ver detalle» que abre el
    menú en el detalle.
  - La leyenda de iniciativa independiente y la atribución de OpenStreetMap
    quedan siempre visibles en una línea chica abajo (reglas 4 y 6).
- **Ajuste de Miguel (20 nov 2026, 2:33 pm), al ver las capturas:** «es un
  buen approach»; el menú y el ☰ van del lado **izquierdo** (la primera versión
  los ponía a la derecha). Lo demás se aprobó como estaba.
- **Ajuste 2 de Miguel (20 nov 2026; anotado a las 2:40 pm), con capturas de su referencia
  con el menú abierto:** en computadora el menú debe verse **integrado** y el
  mapa completo. Queda así:
  - Computadora: barra de la app a todo lo ancho con ☰ y «SJDR Bus». Con el
    menú cerrado, el buscador y el sentido flotan sobre el mapa. Al abrir, el
    menú queda pegado a la izquierda debajo de la barra, con sus pestañas
    arriba («Rutas», «Calcula tu ruta», cerrar), y **el mapa se recorre** a la
    derecha y se ve completo, sin velo.
  - En los dos tamaños, con el menú abierto, el buscador y el sentido pasan a
    la cabeza del menú: el menú se vuelve el buscador y planeador (se puede
    cambiar Ida / Vuelta viendo el detalle). En teléfono lo demás no cambió.
  - La tarjeta de ayuda de la referencia («Así funciona») no se agregó: queda
    como pregunta para Miguel.
- **Cambia:** la hoja inferior de D-30 y el panel izquierdo de E-02. La
  paleta, la letra y el resto de D-30 siguen.
- **Criterio de aceptación:** a 390 × 844 y a 1280 × 800, con el menú cerrado,
  ningún panel tapa el mapa (lo de arriba mide menos de la quinta parte del
  alto en teléfono); selector y sentido visibles sin tocar nada y sin scroll;
  el ☰ abre y cierra el menú con animación (respeta «reducir movimiento»); el
  detalle por sentido, «Calcula tu ruta» y las paradas siguen funcionando;
  leyenda y atribución visibles; botones de al menos 44 px; pruebas y
  `npm run verificar` en verde. Capturas en `docs/evidencia/e03/`.
- **Decide:** Miguel, al verla en su teléfono.
- **Impacta:** `web/index.html`, `web/src/main.ts`, `web/src/estilos.css`,
  `pruebas-navegador/b2a.spec.mjs`, `scripts/pruebas/app.test.mjs`,
  `scripts/pruebas/selector.test.mjs`, `docs/COLA-NOCTURNA.md` (E-03).

## D-49 · 20 nov 2026 · El sentido aparece al elegir la ruta; el detalle se abre solo; pin de parada · VIGENTE
- **Decisión (Miguel, 20 nov 2026, anotada a las 3:07 pm), al probar D-48:**
  «actualizar la regla siempre es de sabios»: estos detalles salen conforme se
  desarrolla y se prueba.
- **Cambia la regla 5 (HANDOFF §14 y §11.8):** la primera pantalla es mapa +
  selector de ruta, sin scroll. El control Ida / Vuelta **aparece en cuanto se
  elige la ruta**, ya no se muestra apagado antes, porque sin ruta el sentido
  no significa nada.
- **El detalle se abre solo:** al elegir una ruta, el menú se despliega con su
  detalle, el buscador y el sentido a la mano. El botón de abajo dice solo
  «Ver detalle» y sirve para volver a abrirlo.
- **Pin de parada:** las paradas de OpenStreetMap se dibujan con un pin propio
  con el pictograma del camión de frente (referencia de Miguel: la señal de
  parada de autobús en México). Color de la app (verde azulado de D-30), no el
  azul de la señal, para no parecer señalización oficial (regla 4). Siguen
  diciendo POR VERIFICAR EN CAMPO al tocarlas. Sustituye el punto gris de D-30.
- **Queda FALTANTE:** mostrar la trayectoria al elegir el sentido. Llega con
  B3 (R-03 a R-06); dibujarla antes sería inventarla (reglas 1 y 8).
- **Decidió:** Miguel, 20 nov 2026.
- **Impacta:** `CLAUDE.md` (regla 5), `web/`, `pruebas-navegador/b2a.spec.mjs`,
  `scripts/pruebas/selector.test.mjs`, `scripts/pruebas/app.test.mjs`.

## D-50 · 20 nov 2026 · Selector visual de rutas: tarjetas con camioncito y número · EN REVISIÓN
- **Idea (Miguel, 20 nov 2026, al probar D-49 en su teléfono):** en lugar de la
  lista, al abrir el menú se ven tarjetas chicas (como su referencia de tipos
  de reporte), cada una con un camioncito tipo logo vectorial con el número de
  la ruta («R1», «R2»…), el nombre («Pedregoso – Centro») y colores que se
  van alternando; que quepan en una pantalla y se puedan desplazar. Miguel:
  «vamos a hacerlo de esa manera».
- **Antes de construir, se decide (una pregunta a la vez):**
  1. **Regla 9** («las rutas solo en un menú desplegable») y la prueba que
     prohíbe rejillas y tarjetas: se cambian a «las 39 rutas en un selector
     visual, ninguna oculta, en el orden de routes.txt». El `<select>` nativo
     puede quedar como alternativa accesible.
  2. **Nombre en la insignia:** «R1» en vez de «001». Falta definir cómo se
     ven 009B, 011B y las intermunicipales, y si «R» choca con lo que dicen
     las unidades en la calle [sin verificar].
  3. **Colores:** paleta propia que se repite (regla 4: sin colores oficiales);
     el color no significa nada de la ruta, y se dice.
  4. **«Rutas más comunes»:** no hay fuente de qué rutas se usan más; no se
     inventa. Alternativa honesta: «Tus rutas recientes», guardadas solo en el
     teléfono, sin cookies.
- **Respuestas de Miguel:**
  1. **Regla 9 (Miguel, 20 nov 2026, 4:33 pm): «con respaldo».** Queda: las 39
     rutas en un selector visual de tarjetas, ninguna oculta, en el orden de
     `routes.txt`, **y** el `<select>` nativo se queda como respaldo
     (lectores de pantalla y por si falla una tarjeta). Las dos pruebas que
     prohíben tarjetas (`scripts/pruebas/selector.test.mjs`,
     `pruebas-navegador/b2a.spec.mjs`) se cambian para revisar esa regla.
  2. **Insignia (Miguel, 20 nov 2026, 4:34 pm): «R urbanas, T inter».**
     Urbanas: «R» + número sin ceros a la izquierda, con su letra (001 → R1,
     009B → R9B, 011B → R11B, 015B → R15B, 23 → R23). Intermunicipales: «T»
     (062 → T62, 023 → T23), para que la 023 nunca choque con la urbana 23
     (la misma confusión de D-42). Las intermunicipales llevan además otro
     color de camión. Cada tarjeta muestra chico el número oficial («Ruta
     001»), porque no se sabe qué número traen las unidades en la calle [sin
     verificar]. Prueba: las 39 insignias son distintas entre sí.
  3. **Colores (Miguel, 20 nov 2026, 4:36 pm): «sí, 4 colores».** Rotación
     de 4 colores propios en el orden de las tarjetas: verde azulado
     `#0d7a72`, ámbar `#f0a032`, azul tinta `#12262d` y un terracota por
     definir; las intermunicipales llevan un color aparte, fuera de la
     rotación. Ninguno es oficial (regla 4). Línea visible arriba de las
     tarjetas: «Los colores solo ayudan a distinguir las tarjetas; no indican
     nada de la ruta.» Criterio: contraste AA (≥ 4.5:1) entre el texto y cada
     color; si no lo cumple con blanco, el texto va oscuro.
  4. **Recientes (Miguel, 20 nov 2026, 4:44 pm): «sí, recientes».** No hay
     «rutas más comunes» (sin fuente, regla 1). Arriba de las tarjetas, «Tus
     rutas recientes»: las últimas 3 rutas elegidas, guardadas solo en el
     navegador del teléfono (`localStorage`), sin cookies y sin enviarse a
     ningún servidor. No aparece la primera vez; botón «Borrar». Las 39
     tarjetas siguen completas abajo, en su orden (regla 9).
  5. **Zona probable (Miguel, 20 nov 2026, 5:17 pm): entra en D-50.** «De
     manera muy transparente se puede poner lo más aproximado»: al elegir la
     ruta, el inicio y el fin se ven como **zona** (círculo difuso) con un
     punto en lo más probable, el nombre del lugar y la leyenda «En proceso de
     verificación · ESTIMADO». Inicio y fin según el sentido (D-18: la ida sale
     del primer lugar del nombre). Sigue sin dibujarse la trayectoria (D-49).
     - **Radio por confianza (criterio de trabajo, ESTIMADO):** VERIFICADA
       (HANDOFF §11.3) 150 m · UBICADO POR MIGUEL / POR VERIFICAR 300 m ·
       REFERENCIA DE ZONA (Centro, San Juan del Río) 500 m · zona por
       cercanía 900 m.
     - **Los FALTANTES de D-41, «el nombre de la zona más cercana»:** el punto
       no es al azar (un punto al azar cambia y aparenta exactitud): es el
       centro de la zona conocida más cercana, con su nombre y la palabra
       «cerca de». Manantiales / Nogales (042) → cerca de Manantiales (punto de
       Miguel de la 046; el último cruce UBICADO de la 042, Hidalgo e Ignacio
       Zaragoza, queda a ~0.7 km). Valle Dorado II (044) → cerca de Valle
       Dorado I (punto de Miguel de la 043; solo comparte el nombre [sin
       verificar]). **Ezequiel Montes (023) sigue FALTANTE:** está fuera del
       municipio, el repositorio no tiene ninguna coordenada suya y la única
       propuesta la rechazó Miguel por ambigua; se muestra el nombre con
       «FALTANTE», sin círculo, hasta que Miguel decida.
- **Criterio de aceptación de D-50 (medible):**
  1. Al abrir el menú sin ruta elegida: **39 tarjetas**, en el orden de
     `routes.txt`, ninguna oculta, cada una con camioncito vectorial,
     insignia (R… / T…), nombre y número oficial chico; las 39 insignias
     distintas.
  2. 390 × 844: caben al menos **8 tarjetas** en la primera vista del menú y
     el resto se desplaza dentro del menú; 1280 × 800: al menos 12.
  3. Colores en rotación de 4 (intermunicipales aparte), con la línea «Los
     colores solo ayudan a distinguir…» visible; contraste del texto ≥ 4.5:1.
  4. Tocar una tarjeta = elegir la ruta: el `<select>` de respaldo cambia
     igual, aparece el sentido y se abre el detalle; botón «Cambiar ruta»
     para volver a las tarjetas.
  5. «Tus rutas recientes»: no aparece la primera vez; después muestra hasta
     3; «Borrar» la vacía; solo `localStorage`, sin cookies.
  6. Con ruta elegida: 2 zonas en el mapa (1 si un extremo es FALTANTE), cada
     una con su nombre, «En proceso de verificación · ESTIMADO» y su fuente al
     tocarla; con Vuelta se intercambian Inicio y Fin.
  7. Botones y tarjetas ≥ 44 px; leyenda de iniciativa independiente y
     atribución de OSM visibles; pruebas y `npm run verificar` en verde.
     Capturas en `docs/evidencia/d50/`.
- **Ver la ruta aproximada desde ya:** el trazo llega con R-06 (B3). Antes, lo
  honesto es mostrar origen y destino como zona probable (D-46). Se decide con
  este bloque.
- **Construido (20 nov 2026, 5:27 pm):** tarjetas, insignias, colores,
  recientes y zonas probables, con el criterio de arriba. Pruebas:
  `scripts/pruebas/tarjetas.test.mjs` (regla de insignias, colores con
  contraste, recientes y zonas sin puntos inventados) y
  `pruebas-navegador/d50.spec.mjs` (criterios 1 a 6, a 390 y 1280 px).
  Capturas en `docs/evidencia/d50/`. Cambia la regla 9 de `CLAUDE.md` (y
  HANDOFF §14 en ese punto).
- **Decide:** Miguel, al verla en su teléfono (con eso se cierra B2).

## D-51 · 20 nov 2026 · Mapa isométrico o ilustrado de San Juan del Río · PROPUESTA (fase posterior)
- **Idea (Miguel, 20 nov 2026):** sobre el mapa de OpenStreetMap, una capa
  visual más atractiva: un mapa isométrico de San Juan del Río con las rutas.
- **Postura:** se tiene en cuenta, pero **después del lanzamiento**. El mapa de
  OpenStreetMap sigue siendo la base real (regla 6). Una capa ilustrada se
  etiqueta ESQUEMÁTICO y no sustituye al mapa (regla 1 y lección 1: un mapa
  esquemático ya hizo que los camiones cruzaran manzanas).
- **Falta para decidir:** opciones y costo (teselas vectoriales gratuitas con
  vista inclinada y edificios en 3D, o una ilustración propia) [sin verificar];
  presupuesto $0 (regla 3). Se estudia después de B4.
- **Decide:** Miguel, en una fase posterior.

## D-52 · 20 nov 2026 · Detalle de ruta más visual; fuentes fuera de la pantalla · EN REVISIÓN
- **Pedido (Miguel, 20 nov 2026, 5:43 pm), al ver D-50:**
  1. En el detalle, en vez del cuadro «R1», la **tarjeta de la ruta** (la del
     camioncito), para que sea más visual.
  2. «Tipo: Urbana» se queda.
  3. **Sentido y paradas en un mismo renglón.**
  4. «Duración del recorrido» se cambia por un **camión que inicia, puntos y un
     camión que termina**; más puntos mientras más dura: menos de 20 min, 3
     puntos; de 30 min en adelante, 4; y así cada 10 min. Se conserva el
     número («30 min»).
  5. «Horario» se cambia por un **relojito** con el horario.
  6. La etiqueta «Nivel C» y «el recorrido todavía no se dibuja» van **más
     abajo y en letra chica**.
  7. **Se quita de la pantalla «referencia Moovit…»**: «en una producción real
     nunca ponen eso»; las fuentes se explicarán en el aviso de privacidad y
     los términos y condiciones.
  8. Se quita la nota «En el mapa: Inicio: Pedregoso…» y el detalle de cada
     zona; en su lugar, **una leyenda general**: datos en proceso de validación.
  9. En el teléfono, **tarjetas un 50 % más chicas** para que quepan más rutas;
     se vale un camión más sencillo.
- **Cambia la regla 1 en la pantalla:** cada cifra sigue con su fuente, estado
  y fecha **en los datos** (`web/public/datos/rutas.json`, `datos/fichas/`) y en
  `detalleRuta()`, pero la app ya no la escribe junto a cada cifra; muestra la
  leyenda general «datos en proceso de validación». Lo de rango (Nivel C) y lo
  estimado (zonas) sigue dicho en pantalla, en chico.
- **FALTANTE:** la página de aviso de privacidad y términos donde se nombran
  las fuentes. Mientras no exista, la app no muestra de dónde sale cada cifra.
  Si los términos de uso de Moovit piden atribución visible [sin verificar],
  se revisa antes de publicar v0.2.
- **Puntos de duración:** puntos = el mayor entre 3 y (decenas de minutos + 1):
  16 min → 3, 20 → 3, 29 → 3, 30 → 4, 42 → 5. Es escala visual, no medición.
- **Criterio:** a 390 × 844 se ven al menos 14 tarjetas enteras (antes 8);
  detalle sin «Moovit» ni «Fuente»; leyenda general en el pie; puntos según la
  regla de arriba; pruebas en `scripts/pruebas/detalle.test.mjs` y
  `pruebas-navegador/d50.spec.mjs`. Capturas en `docs/evidencia/d50/`.
- **Decide:** Miguel, al verlo en su teléfono.

## D-53 · 20 nov 2026 · Pantalla limpia: sin menú desplegable, botón de paradas, «¿A dónde quieres ir?» · CONSTRUIDA · APROBADA (Miguel, en su teléfono, 21 nov 2026, 12:34 am)
- **Pedido (Miguel, 20 nov 2026, 6:11 pm), al probar D-50/D-52 en su teléfono:**
  1. **Botón de paradas:** en vez del botón «Paradas», un botón redondo junto
     al buscador de arriba con el pictograma del camión (el del pin de
     parada). Las paradas se quedan como referencia; se ven al presionarlo.
     Será la puerta de «camina a tu parada más cercana».
  2. **El buscador y el sentido «aparecen de golpe»** al abrir el menú, no se
     mueven junto con él.
  3. **Recientes y tarjetas aún más chicas**, letra más chica y **sin «Ruta
     001»** («no ocupa espacio y no lo necesitamos»). Le gusta el tamaño de
     las recientes y el menú.
  4. **Más colores:** al menos 20 variaciones (no todos distintos), para que no
     se sientan repetidos.
  5. **Menú cerrado = mapa a pantalla completa.** Arriba ya no hace falta el
     selector de ruta.
  6. **Se elimina el menú desplegable «¿A dónde vas? Elige tu ruta»:** la ruta
     se elige en las tarjetas del menú.
  7. **Arriba va «¿A dónde quieres ir?»** para escribir el destino (p. ej. «al
     Hospital General 3»): con tu ubicación, la app dice tu parada más cercana,
     cómo llegar caminando y qué ruta tomar. «Es bien importante que sea una
     segunda función de la aplicación.» Dos funciones: **Elige tu ruta** (ver
     su trayectoria) y **¿A dónde quieres ir?**
  8. **Las pestañas «Rutas» y «Calcula tu ruta» arriba del menú** también en
     el teléfono, para dejar más espacio a las rutas.
- **Choques con lo que ya estaba (se anotan, Miguel ya decidió):**
  - El 6 revierte la respuesta 1 de D-50 («con respaldo»): ya no queda el
    `<select>`. Las tarjetas son botones (sirven con teclado y lector de
    pantalla). Cambian la **regla 9** (tarjetas, sin desplegable) y la **regla
    5** (la primera pantalla es mapa + ☰ + «¿A dónde quieres ir?» + paradas;
    la ruta se elige en el menú).
  - El 3 revierte en parte la respuesta 2 de D-50: el número oficial deja de
    verse en las tarjetas; se propone dejarlo solo en el encabezado del
    detalle, en chico [falta el sí de Miguel].
  - **Respuesta (Miguel, 20 nov 2026, 6:23 pm):** «Ruta 001» es el nombre
    oficial y se queda **solo en los datos** (`routes.txt`, `rutas.json`); el
    usuario **no lo ve en ninguna pantalla**, ni en el detalle. El usuario ve
    la insignia (R1, R9B, T62…) y el nombre de la ruta.
- **Límite honesto del 7 (es B6, D-15):** hoy no se sabe **qué rutas paran en
  cada parada** (R-07 PROPUESTA) ni la trayectoria (R-03 a R-06); escribir un
  destino libre pide geocodificar, y la regla 7 no deja consultar Nominatim en
  vivo. Lo que sí se puede sin inventar: (a) buscar el destino en un catálogo
  guardado en el repositorio (los 35 lugares de extremos, colonias y lugares de
  OSM descargados una vez); (b) con el GPS del teléfono (permiso del usuario,
  sin enviarlo a ningún lado) señalar la **parada de OSM más cercana**, como
  referencia y POR VERIFICAR; (c) decir qué rutas **empiezan o terminan** cerca
  del destino (extremos, ESTIMADO). «Qué ruta tomar desde tu parada» llega
  cuando exista R-07. Se diseña con Miguel, una pregunta a la vez, antes de
  construir.
  - **Respuesta (Miguel, 20 nov 2026, 6:29 pm): «sí, las 3»**, con la condición
    de que lo demás llegue en fases posteriores. Primera versión: (a) destino
    del catálogo guardado, (b) parada de OSM más cercana por GPS (referencia,
    POR VERIFICAR) a una distancia **en línea recta** (ESTIMADO, no el camino
    por calles), (c) rutas que empiezan o terminan cerca del destino
    (ESTIMADO). **Fases posteriores, ya en el plan:** trayectoria (B3: R-03 a
    R-06), paradas de cada ruta (R-07, PROPUESTA), «qué ruta tomar» y
    transbordos (B6, D-15; su lugar en el plan es PROPUESTA). **Sin fase
    asignada todavía:** el camino a pie por calles hasta la parada (necesita
    calcular rutas en el teléfono sin servicios en vivo, regla 7); se propone
    dentro de B6.
- **Maqueta (D-54):** `docs/maquetas/d53/maqueta.html`, capturas en
  `docs/maquetas/d53/capturas/` (6 pantallas a 390 y 1280 px). Miguel: «me
  gusta, buen trabajo» (20 nov 2026, 6:49 pm), con estos ajustes, ya aplicados
  en la maqueta:
  1. **Todo lo legal junto, abajo, chico y en verde** (el verde de la barra):
     leyenda de iniciativa independiente, «datos en proceso de validación»,
     sello de maqueta y atribución de Leaflet y OpenStreetMap, en un solo pie.
     «Discreto, pero anunciado; profesional.»
  2. **Avisos del mapa discretos** (p. ej. «49 paradas de OpenStreetMap · por
     verificar en campo»): letra chica, verde, sin recuadro grande.
  3. **«Rutas que empiezan o terminan cerca»:** tarjetas del mismo tamaño
     (rectángulo con esquinas redondeadas, como las del menú), compactas; no
     renglones a lo ancho.
  4. **Se quita el cuadro «Parada de OpenStreetMap»** (no era botón); la
     parada se marca en el mapa y la nota va en verde, chica.
- **Ajustes 2 (Miguel, 20 nov 2026, 6:57 pm), ya en la maqueta:**
  1. En «Calcula tu ruta», las leyendas (estimado, nota de maqueta,
     próximamente) van **juntas, hasta abajo** del menú, en el mismo tamaño.
  2. **Paradas como círculo levantado** (distinto del pin): círculo verde con
     punto blanco, y una **guía de puntitos** que baja al punto exacto de la
     parada. Levantarlas ayuda a leerlas, pero dos paradas a pocos metros se
     siguen encimando a zoom bajo. **No se unen las paradas entre sí:** no se
     sabe su orden ni qué ruta pasa por cada una (R-07); unirlas dibujaría un
     recorrido inventado (regla 1).
  3. **Pie legal y avisos del mapa sin fondo blanco**, pegados abajo y
     transparentes (un halo blanco en la letra los deja leer sobre el mapa).
  4. **«estimado» en minúscula** y letra chica en las leyendas (sigue dicho en
     pantalla, regla 2).
  5. **Insignia R1 más grande** en el aviso de ruta elegida con el menú cerrado.
- **Ajuste 3 (Miguel, 20 nov 2026, 7:03 pm):** el círculo de la parada lleva
  dentro **el camión de frente** (el mismo pictograma del botón). «Se ve
  increíble.» Ya en la maqueta.
- **Maqueta aprobada (Miguel, 20 nov 2026, 7:04 pm): «sí, apruebo».** Se
  construye en `web/` en un chat nuevo, con la maqueta como referencia
  (`docs/maquetas/d53/`), criterio medible antes de cada parte y las reglas de
  las lecciones 10, 11 y 13.
- **Decide:** Miguel. Se construye en el chat siguiente (contexto de este chat
  al 29 %, umbral de aviso 30 %).
- **Construcción (Miguel: «si arranca», 20 nov 2026, 8:45 pm):** hecha en
  `web/` con la maqueta como referencia. Criterios medibles escritos antes de
  construir (8:47 pm): `docs/evidencia/d53/criterios.md`. Pruebas:
  `pruebas-navegador/d53.spec.mjs` (nueva), `b2a` y `d50` reescritas para elegir
  por tarjeta, y `scripts/pruebas/destino.test.mjs` (nueva). Capturas de la app a
  390 y 1280 px junto a las de la maqueta en `docs/evidencia/d53/comparacion/`.
  Inventario de selectores (lección 13): `docs/evidencia/d53/inventario-selectores.md`.
  Reglas 5 y 9 de `CLAUDE.md` actualizadas (sin `<select>`). Lo que se decidió al
  construir, para el visto bueno de Miguel:
  1. **Vista inicial:** la ciudad completa, como la maqueta (antes: zoom en Plaza
     Independencia, que sigue a la vista).
  2. **Botones de 44 px** («Borrar», «Cambiar ruta»): la maqueta los dibujó de 36
     y 40 px; se dejan en 44 por el mínimo táctil que revisan las pruebas.
  3. **Estados que la maqueta no dibujó**, con texto mínimo: búsqueda sin
     resultados («No está entre los lugares guardados…») y permiso de ubicación
     negado («No diste permiso… la app sigue funcionando sin ella»).
  4. **«Usar mi ubicación»** también aparece en computadora (la maqueta lo
     mostraba en las dos); la ubicación nunca sale del dispositivo (sin petición
     de red con ella, lo revisa `d53` e5).
  5. Elegir una ruta quita el destino del mapa, y elegir un destino quita la
     ruta: un solo tema a la vez en el mapa.

## D-54 · 20 nov 2026 · Primero las pantallas de muestra, después la construcción · VIGENTE
- **Decisión (Miguel, 20 nov 2026, 6:13 pm):** «yo propongo los cambios, tú
  genera las nuevas pantallas para yo validar que efectivamente se ven los
  cambios, y luego construimos». Le ha funcionado en otro de sus proyectos
  (dicho por Miguel; no se abrió ese proyecto: regla 4 de standards).
- **Cómo se hace aquí:** para todo cambio de pantalla, primero una **maqueta**
  (archivo HTML estático en `docs/maquetas/<tarea>/`, con el mismo estilo de
  la app y datos reales de `rutas.json`, sin lógica) y sus capturas a 390 px y
  1280 px. Miguel la aprueba o la corrige. Solo con su sí se toca `web/` y se
  escriben las pruebas. La maqueta se marca ESQUEMÁTICO y nunca se publica
  como la app.
- **Por qué:** cada vuelta sobre la app real arrastra pruebas, puerta y
  subida; corregir sobre la maqueta es barato (D-48 a D-53 fueron 5 vueltas
  sobre la app real).
- **Para todos los proyectos:** propuesta para `standards.md` (la cosecha del
  Second Brain la lleva; no se sube sin el sí de Miguel).
- **Impacta:** `CLAUDE.md` («Cómo trabajar»), `docs/PLAN.md` (relevo: D-53
  empieza por su maqueta).

## D-55 · 20 nov 2026 · Bienvenida «Así funciona» y tarjetas parejas · CONSTRUIDA · APROBADA (Miguel, en su teléfono, 21 nov 2026, 12:34 am)
- **Pedido (Miguel, 20 nov 2026, 9:24 pm),** al probar D-53 en el navegador:
  1. **Cuadro de bienvenida** al entrar, como el «Así funciona» de su otro
     proyecto (Avisos SJDR; Miguel mandó la captura, no se abrió ese proyecto:
     regla 4 de standards): título, **3 pasos muy cortos** numerados de lo que
     hace la app, botón **X** para cerrarlo y después seguir. En su referencia:
     tarjeta blanca abajo a la izquierda sobre el mapa, pasos con número en
     círculo y verbo en negritas, dos botones de acción y la nota «Sale solo la
     primera vez. Se recuerda en este dispositivo, sin cookies».
  2. **Tarjetas de ruta:** la insignia (camión + R1, R2…) **más grande**; el
     nombre de inicio y fin («Pedregoso – Centro») **sin negritas y más chico**;
     **todas las tarjetas del mismo tamaño** (hoy cambian de alto según las
     líneas del nombre; captura de Miguel en computadora, 4 columnas).
- **Referencias (fuera de git, lección 8 y regla 7 de standards):**
  `referencias/d55/tarjetas-escritorio-miguel.png` y
  `referencias/d55/asi-funciona-avisos-sjdr.webp`.
- **Orden (Miguel: «sí, va en ese orden», 9:31 pm):** fase 1 de 3. Maqueta en
  `docs/maquetas/d55/` con capturas a 390 y 1280 px (D-54) → sí de Miguel →
  construir en `web/` → cierra B2 (v0.2).
- **Abierto (se pregunta en la maqueta, una a la vez):** los 3 pasos y sus
  textos; si lleva botones de acción (p. ej. «Elegir ruta» / «¿A dónde quieres
  ir?») además de la X; si sale solo la primera vez (localStorage, sin cookies).
- **Maqueta (D-54):** `docs/maquetas/d55/maqueta.html` (parte de la de D-53;
  vistas `?vista=bienvenida` y `?vista=menu`), capturas a 390 y 1280 px en
  `docs/maquetas/d55/capturas/`, junto a la app actual (`0ea1cb3`) en
  `capturas/comparacion/`.
- **Bienvenida aprobada (Miguel, 20 nov 2026, 9:58 pm): «el mapa de inicio está
  perfecto, así funciona».** Queda como en la maqueta: los 3 pasos («Elige tu
  ruta en el menú ☰ y mira dónde empieza y dónde termina» · «Escribe a dónde
  quieres ir y ve qué rutas empiezan o terminan cerca» · «Toca el camión de
  arriba para ver las paradas en el mapa»), la X, los botones «Elegir ruta» y
  «¿A dónde quieres ir?», y la nota «Sale solo la primera vez. Se recuerda en
  este dispositivo, sin cookies» (localStorage). Así se cierran las 3 preguntas
  abiertas.
- **Último cambio a las tarjetas (Miguel, 9:58 pm):** tarjeta **partida a la
  mitad**: a la izquierda, arriba, el camión de frente (casi 3/4 del alto) y
  abajo la insignia (R1, T62…); a la derecha, inicio – fin en letra chica, sin
  negritas. Todas del mismo alto.
  - **Error de Claude (corregido):** la maqueta pasó por su cuenta a 2
    columnas, sin preguntar, porque con 3 no cabían los nombres. Miguel (10:02
    pm): «rompiste una regla»; se vuelve a **3 columnas** en el teléfono,
    «un poquito más larguitos», con el **mismo espacio arriba y abajo** y sin
    sobrar, para que se vean la mayor cantidad de rutas.
  - **Cómo quedó (medido en la maqueta con Playwright):** palabras largas
    cortadas con guion («Tequis-quiapan», `hyphens: auto`, idioma español);
    camión de 32 px, insignia de 12 px, nombre de 9.5 px; 5 px arriba y abajo,
    contenido centrado. Teléfono (3 columnas): **70 px**, el mínimo para que
    quepa el nombre más largo; los 42 nombres caben completos.
  - **Ajuste (Miguel, 10:10 pm): tarjetas «más comprimidas, más apretaditas»**;
    la vista y el alto (70 px) se quedan. Menos espacio alrededor del camión
    (camión de 30 px, columna fija de 36 px = la insignia más ancha, relleno de
    3 a 4 px). **La letra de cada nombre se ajusta a su tarjeta:** el tamaño más
    grande que cabe completo, de 11 px hacia abajo (debajo de 9 px, letra
    delgada); sin guiones que partan palabras; el «–» se pega a la palabra
    vecina más corta, nunca queda solo en un renglón. Medido en la maqueta:
    teléfono, letra de 8 a 11 px (5 de 42 tarjetas abajo de 9 px), los 42
    nombres caben; computadora en 3 columnas, de 9.25 a 11 px, caben todos;
    en 4 columnas no caben 10 nombres ni a 7.5 px.
  - **Computadora (Miguel, 10:20 pm): «3 columnas»** (antes 4). Con 4 columnas
    la tarjeta tenía que ser de 105 px (12 rutas a la vista) y aun así no cabían
    10 nombres; con 3 bastan 60 px (21 rutas a la vista). Rutas a la vista, sin
    las recientes: app actual 21 en teléfono y 24 en computadora; maqueta 18 y 21.
- **Maqueta terminada (Miguel eligió el último detalle a las 10:20 pm).** Final:
  `docs/maquetas/d55/maqueta.html`, capturas en `docs/maquetas/d55/capturas/` y
  comparación con la app actual en `capturas/comparacion/`. Siguiente:
  construir en `web/` (chat nuevo), con criterio medible antes:
  1. Bienvenida: sale la primera vez (localStorage, sin cookies); X y los dos
     botones la cierran; no vuelve a salir al recargar; no tapa la barra de
     arriba; mismo texto que la maqueta.
  2. Tarjetas: todas del mismo alto (70 px en teléfono, 60 px en computadora),
     3 columnas en los dos anchos, el nombre completo sin cortes ni palabras
     partidas, ningún «–» solo en un renglón, letra entre 11 px y un mínimo
     (en la maqueta: 8 px en teléfono, 9.25 px en computadora).
- **Decide:** Miguel.
- **Construida en `web/` (20 nov 2026, de las 10:34 pm a las 10:44 pm),** igual a
  la maqueta, con criterio escrito antes (`docs/evidencia/d55/criterios.md`):
  bienvenida en `web/index.html` y `web/src/main.ts` (clave `sjdrbus.bienvenida`
  en localStorage, sin cookies); tarjeta partida y ajuste de letra
  (`gruposNombre`, `elegirLetra` en `web/src/tarjetas.ts`; `ajustarLetra` en
  `main.ts`, que se vuelve a correr cuando la tarjeta cambia de tamaño).
  Pruebas: `pruebas-navegador/d55.spec.mjs` (10, en 390 y 1280 px) y
  `scripts/pruebas/d55.test.mjs` (6); se validaron metiendo 4 defectos a
  propósito (alto, 4 columnas, «–» suelto o palabra partida, letra fija) y las 4
  los atraparon. Capturas en `docs/evidencia/d55/` y lado a lado con la maqueta
  en `docs/evidencia/d55/comparacion/`. Inventario de selectores: ninguno se
  fue (`docs/evidencia/d55/inventario-selectores.md`).
  - **Sin cambiar (lección 14):** las tarjetas de «Rutas que empiezan o terminan
    cerca» no estaban en la maqueta: siguen como en D-53 (4 columnas en
    computadora). El botón «Borrar» de recientes mide 44 px de alto (D-53, para
    el dedo) contra 36 px en la maqueta; las recientes quedan unos 12 px más
    abajo. Se pregunta a Miguel si alguna de las dos debe cambiar.
  - **Detalle no dibujado en la maqueta, resuelto sin tocar nada aprobado:** con
    el menú abierto la bienvenida no se ve (en computadora quedaría encima del
    menú) y vuelve al cerrarlo si no se ha cerrado con la X o sus botones. Esc
    también la cierra.

## D-56 · 20 nov 2026 · «Calcula tu ruta» de punta a punta: caminar, tomar la ruta, bajar y caminar · APROBADA EN FASES
- **Pedido (Miguel, 20 nov 2026, 9:24 pm):** escribir **cualquier lugar** (p. ej.
  «Cinépolis») y que la app diga: camina a esta parada, toma esta ruta, bájate
  en tal parada y camina otros N minutos al lugar. «Es importante que se incluya.»
- **Ya estaba planeado:** es D-15 (B6 · Calcula tu ruta, 17 nov). Miguel se
  adelanta; se le dijo así (9:24 pm).
- **Qué se puede y qué no, hoy (límite honesto, regla 1):**
  - **Buscar cualquier lugar: sí.** Hoy el catálogo son los lugares de inicio y
    fin de las rutas; `datos/cache/overpass/lugares.json` trae 80 lugares de OSM
    y Cinépolis no está. Hace falta **una descarga nueva** de lugares con nombre
    de OpenStreetMap (Overpass, al construir el dato, con caché; regla 7; $0).
  - **Parada más cercana a ti y al destino, con distancia a pie en línea recta
    (ESTIMADO): sí.** El camino a pie por calles, con minutos, necesita calcular
    rutas a pie en el teléfono sin servicios en vivo: B6.
  - **«Toma esta ruta y bájate en tal parada»: no todavía.** Falta el recorrido
    de cada ruta (B3: R-03 a R-06) y qué rutas paran en cada parada, en orden y
    por sentido (R-07). Sin eso sería un recorrido inventado.
- **Orden aprobado (Miguel, 9:31 pm):**
  - Fase 1: D-55 (bienvenida y tarjetas).
  - Fase 2: D-56 parte posible: catálogo amplio de lugares de OSM + parada más
    cercana a ti y al destino, con distancia en línea recta (ESTIMADO). Maqueta
    primero (D-54).
  - Fase 3: B3 (R-03 a R-06) → R-07 → B6 completo: qué ruta tomar, dónde bajar,
    transbordos y camino a pie por calles.
- **Decide:** Miguel.
- **Fase 2 · maqueta (22 nov 2026):** `docs/maquetas/d56f2/` (criterios, inventario,
  capturas a 390, 320 y 1280 px). Ajustes de Miguel: «Salgo de otro lugar» como círculo
  con ícono en el mismo renglón que tu parada (9:18 pm) y opción C: el texto chico
  debajo del renglón y el nombre de la parada 25 % más chico (9:25 pm); la línea del
  destino se queda a 14 px (9:33 pm). **Maqueta aprobada (Miguel, 9:34 pm): «Sí,
  constrúyela».** Tipos de lugar a descargar aprobados (9:40 pm, «sí, sin opcionales»:
  sin farmacias, gasolineras ni tiendas de conveniencia):
  `docs/maquetas/d56f2/tipos-propuestos.md`.
- **Fase 2 · construida (22 nov 2026, de las 9:53 pm a las 10:20 pm):** descarga única
  de Overpass (`datos/cache/overpass/lugares-amplio.json`, 295 lugares con tipo y
  sha256; respuesta completa en `referencias/`, sin llaves). Cinépolis sí está en OSM
  («Cinepolis», `way/550793653`). En `web/`, igual a la maqueta: catálogo amplio,
  parada más cercana al destino, «Salgo de otro lugar» y opción C. Criterios,
  diferencias, inventario de selectores y capturas: `docs/evidencia/d56f2/`. Pruebas
  nuevas: antes del cambio fallaban 11 de 11 (navegador) y 5 de 9 (datos); cada uno de
  6 defectos puestos a propósito se atrapó. `npm run verificar`: todo pasó. Pregunta
  abierta: nombres repetidos en OSM (`inventario.md`, punto 5).
- **Ajuste «Resultados» (pedido de Miguel, 22 nov 2026, 10:23 pm: que la lista no se
  llene de relleno).** Hallazgo: los destinos buscados no se guardan en el teléfono;
  el riesgo real era el título «Lugares guardados» (se leía como historial) y las
  listas largas («parque»: 33). Maqueta `docs/maquetas/d56f2-resultados/` **aprobada
  (10:40 pm: «Sí, constrúyela»)** y construida: «Resultados», 5 visibles y «Ver 5 más ·
  quedan N». Pregunta abierta: el orden de la lista.
- **Ajuste «Orden de resultados y nombres repetidos» (pregunta de Miguel, 23 nov 2026,
  12:32 pm: ¿cómo lo usaría alguien que llega a San Juan del Río?).** Análisis con los
  datos: un visitante busca lugares conocidos, no rutas; el orden pesa poco (casi todas
  las búsquedas traen 2–8 resultados) y lo que más le falla es «rutas cerca», que solo
  usa el inicio y fin de cada ruta (Galerías y Walmart: 0 rutas a 1 km; pendiente de
  datos de recorrido). Maqueta `docs/maquetas/d56f2-orden/` (pedida a las 2:59 pm)
  **aprobada «tal como está» (3:13 pm: «Sí, constrúyela»)** y construida: orden por
  coincidencia, inicio o fin de ruta, tipo y alfabético; el mismo nombre a ≤ 100 m es el
  mismo lugar (se ve una vez); los repetidos distintos se ven todos con su distancia
  «de ti» o «del Centro». Quedan como en la maqueta: la lista de tipos propuesta,
  «del Centro» sin ubicación, «Anónimo» y «Área verde» en el catálogo.
  **Probado por Miguel (23 nov 2026, 4:15 pm): «todo OK, excelente trabajo»,** salvo
  «Bodega Ahurrera» (nombre mal escrito en OSM), que pidió quitar: sale del catálogo con
  su motivo en `fuera_del_catalogo` (294 lugares).

## D-57 · 20 nov 2026 · «Calcula tu ruta»: la parada más cercana arriba y con poca letra · CONSTRUIDA · APROBADA (Miguel, en su teléfono, 21 nov 2026, 12:34 am)
- **Pedido (Miguel, 20 nov 2026, 10:55 pm),** al probar D-55: al escribir el
  lugar, «Tu parada más cercana» se va hasta el fondo y hay que hacer scroll para
  encontrarla. Que quede **arriba**, y abajo «¿A dónde quieres ir?»; que diga
  algo como «encontrar la parada más cercana desde donde estoy», con **menos
  letra**. «Con ese ajuste finalmente concluiríamos todo» (cierra B2).
- **Maqueta (D-54):** `docs/maquetas/d57/maqueta.html` (parte de la de D-55;
  vistas `?vista=destino` y `?vista=ubicado`), capturas a 390 y 1280 px en
  `docs/maquetas/d57/capturas/` y comparación con la app de hoy
  (`comparacion-390.jpg`, `comparacion-1280.jpg`).
- **Diferencias contra la app de hoy (lección 14):**
  1. Arriba de la pestaña: un solo botón «Buscar mi parada más cercana» (antes:
     título «Tu parada más cercana» + botón «Usar mi ubicación», al fondo).
  2. «¿A dónde quieres ir?», lugares guardados y rutas cerca quedan abajo, sin
     otro cambio (las tarjetas de «cerca» como en D-53).
  3. Al ubicarte, el botón se vuelve una línea: «Parada · a 280 m» y abajo «Tu
     parada más cercana · en línea recta · por verificar», con «Actualizar».
     Sustituye a la nota larga del fondo, que queda solo como «Tu ubicación no
     sale del teléfono.» **Propuesta para cumplir «menos letra»: se pregunta.**
- **Respuestas y ajuste (Miguel, 11:01 y 11:07 pm):**
  - «Actualizar» confundía (Miguel pensó que era editar la dirección): ahora es
    un **botón de ícono** (ubicación con flecha de actualizar), sin texto, que
    vuelve a leer el GPS. «Puros botones.»
  - **Tocar la línea de la parada** (ahora un botón, con «›»): en el teléfono se
    cierra el menú; el mapa se centra en la parada y abre su ficha (nombre,
    fuente OSM, fecha de consulta, POR VERIFICAR EN CAMPO). En computadora el
    menú se queda (el mapa está al lado). Vista `?vista=parada-mapa`; capturas
    `3-parada-mapa-*.jpg` y tiras `ajuste-390.jpg`, `ajuste-1280.jpg`.
  - **Editar la dirección de salida** (escribir desde dónde sales): va con el
    catálogo amplio de OSM, en D-56 fase 2 (regla 7: sin geocodificar en vivo).
  - **Ruta caminando:** D-56 fase 3 (B6). No se dibuja antes en línea recta
    (regla 1).
- **Maqueta aprobada (Miguel, 11:20 pm): «Sí, constrúyela».**
- **Construida en `web/` (de las 11:20 pm a las 11:28 pm),** igual a la maqueta,
  con criterio escrito antes (`docs/evidencia/d57/criterios.md`): bloque
  `#mi-parada` arriba en `web/index.html`; `buscarParada()`, la línea
  `#ver-parada` y el botón de ícono `#otra-vez` (lectura nueva del GPS) en
  `web/src/main.ts`; íconos en `web/src/iconos.ts`. Errores de ubicación junto
  al botón (no estaban dibujados). Pruebas: `pruebas-navegador/d57.spec.mjs` (5);
  las de `d53.spec.mjs` que leían la nota larga se actualizaron solo en eso.
  Validadas con 3 defectos a propósito (parada al fondo, ficha sin abrir,
  «buscar de nuevo» con la ubicación guardada): las 3 los atraparon.
  - **Defecto encontrado en la comparación visual (lección 3) y corregido:** si
    se tocaba la parada antes de 330 ms, el encuadre pendiente de «ubicarte»
    alejaba el mapa y cortaba la ficha. Las pruebas pasaban; las capturas lo
    mostraron. Se agregó a la prueba (ficha entera, zoom de cerca), se vio
    fallar con el defecto y pasar con el arreglo.
  - Capturas en `docs/evidencia/d57/` y lado a lado en
    `docs/evidencia/d57/comparacion/`. Inventario: ningún selector se fue.
- **Decide:** Miguel.

## D-58 · 21 nov 2026 · Zoom «+ / −» en píldora y formato píldora en los cuadros · APROBADA (Miguel, 22 nov 2026, 4:09 pm)
- **Pedido (Miguel, 21 nov 2026, 12:34 am),** al aprobar D-53 + D-55 + D-57 en su
  teléfono: falta el control «más / menos» para acercar el mapa, en teléfono y en
  computadora, como botón en forma de píldora. Y «todos los cuadros que apliquen y
  que quepan» en formato píldora, como casi todo lo demás; nombró las tarjetas de
  ruta. Primero se actualiza la pantalla y después se integra v0.2.
- **Maqueta (D-54):** `docs/maquetas/d58/maqueta.html` (parte de la de D-57),
  capturas a 390 y 1280 px en `docs/maquetas/d58/capturas/`. Inventario de lo que
  cambió y de lo que no, con su razón: `docs/maquetas/d58/inventario.md`.
- **Medición (lección 14: el pedido choca con lo aprobado en D-55):** la tarjeta
  de ruta mide 100 × 70 px en teléfono; en píldora completa las puntas redondas se
  comen 70 de los 100 px y **10 nombres no caben** (letra a 7.5–8 px). Con esquina
  de 22 px («suave») caben los 42 y la letra queda casi igual (promedio 10.1 px
  contra 10.2 hoy; mínimo 7.75 contra 8). En computadora (119 × 60 px) caben las
  dos, pero la completa baja la letra (27 tarjetas debajo de 9 px).
  Por eso la tarjeta de ruta **no se cambió por omisión** en la maqueta: las
  opciones se ven con `?tarjeta=suave` y `?tarjeta=pildora`. Decide Miguel.
- **Aprobada (Miguel, 21 nov 2026, 12:43 am):** la maqueta, con la tarjeta de ruta
  en **esquina suave** (22 px).
- **Construida en `web/`** (21 nov 2026, 12:50 am): criterios escritos antes
  (`docs/evidencia/d58/criterios.md`), 3 pruebas nuevas en
  `pruebas-navegador/d58.spec.mjs` (390 y 1280 px). Se validaron con el defecto:
  con `web/` como estaba antes fallan las 3; con la píldora completa en las
  tarjetas, la prueba nombra los 8 nombres que se salen. Ningún selector se fue
  (`docs/evidencia/d58/inventario-selectores.md`). Capturas en
  `docs/evidencia/d58/` y lado a lado con la maqueta en
  `docs/evidencia/d58/comparacion/`. Las pruebas de zoom esperan a que termine la
  animación: Leaflet ignora un toque a media animación (una persona no toca tan rápido).
- **Decide:** Miguel (en su teléfono, con D-53 + D-55 + D-57 ya aprobadas).


## D-59 · 21 nov 2026 · Pellizco solo en el mapa y teléfono acostado como teléfono · APROBADA (Miguel, 22 nov 2026, 4:09 pm)
- **Pedido (Miguel, 21 nov 2026, 12:59 am),** al probar la vista previa (`5253b01`,
  todavía sin D-58) en su teléfono, con capturas: (1) al pellizcar para acercar,
  se agranda toda la página (barra, botones) y ya no se puede regresar; el
  acercamiento debe ser solo del mapa, los controles fijos. (2) Al acostar el
  teléfono, la app toma la vista de computadora; debe verse igual que parado
  (buscador, botón de paradas y menú). Antes de seguir con v0.2.
- **Causa (1):** la página permitía el zoom del navegador (`viewport` sin
  `user-scalable=no`, sin `touch-action`); un pellizco que empieza sobre la barra
  o un botón lo toma el navegador, no el mapa. Safari de iPhone además ignora
  `user-scalable=no`, por eso también se frenan sus eventos `gesturestart`.
- **Causa (2):** la vista de computadora se elegía solo por el ancho (768 px o más);
  un teléfono acostado mide unos 844 × 390 px.
- **Maqueta (D-54):** `docs/maquetas/d59/maqueta.html` (parte de la de D-58 con la
  tarjeta en esquina suave), capturas en `docs/maquetas/d59/capturas/`: teléfono
  parado (390 × 844), acostado (844 × 390) y computadora (1280 × 800), más
  `hoy-acostado.jpg` (cómo se ve hoy). Cambios: `touch-action: pan-x pan-y` en la
  página, `maximum-scale=1, user-scalable=no` y freno de `gesturestart`; la vista de
  computadora pide ancho ≥ 768 px **y** alto > 500 px; la barra y el zoom respetan
  la muesca del teléfono acostado.
- **Medido:** teléfono parado y computadora quedan idénticos a D-58 (comparación
  pixel a pixel: solo cambia el texto «Maqueta D-58/D-59» del pie).
- **A considerar:** sin el zoom de la página, quien ve poco ya no puede agrandar
  la letra con el pellizco (el mapa sí se acerca). Es lo que hacen las apps de mapas.
- **Aprobada (Miguel, 21 nov 2026, 1:13 am)** y **construida en `web/`** (1:15 am):
  criterios escritos antes (`docs/evidencia/d59/criterios.md`), 3 pruebas en
  `pruebas-navegador/d59.spec.mjs` (390 px, 844 × 390 y 1280 × 800). Validadas con
  el defecto: con `web/` como en D-58 fallan las dos de D-59 (la tercera es la
  guardia de computadora sin cambio, pasa en ambos); sin el freno de Safari, la
  prueba lo nombra. Ningún selector se fue (`docs/evidencia/d59/inventario-selectores.md`).
  Capturas en `docs/evidencia/d59/` y lado a lado en `docs/evidencia/d59/comparacion/`.
  POR VERIFICAR en el iPhone de Miguel: el pellizco real (Playwright no lo imita).
- **Ajuste 3 (Miguel, 21 nov 2026, 1:23 am),** al probar en su iPhone la vista previa
  (todavía `5253b01`: los commits de D-58 y D-59 no estaban subidos, por eso el giro
  seguía en modo computadora): «la letra de Iniciativa ciudadana independiente se ve
  muy grande», parado y acostado. Causa: Safari del iPhone agranda solo la letra chica
  (el pie está escrito en 9 px). Arreglo: `text-size-adjust: 100%` en la página; es
  el tamaño de la maqueta aprobada, no un cambio de diseño. Prueba a4 en
  `d59.spec.mjs`, validada con el defecto (sin la regla: «auto», falla).
- **Falla en GitHub Actions al subir (21 nov 2026, `26630de`):** «el zoom se encima
  con el chip» por 7 px (pasaba en la Mac). Con otra fuente el chip creció un renglón.
  Arreglo: el zoom se coloca con el alto real del chip (`--chip-alto`, mínimo 60 px:
  igual que la maqueta). Prueba nueva a 320 px con la ruta de nombre más largo: fallaba
  por 71 px antes del arreglo, pasa después. Lección 5, 3.ª ocurrencia.
- **Decide:** Miguel (en su teléfono, junto con D-58).

## D-60 · 21 nov 2026 · Teléfono acostado: zoom más abajo y menú más arriba · APROBADA (Miguel, 22 nov 2026, 4:09 pm)
- **Pedido (Miguel, 21 nov 2026, 1:42 am),** al probar acostado en su iPhone (vista
  previa `26630de`): (1) el «+ / −» se encima con el botón de paradas: bajarlo;
  (2) en el menú, subir «Rutas / Calcula tu ruta» y quitar espacio abajo (donde
  termina el pie) para ver al menos una fila completa de rutas, mejor dos. La isla
  del iPhone tapa un poco la marca del menú: Miguel dijo que está bien.
- **Maqueta (D-54):** `docs/maquetas/d60/maqueta.html` (parte de la de D-59). Solo en
  pantallas de 500 px de alto o menos: el zoom baja hasta arriba del pie; con ruta
  elegida va al lado del chip (el chip deja libre la orilla derecha: cambio que no se
  pidió, necesario para que no se encimen; pregunta para Miguel); el menú quita aire
  arriba, bajo la cabeza, bajo las pestañas y abajo (36 → 18 px).
- **Medido** (Safari acostado con pestañas ≈ 844 × 280, según las capturas de Miguel):
  zoom × paradas se enciman a 844 × 212 en D-59, ya no en D-60; filas completas de
  rutas a la vista al desplazar: 1 → 2 (alto útil 117 → 159 px). Teléfono parado y
  computadora sin cambio (mismas filas y posiciones). Capturas en
  `docs/maquetas/d60/capturas/` (`menu-antes-despues-844x280.jpg`).
- **Ajuste (Miguel, 21 nov 2026, 1:49 am),** en vez del chip más corto: con ruta
  elegida y el teléfono acostado, el chip va **a la izquierda y en vertical**: tres
  píldoras apiladas (insignia R1, nombre con su sentido, «Ver detalle»), **30 % más
  chico** en letra, íconos y márgenes, para que no tape el mapa. Es el único cambio de
  la orientación horizontal. «Ver detalle» se ve de 31 px pero se toca en 44 px (área
  táctil mínima, con un margen invisible). Medido: el chip tapa 7 % de la pantalla a
  844 × 280 (antes 21 %) y 9 % a 844 × 212 (antes 27 %); no se encima con el zoom ni con
  la barra; parado y computadora sin cambio. Captura: `ruta-844x280.jpg`.
- **Aprobada (Miguel, 21 nov 2026, 1:59 am)** y **construida en `web/`** (2:01 am):
  criterios antes (`docs/evidencia/d60/criterios.md`), 4 pruebas en
  `pruebas-navegador/d60.spec.mjs` (844 × 280, 844 × 212 y 390 × 844). Validadas con el
  defecto: sin el bloque de D-60 fallan las 3 de acostado (la 4.ª es la guardia de
  «parado sin cambio»). La prueba b3 de D-59 pasa de «zoom arriba del chip» a «no se
  enciman» (acostado el chip va a la izquierda). Ningún selector se fue. Capturas en
  `docs/evidencia/d60/`. Tropiezo corregido antes del commit: el bloque quedó antes de
  la regla base del menú y no se aplicaba (lo atrapó la prueba e2); se movió al final.
  Segundo tropiezo: la prueba unitaria «áreas táctiles de al menos 44 px» falló con
  «Ver detalle» de 31 px (el toque de 44 px era un margen invisible). Arreglo correcto:
  el botón mide 44 px y la píldora verde de 31 px se dibuja dentro; se ve igual.
- **Ajuste 2 (Miguel, 21 nov 2026, 2:05 am):** acostado, al elegir ruta el mapa se
  alejaba hasta la región (zoom 10 contra 13 parado) y no se veía el trayecto. Causa:
  el encuadre reservaba ~118 px arriba (barra) y ~166 px abajo (chip a lo ancho) en
  280 px de alto. Arreglo en `encuadrar` (main.ts): acostado reserva solo la barra
  arriba, el pie abajo, el ancho del chip vertical a la izquierda y el zoom a la
  derecha. Prueba e5 (`d60.spec.mjs`): acostado, a lo más un nivel más lejos que
  parado, con inicio y fin enteros y sin tapar; falló con el defecto (10 contra 13) y
  pasa con el arreglo (captura `docs/evidencia/d60/4-encuadre-844x280.jpg`).
- **Decide:** Miguel (en su teléfono, con D-58 y D-59).

## D-61 · 21 nov 2026 · Teléfono parado: zoom arriba y círculo «mi ubicación» · APROBADA (Miguel, 22 nov 2026, 4:09 pm)
- **Pedido (Miguel, 21 nov 2026, 2:29 am):** con el teléfono parado, el «+ / −» está
  muy abajo; va abajo del botón de paradas (arriba a la derecha) con un espacio, y
  debajo, otro espacio y un botón en círculo de ubicación, para que quien entra al mapa
  sepa dónde está. Pidió dejarlo guardado y documentado en git antes del chat nuevo.
- **Maqueta (D-54):** `docs/maquetas/d61/maqueta.html` (parte de la de D-60). Solo
  teléfono parado: el zoom pasa arriba a la derecha (12 px bajo el botón de paradas) y
  debajo, a 10 px, un círculo de 46 px «Mostrar mi ubicación en el mapa». En la maqueta
  el círculo lleva a una ubicación de MUESTRA (Plaza Independencia, HANDOFF §11.3).
  Acostado y computadora quedan como D-60 (zoom abajo a la derecha, sin el círculo).
- **Medido** (`docs/maquetas/d61/capturas/`): a 390 × 844 el zoom empieza en 74 px (el
  botón de paradas termina en 62), el círculo queda a 10 px del zoom y nada se encima
  con el chip de la ruta. A 844 × 280 y 1280 × 800, igual que D-60.
- **Al construir (con el sí de Miguel):** el círculo usa la ubicación del teléfono
  (como «Buscar mi parada más cercana», D-57): no sale del teléfono, sin red (regla 7);
  si no hay permiso, el aviso sale y la app sigue.
- **Pregunta para Miguel (lección 14, no se aplicó):** ¿el círculo de ubicación también
  acostado y en computadora?
- **Aprobación (Miguel, 21 nov 2026, 2:51 am):** dijo «sí» a construir D-61 después de
  las 10:00 am; se toma como aprobación de la maqueta. Se pospone porque el límite
  semanal de Claude iba en 94 % (tope de Miguel: 95 %) y se reinicia el 21 nov a las
  10:00 am. Consumo de la construcción: ESTIMADO 1 a 3 puntos del semanal, sin medir.
- **Decide:** Miguel.
- **Construida (22 nov 2026, 3:13 pm):** `web/` como la maqueta. Con el teléfono parado
  el zoom sube arriba a la derecha (12 px bajo el botón de paradas) y debajo, a 10 px,
  el círculo «mi ubicación» de 46 px. Tocarlo pone el punto «Tú» y centra el mapa ahí
  (zoom 16 o más); la ubicación no sale del teléfono (regla 7). Sin permiso, un aviso
  «Sin permiso de ubicación; la app sigue igual» (6 s, mismo estilo y lugar que el
  aviso de paradas, que espera oculto). Acostado y computadora quedan como D-60; al
  girar el teléfono los controles se acomodan solos. El punto «Tú» es uno solo,
  compartido con «Buscar mi parada más cercana».
- **Evidencia:** criterios escritos antes (`docs/evidencia/d61/criterios.md`), prueba
  `pruebas-navegador/d61.spec.mjs` (8 casos, a 390, 375 y 320 px parado, 844 × 280 y
  1280 × 800); antes del cambio fallaban 6 de 8 (los 2 que pasaban revisan que
  acostado y computadora no cambien). Capturas en `docs/evidencia/d61/`. Inventario de
  selectores: 0 quitados (`inventario-selectores.md`).
- **Hallazgo (lección 14):** a 320 × 568, con la R40, la etiqueta «Inicio: Las Águilas»
  queda en parte debajo del círculo (detalle y opciones en
  `docs/evidencia/d61/criterios.md`). **Miguel decidió (22 nov 2026, 4:06 pm): dejarlo
  así (opción A)**; se ve completa moviendo el mapa. No se cambia el encuadre.

## D-62 · 22 nov 2026 · Círculo «mi ubicación» también acostado y en computadora · APROBADA (Miguel, 22 nov 2026, 4:09 pm)
- **Pedido (Miguel, 22 nov 2026, 3:39 pm):** a la pregunta de D-61 (lección 14) «¿el
  círculo de ubicación también acostado y en computadora?», respondió «en los tres».
- **Maqueta (D-54):** `docs/maquetas/d62/maqueta.html` (parte de la de D-61). El zoom no
  se mueve de donde lo dejaron D-58 y D-60 (lo aprobado no se toca). Computadora: el
  círculo va arriba del zoom, 10 px de espacio (columna, como en parado). Acostado: va
  a la izquierda del zoom, alineado con su parte de abajo, 10 px de espacio. Parado:
  como D-61.
- **Por qué acostado va al lado y no arriba (medido):** a 844 × 212 el zoom empieza en
  y = 90 y el botón de paradas termina en y = 62; el círculo arriba del zoom empezaría
  en y = 34 y se encimaría con el botón de paradas.
- **Medido** (`docs/maquetas/d62/capturas/`, con y sin ruta, a 390 × 844, 844 × 280,
  844 × 212 y 1280 × 800): el círculo no se encima con el zoom, el botón de paradas, el
  chip de la ruta ni el pie, y el zoom queda donde estaba.
- **Ajuste (Miguel, 22 nov 2026, 3:43 pm):** acostado, aprobado como se propuso. En
  computadora el zoom y el círculo van **arriba** a la derecha, primero «+ / −» y abajo
  el círculo (como en parado). Medido a 1280 × 800: el zoom empieza 12 px bajo la barra
  verde y el círculo 10 px bajo el zoom; no se enciman con el chip de la ruta. Esto
  cambia el lugar del zoom en computadora que había dejado D-58 (abajo), por pedido de
  Miguel. Maqueta y capturas actualizadas en `docs/maquetas/d62/`.
- **Decide:** Miguel.
- **Aprobada y construida (Miguel aprobó la maqueta ajustada a las 3:47 pm; construida
  a las 3:51 pm):** computadora, zoom y círculo arriba a la derecha (12 px bajo la barra
  verde, círculo 10 px bajo el zoom); acostado, el zoom donde lo dejó D-60 y el círculo
  a su izquierda, alineado abajo; parado, como D-61. Criterios escritos antes
  (`docs/evidencia/d62/criterios.md`); prueba `pruebas-navegador/d62.spec.mjs` (9 casos
  a 1280 × 800, 1024 × 768, 844 × 280, 844 × 212 y al girar); antes del cambio fallaban
  los 9. Las pruebas p6 y p7 de D-61 (acostado y computadora sin círculo) se
  reemplazan por estas. Inventario de selectores en
  `docs/evidencia/d62/inventario-selectores.md` (ningún selector desaparece).

## D-63 · 22 nov 2026 · Cierre de B2: D-58 a D-62 aprobados, PR 1 listo para integrarse a `main` (v0.2)
- **Aprobación (Miguel, 22 nov 2026, 4:09 pm):** «todo bien» al probar en su iPhone y
  en la computadora la vista previa del commit `262195f` (D-58 a D-62). Con eso se da
  por verificado en el iPhone el pellizco solo en el mapa (D-59), que estaba POR
  VERIFICAR.
- **Estado del PR 1** («B2 · Primera pantalla publicable → v0.2»,
  https://github.com/miguetdmz/sjdr-bus/pull/1), revisado a las 4:09 pm: en borrador,
  se puede integrar sin conflictos (CLEAN), `main` (`06efa8c`, v0.1) es ancestro de la
  rama y la única revisión obligatoria de `main` es «verificar».
- **Quién integra:** Miguel. Claude tiene negados `gh pr ready`, `gh pr merge`,
  `git merge` y el push a `main` (`.claude/settings.json`, lección 6).
- **Forma de integrar:** «Create a merge commit» (conserva cada commit con su Bloque ·
  Tarea, como el historial archivado de `main`).
- **Después:** Claude verifica `main` y https://sjdrbus-sjr.vercel.app con evidencia y
  marca v0.2 en PLAN. Siguiente: «el tema del PDF» (FALTANTE: Miguel dice cuál es).
- **Resultado (verificado a las 4:18 pm):** Miguel integró el PR 1 a `main` el 22 nov
  2026 a las 4:15 pm (commit de integración `9b8fca8`; `41af79c` está en `main`).
  GitHub Actions «verificar» y Vercel en verde con `9b8fca8`.
  https://sjdrbus-sjr.vercel.app sirve 39 rutas, el zoom arriba a la derecha y el
  círculo «mi ubicación» a 390 y 1280 px (`docs/evidencia/v0.2/`). **B2 cerrado:
  v0.2 publicada.** El título del commit de integración quedó como el de GitHub
  («Merge pull request #1…») y «B2 · Primera pantalla publicable → v0.2» en su cuerpo.

## D-64 · 22 nov 2026 · «El tema del PDF» era la propuesta de Flotilla SJR: proyecto aparte, en pausa
- **Qué era:** Miguel no recordaba a qué se refería (8:39 pm). Pista en los chats del
  20 nov: a las 11:07 pm, en el chat de D-55, dijo «si te apruebo, pues entonces
  pasamos al tema del PDF»; a esas horas otro chat armaba el PDF de venta de
  **Flotilla SJR** (bitácora de camiones para dueños) para una reunión con un dueño de
  dos camiones. Miguel lo confirmó (9:02 pm): «Sí, es ese PDF».
- **Estado del PDF:** terminado (11 páginas, horizontal, del 21 nov). Vive solo en la
  computadora de Miguel, fuera del repositorio: trae sus datos de contacto
  (`standards.md` regla 7) y es otro producto (regla 4).
- **Decisión (Miguel, 9:03 pm):** el PDF está listo; lo presenta la semana próxima. Si
  hay retroalimentación, avisa para decidir si se construye (en un proyecto aparte,
  nunca en este repositorio). Mientras, se sigue con SJDR Bus: D-56 fase 2.
- **Cierra:** el FALTANTE «el tema del PDF» de D-63 y de `docs/PLAN.md`.

## D-65 · 23 nov 2026 · Cierre de D-56 fase 2: PR 4 listo para integrarse a `main` (v0.3)
- **Aprobación (Miguel, 23 nov 2026, 4:15 pm):** «de ahí fuera todo OK, EXCELENTE
  TRABAJO» al probar la vista previa del commit `ffd4a83`, con un solo pedido: quitar
  «Bodega Ahurrera» (nombre mal escrito). Quedó fuera en `159deba` (294 lugares).
- **Qué trae la fase 2 (17 commits sobre `main` `3dc2065`):** lugares con nombre de
  OpenStreetMap en «¿A dónde quieres ir?» (consulta única del 22 nov, con caché),
  parada cercana a la salida y al destino, «Salgo de otro lugar», 5 resultados y «Ver 5
  más», orden de resultados por importancia y nombres repetidos con su distancia, y el
  arreglo de la ficha que se perdía tras un acercamiento (lección 16).
- **Subida (Miguel, 6:11 pm: «Sí, súbela»):** `159deba` en GitHub; candado local
  «TODO PASÓ» (175 de 175, 91 de 91, sin secretos). GitHub Actions «verificar» y
  Vercel en verde con `159deba`.
- **Estado del PR 4** (https://github.com/miguetdmz/sjdr-bus/pull/4), revisado a las
  6:25 pm: en borrador, sin conflictos (CLEAN), `main` (`3dc2065`) es ancestro de la
  rama.
- **Cierre (Miguel, 6:25 pm: «Sí, ciérrala»).** Quién integra: Miguel (Claude tiene
  negados `gh pr ready`, `gh pr merge`, `git merge` y el push a `main`, lección 6).
  Forma: «Create a merge commit», como D-63.
- **Después:** Claude verifica `main` y https://sjdrbus-sjr.vercel.app con evidencia y
  marca **v0.3** en `docs/PLAN.md`. Siguiente bloque: vuelve **B3 · Trazos** (R-03).
- **Resultado (verificado a las 7:42 pm):** Miguel integró el PR 4 a `main` el 23 nov
  2026 a las 7:40 pm (commit de integración `7b20c7e`; `404d5c2` está en `main`).
  GitHub Actions «Puerta de calidad» (run 45306748034) y Vercel en verde con `7b20c7e`.
  https://sjdrbus-sjr.vercel.app sirve 39 rutas y 294 lugares (`datos/lugares.json`,
  sin «Bodega Ahurrera»), sin errores de consola y sin scroll a 390 y 1280 px
  (`docs/evidencia/v0.3/`, con el buscador «Galerías»). **v0.3 publicada.**
- **Cierre en `main` (23 nov 2026, 11:46 pm):** Miguel integró el PR 5 «B6 · Cierre de
  v0.3» (https://github.com/miguetdmz/sjdr-bus/pull/5; commit de integración `8c860b9`):
  v0.3 marcada, evidencia y lección 17. «Puerta de calidad» (run 45335666602) y Vercel en
  verde con `8c860b9`.

## D-66 · 23 nov 2026 · Recorridos de campo a bordo con choferes de un operador · PROPUESTA (pedida por Miguel, 23 nov 2026, 10:04 pm)
- **Origen:** plática de Miguel con un operador de camiones de San Juan del Río
  (contacto de Miguel), grabada y pegada en el chat el 23 nov 2026, 10:00 pm. La
  minuta filtrada vive fuera de git (`referencias/minuta-profe-2026-11-23.md`, D-07):
  trae nombres de terceros, que no entran al repositorio público.
- **Lo que dijo el operador** (dato de plática, [sin verificar] con documento):
  1. Existe una **programación** acordada entre los operadores y Movilidad: cada
     ruta tiene un tiempo de vuelta establecido, distinto de ida y de vuelta, y un
     número de camiones. La lleva una persona responsable.
  2. Los camiones de una ruta salen por **turno** (1, 2, 3…) y los **checadores**
     cuidan el espacio entre ellos. Las unidades cambian de ruta cada día.
  3. Ofrece que Miguel se suba con sus choferes cuando quiera; él les avisa. Puede
     coordinar **sábado, domingo y lunes** (de martes a viernes está fuera).
  4. Orden que sugiere: primero el campo (paradas y trayectos); después, si hace
     falta, la persona de la programación.
- **Propuesta (cambia D-22 en parte):**
  1. Se permiten **recorridos de campo de Miguel a bordo**, con choferes de ese
     operador. Siguen fuera de alcance los voluntarios que comparten su GPS
     (D-22). Las rutas sin recorrido siguen con el proceso de escritorio de D-22.
  2. **Qué se mide en cada recorrido, por sentido y nunca copiado al otro (regla
     10):** fecha, ruta, sentido, hora de salida y de llegada en los extremos,
     paradas en orden con la hora de paso, traza GPX del teléfono de Miguel y las
     respuestas del chofer (duración típica, paradas que no están en la lista).
     Las respuestas del chofer son dato de plática, no medición.
  3. **Etiqueta:** lo medido dice **MEDIDO EN CAMPO** con su fecha (HANDOFF §14
     regla 2). Un recorrido es una sola muestra: el tiempo de un día no se
     presenta como el tiempo de la ruta. Con traza GPX el tramo puede subir a
     nivel A (HANDOFF §11.4 y §11.7, que D-22 había dejado fuera de alcance).
  4. **La programación del operador** se pide después, como sugiere él. Si llega,
     entra como fuente «programación del operador, [fecha]» y se publica solo con
     su permiso escrito, porque el repositorio y los datos son públicos (ODbL,
     D-05). Nunca se dice que el operador o la AMEQ operan o respaldan la app
     (regla 4).
  5. **Privacidad:** nombres del operador, de los choferes y números de unidad
     no entran al repositorio ni a la app.
- **Costo (regla 3): $0.** El operador confirmó que Miguel sube sin pagar (Miguel,
  23 nov 2026, 11:03 pm).
- **Fecha: lunes 30 de noviembre de 2026**, confirmada por Miguel con el operador
  (11:03 pm). La ruta y la unidad se conocen ese día (cambian a diario).
- **Aclarado sin campo (Miguel, 11:03 pm):** la 016 es «Infonavit La Paz – Centro»
  como dicen los datos, y «65» y «J1» fueron un error al recordar; no hay rutas que
  revisar por esa plática.
- **Entregable antes del recorrido (pedido de Miguel, 11:03 pm):** bitácora de campo
  en el teléfono (artefacto privado de Miguel en claude.ai): ruta y sentido de las 39
  vigentes, hora de salida y llegada, paradas con su hora, respuestas del chofer, GPX
  importado y dibujado con las paradas encima, y exportación (JSON, CSV de paradas y
  GPX con las paradas como puntos). El GPX se graba con una app gratuita aparte (el
  artefacto no puede usar el GPS del teléfono) y se empieza a grabar en la parada,
  nunca en casa.
- **Cambio de herramienta (Miguel, 23 nov 2026, 11:36 pm y 11:40 pm):** Open GPX Tracker
  tiene malas reseñas y Miguel pidió confirmar en el camión, una por una, las paradas de la
  lista oficial. Maqueta `docs/maquetas/d66-campo/` aprobada («Sí, constrúyela», 11:40 pm).
  Construida como **página web de campo** `web/public/campo.html` (rama `b3/d66-campo`):
  usa el GPS del teléfono solo con la página abierta, pregunta «¿Es X la parada N?» (Sí /
  renombrar como POSIBLE / otro sentido / parada nueva), deshace la última y al terminar da
  el resumen con la distancia al punto oficial («revisar» a más de 150 m: criterio de
  trabajo, ESTIMADO) y exporta JSON. Guarda en el teléfono; no envía nada a ningún servidor.
  Lista oficial de 18 de las 39 rutas (las otras 21 solo marcan paradas nuevas: D-33, D-43).
  Nada la enlaza desde la app; se prueba en la vista previa de Vercel de su rama (subir la
  rama necesita el sí de Miguel). Si la rama se integra a `main`, la página queda publicada
  en `/campo.html`: se decide antes de integrar. La bitácora del artefacto queda de respaldo.
  Diferencias con la maqueta, todas por función: «Deshacer la última», «Terminar viaje»,
  la lista de viajes guardados con «Borrar» (pedido de Miguel, 11:18 pm) y «← Viajes».
- **Versión 3 (Miguel, 24 nov 2026):** al simular un viaje de la R11
  (`docs/evidencia/d66/simular-viaje.mjs`) subir a medio camino costaba 19 toques mal
  anotados, la vuelta 49, y «renombrar» guardaba el punto 399 m después. Maqueta
  `docs/maquetas/d66-gps/` con el estilo de una imagen de Miguel en colores de noche y menos
  letra; aprobada («Sí, constrúyela», 12:16 am). Construida: la pregunta empieza en la parada
  oficial más cercana y luego sigue el orden de la lista; «Enfrente» ofrece la del otro lado
  de la calle (60 m o menos); «No la vi» la deja sin responder; «Parada aquí» guarda al
  instante y el nombre se pone en el resumen; el resumen marca los huecos del GPS (más de
  60 s sin punto). Criterios 60 m, 60 s y 150 m: de trabajo, ESTIMADO. Simulación con la v3:
  0 toques para empezar a medio camino o de regreso, y el renombre queda a 0 m.
- **Impacta:** D-22 (deja de ser absoluta), D-16 (paradas verificables en campo),
  HANDOFF §11.7, `docs/PLAN.md` (B3 y B4).
- **Estado:** PROPUESTA, completa (costo, fecha y entregable definidos el 23 nov,
  11:03 pm). Decide Miguel.

## D-67 · 23 nov 2026 · Tarifas como referencia para quien visita · IDEA (Miguel, 23 nov 2026, 11:03 pm)
- **Idea (Miguel):** que la app diga cuánto cuesta viajar, como referencia para un
  visitante que quiere saber cómo moverse en San Juan del Río. Ejemplo dicho por
  Miguel de memoria: tarifa normal $10 y con tarjeta de prepago $2. **[sin
  verificar]:** ninguna cifra entra a la app sin fuente oficial y fecha (regla 1).
- **Por definir:** fuente oficial de las tarifas (y de los descuentos), dónde se
  muestra (D-54: maqueta primero) y cómo se nombra la tarjeta sin usar la marca
  como nombre de la app ni sugerir que el gobierno opera o respalda la app (regla 4).
- **Estado:** IDEA, fuera de D-66. Se diseña cuando Miguel lo pida.

## D-68 · 23 nov 2026 · Plan de B3 · R-03 aprobado (78 secuencias) y pendientes de D-66 dentro del plan · VIGENTE
- **Aprobación (Miguel, 23 nov 2026, 11:39 pm: «Sí, apruebo y espera»):** plan de R-03 en
  fases, con criterio medible antes de construir. Construcción en espera hasta que un solo
  chat trabaje en la carpeta (estándar 13, lección 18).
- **Cambia el criterio de R-03** (`docs/COLA-NOCTURNA.md`): de 84 secuencias (42 rutas) a
  **78 ruta-sentidos** (39 rutas, D-36, D-39, D-40): **36** con secuencia (las 18 rutas con
  lista usable de `datos/investigacion/cruces.json`) y **42 «sin datos»** con su motivo
  (D-33: listas mezcladas con calles de Querétaro).
- **Fases de R-03:**
  1. **Hallazgo b (negocios):** las 191 REFERENCIA se cruzan contra los 294 lugares de
     OSM ya guardados (D-56, consulta del 22 nov), sin consultas nuevas. Criterio: ningún
     UBICADO cambia; cada punto nuevo dice su nombre en OSM y su distancia a la calle
     (≤ 150 m, ESTIMADO); los dudosos van a Miguel en orden de Pareto (como D-43).
  2. **Hallazgo c (ida y vuelta):** cada una de las 18 listas se corta en el cruce más
     cercano al extremo de destino (`extremos-finales.json`; 17 de 18 rutas tienen sus dos
     extremos con punto, la 042 no tiene origen). Criterio: 18 de 18 con corte y evidencia
     o en la lista de dudas de Miguel; ningún cruce en los dos sentidos salvo que el texto
     oficial lo repita; la prueba falla si se copia la ida a la vuelta (regla 10).
  3. **Secuencia por sentido:** `datos/investigacion/secuencias.json`, extremo → cruces en
     orden → extremo. Criterio: 78 de 78 entradas; saltos ≤ 3 km; APROXIMADO con nivel C;
     cada prueba nueva se corre con el defecto puesto y debe fallar (lecciones 15 y 17).
  4. **Revisión de Miguel y cierre:** página de revisión con el mapa de cada ruta-sentido;
     con su sí, R-03 hecha y R-04 (OSRM, sesión de día) desbloqueada.
  5. **Campo (D-66, pedido de Miguel, 23 nov, 11:57 pm: que la ejecución de D-66 sea
     parte de las fases):** los recorridos a bordo confirman las paradas oficiales por
     sentido y el punto de vuelta de cada lista (insumo de la fase 2). Primer recorrido:
     lunes 30 nov 2026 (D-66).
- **Pendientes de D-66 que entran al plan** (Miguel, 24 nov 2026, 1:20 am), con maqueta
  primero (D-54): (a) al iniciar, la primera pregunta es el **inicio del sentido elegido**
  (parada oficial más cercana al extremo de origen de ese sentido); (b) **botón discreto
  «Más cercana»** en la barra de arriba, simétrico, para saltar a la parada más cercana;
  (c) **modo prueba** con veredicto **CORRESPONDE / NO CORRESPONDE**, para la prueba de
  Miguel en carro de su casa a su trabajo [detalle sin definir: se precisa en la maqueta].
  Detalle de (a) y (b) en `docs/PLAN.md`, relevo del 24 nov, 12:28 am, punto 0c.
- **Orden propuesto (decide Miguel al arrancar el chat siguiente):** primero los
  pendientes de D-66 (tienen fecha: prueba de Miguel en carro y recorrido del lunes 30),
  después R-03 fases 1 a 4; la fase 5 corre en cada recorrido de campo.
- **Ramas:** los pendientes de D-66 siguen en `b3/d66-campo`. `b3/r03-cruces` local trae
  3 commits de D-66 duplicados (`1e32feb`, `3c69aaf`, `b8b954a`; viven reescritos en
  `b3/d66-campo` como `1785a8c`, `fbcc88a`, `a410392`): se recrea desde `main` antes de la
  fase 1 de R-03, con el sí de Miguel.
- **Impacta:** R-03 y R-07 (`docs/COLA-NOCTURNA.md`), D-66, `docs/PLAN.md` (B3).
- **Ajustada por D-69** (25 nov 2026): la fase 2 usa la lista oficial por sentido; hasta 78
  secuencias con datos.

## D-69 · 25 nov 2026 · Paradas oficiales por sentido (cambia D-25), trazos en la app y prueba como usuario · VIGENTE
- **Hallazgo (Claude, 25 nov 2026, entre las 12:08 y las 12:19 am, en la página que Miguel abrió):** la
  página de cada ruta (`qrobus.gob.mx/Rutas/<número>`), al tocar «Ver ruta», muestra en
  texto las paradas **por sentido** (IDA / REGRESO), en orden, con su **número oficial**
  (P-3537) y las rutas que pasan por cada una. Muestras: **001** ida 29 + regreso 21 = 50,
  igual a los 50 cruces de nuestra lista (R-01); **011** ida 35 + regreso 48 = 83 (la lista
  de R-01 trae 80: 3 diferencias por revisar); **005**, de las 21 que no se usan (D-33),
  ida 35 + regreso 41, todas calles de San Juan.
- **Decisión (Miguel, 25 nov 2026, 12:19 am: «de ahí en fuera todo lo demás que me dices
  estoy de acuerdo»):** **cambia D-25.** Además de la lista general, se usa la lista
  **visible** de cada ruta por sentido: número oficial, nombre, orden y sentido. Mismas
  reglas que R-01 (D-25, lección 8): **una sola lectura** de las 39 rutas, la copia
  completa fuera de git (`referencias/`), al repositorio solo el texto extraído con fuente,
  fecha y huella sha256; cita de la fuente y leyenda de iniciativa independiente (regla 4).
  **No se toman** el trazo del mapa ni coordenadas: los dibuja un mapa de Google (regla 6)
  y salen de la consulta interna de la página.
- **Google no es referencia, ni para comparar a ojo** (Miguel preguntó a las 12:19 am si se
  podía navegar el mapa de Google para comparar calles con OSM): sigue D-45, punto 5. El
  trazo sale de las paradas oficiales (texto) ubicadas en calles de OSM y enrutadas con
  OSRM (R-04); lo confirman los recorridos de campo (D-66), no Google.
- **Cambia el plan de R-03 (D-68):** la fase 2 («cortar ida y vuelta») se reemplaza por la
  lista oficial de cada sentido; el criterio sube de 36 a **hasta 78 secuencias** con datos
  (las 21 rutas de D-33 se revisan con su lista por sentido; si una trae calles de
  Querétaro, sigue «sin datos» con su motivo). Fases 1, 3 y 4 sin cambio.
- **Prioridad de Miguel (12:19 am):** que los **trazos se vean ya en la app** (visibilidad
  y credibilidad); después, paradas confirmadas en campo y tiempos estimados. Ruta más
  corta a eso: lectura oficial → secuencias (R-03) → enrutado (R-04, OSRM, sesión de día)
  → trazo punteado «ESTIMADO · Nivel C» en la app (R-06, maqueta primero).
- **Página de campo (pendientes de D-66, D-68):** (d) cada parada con su número oficial y
  un identificador simple (p. ej. `R11-I-07`: ruta, Ida/Vuelta, orden), preguntando por el
  **sentido correcto**; (e) **foto de la parada: IDEA**, Miguel decide en el recorrido del
  lunes 30 si vale la pena.
- **Aclaración del modo prueba (c):** lo diseñó el chat de D-66 (24 nov, ~1 am) para
  `web/public/campo.html` (no para el artefacto de claude.ai, que es la bitácora de
  respaldo sin GPS): un viaje marcado PRUEBA nunca dice MEDIDO EN CAMPO; al terminar da una
  calificación (cuántas paradas oficiales de la ruta quedaron a ≤ 150 m de la traza GPS)
  y el veredicto CORRESPONDE / NO CORRESPONDE. **No está construido** (revisado en
  `campo.html` el 25 nov, 12:20 am). Con las listas por sentido compara contra el sentido
  correcto. En carro: teléfono fijo, sin tocarlo manejando.
- **Prueba como usuario (Miguel, 12:19 am: «siempre debes hacer la prueba como si fueras un
  sanjuanense usando la app… entra, escribe, se abre el teclado en pantalla»):** toda
  entrega de pantalla se prueba desde cero, solo con toques y teclado, en WebKit con iPhone
  (Playwright, ya instalado; lección 5) y a 390 px. **Herramienta que falta:** el Simulador
  de iOS (Xcode, gratis) mostraría el teclado real de iPhone; hoy no está instalado y el
  disco tiene 13 GB libres (medido el 25 nov, 12:20 am), poco para Xcode y su simulador
  [tamaño exacto sin verificar]. Se instala solo con el sí de Miguel, tras liberar espacio.
- **Impacta:** D-25, D-68, R-01, R-03, R-04, R-06, `web/public/campo.html`, lección 5.

## D-70 · 25 nov 2026 · Las rutas de San Juan de qrobus.gob.mx son la referencia: vuelven 018, 024C y 031 (42 rutas) · VIGENTE
- **Hallazgo (Claude, 25 nov 2026, 12:57 am, en la página que Miguel abrió):** la lista de
  qrobus.gob.mx/Rutas tiene hoy 216 renglones (215 el 19 nov; el nuevo es CH3 «Alameda –
  Universidad Marista», de Querétaro). Las rutas de San Juan son las mismas **42** del 19 nov.
  Nuestras 39 eran esas 42 menos 018 (D-40), 024C (D-39) y 031 (D-36). Ninguna ruta de otra
  zona entra a San Juan: las coincidencias de nombres (calle Ezequiel Montes, «Hacienda
  Tequisquiapan», carretera a San Juan en Conín) son de Querétaro; la T14 llega a Pedro
  Escobedo y La Lira. Límite: qrobus solo lista el sistema estatal.
- **Decisión (Miguel, 25 nov 2026, 1:01 am: «vamos a tomar exactamente las rutas de qrobus.
  Eso va a ser nuestro nuevo benchmark. Si yo te dije que las omití fue un error mío»):** las
  rutas de San Juan que lista qrobus.gob.mx/Rutas son la referencia del inventario. Vuelven
  **018 «Nuevo San Isidro – Centro»**, **024C «Las Torres – Central de Autobuses»** y **031
  «Pedregoso – PITSA»**: **42 rutas (40 urbanas + 2 intermunicipales)**. Cambia D-36, D-39 y
  D-40 (las bajas) y la regla 9 de CLAUDE.md. La 044 y la 042 siguen (D-40). Rama aparte
  `b1/rutas-qrobus` desde `main` (Miguel, 1:03 am).
- **Criterio medible (escrito antes de construir, 25 nov 2026, 1:05 am):**
  1. Los números de `routes.txt` son exactamente los 42 de San Juan de
     `datos/cache/qrobus/rutas-sjr.json` (mismo conjunto, sin faltantes ni sobrantes), en el
     orden de HANDOFF §4; 40 urbanas y 2 intermunicipales. Las pruebas comparan contra esa
     lista, no contra un número fijo (lección 11).
  2. No queda lista de bajas: si una ruta de la referencia falta en un dato derivado, la
     prueba falla y la nombra.
  3. Cada dato derivado (fichas, matriz, calles oficiales, extremos, extremos finales,
     cruces y datos de la app) trae las 42 rutas en el orden de `routes.txt`.
  4. **Nada de las otras 39 cambia:** la comparación de cada dato derivado contra `main`,
     quitando las 3 rutas que vuelven, da 0 diferencias.
  5. Los extremos nuevos (Nuevo San Isidro, Las Torres y PITSA) salen por la regla de R-02
     con la caché de Nominatim ya guardada (sin consultas nuevas); si no hay punto, quedan
     **FALTANTE** (D-41), nunca con un punto supuesto. Los «rechazado» que Miguel dio a esos
     tres lugares el 19 nov (minutos antes de cada baja) se borran, como se hizo con la 044 y
     la 042 en D-40.
  6. La app muestra 42 tarjetas en el orden de `routes.txt`; las 3 nuevas abren su detalle
     igual que cualquier ruta sin datos. Prueba como usuario en WebKit con iPhone (D-69):
     desde cero, solo toques; capturas a 390 y 1280 px.
  7. Lección 15: cada prueba nueva se corre con el defecto puesto (una ruta de la referencia
     quitada de `routes.txt`; una baja puesta de vuelta) y debe fallar.
- **Impacta:** D-36, D-39, D-40, regla 9 de CLAUDE.md, `scripts/lib/handoff.mjs`,
  `routes.txt`, fichas, R-01, R-02, R-03 (pueden sumarse listas usables), D-41 (faltantes).
- **Resultado (Claude, 25 nov 2026, 1:15 am; rama `b1/rutas-qrobus`):**
  1. Criterio 1 y 2: `routes.txt` y el inventario traen exactamente las 42 de la referencia
     (`scripts/lib/referencia.mjs`, prueba `scripts/pruebas/referencia.test.mjs`, que
     reemplaza a `bajas.test.mjs`). Las 8 pruebas con «39» fijo ahora cuentan contra la
     referencia (lección 11).
  2. Criterio 3 y 4: los datos se regeneraron sin consultas nuevas (cachés de qrobus,
     Nominatim y Overpass). Comparados contra `main` sin las 3 rutas: **0 diferencias** en
     fichas, matriz, calles oficiales, extremos, propuestas, extremos finales, cruces y datos
     de la app; solo cambian los totales.
  3. Criterio 5: Nuevo San Isidro, Las Torres y PITSA quedan **FALTANTE (D-41)**; sus
     «rechazado» del 19 nov (7:27, 7:41 y 8:28 pm, minutos antes de cada baja) se borraron.
  4. **Para R-03:** la 018 (29 cruces) y la 024C (71) traen lista usable; la 031 mezcla calles
     de Querétaro y queda «sin datos» (D-33). Cruces: 20 listas usables, 1,036 cruces (765
     UBICADO, 30 APROXIMADO, 213 REFERENCIA). El tope de R-03 sube de 78 a **84
     ruta-sentidos** (42 × 2; cambia la cifra de D-68 y D-69).
  5. Criterio 6: la app muestra 42 tarjetas. Prueba como usuario en WebKit con iPhone 13
     (`docs/evidencia/d70/probar-iphone.mjs`): 18 de 19 pasos; las 3 rutas se encuentran,
     abren su detalle con su extremo FALTANTE y cambian a «Vuelta» con un toque. El paso que
     falla es un aviso de WebKit («ResizeObserver loop…») que **ya ocurría sin este cambio**:
     sale igual con Loma Alta, Visthá y Hospital General, y el código de la app no cambió.
     Queda como hallazgo aparte. Capturas a 390 y 1280 px en `docs/evidencia/d70/`.
  6. Criterio 7 (lección 15): con un defecto puesto a la vez, la prueba de referencia falló
     en los 4 casos (031 quitada de `routes.txt`: 2 fallas; lista de bajas de vuelta: 2;
     «rechazado» de PITSA de vuelta: 1; punto sin fuente en Las Torres: 1); la prueba de
     iPhone, con la 031 quitada de la app compilada, falló en 2 pasos. Todo restaurado:
     178 de 178. `npm run verificar`: **TODO PASÓ** (91 de 91 en navegador, sin secretos).
  7. **Diferencia que no salió del pedido (lección 14):** el color de las tarjetas va por
     posición (D-53), así que al entrar la 018 y la 024C **20 de las 39 tarjetas cambian de
     color** (de la 019 en adelante). La regla aprobada no se tocó; decide Miguel si se queda
     así.
- **Colores (Miguel, 25 nov 2026, 2:24 pm: «Sí, que se recorran»):** se queda la regla de
  D-53 (color por posición): las tarjetas de la 019 en adelante cambian de color con las 42.

## D-71 · 25 nov 2026 · R-03 paso 1: lectura única de las paradas oficiales por sentido (cambia D-25 en un punto) · VIGENTE
- **Hallazgo (Claude, 25 nov 2026, 3:51 pm):** la lista por sentido que D-69 vio al tocar «Ver
  ruta» **no viene en la página**: `qrobus.gob.mx/Rutas/001` entrega la misma página general
  (copia fuera de git en `referencias/fuentes-2026-11-25/qrobus-rutas-001-prueba/`, sha256
  `cfd0494c…9121`). La lista la pide la página a la consulta interna `/Rutas/paradasTimeline`
  (parámetros `ruta` y `direccion`: 0 = IDA, 1 = REGRESO), la misma que D-25 dejó fuera.
- **Decisión (Miguel, 25 nov 2026, 3:51 pm: «Sí, solo el texto»):** **cambia D-25 solo en
  este punto:** se usa `/Rutas/paradasTimeline` una sola vez, y de su respuesta solo el
  **texto**: número oficial (P-), nombre y orden de cada parada, por sentido. **No se toman**
  coordenadas, trazo (`/Rutas/rutaMostrar` sigue fuera) ni Google como referencia (D-69).
  Riesgo aceptado: si qrobus lo reclama, la lista se retira del repositorio público.
- **Criterio medible (escrito antes de construir, 25 nov 2026, 3:52 pm):**
  1. **Una sola lectura:** 1 descarga de la página (para abrir la sesión) y 84 consultas
     (42 rutas de `datos/cache/qrobus/rutas-sjr.json` × 2 sentidos), con pausa de 2 s o más
     entre consultas. Solo se repite una consulta que falle por red (máximo 1 vez, anotada).
  2. **Copia completa fuera de git** en `referencias/fuentes-2026-11-25/qrobus-paradas/`
     (página y las 84 respuestas tal cual). Se revisa en busca de llaves antes de extraer
     (lección 8); la cookie de sesión vive solo en la carpeta temporal y se borra al terminar.
  3. **Al repositorio solo lo extraído:** `datos/cache/qrobus/paradas-sentido.json` (por
     ruta y sentido: orden, número P- y nombre) y `paradas-sentido.meta.json` (fuente, fecha
     y hora de la consulta, método y huella sha256 de cada respuesta). Ningún campo de
     coordenadas ni trazo (`lat`, `lon`, `latitud`, `longitud`, `poly`): la prueba falla si
     aparece uno, o si aparece un número con forma de coordenada de la zona.
  4. **84 de 84 ruta-sentidos**, en el orden de `routes.txt`, cada uno con estado: **con
     datos** o **sin datos** con su motivo (respuesta vacía, error de la consulta, o calles
     de Querétaro). Ninguna ruta falta ni sobra (lección 11: se compara contra la referencia).
  5. **Calles de Querétaro:** un ruta-sentido queda «sin datos» si alguna parada trae una
     marca de `MARCAS_QUERETARO` (`scripts/calles-oficiales.mjs`, la misma regla de D-33); el
     motivo nombra la parada y la marca. Las de nombre dudoso van a Miguel, no se adivinan.
  6. **Regla 10:** cada sentido sale de su propia respuesta. La prueba falla si la vuelta es
     copia de la ida (misma lista y mismo orden) sin que sus dos respuestas lo digan así.
  7. **Cruce con `cruces.json`:** por ruta con lista usable (20), cuántas paradas oficiales
     coinciden con un cruce de la lista general y cuántas no; resultado en
     `datos/investigacion/paradas-cruce.json`. Es un conteo para R-03; no cambia ningún
     UBICADO ni ningún dato de `cruces.json`.
  8. **Lecciones 15 y 17:** cada prueba nueva se corre con el defecto puesto y debe fallar
     (coordenada metida, vuelta copiada de la ida, una ruta quitada, una marca de Querétaro
     ignorada); en cada corrida, primero la generación sale con código 0.
- **Impacta:** D-25, D-69, R-03 (`docs/COLA-NOCTURNA.md`), `datos/cache/qrobus/`.
- **Resultado (Claude, 25 nov 2026, 4:02 pm; commit `a8ca21c`, rama `b3/r03-paradas-oficiales`):**
  1. Criterio 1: lectura única entre las 3:53 y las 3:57 pm: 1 página y 84 consultas, **84 de 84
     con respuesta al primer intento** (ningún reintento). Antes, 1 descarga de prueba de
     `/Rutas/001` (la del hallazgo). Lector: `scripts/leer-paradas-qrobus.mjs`, que se niega a
     correr si la lectura ya existe. La cookie y la llave vivieron solo en memoria.
  2. Criterio 2 (lección 8): copia completa en `referencias/fuentes-2026-11-25/qrobus-paradas/`.
     Cada respuesta trae solo `sNombre` («P-3537: LABRADORITA-GALEANA») y `rutasParada`: **sin
     coordenadas**. Búsqueda de llaves: 5 coincidencias, todas el nombre de la parada
     «Secretaría de Finanzas»; ninguna llave.
  3. Criterio 3 y 4: **84 de 84 ruta-sentidos con datos, 2,203 paradas, 544 números P-
     distintos** (`datos/cache/qrobus/paradas-sentido.json` y su `.meta.json` con 84 huellas).
     Cuadran con lo que D-69 vio a mano: 001 = 29 + 21, 011 = 35 + 48, 005 = 35 + 41. Las 72
     paradas sin número P- son todas de las dos intermunicipales (062: 12 + 15; 023: 23 + 22):
     así vienen de la fuente, se anotan `sin_numero_oficial`.
  4. Criterio 5: **ninguna lista por sentido trae marcas de Querétaro**, tampoco las 21 de D-33
     (031 incluida). La mezcla de D-33 era de la lista general de la página, no de «Ver ruta».
     Prueba extra (sin guardar, en la copia local): las rutas que pasan por cada parada son
     todas de las 42 de San Juan, salvo «L166» en una parada de la 023 regreso y «62» (la 062
     escrita sin cero). Nada queda «sin datos».
  5. Criterio 6 (regla 10): ninguna vuelta es igual a su ida.
  6. Criterio 7: `datos/investigacion/paradas-cruce.json`. En las 20 rutas con lista general,
     **940 de 1,021 paradas oficiales (92 %) coinciden** con un renglón de la lista general;
     `cruces.json` no cambió. Hallazgo para R-03: las 22 rutas restantes ya tienen lista por
     sentido, así que R-03 puede tener hasta **84 secuencias** con texto oficial (antes 40).
  7. Criterio 8 (lecciones 15 y 17): con un defecto puesto a la vez y la generación en código 0,
     las pruebas fallaron en los 5 casos: coordenada metida (2), vuelta copiada de la ida (2),
     031 quitada (2), marca de Querétaro ignorada (1), vuelta copiada sin su huella (3). Todo
     restaurado: 9 de 9. Copia limpia sin archivos ignorados y en UTC (lección 5): 185 pasan,
     2 se saltan (la revisión local de la copia completa), 0 fallan. `npm run verificar`:
     **TODO PASÓ** (187 de 187, 91 de 91 en navegador, sin secretos), después de regenerar
     `web/public/datos/` (fuera de git; traía 39 rutas de la rama anterior).

## D-72 · 25 nov 2026 · «Calcula tu ruta» confusa y teclado en horizontal: lo que Miguel espera · PROPUESTA (Miguel, 25 nov 2026, 3:46 a 3:55 pm)
- **Origen:** Miguel usó v0.4 como usuario y se lo dijo al chat anterior de SJDR Bus (D-70),
  que lo pasó a este chat para registrarlo (3:46 pm; partes A a C pedidas a las 3:52 pm, parte
  D a las 3:55 pm). Registro de documentos, **sin construir**.
- **Lo que vio:** en «Calcula tu ruta» escribe «Centro»; aparece «Centro · inicio o fin de ruta
  aproximado», luego «parada más cercana a tu destino, 280 m», luego «rutas que empiezan o
  terminan cerca» (R1). Al tocar R1 solo muestra la ruta. Le pareció confuso y repetido, y no
  le dice cómo llegar.
- **Lo que espera:**
  - **A) Resultado:** UNA sola parada recomendada; al tocarla, las rutas que pasan ahí; al tocar
    una ruta (R1), su información y, en el mapa, la ruta. Sin repetir «Centro» como lugar y como
    parada. Defecto de lo publicado (D-56 fase 2). Maqueta primero (D-54), **justo después del
    paso 1 de R-03**.
  - **B) Indicaciones:** «estás aquí; camina a esta parada (X m); ahí puedes tomar la 1, 2, 3,
    4». Necesita qué rutas pasan por cada parada (D-71 + R-03). Va como **B6 fase 3, después de
    R-03**.
  - **C) Siguiente camión:** al elegir una ruta, «el siguiente camión pasa en ~10 min»,
    estimado con los camiones del día y la duración del recorrido. **Bloque B4**, siempre
    ESTIMADO (regla 2).
  - **D) Teléfono acostado:** al escribir en «¿A dónde quieres ir?» el teclado tapa lo que se
    escribe. Misma solución que avisos-sjr: en horizontal no se abre el teclado; un aviso pide
    girar el teléfono a vertical, con una animación muy sencilla (lección 5 de Miguel: sin salto
    al final y sin resorte). Maqueta primero, **junto con A**. Fuente para aprender (solo leer,
    sin copiar datos, estándar 4; Miguel lo autorizó): en avisos-sjr, `Girar.tsx` y su CSS,
    `PasoUbicacion.tsx`, la prueba «B8b-17» de `tests/e2e/reportar.spec.ts` y sus lecciones 3
    (al cambiar lo que permite una pantalla, auditar todos sus textos y avisos) y B8b-15.
    avisos-sjr es React; aquí es TypeScript sin marco (`web/src/main.ts`): se adapta la idea,
    no el código.
    **Detalle (capturas de Miguel, 4:10 pm, de avisos-sjr.vercel.app en su iPhone acostado; es
    la referencia aprobada):** (1) en horizontal el campo no abre el teclado: en lugar de su
    texto de ayuda dice «Gira para escribir», con un ícono de teléfono girando a la izquierda;
    (2) al tocar el campo sale una tarjeta blanca al centro, encima de todo: un teléfono con una
    flecha curva que lo endereza (la animación) y el texto «Gira el teléfono para escribir»;
    (3) la tarjeta se va sola, al tocarla o al girar el teléfono. **Duración, por decidir:**
    Miguel la vio de unos **7 s**; el código de avisos-sjr (`Girar.tsx`) dice **3 s** (espera de
    3000 ms; animación «enderezar» de 700 ms con 250 ms de espera). Se le pregunta a Miguel al
    presentar la maqueta; Claude no elige.
- **Corrección de Miguel (D-69, lección 5):** «antes de proponer, siempre actúa como un
  usuario». Antes de la maqueta de A, se usa «Calcula tu ruta» desde cero en WebKit con iPhone
  (como `docs/evidencia/d70/probar-iphone.mjs`) y se reporta lo que se ve. El chat de D-70 solo
  probó las 3 rutas nuevas.
- **Impacta:** D-56 fase 2, D-65, B6 (fase 3), B4, `web/src/main.ts`.
- **Estado:** PROPUESTA. A y D se diseñan (maqueta) después del paso 1 de R-03, con el sí de
  Miguel.

## D-73 · 25 nov 2026 · Carril único de ramas; la página de campo entra al PR 8 y se publica sin enlace · VIGENTE
- **Pedido (Miguel, 25 nov 2026, 4:53 pm):** repensar el manejo de ramas «desde el punto de
  vista de un desarrollador experto… siento que cada vez vamos creando más derivaciones, más
  ramas».
- **Medido (Claude, 4:53 pm):** 19 ramas locales, 6 ya integradas a `main`; `b3/d66-campo` con
  15 commits fuera de `main` desde hace 2 días; el choque simulado (sin tocar nada) daba solo 2
  archivos, los dos de documentos (`DECISIONES.md` y `PLAN.md`).
- **Decisión (Miguel, 5:14 pm: «Sí, apruebo como carril único»):**
  1. **Carril único:** una sola rama de trabajo viva a la vez, de un día como máximo, integrada
     a `main` en cuanto pasa la puerta de calidad. Nombre Bloque · Tarea (D-47). El turno
     nocturno sigue con su rama por noche (D-44) y se integra a la mañana siguiente.
  2. **Sin ramas nuevas para juntar trabajo:** lo de `b3/d66-campo` se trae con `git
     cherry-pick` a la rama del PR 8 (`b3/r03-paradas-oficiales`), no a otra rama.
  3. **La página de campo se publica sin enlace** al integrar el PR 8:
     `sjdrbus-sjr.vercel.app/campo.html` (cierra el punto que D-66 dejó «se decide antes de
     integrar»). La app no la enlaza.
  4. **Limpieza:** se borran las ramas locales ya integradas (`git branch -d`, que se niega si
     falta algo por integrar). Las de GitHub, con un sí aparte de Miguel.
  5. **Para todos los proyectos:** lección 19 de `CLAUDE.md`; se avisa a Second Brain para su
     cosecha y su propuesta a `standards.md` (no se sube sin el sí de Miguel).
- **Impacta:** D-44, D-47, D-66, lección 12, lección 18, estándar 13.

## D-74 · 25 nov 2026 · Pendientes de campo (a–d) con la lista oficial por sentido: criterio medible · VIGENTE (maqueta aprobada por Miguel el 25 nov, 5:51 pm)
- **Tarea:** B3 · D-66 · pendientes (a) a (d) de D-68 y D-69 para `web/public/campo.html`, por el
  recorrido del lunes 30 nov 2026. (e) foto de la parada sigue IDEA. Rama del día
  `b3/d66-pendientes-campo` (D-73). Maqueta primero (D-54): `docs/maquetas/d66-pendientes/`.
- **Hallazgo antes de construir (Claude, 25 nov 2026, 5:33 pm; estándar 12):** la lista por
  sentido (`datos/cache/qrobus/paradas-sentido.json`, D-71) es **solo texto, sin puntos**. La
  página de campo necesita puntos para la distancia, «Más cercana» y el modo prueba. Única
  fuente de puntos sin consultas nuevas: el mismo texto oficial en la lista general de esa
  ruta (`datos/investigacion/cruces.json`, R-01 y R-03), cuando coincide letra por letra
  (misma normalización que `scripts/paradas-sentido.mjs`). Medido: **768 de 2,203 paradas
  (35 %) tienen punto así; 40 de 84 ruta-sentidos tienen al menos uno y 44 ninguno** (las 22
  rutas sin lista general usable). Ningún punto se inventa ni se mueve.
- **Criterio medible (escrito antes de la maqueta; se construye con el sí de Miguel):**
  1. **Lista por sentido (d):** la página trae las 42 rutas en el orden de `routes.txt` y, por
     ruta, sus dos sentidos tal como vienen de `paradas-sentido.json`: mismo número de paradas,
     mismo orden, mismo número P- y mismo nombre. Regla 10: la prueba falla si un sentido trae
     una parada que su fuente no trae.
  2. **Identificador simple (d):** cada parada muestra su número P- (o «sin número» en las 2
     intermunicipales, como viene de la fuente) y un identificador `<insignia>-<I|V>-<orden de
     2 cifras>` (p. ej. `R11-I-07`; I = IDA, V = REGRESO). Único dentro de cada ruta.
  3. **Sentido sin adivinar:** los botones de sentido se nombran con la primera y la última
     parada oficial de cada lista (no con el nombre de la ruta, que no dice cuál es la IDA).
  4. **Inicio del sentido (a):** al iniciar, la primera pregunta es la parada de orden 1 del
     sentido elegido, con o sin GPS; el GPS ya no cambia la primera pregunta.
  5. **«Más cercana» (b):** botón discreto en la barra de arriba (misma línea que la ruta, la
     hora y las franjas), que salta a la parada sin responder con punto más cercana al GPS. En
     un sentido sin puntos o sin GPS se ve apagado y dice por qué; nunca salta a una parada
     sin punto.
  6. **Modo prueba (c):** se elige antes de iniciar. Durante el viaje no pide toques (en carro
     no se toca el teléfono manejando). Al terminar da el veredicto **CORRESPONDE / NO
     CORRESPONDE** con su cuenta: de las paradas con punto del tramo recorrido (de la primera a
     la última parada oficial que quedó cerca de la traza), cuántas quedaron a ≤ 150 m de la
     traza GPS. Umbral propuesto: CORRESPONDE con 80 % o más y al menos 5 paradas en el tramo
     (**ESTIMADO, criterio de trabajo; decide Miguel**). Si el sentido no tiene puntos o el
     tramo tiene menos de 5, dice **SIN CALIFICACIÓN** y por qué (no se fuerza un veredicto). Un
     viaje de prueba nunca dice MEDIDO EN CAMPO; se exporta con la etiqueta PRUEBA.
  7. **Nada se pierde:** los viajes ya guardados en el teléfono (versión 1) se siguen abriendo
     y exportando.
  8. **Prueba como usuario (D-69, lección 5):** WebKit con iPhone 13, desde cero, solo con
     toques: elegir ruta y sentido, iniciar, responder, «Más cercana», terminar; y un viaje de
     prueba simulado hasta su veredicto. Capturas a 390 y 1280 px.
  9. **Lecciones 15 y 17:** cada prueba nueva se corre con el defecto puesto (vuelta copiada de
     la ida, primera pregunta por GPS, «Más cercana» hacia una parada sin punto, veredicto sin
     tramo mínimo) y debe fallar; en cada corrida la compilación sale con código 0.
- **Preguntas para Miguel (al ver la maqueta):** el umbral del veredicto (80 % y 5 paradas) y
  si acepta el tercer estado SIN CALIFICACIÓN para los 44 ruta-sentidos sin puntos.
- **Impacta:** D-66, D-68, D-69, D-71, `web/public/campo.html`, `scripts/datos-app.mjs`.
- **Maqueta (Claude, 25 nov 2026, 5:49 pm):** `docs/maquetas/d66-pendientes/` (copia de
  `campo.html` con solo los cambios a–d; datos con `datos.mjs`). Prueba de usuario en WebKit con
  iPhone 13, desde cero y solo con toques (`probar.mjs`): **17 de 17**. Capturas a 390 y 1280 px
  (7 pantallas) y una extra a 320 px (`medir-320.mjs`). Defectos vistos en las capturas y
  corregidos antes de enseñarla: un comentario del código se veía en pantalla; los botones de
  sentido salieron centrados (antes iban a la izquierda, lección 14); nombres con minúscula al
  inicio; a 320 px «Más cercana» tapaba la hora (la medición daba falla antes del arreglo y pasa
  después). Ojo: el veredicto de la captura sale 14 de 14 porque la simulación pasa justo por
  cada parada; en la calle habrá diferencias.
- **Aprobación (Miguel, 25 nov 2026, 5:51 pm: «Sí, constrúyela»):** maqueta aprobada con el
  umbral propuesto (80 % y 5 paradas, ESTIMADO) y el estado SIN CALIFICACIÓN.
- **Construido (Claude, 25 nov 2026, 5:59 pm; rama `b3/d66-pendientes-campo`):**
  1. `scripts/datos-app.mjs` arma `datos/campo.json` por sentido: 84 de 84 ruta-sentidos con
     lista, 768 paradas con punto. `web/public/campo.html` = la maqueta aprobada, con la misma
     llave de guardado que antes (los viajes del teléfono no se pierden) y los viajes de antes de
     D-74 (sin sentido) solo para leer y exportar (criterio 7).
  2. Pruebas: `scripts/pruebas/campo-sentido.test.mjs` (3, sin archivos generados) y
     `pruebas-navegador/d66.spec.mjs` reescrita para D-74 (16). La v3 «empieza en la más
     cercana» y la lista mezclada ya no existen; sus pruebas se cambiaron por las de (a)–(d).
  3. Criterio 9 (lecciones 15 y 17, `docs/evidencia/d74/validar-defectos.mjs`): con cada defecto
     puesto y la compilación en código 0, fallan las pruebas en los 5 casos (vuelta copiada de la
     ida, primera pregunta por GPS, «Más cercana» hacia una parada sin punto, veredicto sin tramo
     mínimo, barra encimada a 320 px). Todo restaurado.
  4. Criterio 8: prueba de usuario en WebKit con iPhone 13 sobre lo compilado
     (`docs/evidencia/d74/probar-iphone.mjs`): **17 de 17**; las 14 capturas a 390 y 1280 px miden
     igual que las de la maqueta.
  5. Los guiones viejos de `docs/evidencia/d66/` leen el formato anterior de `campo.json`: quedan
     como evidencia de la v3 y ya no corren.
- **Estado:** VIGENTE, construido. Falta la puerta de calidad, subir (con el sí de Miguel) y la
  prueba de Miguel en su iPhone antes del lunes 30.

## D-75 · 25 nov 2026 · Aviso de GPS vivo en la página de campo (prueba en carro): criterio medible · VIGENTE (maqueta aprobada por Miguel el 25 nov, 8:23 pm)
- **Tarea:** B3 · D-66 · ajuste de `web/public/campo.html` antes de la prueba en carro de Miguel
  del 26 nov 2026. Rama del día `b3/r03-secuencias` (D-73). Maqueta primero (D-54):
  `docs/maquetas/d75-gps/`.
- **Hallazgo (Claude, 25 nov 2026, 8:03 pm; WebKit con iPhone 13 contra el sitio publicado):**
  con una prueba abierta y 75 s sin ubicaciones nuevas, la barra seguía en verde con la hora
  (20:04): el punto verde dice «hubo señal alguna vez», no «hay señal ahora». Además el resumen
  de la prueba en carro no muestra los huecos del GPS (el del recorrido sí). Miguel no podría
  saber si el GPS siguió todo el camino.
- **Criterio medible (escrito antes de la maqueta; se construye con el sí de Miguel):**
  1. **Barra:** verde con la hora solo si la última ubicación llegó hace 60 s o menos (el mismo
     umbral de hueco que ya usa el recorrido, ESTIMADO); si pasan más de 60 s sin ubicación,
     naranja «GPS perdido». Vale en recorrido y en prueba. Se revisa cada 5 s.
  2. **Pantalla de prueba:** debajo del número grande, «N puntos de GPS · último hace X s»; el
     conteo sube mientras se maneja; naranja si pasan más de 60 s.
  3. **Resumen de prueba:** el mismo bloque «GPS: sin huecos / N huecos» con su barra de tiempo
     que ya tiene el resumen del recorrido (mismo dibujo y mismo cálculo; lección 3).
  4. **Nada más cambia** (lección 14): veredicto, umbrales, listas, exportación y textos quedan
     igual.
  5. **Prueba como usuario (lección 5):** WebKit con iPhone 13, solo toques: iniciar una prueba,
     ver el conteo subir, quedarse sin GPS más de 60 s (reloj simulado) y ver «GPS perdido»,
     terminar y ver los huecos en el resumen. Capturas a 390 y 1280 px y medida a 320 px (la
     barra no se encima).
  6. **Lecciones 15 y 17:** cada prueba nueva se corre con el defecto puesto (barra que no mira
     la edad de la última ubicación; resumen de prueba sin huecos) y debe fallar; compilación en
     código 0 en cada corrida.
- **Límite que se dice tal cual:** el GPS de una página web solo registra con la página al
  frente y la pantalla encendida; este aviso no lo cambia, solo lo hace visible. Si el iPhone
  deja de mandar ubicaciones con el carro detenido (semáforo) más de 60 s, saldrá como hueco:
  [sin verificar] en el iPhone de Miguel; lo dirá la prueba del 26 nov.
- **Impacta:** D-66, D-74, `web/public/campo.html`, `pruebas-navegador/d66.spec.mjs`.
- **Maqueta (Claude, 25 nov 2026, 8:22 pm):** `docs/maquetas/d75-gps/` (copia de `campo.html`
  con solo los cambios 1 a 3). Prueba de usuario en WebKit con iPhone 13, solo toques y reloj
  real (`probar.mjs`): **22 de 22** a 390, 1280 y 320 px. Capturas: prueba con GPS vivo, «GPS
  perdido» tras 65 s sin ubicación, resumen de prueba con el hueco en medio; extra a 320 px.
  Hallazgos al hacerla, ya resueltos en la maqueta:
  1. A 320 px «PERDIDO» se salía de su casilla. Ya pasaba antes con «Buscando GPS» (18 px) y
     «Sin permiso de GPS» (10 px), y el punto de color se aplastaba a 0 px: las reglas de la
     barra para pantallas chicas estaban antes de la regla general y no aplicaban. Arreglo: se
     movieron después (mismo selector, inventario: `.barra .gps` sale de la línea de `.cerca` y
     queda en su propio bloque), letra de 11 px a ≤ 380 px, el punto no se aplasta y a ≤ 380 px
     se oculta solo cuando el aviso es naranja (el texto ya es naranja). Medido a 320, 360 y
     390 px: 0 px fuera en los tres avisos.
  2. En el simulador (WebKit de Playwright) la hora de cada punto de GPS llega en el año 58872;
     el «1 hueco» de la primera corrida salió por eso y no por medir (todos los puntos quedaban
     fuera del viaje). Arreglo: si la hora del punto difiere más de un día del reloj del
     teléfono, se usa la hora en que llegó. En el iPhone real la hora del punto debería ser
     buena [sin verificar]; este cambio la deja igual si lo es. La prueba ahora exige el hueco
     EN MEDIO, con señal antes y después (18 % · 64 % · 18 %).
- **Aprobación (Miguel, 25 nov 2026, 8:23 pm: «Sí, construye… es tu último cambio»):** maqueta
  aprobada. Miguel cierra aquí los cambios a la página de campo: lo siguiente son los pasos
  originales (R-03 fase 1).
- **Construido (Claude, 25 nov 2026, 8:30 pm; rama `b3/r03-secuencias`):** `web/public/campo.html`
  es idéntico a la maqueta probada (y la compilación `web/dist/campo.html` también). Pruebas
  nuevas c15 a c18 en `pruebas-navegador/d66.spec.mjs`. Lecciones 15 y 17
  (`docs/evidencia/d75/validar-defectos.mjs`): con cada defecto puesto y compilación en código
  0, fallan sus pruebas en los 4 casos (barra sin edad, resumen sin huecos, hora del punto sin
  revisar, reglas de 320 px sin aplicar). La primera versión de c17 pasaba con el defecto
  puesto, porque las pruebas corren en Chromium, que manda bien la hora; ahora pone a propósito
  la hora mala y sí lo ve. Puerta `npm run verificar`: código 0 (190 pruebas de node, 111 de
  navegador y gitleaks sin secretos).
- **Estado:** VIGENTE, construido. Falta subirlo (con el sí de Miguel), su merge y la prueba de
  Miguel en carro.

## D-76 · 25 nov 2026 · R-03 fase 1 (hallazgo b): REFERENCIA contra los 294 lugares de OSM · VIGENTE (aprobada por Miguel con los ajustes A y B, 26 nov 2026, 1:31 pm)
- **Tarea:** B3 · R-03 fase 1 (D-68). Rama del día `b3/r03-fase1` (D-73). Sin pantalla nueva
  (D-54 no aplica): cambia un dato de investigación, no la app.
- **Lo medido antes de escribir el criterio (Claude, 25 nov 2026, 11:49 pm; estándar 12):**
  1. **Los números de D-68 ya no son los de hoy.** `datos/investigacion/cruces.json` trae 1,036
     cruces de 20 rutas (D-68 decía 936 de 18; D-70 sumó listas) y **213 REFERENCIA, no 191**.
  2. De las 213, **162 son «un negocio o lugar que OSM no tiene»**: ese es el universo del
     hallazgo b. Las otras 51 no son negocios (45 calles sueltas, 6 laterales) y no se tocan.
  3. Ya existen **3 UBICADO POR LUGAR** (IMSS UMF 7, rutas 001, 002 y 004), hechos con el
     catálogo viejo de 80 lugares (`lugares.json`, 19 nov) y un tope de **300 m** a la calle.
  4. **Medición preliminar (solo nombres, sin distancia a la calle; ESTIMADO):** 52 de las 162
     tienen nombre parecido a uno de los 294 lugares (33 de ellos fuera del catálogo viejo).
     Hay aciertos claros (Parque Las Garzas a 142 m de su vecino en la lista, Office Depot,
     Primaria Jaime Torres Bodet, Hospital General) y falsos claros («SAN JUAN DEL RÍO» →
     C.E.R.E.S.O., a 6.8 km de la ruta; «PLAZA PUNTA ORIENTE» → Plaza Punta Victoria). Por eso
     la distancia a la calle es el filtro principal.
  5. `scripts/datos-app.mjs` copia los puntos de `cruces.json` a `web/public/datos/campo.json`:
     un punto nuevo cambiaría lo que muestra la página de campo, la que Miguel prueba el 26 nov.
- **Criterio medible (escrito antes de construir; se construye con el sí de Miguel):**
  1. **162 de 162** REFERENCIA de negocio salen con uno de tres estados y su motivo:
     **UBICADO POR LUGAR** (punto nuevo), **DUDOSO** (va a Miguel) o siguen **REFERENCIA**
     (ningún lugar parecido). Ninguna sin estado; la prueba compara contra la lista de hoy.
  2. **Cero consultas nuevas:** solo los 294 lugares de `datos/cache/overpass/lugares-amplio.json`
     (consulta del 22 nov, D-56) y las calles ya guardadas. Ningún archivo de `datos/cache/`
     cambia (huella sha256 igual antes y después).
  3. **Punto nuevo (UBICADO POR LUGAR)** solo si se cumplen las tres: (a) nombre: dos o más
     palabras en común y al menos 60 % de las palabras de la referencia (la regla que ya usa
     `scripts/cruces.mjs`); (b) **un solo** lugar que cumple; (c) el lugar queda a **≤ 150 m de
     la calle OSM del cruce** (ESTIMADO, D-68). Cada punto guarda el nombre y el id del lugar en
     OSM, su tipo, su distancia a la calle en metros y la marca ESTIMADO (no medido en campo).
  4. **DUDOSO** (no se adivina): nombre parecido pero a más de 150 m, dos o más lugares que
     cumplen, o una sola palabra en común (marcas como «WALMART»). Van a
     `datos/investigacion/lugares-dudosos.json` en **orden de Pareto** (los que más veces
     aparecen en las listas, primero; como D-43), con los candidatos y sus distancias. Miguel
     decide cada uno; sin su respuesta siguen REFERENCIA.
  5. **Nada más cambia** (lección 14): ningún UBICADO, APROXIMADO ni POR VERIFICAR se mueve; los
     3 UBICADO POR LUGAR de hoy se quedan como están (su tope de 300 m no se revisa aquí); las 51
     REFERENCIA que no son negocio no se tocan. La prueba compara cada cruce contra la versión
     de `main`: el único cambio permitido es REFERENCIA de negocio → UBICADO POR LUGAR.
  6. **La página de campo no cambia en esta fase:** `web/public/datos/campo.json` sale idéntico
     (huella igual). Los puntos nuevos entran a campo hasta la fase 4 (revisión de Miguel).
  7. **Lecciones 15 y 17:** cada prueba nueva se corre con el defecto puesto y debe fallar, con
     la generación en código 0 antes de cada corrida: (a) un lugar a 400 m aceptado; (b) un
     UBICADO movido; (c) «SAN JUAN DEL RÍO» → C.E.R.E.S.O. aceptado; (d) una REFERENCIA de
     negocio sin estado; (e) con dos candidatos, se toma uno; (f) un punto nuevo que entra a
     `campo.json`.
  8. **Lección 5:** las pruebas pasan en una copia sin archivos ignorados y en UTC; `npm run
     verificar` en código 0. Resultado con conteos: cuántos puntos nuevos, cuántos dudosos y
     cuántos siguen REFERENCIA.
- **Visual para decidir (pedido por Miguel, 26 nov 2026, 1:21 pm; hecho a la 1:26 pm):**
  `docs/evidencia/d76/` (`candidatos.mjs` → `candidatos.json`, `mapa.html` y capturas a 390 y
  1280 px con `capturas.mjs`). No cambia ningún dato. Resultado sobre las 162 (ESTIMADO):
  **8 con punto nuevo** (2 paradas: Office Depot a 47 m de Avenida Central y Parque Las Garzas
  a 97 m de Avenida Río Moctezuma, 4 veces cada una), **10 dudosas** (Walmart 122 m, Bodega
  Aurrera 120 m, La Comer 112 m, Hospital General 130 m, Jaime Torres Bodet 178 m, Loma Alta
  con 2 lugares), **13 lejanas** (> 300 m) y **128 siguen REFERENCIA** (ningún lugar parecido).
  - **Hallazgo del visual:** el criterio 3 tal como está escrito **acepta un punto falso**:
    «CARR. SAN JUAN DEL RÍO-JALPAN DE SERRA» (3 veces) → «Unidad Deportiva San Juan del Río» a
    64 m, porque solo coinciden las palabras del nombre de la ciudad.
  - **Ajustes propuestos (no aplicados; los decide Miguel):** (A) las palabras del nombre de la
    ciudad (SAN, JUAN, RÍO, SJR, QUERÉTARO) no cuentan para el parecido; (B) un candidato a más
    de 300 m de la calle no va a la lista de dudas: sigue REFERENCIA (hoy serían 13 preguntas
    casi seguras de «no»).
- **Aprobación (Miguel, 26 nov 2026, 1:31 pm: «Sí, con A y B»):** se construye con los dos
  ajustes: (A) el nombre de la ciudad no cuenta para el parecido; (B) un candidato a más de
  300 m sigue REFERENCIA y no se pregunta.
- **Resultado (Claude, 26 nov 2026, 1:45 pm; rama `b3/r03-fase1`):**
  1. `scripts/cruces.mjs` hace el hallazgo b al final, después de D-45 (los APROXIMADOS no
     cambian: sus vecinos son los de antes). Escribe `datos/investigacion/lugares-dudosos.json`
     (las 162 con estado y motivo, y los dudosos en orden de Pareto).
  2. Criterio 1: **162 de 162** con estado: **8 UBICADO POR LUGAR** (Office Depot ×4, Parque Las
     Garzas ×4), **8 DUDOSO** (5 paradas: Walmart ×3, Bodega Aurrera ×2, La Comer, Hospital
     General, Primaria Jaime Torres Bodet a 178 m) y **146 siguen REFERENCIA**. `cruces.json`:
     UBICADO POR LUGAR de 3 a 11, REFERENCIA de 213 a 205; todo lo demás igual.
  3. **Dos diferencias con el visual, explicadas:** (a) el falso «Unidad Deportiva San Juan del
     Río» no sale ni sin el ajuste A: `cruces.mjs` toma «JALPAN DE SERRA» como el negocio y el
     visual había tomado el otro lado. El ajuste A queda de resguardo y se probó con ese caso
     (defectos c y c2). (b) «Loma Alta» no queda dudosa: con el lado que toma `cruces.mjs`
     («LOMA SECA PASEO LOMA ALTA») el parecido es de 50 %, menos del 60 %.
  4. Criterio 2: cero consultas; `datos/cache/` con la misma huella sha256 antes y después.
  5. Criterio 5: contra `origin/main`, deshaciendo los 8 puntos nuevos, `cruces.json` queda
     idéntico (prueba nueva; en GitHub Actions se salta porque el clon es corto).
  6. Criterio 6: `web/public/datos/campo.json` con la misma huella sha256 que antes
     (`62129005…9a3c`); `scripts/datos-app.mjs` deja fuera los puntos con `metodo: D-76`.
     `datos/investigacion/paradas-cruce.json` tampoco cambió.
  7. Criterio 7 (lecciones 15 y 17): `docs/evidencia/d76/validar-defectos.mjs`, resultado en
     `validar-defectos.txt`: los 6 defectos (a–f) hacen fallar al menos una prueba, con la
     generación en código 0, y el control c2 pasa. **Falla encontrada al validar:** la primera
     versión del guion restauraba en orden equivocado cuando un defecto cambiaba dos veces el
     mismo archivo, y dejó el ajuste A desactivado en `cruces.mjs`. Lo delató el control c2 (y
     los conteos que cambiaron). Arreglo: restaurar en orden inverso, y el guion compara al final
     la huella de `cruces.mjs` y `datos-app.mjs` contra la de antes.
- **Impacta:** R-03 (D-68 fase 1), `scripts/cruces.mjs`, `scripts/datos-app.mjs`,
  `datos/investigacion/cruces.json`, `datos/investigacion/lugares-dudosos.json`.
- **Estado:** VIGENTE, construido. Faltan: las respuestas de Miguel a los 5 dudosos, subirlo
  (con su sí) y su merge.

## D-77 · 26 nov 2026 · Modo acelerado: maqueta integral (rutas, estimador, autobús, Calcula tu ruta) con orquestador y subagentes · VIGENTE
- **Pedido (Miguel, 26 nov 2026, 3:03 pm):** «Si antes avanzábamos a 25 km/h, ahora a 100 km/h.»
  Claude es el orquestador: descompone, asigna a subagentes lo que es construir (datos,
  maquetas, interfaces), revisa con evidencia y consolida. Miguel solo aprueba: ve la maqueta
  armada y da el sí. Las validaciones de campo llegan después de lanzar la interfaz completa.
  Avanzar en B3, B4 y B6 en paralelo. Referencia de rutas (Miguel, 3:19 pm):
  `https://qrobus.gob.mx/Rutas/001`, solo texto (D-69, D-71); la lista por sentido ya está leída.
- **Entregable:** `docs/maquetas/integral/` (D-54: maqueta antes de construir en `web/`):
  explicación inicial, rutas en el mapa, estimador por parada, autobús animado, Calcula tu ruta
  (D-72 A, B, C) y ficha «datos que necesito de ti» por ruta.
- **Criterio medible (escrito antes de construir, 26 nov 2026, 3:27 pm):**
  1. **Secuencias (R-03 fase 3):** `datos/investigacion/secuencias.json` con **84 de 84**
     ruta-sentidos en el orden de `routes.txt`; cada parada oficial con estado UBICADO,
     APROXIMADO (nivel C) o SIN PUNTO y su motivo; saltos ≤ 3 km entre paradas con punto (los
     mayores se marcan dudosos, no se esconden); ningún sentido copiado del otro (regla 10).
     Cero consultas nuevas a Nominatim u Overpass: solo lo ya guardado en `datos/cache/`.
  2. **Trazos (R-04):** OSRM público solo al construir, una consulta por ruta-sentido, pausa
     ≥ 2 s, respuesta guardada en `datos/cache/osrm/` con fecha y la secuencia usada; ninguna
     consulta repetida si ya hay caché. La app y la maqueta nunca consultan OSRM.
  3. **Trazo en pantalla:** siempre punteado y con «ESTIMADO · Nivel C» (regla 8); cambiar de
     sentido cambia trazo, paradas y duración (regla 10).
  4. **Estimador:** fórmula de HANDOFF §5.2 visible; casillas por ruta y sentido (unidades,
     vueltas al día, horario de servicio, duración del sentido). Sin dato real: «dato por
     capturar» y sin número, o un valor marcado **EJEMPLO**; ningún número inventado como real.
     La espera por frecuencia va como rango, nunca minuto exacto.
  5. **Autobús animado:** icono de línea monocromo (Q-3), avanza sobre el trazo según el
     estimado, marcado ESTIMADO; nunca EN VIVO (regla 2).
  6. **Lo aprobado no cambia (lección 14):** primera pantalla de D-53 (mapa, ☰, «¿A dónde
     quieres ir?», botón de paradas), tarjetas en el orden de `routes.txt` con insignia.
  7. **Evidencia:** capturas a 390 y 1280 px, medida a 320 px (sin desborde) y prueba como
     usuario en WebKit con iPhone 13, desde cero y solo con toques (lección 5). Cada prueba
     nueva de datos se corre con el defecto puesto y debe fallar (lecciones 15 y 17).
  8. **$0, sin Google** (reglas 3 y 6).
- **Organización:** rama del día `b3/d77-integral` (renombrada desde `b3/r03-fase3`, sin subir;
  D-73). Subagentes con archivos propios; nadie más escribe en `docs/PLAN.md` ni en este archivo.
- **Recorrido de la 001 en qrobus (Claude, 26 nov 2026, 3:32 pm; navegador integrado, solo texto):**
  IDA 29 paradas (primera P-3537 LABRADORITA-GALEANA) y REGRESO 21 (primera P-3434 5 DE
  MAYO-HEROICO COLEGIO MILITAR): **cuadran con `paradas-sentido.json`** (D-71). Además de la lista,
  «Ver ruta» muestra solo, por parada, las rutas que pasan ahí (ya leído en D-71). **No muestra
  horario, frecuencia, tarifa ni unidades.** Hallazgo: el mapa dice «Los vehículos se actualizarán
  en 16 segundos» (posiciones de camiones que se refrescan) y hay una pestaña «Rutas Nocturnas».
  **No se leyó nada de eso** (mapa de Google y consulta interna: regla 6, D-69, D-71); queda como
  pregunta para Miguel. Sin lectura nueva.
- **Impacta:** R-03 fase 3, R-04, R-06 (`docs/COLA-NOCTURNA.md`), B4, B6 (D-72), `docs/PLAN.md`.
- **Ajuste 1 (Miguel, 27 nov 2026, 5:22 pm), cambios a la maqueta antes de construir:**
  1. **Autobús del mapa:** mismo estilo que el botón de paradas de arriba (camión en un mosaico
     redondo), más premium. **Cambia Q-3** (camión de línea fino sin relleno) solo para el autobús del
     mapa: el dibujo del camión sigue de línea y de un solo color, ahora dentro de su mosaico.
  2. **Ficha de parada:** fuera el código de parada (P-3107); «parada 5 de 29» e «Ida» pasan a mini
     iconos (5/29 y flecha de sentido); la insignia R1 se queda si hace falta (se valida). «Próximo
     camión» se anuncia con una mini animación de un camión llegando y, junto, «≈ 20 min» grande.
     «Sale un camión cada…, sin GPS» va dentro de «¿Cómo se calcula?». «¿Cómo se calcula?» y «¿Qué lo
     mueve?» son textos de enlace chicos y discretos, no botones.
  3. **Ficha del autobús:** «va al 69 % del recorrido» como barra de progreso con el camión encima;
     «rumbo a la parada 21» como nota chica abajo; la explicación completa solo dentro de «¿Qué lo
     mueve?»; el título «Autobús R1» se cambia por iconos.
  4. **Calcula tu ruta:** indicaciones más compactas para que se vea la ruta recomendada; la ruta se
     anuncia con más iconos; el siguiente camión con el mismo diseño de la ficha de parada.
  5. **Lista de paradas de la ruta:** sin el encabezado repetido «Paradas en orden · 29» y sin códigos
     de parada; línea vertical de paradas unidas (como el icono de «29 paradas») con el nombre de cada
     una. «ESTIMADO · Nivel C» y su explicación pasan a enlaces («¿Cómo obtenemos el trazo?»).
  6. **Versión web (computadora):** icono nuevo de la app; sin la barra verde de lado a lado: título en
     una cápsula con su icono, la búsqueda «¿A dónde quieres ir?» y el botón de paradas en mostaza.
  - **Lo que no se toca (lección 14):** primera pantalla en teléfono (D-53). El nombre visible sigue
    siendo «SJDR Bus» (D-28). La palabra ESTIMADO se queda junto a cada tiempo y al autobús (regla 2) y
    EJEMPLO junto a cada valor de muestra (regla 1), en chico; solo sus explicaciones pasan a enlaces.
- **Ajuste 2 (Miguel, 27 nov 2026, 6:57 pm), últimos ajustes a la maqueta:**
  1. «Puede variar de 0 a N min» sale de todas las pantallas y va dentro de «¿Cómo se calcula?». **Cambia el
     criterio 4** («la espera va como rango» a la vista): en pantalla queda «≈ N min» con ESTIMADO; el rango, en la
     explicación.
  2. Ficha del autobús: en vez del % del recorrido, un visual de «va en la parada N de M»; sin textos ni nombres de
     parada; los extremos de la barra dicen «Inicio» y «Fin».
  3. Lista de paradas: se quedan los iconos grandes de inicio y fin; letra de los nombres y círculos 25 % más chicos
     para ver más paradas con menos scroll.
  4. Computadora: la barra «¿A dónde quieres ir?» 25 % más larga.
- **Aprobada (Miguel, 27 nov 2026, 7:08 pm):** «TODO LO DEMÁS APROBADO», con el ajuste 2 aplicado. Maqueta
  publicada (artefacto privado, versión 1795828720-d0a0). Siguiente: construir en `web/` hacia v0.9 por partes
  (rutas punteadas → próximo camión → autobús → Calcula tu ruta → cabecera de computadora e icono), cada una
  con su prueba en WebKit iPhone 13 y la primera pantalla en teléfono idéntica a v0.8 (D-53).
- **Ajuste 3 (Miguel, 27 nov 2026, 8:00 pm), después de aprobar:**
  1. Ficha del camión: además de «N/M», «Próxima parada: <nombre> · en ≈ N min ESTIMADO» (lo que tarda el camión
     en llegar a su siguiente parada, del mismo cálculo que lo mueve).
  2. Ficha de parada: el nombre de la parada con letra más chica.
  3. Barra «¿A dónde quieres ir?»: letra un poco más chica donde no cabe (teléfonos angostos, como el Galaxy S9+ de
     320 px). **Toca la primera pantalla de D-53 solo en teléfonos angostos**; a 390 px sigue idéntica a v0.8.
  4. Se quita del mapa «21 de 29 paradas con punto · ESTIMADO»: pasa a «¿Cómo obtenemos el trazo?». En pantalla
     quedan la leyenda general y ESTIMADO junto al camión y al trazo del panel (D-52).
- **Ajuste 4 (Miguel, 27 nov 2026, 8:39 pm), pendiente de construir en la maqueta (chat siguiente):**
  1. Ficha del camión en tránsito: no le convence «20/29» con barra. Pide algo más premium y compacto, **del mismo
     tamaño que la ficha de parada** (su referencia), para que luzca la ruta en el mapa. Idea suya: un camión que
     parpadea o late para indicar que va en movimiento, y el texto («Próxima parada … en ≈ N min») al lado, no abajo.
     Pidió que Claude lo use como usuario y proponga el visual que mejor quede con el look and feel.
  2. «Así funciona» (bienvenida): los pasos 1, 2 y 3 con tonos distintos, en transición de progreso del 1 al 3.
  3. Dato de unidades (R1): «hay días que son 4, pero mayormente son 5» camiones al día (promedio del último mes, dicho
     como ejemplo de lo que vería un usuario). **Antes de usarlo como DATO, confirmar con Miguel** que es real y de la
     R1 (fuente y fecha, regla 1); mientras, sigue EJEMPLO. El estimador ya usa «unidades» en la frecuencia.
  - **Dato real (Miguel, 27 nov 2026, 8:54 pm):** la R1 trabaja **5 camiones al día (hay días con 4)**, promedio del
    último mes. Entra como DATO en `docs/maquetas/integral/datos/config.js` (U-001, unidades = 5, fuente Miguel, nota «hay
    días con 4»). Las demás rutas siguen POR CAPTURAR o EJEMPLO hasta que Miguel consiga su dato; las otras casillas
    de la R1 (vueltas, horario, duración) siguen EJEMPLO, así que su tiempo sigue diciendo EJEMPLO.
- **Ajuste 4 aprobado (Miguel, 27 nov 2026, 9:31 pm):** «Sí, apruebo». Maqueta final: artefacto versión
  1795836250-d62e, commit b2b3d4e. Sigue construir en `web/` hacia v0.9.
  Dudas abiertas del ajuste 1 que no frenan: el «5» duplicado en la ficha, el nombre «SJDR Bus» en la cápsula y
  «Ida/Vuelta» contra «IDA/REGRESO» en Calcula.

## D-78 · Prueba de usuario en una matriz de teléfonos: iPhone y Android (27 nov 2026)
- **Pregunta de Miguel (7:22 pm):** «¿Por qué iPhone 13? ¿Qué pasa con los usuarios de Android?… si se puede de
  manera sencilla, lo dejamos como estándar en esta app y luego lo replicamos a otras».
- **Por qué era iPhone 13:** la prueba nació con la lección 5 (la bitácora y la página de campo fallaron en el iPhone
  de Miguel): se eligió el motor de Safari (WebKit) y el perfil «iPhone 13» de Playwright (390×664 visibles), tamaño
  típico de iPhone. Android usa otro motor (Chromium, el de Chrome) y otros tamaños: no estaba cubierto.
- **Decisión (Miguel, 7:22 pm):** la prueba de usuario corre en 6 teléfonos, cada uno con el motor de su
  sistema y una segunda pasada a 320 px: iPhone 13 (390×664), iPhone 17 (402×681), iPhone 17 Pro Max (440×763),
  Pixel 7 (412×839), Galaxy S24 (360×780) y Galaxy S9+ (320×658, el más angosto). Tamaños: perfiles de Playwright.
  Comando: `bash docs/evidencia/d77/probar-telefonos.sh`; un teléfono: `DISPOSITIVO="Pixel 7" node docs/evidencia/d77/probar-iphone.mjs`.
- **Límite (dicho):** es emulación (motor y tamaño reales, no el teléfono físico): no ve teclados, barras del
  navegador que se esconden, ni la letra de cada marca. La prueba en el teléfono de Miguel sigue siendo la final.
- **Primer resultado:** los 6 pasaban 14 de 15; la única falla, igual en todos, era a 320 px (Calcula: el siguiente
  camión 2 px bajo el borde). Arreglo: pasos de Calcula más juntos a ≤ 340 px.
- **Impacta:** construcción en `web/` (v0.9): toda pantalla nueva se prueba en la matriz antes del PR. Para otros
  proyectos: propuesta para Second Brain (no se sube a `standards.md` sin el sí de Miguel).

## D-79 · 27 nov 2026 · «Tu parada más cercana» en la primera pantalla, tipo tablero de aeropuerto · APROBADA (Miguel, 27 nov, 10:45 pm) y construida en v0.9 (PR 12, sin integrar)
- **Idea de Miguel (9:51 pm):** al abrir la app, abajo del buscador, una cápsula con la parada más cercana a la
  ubicación del usuario, los metros y minutos caminando, y las siguientes 2 rutas que pasan con su tiempo; que se
  actualice sola, con aparición escalonada (filas que entran en tiempos distintos, como tablero de aeropuerto), premium,
  sin tapar la ruta del mapa, en vertical y en horizontal. Referencia: captura de una app externa de un amigo (solo
  como idea de información; no se copia su diseño). Claude decide dónde va (pestaña aparte solo si no cabe).
- **Propuesta de Claude (sin construir):** cápsula plegada bajo «¿A dónde quieres ir?» con una línea («parada · 150 m ·
  R14 ≈ 3 min ESTIMADO»); al tocarla se abre el tablero con 2 rutas que entran escalonadas y se reordenan cada 15 s.
  En horizontal va como tarjeta en la esquina, sin tapar la ruta.
- **Reglas que la limitan:**
  - Nunca dice EN VIVO, solo ESTIMADO (regla 2). Se siente viva por el movimiento, no por la palabra.
  - Solo aparece si el usuario ya dio su ubicación; si no, «Activa tu ubicación» y no se pregunta sola al abrir.
  - Rutas sin datos: «dato por capturar», sin número. Hoy solo 001, 011 y 014 tienen valores.
  - Toca la primera pantalla aprobada (D-53): necesita maqueta y el sí de Miguel (D-54).
  - Animación sin salto (lección 5).
- **Dónde se trabaja:** en el chat siguiente, como maqueta (Fase A), antes de construir; luego entra a v0.9 junto con lo
  ya aprobado.
- **Maqueta (27 nov 2026, commit 2b57f7b):** `docs/maquetas/integral/modulos/cercana.js` y `cercana.css`; evidencia en
  `docs/evidencia/d79/` (prueba de usuario 45 de 45 en iPhone 13 y Pixel 7; matriz D-78 6 de 6; con defecto puesto
  fallan 3 y 4 de 45; animación sin salto, 0 bytes). Artefacto versión 1795841026-e21c.
- **APROBADA (Miguel, 27 nov 2026, 10:45 pm):** «Sí, apruebo D-79», tal como está la propuesta: pastilla «Activa tu
  ubicación» sin ubicación (no se pregunta sola); con ubicación, cápsula de lado a lado y el zoom y «mi ubicación» bajan lo
  que mide; el nombre de la parada se corta en la cápsula plegada y va completo en el tablero (ver «Corrección» abajo); horizontal en esquina;
  computadora bajo la cabecera. Alternativas A (sin pastilla), B (siempre abierto) y C (columna lateral): **no**.
  **Cambia D-53 en teléfono**: la primera pantalla suma la pastilla; lo demás, idéntico a v0.8. Entra a v0.9 como parte 7.
- **Corrección del orquestador (28 nov 2026):** «completo en el tablero» lo escribió Claude al pedir el sí y era falso: la
  maqueta también lo cortaba. v0.9 lo construye en 2 renglones (H-16), como se le dijo a Miguel. Queda por confirmar con él.

## D-80 · Revisión final por un agente Fable antes del PR de v0.9 (27 nov 2026)
- **Pedido de Miguel (9:59 pm):** que el último evaluador, el que use la app de punta a punta y valide, sea un agente
  con el modelo Fable (el más capaz). Una corrida larga (~2 h) haciéndose pasar por distintos usuarios, para encontrar
  fallas que nosotros no vemos.
- **Cómo (Fase C del chat que construye v0.9):** al terminar la construcción y con la puerta de calidad en verde, el
  orquestador lanza **un** subagente con `model: fable`.
  - **Personas, al menos 8:** adulto mayor con letra grande, estudiante con prisa, usuario sin ubicación, Android
    angosto (Galaxy S9+), iPhone grande, computadora, teléfono horizontal y ruta sin datos.
  - **Cómo las recorre:** las 6 de la matriz D-78, más las que proponga, solo con toques y escribiendo como usuario.
    Que intente romperla (toques rápidos, girar el teléfono, volver atrás, sin red).
  - **Qué puede y qué no:** solo lee el código de la app y escribe en `docs/evidencia/v09-fable/` (guiones, capturas y
    reporte). **No arregla nada.**
  - **Tope:** 2 horas o lo que termine primero.
- **Entrega:** lista de hallazgos ordenada por gravedad (tipo Pareto), cada uno con su captura y sus pasos para
  repetirlo. El orquestador los corrige; Fable vuelve a probar solo lo corregido. Lo que no se corrija se le presenta
  a Miguel antes del PR.
- **Costo:** $0. Usa el límite semanal de Fable del plan Pro (iba en 3 % el 27 nov), no dinero.
- **Analogía de Miguel (10:03 pm):** es un auditor de tercera parte, como el de una casa certificadora que audita
  ISO 9001 o IATF 16949 en una planta automotriz: no construyó la app, la audita con evidencia y emite hallazgos.
- **Resultado (28 nov 2026, de las 2:17 a las 5:44 am):** auditoría de c75ebc7 (v0.9 construida): 1 crítico, 5 mayores,
  10 menores, 12 observaciones (`docs/evidencia/v09-fable/reporte.md`). El crítico, H-01: «≈ 0 min» en el 2 % de los
  momentos del día (las pruebas del equipo usaban solo las 11:55). Tres rondas de corrección (d7180ab…dcaa431) y tres
  confirmaciones de Fable (`re-auditoria.md`, `-2.md`, `-3.md`): **de los 19 puntos mandados a corregir, 18 cerrados y H-10 a
  medias a propósito** (H-13 y H-14 se corrigieron solo en parte, por decisión de alcance); registro por hallazgo en `docs/evidencia/v09/correcciones-fable.md`. Puerta de calidad TODO PASÓ (navegador 265
  de 265), matriz D-78 6 de 6, primera pantalla a 390 px 0 px fuera de la pastilla de D-79.
  - **Alcance real (corrección del orquestador, 28 nov 2026):** Fable recorrió cada persona en 1 o 2 equipos y la matriz de 6
    teléfonos aparte; no las 8 personas en los 6 teléfonos que pedía D-80. Usó 43 min de las 2 h. De las pruebas nuevas de
    las correcciones, varias son «guarda» y pasaban también con el código anterior (p. ej. 25 de 27 fallaban en el grupo A,
    18 de 23 en el B, 4 de 18 en la tercera ronda); el registro está en `correcciones-fable.md`.
  - **Retirado en la parte 5 sin preguntarle a Miguel:** se borraron `d56f2.spec.mjs` y `d57.spec.mjs`, y con ellas salió de la
    app lo que vigilaban y la maqueta de Calcula ya no trae: los repetidos con su distancia al Centro y la parada más
    cercana al destino (D-56 fase 2, D-57). Se adaptaron además 11 archivos de pruebas viejas. **Pregunta para Miguel.**
  - Una corrección se revirtió por chocar con lo aprobado (lección 14): el pie legal se había puesto bajo el menú; la regla
    6 pide la atribución de OSM visible, así que volvió encima. Solo quedó que sus enlaces abren en otra pestaña.
  - **Para Miguel, antes del PR** (no se tocaron): H-11 (recargar o «atrás» borran lo elegido), titular «Dato por
    capturar: unidades, vueltas…» de las 39 rutas (H-13), seguimiento continuo de la ubicación (H-14), pie legal encima del
    menú (H-10), O-11 (pellizco bloqueado, D-59), O-R1 (a 260 px la cápsula no dice qué parada), a 260×443 el aviso «Ver
    detalle» se aparta (se llega por ☰), filas de la lista a 36 px, la leyenda «Tu ubicación no sale del teléfono», la
    salida vacía de Calcula, el centrado con permiso ya concedido, y O-02, O-03, O-04, O-06, O-08, O-12.
  - Recorridos completos de Fable (~70 MB de capturas) en `referencias/v09-fable-recorrido/` (fuera de git).

## D-81 · 28 nov 2026 · Calcula tu ruta: recuperar lo que v0.9 perdió de D-56 fase 2 · APROBADA (Miguel, 28 nov, 9:54 pm) y construida (PR 12, sin integrar)
- **Origen (Miguel, 8:31 pm):** no integra el PR 12 todavía; pidió ver cómo se veía y cómo queda Calcula sin lo que vigilaban
  `d56f2.spec.mjs` y `d57.spec.mjs`. Auto-fix del PR: **no**. **Regla de Miguel (8:31 pm): desde hoy no se borra ninguna prueba
  sin su sí** (se aplica también a quitar casos dentro de una prueba; lección 20).
- **Comparación (solo lectura, datos del 28 nov):** tu parada más cercana (D-57) sí la sustituye D-79. La parada del destino
  (solo D-56 f2, no D-57: corrige D-80) la sustituye en parte: con ruta directa mejora; sin ruta directa se perdió su nombre y el
  toque. Los repetidos con distancia no los sustituye nada (8 nombres, 20 lugares; la fila más lejana salía primero).
  Además se perdió, sin decírselo: «Cancelar», «Ver 5 más», el aviso sin resultados y «usar mi ubicación» al elegir la salida;
  «Rutas que empiezan o terminan cerca» y el nombre del lugar en las etiquetas del mapa.
- **Miguel (8:35 pm): «Sí, haz la maqueta».** `docs/maquetas/d81/` (D-54): compila la app v0.9 sustituyendo `calcula.ts` y
  `calcula-plan.ts`; **`web/` no cambia**. Diferencias contra v0.9 (lección 14), solo estas tres:
  1. Repetidos con «· a N del Centro» o «· a N de ti», el más cercano primero (también al elegir la salida).
  2. «¿Desde dónde sales?»: × para cancelar (regresa la salida y el resultado), «Ver 5 más · quedan N», aviso sin resultados y
     «Usar mi ubicación» (en v0.8 decía «Buscar mi parada más cercana»).
  3. Sin ruta directa: la frase de la parada del destino pasa a ser un botón terracota con su nombre; al tocarlo se cierra el
     menú (en teléfono), el mapa va a la parada, marcada con un punto, y abre su ficha. Sale de las paradas de las rutas
     (D-77), no de las 49 de OSM de antes.
- **No se recupera (como recomendó Claude):** la cadena completa que Miguel llamó confusa en D-72 A, «Rutas que empiezan o
  terminan cerca» y los nombres en las etiquetas.
- **Evidencia:** `docs/maquetas/d81/probar.mjs`: 100 de 100 (6 teléfonos de D-78, 320, 1024, 1280 y 844×390 acostado). Contra v0.9
  (lección 15) fallan 9 de 10 pasos por equipo; el décimo es guarda. Defectos de la primera maqueta vistos en las capturas y
  corregidos: la ficha quedaba bajo el zoom a 320 px (la prueba no lo medía; ahora mide 9 puntos y toca su ×), letra oscura en
  «Usar mi ubicación» y la × encima del borde del campo.
- **Visto, sin tocar (ya era así en v0.9):** en computadora el encuadre no descuenta el menú y tapa el destino; el ícono del
  círculo de ubicación de Calcula sale oscuro sobre verde; a 320 px la parada del destino queda abajo del aviso.
- **Página para revisarla (privada):** https://claude.ai/artifact/Aiuph76U62q1YpFJ9tXZRT
- **APROBADA con un ajuste (Miguel, 28 nov, 9:54 pm):** «todo lo demás me encantó»; el aviso «Sin ruta directa con los datos de hoy»
  ocupaba mucho: que solo se vea el título con «Ver más», y la explicación completa se despliegue y se repliegue. Hecho en la
  maqueta (`sin-directa-desplegado-*.jpg`): nace plegado (2 renglones, ~51 px a 390), y así la parada del destino se ve a 320 px.
- **Construida en `web/` (28 nov):** `calcula.ts`, `calcula-plan.ts`, `main.ts` (`verEnMapa`) y `estilos.css` (solo se agregan
  líneas). Pruebas nuevas `pruebas-navegador/v09-d81.spec.mjs` (20). **Ninguna prueba vieja se tocó ni se borró.**
  - Puerta de calidad TODO PASÓ (navegador 285 de 285); matriz D-78 6 de 6; prueba de usuario D-81 sobre la app construida 100 de
    100; primera pantalla a 390 px idéntica byte por byte a la de antes de D-81.
  - Validación (lecciones 15 y 17, compilación en código 0 cada vez): 15 defectos distintos (17 corridas), 14 atrapados (`validacion-salida.txt`).
    El que no, D81-13 (no esperar al acercamiento), lo rescata la segunda barrera: son dos para la misma falla.
  - **Dos defectos encontrados y corregidos en el camino:** (1) la prueba vieja p5-g detuvo el botón nuevo porque usaba la clase
    de «Tu parada»; se corrigió el código, no la prueba. (2) En una corrida (1 de 100) la ficha quedó fuera de la pantalla en el
    iPhone 17 Pro Max; no se repitió en 85 intentos, pero la misma clase de carrera (lección 16) sí se provocó con un
    acercamiento en curso (fallaban 2 de 3) y con el mapa mal medido (1 de 1). Arreglado; 80 de 80 en repeticiones. La causa
    exacta de ese caso del iPhone queda [sin verificar].
  - Una corrida de la puerta falló por espera agotada (35 s) con la Mac saturada (carga de 70); sola pasó 25 de 25 y la puerta
    repetida pasó completa.
- **Estado:** APROBADA Y CONSTRUIDA; subida al PR 12 (último commit e6cfa17, 29 nov). Falta que «verificar» pase en GitHub y que Miguel integre.
- **«verificar» en rojo en GitHub (diagnóstico del 2 dic 2026, `docs/evidencia/v09-github/diagnostico.md`):** con e6cfa17 las
  pruebas de node pasan (243, 0 fallas: la causa vieja de la descripción del PR ya la había arreglado b618dc9) y fallan 5 de
  navegador, no 3: p6-e a 320 y 375 px, p2-i a 320×658 y fd-01 a 240×520 con y sin ubicación. Reproducidas en la Mac con Linux en
  Docker (`correr-en-linux.sh`): con la letra de GitHub (DejaVu Sans) fallan las mismas 5 con los mismos números; sin ella pasan.
  p6-e y fd-01 son defectos reales de la app con letra más ancha; p2-i es defecto de la prueba (la hora congelada detiene la
  animación del mapa de Leaflet). Arreglos: esperan el sí de Miguel.

## D-82 · 2 dic 2026 · Datos de choferes: el chofer y la tarjeta de despacho como fuente nueva del estimador · PROPUESTA (sin construir)
- **Origen (Miguel, arranque del 2 dic, 4:04 pm):** los choferes le dieron datos reales: recorridos de ida y vuelta, salidas al
  día y minutos de ida y de vuelta. Fotos de 4 tarjetas de despacho (rutas 2, 11, 24 y 43, más un rol del día) guardadas por el
  chat de v0.9 en `referencias/choferes/2026-12-02/` (fuera de git, D-07), con `LECTURA.md`: lectura POR CONFIRMAR y huellas
  sha256. La R1 se dio de palabra («11 al día»), sin tarjeta.
- **Respuestas de Miguel (2 dic, entre 4:27 y 4:34 pm):** las rutas son R24, R11, R2 y R43. «10 al día» en la R24 = «hay 10
  camiones de la ruta 24, que cada uno sale cada 10 min».
- **No cuadra (estándar 12, se pregunta antes de construir):**
  1. R24: 10 camiones con salidas cada 10 min dan una vuelta completa de 100 min (camiones = vuelta ÷ intervalo); la tarjeta
     del camión 4 muestra salidas cada 70 min. O son 7 camiones, o el intervalo es de 7 min, o la tarjeta es de otra variante.
  2. R1: «11 al día» contra unidades = 5 (DATO de Miguel, 27 nov, «hay días con 4»). Si 11 son camiones, choca con el dato.
  3. R24: la tarjeta habla de Mercado Oriente y Floresta; en los datos hay U-024 (Praderas del Sol – Centro) y U-024C (Las
     Torres – Central). Miguel dijo R24: falta confirmar que la tarjeta es de esa.
  4. Rutas 2 y 11: las duraciones de la tarjeta son casi el doble de las de Moovit (R2: ida 64–72 min contra 30; R11: 57–66 contra
     41). Pueden ser terminales distintas: no se mezclan sin entenderlo.
- **Propuesta (a) · fuente nueva «CHOFER» / «TARJETA DEL OPERADOR»:** un valor del estimador lleva `tipo: "DATO"` con
  `fuente: "Tarjeta de despacho del operador (foto)"` o `"Chofer (de palabra)"`, la fecha y la huella sha256 de la foto. Sin
  nombres de choferes, sin números de camión y sin fotos en el repositorio. En la pantalla sigue diciendo ESTIMADO (regla 2): es un
  horario programado, no una posición GPS. Lo de palabra entra solo si cuadra con una tarjeta o con campo; si no, queda como nota.
- **Propuesta (b) · plantilla de captura, una por ruta y por sentido** (insumos de `datos/estimador/config.json`, regla 10: un
  sentido nunca toma el dato del otro):
  | Campo | Ejemplo R11 (lectura POR CONFIRMAR) | Va a |
  |---|---|---|
  | ruta, sentido y terminal de salida | U-011 · IDA · la terminal de su lista oficial | qué sentido es |
  | unidades (camiones al día) | rol del día o chofer | `unidades` |
  | vueltas de cada camión | 6 (renglones de la tarjeta) | `vueltas_dia` |
  | primera salida y último viaje | 06:00 · 21:50 | `horario` |
  | minutos de la ida / de la vuelta, por franja | 57 · 66 (mañana), 71 (tarde) | `IDA` / `REGRESO` `duracion_min` |
  | fuente, fecha, huella de la foto | tarjeta · 2 dic 2026 · sha256 | trazabilidad |
  Revisión automática al capturar: camiones × intervalo ≈ vuelta completa, con tolerancia; si no cuadra, el dato queda POR VERIFICAR.
- **Propuesta (c) · cómo se cargan los recorridos:** cada punto de control de la tarjeta (Módulo, Intra, KCM, Corral de la
  Vaca…) se liga a una parada de la lista oficial de ese sentido o queda POR VERIFICAR; nunca se ubica a ojo (lección 4). Hoy
  ninguno está en nuestros datos (0 coincidencias, lectura del 2 dic). Al repositorio entran solo las cifras derivadas (duraciones
  por tramo entre puntos de control, intervalo, vueltas) en un archivo de fuentes con su huella; las fotos se quedan en
  `referencias/`. Con dos o más tarjetas de la misma ruta se toma la mediana y se guarda el rango.
- **Estado:** PROPUESTA. Antes de construir: respuestas de Miguel a los 4 puntos que no cuadran y a las preguntas de `LECTURA.md`.
- **Respuestas de Miguel (2 dic, 5:29 pm):**
  - Lo de la R1 («11 al día») era un ejemplo: se ignora. Solo hay datos de R24, R2, R11 y R43. **Se empieza por la R24**; si su
    configuración funciona, se hacen las otras y Miguel va pidiendo el resto de los datos.
  - R24 = la R24. IDA: Mercado Oriente → Retorno → Sale Floresta → Mercado Oriente → KMC (Kimberly Clark) → Guerrero → 5 de Mayo.
    REGRESO: 5 de Mayo → Juárez → Intra (Av. Universidad) → Mercado Oriente → Retorno → Sale Floresta. Miguel leyó 45 min de ida y
    38 de vuelta.
- **Corrección de Claude (lectura de la foto):** el regreso son 25 min, no 38. Los 13 min de Mercado Oriente a Sale Floresta son el
  principio de la ida siguiente; contados en los dos sentidos, la suma da 83 y la tarjeta sale cada 70 (45 + 25 = 70). Queda POR
  CONFIRMAR con Miguel.
- **Hoja de captura de la R24:** `docs/gestiones/choferes/captura-R24.md`, con lo que ya sale de la tarjeta, las 7 preguntas para el
  chofer, la revisión camiones × intervalo ≈ 70 min y la vista previa de cómo quedaría en la app (sin aplicar). Sigue abierto: 10
  camiones cada 10 min no cuadra con la vuelta de 70 min.

## D-83 · 2 dic 2026 · Cierre de v0.9 en GitHub: arreglos de las 5 fallas con la letra de Linux · APROBADA (p2-i, y la maqueta el 2 dic a las 5:29 pm) y construida
- **Diagnóstico:** `docs/evidencia/v09-github/diagnostico.md` (ver D-81, «verificar» en rojo).
- **Decisiones de Miguel (2 dic, entre 4:27 y 4:34 pm):**
  1. Búsqueda y ficha: **«acomodar si no cabe»**, con maqueta primero (D-54) y sin tocar pruebas.
  2. p2-i: **cambiar solo p2-i** para que corra con el reloj andando (lección 20: con su sí).
- **Hecho con el sí de p2-i:** p2-i corre con el reloj andando. Al hacerlo salió un **defecto real escondido** por la hora
  congelada: con el teléfono acostado, al tocar una parada, el mapa la empujaba 154 px hacia arriba, bajo la barra (en la Mac y en
  Linux). Arreglo en `asegurarVisible` (`web/src/main.ts`): acostado, la parada se acomoda a la derecha de la ficha, como ya se
  hacía con el camión (D-80 H-12). Es arreglo de defecto contra lo aprobado («la parada elegida nunca queda bajo la barra»), no
  cambio de diseño.
  - Prueba nueva `pruebas-navegador/v09-cierre.spec.mjs` (c-01, 3 tamaños): arrastra el mapa para dejar la parada donde abrirá la
    ficha y revisa que el mapa la recorra. Ninguna prueba se borró; p2-i solo cambió su reloj.
  - Validación con el defecto puesto (`validar-defectos.sh`, compilación OK en cada corrida, `validacion-mac.txt`): sin defecto, 7
    de 7; mapa parado sin recorrer, fallan 2; el defecto de v0.9, fallan 2 (c-01 y p2-i acostado); acostado sin recorrer, falla 1.
    p2-i parado es «guarda»: con el mapa sin recorrer también pasa (la parada ya se veía).
- **Maqueta `docs/maquetas/d83/` (búsqueda y ficha, `web/` sin cambios):** solo actúa cuando el texto no cabe.
  1. «¿A dónde quieres ir?» pasa a 2 renglones repartidos parejo (máximo 2; a 240 px el final se corta con «…», como ya se cortaba).
  2. En la ficha, «≈ 12 min» baja de tamaño (44 → 36 → 30 px) en vez de bajar de renglón; ESTIMADO queda a la vista (regla 2).
  - Diferencias contra v0.9 (lección 14), medidas píxel por píxel: en la Mac, 0 px a 320, 375, 390, 844×390 y 1280; la única
    diferencia es la búsqueda a 240 px («¿A dónde» cortado → «¿A / dónd…»). En Linux cambian solo la búsqueda (240, 320 y 375 px)
    y la ficha a 240×520.
  - Pruebas sobre la maqueta: p6-e, fd-01, la parte 2 y c-01, 49 de 49 en la Mac y 49 de 49 en Linux con la letra de GitHub.
  - Capturas: `docs/maquetas/d83/capturas/` (tableros `1-busqueda-letra-ancha.png` y `2-ficha-240-letra-ancha.png`).
- **Maqueta APROBADA (Miguel, 2 dic, 5:29 pm): «Sí, apruebo».** Construida en `web/`: `web/src/acomodo.ts` (nuevo), `estilos.css`
  (solo se agregan líneas al final) y una línea en `main.ts`. Única diferencia con la maqueta: el tamaño menor no se aplica a
  «Llegando», que ya es más chico (si no, crecería). La app construida es igual a la maqueta píxel por píxel (0 px en los 12
  tamaños) y, en la Mac, igual a v0.9 salvo la búsqueda a 240 px.
- **fb-09 (falla previa a D-83, intermitente en Linux):** la prueba pedía «0 ms entre toques» y con la máquina cargada los toques
  llegaban a 124 ms; la guarda de la app (120 ms) los tomaba, con razón, como dos toques. **Miguel aprobó cambiar la prueba (2 dic,
  7:40 pm: «Sí, cambia fb-09», lección 20):** mide el tiempo real entre los dos clics y repite el par si llegó más de 40 ms después
  de la pausa pedida. Validada con el defecto puesto: sin guarda, guarda de 10 ms y de 40 ms, 3 de 3 fallan cada una. Detalle en
  `docs/evidencia/v09-github/diagnostico.md`.
- **Puerta completa (2 dic, 8:10 pm):** Mac 298 de 298 y Linux con la letra de GitHub 298 de 298 (`docs/evidencia/v09-github/`
  `verificar-mac-final.txt` y `linux-final.txt`). Subido con el sí de Miguel (2 dic, 10:10 pm); «verificar» en verde en el PR y en `main`.
  **Miguel integró el PR 12 el 2 dic a las 10:39 pm (`e461e42`): v0.9 publicada.**

## D-84 · 2 dic 2026 · Recorrido de Miguel como usuario sanjuanense (v0.9 publicada) y prueba de usuario con Fable · VIGENTE (integrada en v0.10, PR #13)
- **Origen (Miguel, 2 dic, 11:03 pm), antes de seguir con la R24:** contó cómo usa la app hoy y qué se le dificultó. Pide que un
  agente Fable repita el uso como usuario sanjuanense, con su experiencia de referencia (y capturas que adjuntará), y que proponga
  más mejoras, sobre todo en la pestaña Rutas. Prueba manual primero (en Second Brain esto iba a ser «el MVP»).
- **Lo que observó Miguel (POR CONFIRMAR con maqueta, D-54; nada se construye sin su sí):**
  - **Rutas**
    - M-1. Al elegir la R24 y ver sus paradas: alejado solo se ven puntos y acercado solo números; ya no se ve el icono del camión,
      que era la ayuda visual de «aquí hay parada». Pide el icono del camión en cada parada, con el número de parada chiquito
      dentro, en Rutas y en Calcula.
    - M-2. Al bajar en el menú para ver las paradas y el detalle, se pierde «Cambiar ruta». Debe estar a la vista siempre.
    - M-3. La lista de todas las paradas no dice nada abierta: que sea un desplegable que se abre al tocarlo.
    - M-4. «Datos en proceso de validación · paradas oficiales por sentido · sin autobús estimado» va dentro de «¿Qué lo mueve?».
      La leyenda ESTIMADO se queda; su detalle se ve al pasar el cursor (computadora) o al desplegar.
  - **Calcula tu ruta (la que más le costó entender)**
    - M-5. En el mapa la parada sale como «Tu parada»: debe salir el nombre de la parada que tengamos (p. ej. «Pedregoso Cirón»);
      «tu parada» puede ir abajo del nombre, como detalle.
    - M-6. Las rutas que pasan por la parada salen en píldoras horizontales de tamaño distinto: que salgan como en Rutas (tarjetas en
      grupos de 3, la misma información más chica), para que el ojo aprenda una sola forma de reconocer una ruta.
    - M-7. En computadora, opciones e indicaciones en la misma pantalla, sin bajar (en el teléfono puede ser distinto): al tocar su
      parada, el usuario ve sus opciones y lo que tiene que hacer de un vistazo.
    - M-8. Falta un botón para borrar la consulta, como icono intuitivo (no una píldora con la palabra «Borrar»), también en Rutas:
      sin él la ruta sigue cargada y confunde.
    - M-9. Con destino Galerías San Juan del Río, al elegir la R2 recomendada (desde Lomas del Pedregoso, deja a ~1 km) no se dibuja
      el recorrido de la R2. Debe dibujarse también en Calcula, no solo en Rutas.
  - Le funcionó: indicaciones a pie hasta la parada, qué ruta tomar y en qué parada bajarse; la leyenda ESTIMADO.
- **Capturas de Miguel (2 dic, 11:08 pm), en `referencias/recorrido-miguel-2026-12-02/` (fuera de git), computadora:**
  - 1 y 2 (Calcula, Pedregoso → Galerías, R2 elegida): el mapa muestra los iconos de camión de muchas paradas, pero **no el trazo
    de la R2** ni dónde bajarse (Av. Ayuntamiento-Av. Juárez Poniente, a 30 paradas). Para qué lo quiere Miguel: ver el recorrido
    sirve de referencia para saber qué parada lo deja más cerca de su destino (M-9). Se ven además: la etiqueta «Tu parada» en vez
    del nombre (M-5), las rutas en tarjetas distintas a las de Rutas (M-6), indicaciones que obligan a bajar (M-7) y el titular
    «Dato por capturar: unidades, vueltas al día…» en letra grande dentro de la tarjeta de la R2 (H-13 de D-80).
  - 3 (Rutas, R1 ida): el trazo punteado sí sale, con las paradas como números y sin icono de camión (M-1). La etiqueta
    «Tu parada» tapa el número de la parada 5 («Tu pa5a»): hallazgo nuevo, M-10.
- **Propuesta de Claude (forma de hacerlo, espera el sí de Miguel):** chat nuevo (v0.9 ya se integró: disparador 1), Opus como
  orquestador y un subagente **Fable** como usuario sanjuanense sobre el sitio publicado, con solo toques, sin leer el código (lección
  5, 6.ª: usar la app como si fuera Miguel, desde cero), en iPhone (WebKit, 390 px) y computadora (1280 px). Fable no toca código.
  Después: una sola tabla con M-1 a M-10 más lo de Fable, ordenada por gravedad (Pareto); Miguel elige; maqueta a 390 y 1280 px;
  con su sí, se construye como v0.10. La R24 (D-82) sigue esperando las respuestas del chofer.

- **Arranque (Miguel, 2 dic, 11:13 pm):** Miguel aprobó la forma de hacerlo con el prompt de arranque de este chat (B4 · D-84,
  rama `b4/d84-recorrido`). Con su sí se borraron 12 ramas locales viejas sin trabajo pendiente (respaldadas en GitHub o ya
  contenidas en `main`); sus hashes para recuperarlas están en `docs/evidencia/d84/ramas-borradas.txt`.
- **Recorrido de Fable (2 dic, de 11:16 pm a 11:38 pm):** sitio publicado, iPhone (WebKit, 390 px) y computadora (1280 px), solo
  toques; 73 capturas y reporte en `docs/evidencia/d84/recorrido-fable.md`. Confirmó M-1 a M-7 y M-10; M-8 y M-9 parciales (la ✕
  borra el texto pero no la ruta; la R2 sí se dibuja, pero solo con «Ver en el mapa», que saca de Calcula). 23 hallazgos nuevos
  (F-1 a F-23). Claude los revisó contra su captura: tabla única de 21 renglones por gravedad en
  `docs/evidencia/d84/tabla-hallazgos.md` (3 ALTA, 12 MEDIA, 6 BAJA; F-16 descartado por falta de captura). **Pendiente: Miguel
  elige qué renglones entran a la maqueta de v0.10.**
- **Elección de Miguel (2 dic, 11:45 pm): «ALTA y MEDIA».** Entran a la maqueta de v0.10 los renglones 1 a 15 de
  `docs/evidencia/d84/tabla-hallazgos.md` (3 ALTA y 12 MEDIA). Los 6 BAJA (16 a 21) quedan fuera por ahora. Siguiente: maqueta en
  `docs/maquetas/d84/` con capturas a 390 y 1280 px (D-54); nada se construye en `web/` sin su sí.
- **Maqueta lista (3 dic, 4:36 am), sin construir:** `docs/maquetas/d84/` (parte A Calcula, parte B Rutas), entrega en
  `docs/maquetas/d84/ENTREGA.md`. Los 15 criterios de `ESPEC.md` pasan (A 39 de 39, B 31 de 31, Mac y Linux; contra v0.9, 0). Pruebas
  existentes 257 de 298: las 41 que fallan esperan lo que se pidió cambiar (renglones 4 y 13); ninguna se tocó. **Pendiente: sí de
  Miguel y sus respuestas a las preguntas 1 a 15** (`diferencias.md`).
- **Sí de Miguel (3 dic, 1:31 pm): «Sí, apruebo todo».** Aprueba la maqueta (renglones 1 a 15) y las 15 recomendaciones de
  `docs/maquetas/d84/ENTREGA.md`: 1) «Tu parada» muestra desde el inicio la parada de la ruta recomendada; 2) basta la × de la caja;
  3) «Destino» con el nombre del lugar y abajo «destino»; 4) se quita plegar la lista de rutas tocando «Tu parada» (lección 20, con su sí);
  5) «hacia …» vuelve junto a «Ida» en la ruta elegida; 6) escribir un destino quita la ruta abierta en Rutas; 7) alejado, inicio, fin,
  la elegida, tu parada y la bajada conservan número; 8) pines blancos con borde verde; 9) números de parada desde zoom 16;
  10) «Ver indicaciones» también en la ficha abierta desde Calcula; 11) se queda «A esta hora no hay camión…»; 12) a 360 px o menos
  «Ver mapa» solo con icono; 13) la lista se queda abierta al cambiar de sentido; 14) las 38 pruebas que tocan la lista abren antes
  «Paradas (N)» y siguen midiendo lo mismo, ninguna se borra (lección 20, con su sí); 15) el detalle de Rutas también dice «Sin tiempo
  estimado todavía» con el detalle en letra chica. Siguiente: construir v0.10 en `web/`.
- **v0.10 construida en `web/` (3 dic), sin commit:** evidencia en `docs/evidencia/d84-v010/`. Mac: 384 de 385 pruebas de navegador;
  Linux con la letra de GitHub: las 87 pruebas d84 pasan (con el dedo corregido) y fuera de ellas solo falla p5-h. Ninguna prueba borrada
  ni `expect` quitado; 38 pruebas con el paso «abrir Paradas (N)» (respuesta 14) y p5-b, p5-k con el toque a tu parada en el mapa.
  **Pendiente de Miguel (sin commit hasta resolverlo, lección 10):**
  (A) p5-h revisaba que «Ver en el mapa» llevara a Rutas con Vuelta marcada; con el renglón 4 ya no va a Rutas. Opciones: cambiar esa
  línea por la misma regla en el camino nuevo (la ficha dice Vuelta y el mapa muestra la vuelta) o que «Ver en el mapa» también marque
  Vuelta en Rutas. (B) El detalle chico del fondo de Rutas sigue diciendo «Sin autobús ESTIMADO: dato por capturar (…)» y la ficha
  «Dato por capturar: …» (mismo dato, dos textos; cambiarlo toca la aserción de p3-i). (C) «Rutas que pasan por esta parada» lista las
  rutas de la esquina agrupada (R5, R39, R43) aunque «Tu parada» ahora dice Calle Cuarzo-Pedregoso (`P1-1280`, `P3-1280`).
- **Respuestas de Miguel (3 dic, recibidas a las 4:09 pm), las tres recomendadas:** (A) p5-h mide lo mismo por el camino nuevo: la ficha dice Vuelta
  y el mapa muestra las paradas de la vuelta (lección 20, con su sí: cambia una línea, no se quita lo que medía). (B) Se unifica: el
  detalle chico del fondo de Rutas dice «Dato por capturar: …» como la ficha; p3-i solo cambia el texto esperado (con su sí). (C) El
  título pasa a «Rutas que pasan cerca de tu parada»; la lista se queda igual.
- **Revisión independiente (revisor-spec con Fable, 3 dic, recibida a las 4:17 pm): DEVUELTO** por H-1 a H-7
  (`docs/evidencia/d84-v010/retrabajo.md`). Nota: con A y B, p5-h y p3-i sí cambiaron una línea cada una (con el sí de Miguel); lo que
  arriba dice «ningún `expect` cambió» y «p5-h falla» quedó viejo.
- **Respuestas de Miguel a H-3 y H-4 (anotadas a las 4:21 pm):** H-3: sí, la prueba de usuario en iPhone (WebKit) queda fija en
  `npm run verificar` y en GitHub Actions (control de la lección 5, $0). H-4: la indicación 2 dice «Ahí o muy cerca puedes tomar: …»,
  igual que el título «Rutas que pasan cerca de tu parada».
- **Retrabajo cerrado (3 dic, 5:43 pm):** H-1 a H-7 resueltos (`docs/evidencia/d84-v010/retrabajo.md`). Puerta completa en verde: Mac
  394 de 394 y Linux con la letra de GitHub 394 de 394; pruebas de node 245 pasan, 0 fallan; gitleaks sin fugas. **Pendiente de Miguel:**
  caminos A y B de H-1 (cambiar la salida dentro de Calcula quita la ruta de Rutas) y el permiso de push.
- **Respuestas de Miguel (anotadas a las 5:55 pm):** caminos A y B de H-1: se dejan así (lo que se hace dentro de Calcula dibuja el viaje y
  reemplaza la ruta de Rutas). Da permiso de subir `b4/d84-recorrido` y abrir el PR de v0.10 hacia `main`; Miguel integra.

## D-85 · 6 dic 2026 · Plan de Control Pragmático, Biome y rediseño Transit A1+B2 + Lab 05 (v0.11) · VIGENTE (PR #14 `3189c25`)
- **Decisión:** sustituir la suite lenta heredada por el Plan de Control Pragmático (Biome, 19 pruebas unitarias rápidas en `node --test`, build Vite + revisión PWA, y pruebas E2E rápidas en Chrome Móvil y Safari iPhone WebKit), junto con el rediseño visual Transit (Bottom Sheet «Cerca de ti» A1, insignias B2, trazos continuos anchos, sentido IDA por defecto y orden estable, tarjetas de Calcula uniformes de 86 px con `★` interior y micro-movimientos GPU del Laboratorio 05).
- **Por qué:** reducir la verificación de ~43 min a segundos sin perder cobertura real de usuario y acercar la claridad visual a Transit/Citymapper.
- **Decidió:** Miguel (aprobó propuesta interactiva, validó en iPhone y autorizó merge de PR #14).
- **Impacta:** `web/src/`, `pruebas-navegador/`, `scripts/`, `package.json`, `CLAUDE.md`.

## D-86 · 7 dic 2026 · Modo Oscuro, limpieza de barra superior y CTA inferior «Ver camiones cerca de mí» (v0.12) · VIGENTE (PR #15 `05d461b`)
- **Decisión:** eliminar el botón obsoleto de paradas OSM (`#boton-paradas` y `web/src/paradas.ts`), agregar el alternador de Modo Claro / Oscuro (`#boton-tema`, `web/src/tema.ts`) con persistencia local y mapa nocturno sobre las mismas teselas gratuitas de OpenStreetMap (\$0), y reemplazar la cápsula superior por una tarjeta CTA inferior orientada al beneficio («Ver camiones cerca de mí»).
- **Por qué:** quitar controles redundantes en móvil y ofrecer lectura cómoda de noche sin costo de proveedores externos.
- **Decidió:** Miguel (aprobó propuesta de barra y modo oscuro e integró PR #15).
- **Impacta:** `web/index.html`, `web/src/tema.ts`, `web/src/cercana.ts`, `web/src/estilos.css`, `web/src/rutas-mapa.ts`.

## D-87 · 7 dic 2026 · Migración a forma de trabajo Lean (AGENTS.md, STATE.md, LESSONS.md) · VIGENTE (PR #16 `a67c795`)
- **Decisión:** adoptar `AGENTS.md`, `STATE.md` (máx. 60 líneas, sobrescritura por cierre) y `LESSONS.md` (máx. 60 líneas con contador `[N/3]`), hook `pre-commit` con gitleaks y salto de pasos pesados de CI en cambios exclusivos de documentación (`scripts/ci-solo-docs.sh`); archivar `PLAN.md`, `RELEVO.md` y `COLA-NOCTURNA.md` en `docs/archivo/`.
- **Por qué:** mantener la memoria viva ligera y alinear la operación entre Claude Code, Antigravity, GitHub Actions y Vercel.
- **Decidió:** Miguel (integró PR #16).
- **Impacta:** `AGENTS.md`, `STATE.md`, `LESSONS.md`, `.githooks/`, `.github/workflows/verificar.yml`.

## D-88 · 24 dic 2026 · Look & Feel MIDOT Lab × SJR Bus en Claro y Oscuro con geometría pill (v0.13) · VIGENTE (PR #17 `c76e2d0`)
- **Decisión:** adoptar la identidad visual de **MIDOT Lab** (paleta papel `#e4e1d6` / `#efede4` y carbón cálido `#171613` / `#201f1b`, tinta `#151412` / `#ece8dc`, bordes `1px`, sombras táctiles, 5 franjas de marca en orden `cian → verde → mostaza → naranja → rosa`, bloque principal en mostaza `#e2b100`, 12 fuentes locales SIL OFL 1.1 `Fraunces` / `Instrument Sans` / `Space Mono` cacheadas offline en `sw.js`, y pie `developed by MIDOT Lab`), conservando **geometría moderna redondeada / pill style** y los colores de ruta SJR Bus (teal urbano `#0b837d` / `#24c6be` e índigo intermunicipal `#4b3f8f` / `#8e82f0`).
- **Por qué:** unificar SJR Bus con su marca de origen MIDOT Lab manteniendo modernidad, legibilidad en campo, costo \$0 y cero Google Fonts en vivo.
- **Decidió:** Miguel (aprobó paleta mixta, fuentes locales OFL, ajuste pill y merge de PR #17).
- **Impacta:** `web/src/fuentes/`, `web/src/fuentes.css`, `web/src/estilos.css`, `web/index.html`, `web/src/cercana.ts`, `web/src/tema.ts`, `web/src/rutas-mapa.ts`, `docs/LICENCIAS.md`.

## D-89 · 24 dic 2026 · Pulido MIDOT Lab: rutas en 2 columnas, detalle limpio y firma retro Apple (v0.14) · VIGENTE (PR #18 `5e9e417`)
- **Decisión:** rediseñar «Todas las rutas» de 3 columnas verde sólido a **2 columnas editoriales** (tarjeta papel/carbón + placa de color SJR Bus solo en el número), retirar el fondo verdoso heredado de `.detalle`, y estilizar el pie legal con mayor legibilidad y la insignia **`DEVELOPED BY [MIDOT Lab]`** en píldora mostaza con `Fraunces 900` rayado horizontal retro estilo Apple (referencia proyecto Tiny).
- **Por qué:** alinear al 100 % las vistas secundarias y la firma de marca con la estética MIDOT Lab.
- **Decidió:** Miguel (aprobó maqueta interactiva `propuesta_v014_midot.html` e integró PR #18).
- **Impacta:** `web/index.html`, `web/src/estilos.css`, `pruebas-navegador/rutas-y-parada.spec.mjs`.

## D-90 · 24 dic 2026 · Enlaces compartibles de ruta, modal «Acerca de», aviso offline e higiene (v0.15) · VIGENTE (PR #19 `1efcd3d`)
- **Decisión:** incorporar enlaces directos compartibles (`?ruta=U-001&sentido=ida`) con botón `Compartir` en el detalle de ruta (hoja nativa móvil o copia al portapapeles), modal **«Acerca de SJDR Bus»** (iniciativa ciudadana, tiempos estimados, privacidad local y uso sin internet) abierto desde el pie legal transparente con logo interactivo `MIDOT Lab` en puntitos finos estilo Apple 80s, aviso automático **`Sin conexión · usando datos guardados`** para modo offline PWA, actualización de `DECISIONES.md` y cierre de `F-03`/`F-04`.
- **Por qué:** hacer la app compartible por WhatsApp y transparente para nuevos usuarios mientras llegan los datos reales de campo de D-82, manteniendo limpio el repositorio.
- **Decidió:** Miguel (aprobó maqueta interactiva `propuesta_v015_bloque_2_y_3.html`, pulido de `MIDOT Lab` y merge de PR #19).
- **Impacta:** `web/index.html`, `web/src/main.ts`, `web/src/midot-marca.ts`, `web/src/estilos.css`, `pruebas-navegador/rutas-y-parada.spec.mjs`, `docs/DECISIONES.md`, `docs/FALLAS-PENDIENTES.md`, `LESSONS.md`, `STATE.md`.

## D-91 · 25 dic 2026 · Mapa vectorial OpenFreeMap (Positron/Dark 3× Retina) y pulido móvil de detalle (v0.16) · VIGENTE (PR #20 `15552fa`)
- **Decisión:** reemplazar las teselas raster 1× de OpenStreetMap por **teselas vectoriales OpenFreeMap** (`positron` en claro y `dark` en oscuro, Cloudflare CDN, \$0, sin API key, sin límites) montadas sobre el Leaflet actual con `maplibre-gl` (`BSD-3-Clause`, worker empaquetado con `?url` + `setWorkerUrl`) y `@maplibre/maplibre-gl-leaflet` (`ISC`), manteniendo respaldo automático a OSM raster con filtro gris si no hay WebGL. Además, corregir el flash inicial del canvas de `MIDOT Lab`, separar el contenedor de scroll `#ruta-scroll` fuera de `#cab-ruta` (eliminando cualquier fuga visual en iOS Safari), igualar los 3 botones de texto (`← Rutas`, `Compartir`, `Fijar`) en rejilla simétrica (`36 px` de alto, mismo ancho `1fr` + `×` circular), compactar la hoja móvil (`44vh`) y restaurar la animación viva al colapsar la hoja a la píldora inferior.
- **Por qué:** eliminar el pixelado 1× estirado en pantallas Retina 3×, separar visualmente el mapa del papel cálido MIDOT Lab, acelerar la carga en 4G y pulir la ergonomía táctil en celular.
- **Decidió:** Miguel (eligió Camino 1 OpenFreeMap Vectorial, validó los ajustes móviles en iPhone y aprobó el merge de PR #20).
- **Impacta:** `package.json`, `docs/LICENCIAS.md`, `web/index.html`, `web/src/mapa-base.ts`, `web/src/tema.ts`, `web/src/main.ts`, `web/src/midot-marca.ts`, `web/src/estilos.css`, `pruebas-navegador/ayuda.mjs`.

## D-92 · 25 dic 2026 · Ícono oficial SJDR Bus con identidad MIDOT Lab (Opción 1 · Papel Editorial + 5 franjas) (v0.17) · VIGENTE
- **Decisión:** reemplazar el ícono verde azulado anterior por el diseño **Opción 1 (Papel Editorial MIDOT)**: fondo papel `#efede4`, las 5 franjas de marca MIDOT Lab arriba (`cian → verde → mostaza → naranja → rosa`), autobús geométrico en tinta `#151412` con parabrisas teal `#0b837d` y faros mostaza `#e2b100`, más línea punteada y parada. Regenerar los 3 SVG maestros (`icono.svg`, `icono-maskable.svg`, `icono-sjdr-bus.svg`), los 4 PNG PWA (`apple-touch-icon.png` 180 px, `icono-192.png`, `icono-512.png`, `icono-maskable-512.png`) y alinear `theme_color` (`#e4e1d6`) y `background_color` (`#efede4`) en `manifest.webmanifest`.
- **Por qué:** unificar el ícono de pantalla de inicio (iOS/Android), favicon, splash PWA y cabecera interna con el look & feel actual de MIDOT Lab.
- **Decidió:** Miguel (eligió Opción 1 en `propuesta_icono_midot.html`).
- **Impacta:** `web/public/iconos/*`, `web/public/manifest.webmanifest`.


## D-93 · 26 dic 2026 · Criterios del look MIDOT y Entrega 1 «Que nada se encime» (v0.18) · VIGENTE (PR #23 `63390f4`; maqueta aprobada por Miguel, 26 dic 2026, 2:32 pm; las entregas 2 a 4 se juntaron en D-95)
- **Criterios fijados por Miguel (26 dic 2026), al revisar la auditoría de look de la v0.17:**
  1. **Silkscreen no se usa.**
  2. **Botones: «se ve 36, se toca 44».** El dibujo de 36 px de D-91 no cambia, pero la zona táctil mide 44 px. Los demás botones, 44 px o más.
  3. **Letra mínima:** 13 px para lo que se lee para decidir (ruta, parada, minutos) y 11 px para etiquetas cortas y pie legal.
  4. **Franjas con los tonos de la app:** `#2aa7c4`, `#2e8d64`, `#e2b100`, `#ea6f2d`, `#e2438e`.
  - Las guías MIDOT son solo referencia; mandan las decisiones escritas de este archivo.
- **Plan aprobado en 4 entregas:** (1) que nada se encime; (2) contraste, letra y zona de toque; (3) estados de error y página no encontrada; (4) tarjeta única de ruta, etiquetas del mapa y movimiento. Aquí se construye solo la 1; los criterios 2 y 3 se aplican ya en lo que esta entrega toca y se completan en la 2.
- **Entrega 1 (números de la auditoría):** (1) el icono de «Usar mi ubicación» se ve y el aviso lo nombra; (2) el aviso de ubicación es una píldora arriba de lo que haya abajo; (3) «Cerca de ti» a 320 px sin palabras partidas; (4) zoom y «mi ubicación» con columna propia acostado; (5) el pie legal va dentro del menú (parado) o a su lado (acostado), con letra de 11 px; (12) una sola barra de ruta acostado; (19) «Sin conexión» con texto corto a 320 px y dentro de la barra acostado; (20) la ficha de parada empieza debajo de la barra.
- **Ajustes que vinieron junto:** todo lo de abajo se apoya en el alto real del pie (`--piso`); «mi ubicación» ya no baja 52 px con «Cerca de ti»; teléfono chico acostado (667 × 375 y 568 × 320) y tableta (768 × 1024) sin encimes; con «reducir movimiento» la barra de ruta conserva su centrado en computadora.
- **Cambia D-60** en un punto: acostado, la barra de ruta deja de ser vertical y 30 % más chica; ahora es horizontal, como la del teléfono parado. La ruta se encuadra arriba o a la derecha de la barra, donde quede más grande.
- **Medido:** 18 estados en 6 tamaños y 2 temas (216 pantallas por versión): con algo encimado, 144 antes y 0 después.
- **Control:** `pruebas-navegador/encimes.spec.mjs` mide las cajas en 10 tamaños y falla si una pieza tapa a otra, sale de la pantalla, se corta o parte una palabra. Se comprobó poniendo a propósito cada uno de los 8 defectos: los detectó todos. «Sin conexión» se mide además con la letra 20 px más ancha: en Linux sale más ancha que en la Mac y se cortaba a 320 px (lo atrapó GitHub Actions en el PR 23). Por eso el texto corto se usa hasta 389 px.
- **Decidió:** Miguel.
- **Impacta:** `web/index.html`, `web/src/estilos.css`, `web/src/mapa-base.ts`, `web/src/calcula.ts`, `pruebas-navegador/encimes.spec.mjs`, `docs/maquetas/entrega-1/`, `docs/evidencia/d93/antes-despues.html`.

## D-94 · 26 dic 2026 · Teléfono acostado: la ruta siempre a la vista (v0.18) · VIGENTE (PR #23 `63390f4`; propuesta aprobada por Miguel, 26 dic 2026, 3:09 pm)
- **Pedido (Miguel, 26 dic 2026, 3:04 pm),** al revisar la Entrega 1 (D-93): en la ficha de parada y en «Cerca de ti», acostado, se tapaba la ruta del autobús, «lo cual tiene que estar visible todo el tiempo para el usuario». Lo demás de la Entrega 1: aprobado.
- **Regla, solo con el teléfono acostado:** la información va a la izquierda (340 px) y la ruta completa en el mapa libre, a la derecha. Nada tapa el trazo ni las paradas.
  - **Ficha de parada:** 340 px de ancho; al abrirla, el mapa acomoda la ruta entera.
  - **«Cerca de ti»:** 340 px de ancho; el mapa dibuja la primera ruta de la lista, con su camión ESTIMADO y tu punto. Cambia si cambias el sentido o el orden; tocar una parada o el camión abre esa ruta. «Mi ubicación» conserva la ruta completa en vez de acercarse a un punto.
  - **Menú o detalle abierto y barra de ruta:** la ruta se acomoda en lo que queda libre. Al girar el teléfono, se vuelve a acomodar.
  - **Aviso de ubicación:** siempre dentro del buscador.
- **Sin cambio:** parado y en computadora, «Cerca de ti» sigue sin dibujar ninguna ruta hasta que se elige.
- **Medido a 852 × 283, ficha de parada:** trazo tapado 18 % en la v0.17, 68 % en la primera versión de la Entrega 1 y 0 % ahora.
- **Control:** `pruebas-navegador/encimes.spec.mjs` revisa, acostado, que nada tape el trazo ni las paradas; se comprobó con 4 defectos puestos a propósito.
- **Límite:** a 568 × 320 la ruta se ve completa pero chica (cerca de 100 px de ancho).
- **Decidió:** Miguel.
- **Impacta:** `web/src/mapa-base.ts`, `web/src/cercana.ts`, `web/src/main.ts`, `web/src/estilos.css`, `pruebas-navegador/encimes.spec.mjs`, `docs/maquetas/entrega-1/propuesta-acostado.html`.

## D-95 · 26 dic 2026 · Look MIDOT en un solo bloque: que se lea, que avise y que todo sea la misma familia (v0.19) · VIGENTE (PR #24 `758c5e6`, 29 dic 2026; maqueta aprobada por Miguel, 26 dic 2026, 11:27 pm)
- **Decisión:** los 22 hallazgos que faltaban de la auditoría de look van en un solo bloque (una maqueta, una aprobación y un PR) y reemplazan las entregas 2, 3 y 4 del plan de D-93. Miguel lo pidió el 26 dic 2026, 10:39 pm.
- **Que se lea y se toque (7, 8, 9, 10, 11, 17, 18, 22, 24):** letra de 13 px en ruta, parada y minutos, y de 11 px en lo demás; contraste de 4.5 o más (3 en letra grande); zonas de toque de 44 px; nombres de parada completos; ESTIMADO con la misma píldora en toda la app; una sola × para borrar; textos y distancias escritos igual; ninguna palabra sola en el último renglón.
- **Que avise cuando algo falla (6, 21, 26):** «Cargando…» y «No se pudieron cargar…» con REINTENTAR en la lista, el detalle, «Cerca de ti» y Calcula; al volver la señal se intenta solo. Página 404 propia en español. El crédito del mapa dice solo lo que se está viendo.
- **Que todo sea la misma familia (13, 14, 15, 16, 23, 25, 27, 28, 29, 30):** una sola tarjeta de ruta (Rutas y Calcula) con la palabra RECOMENDADA; etiquetas y pines con tinta e Instrument Sans; mapa oscuro con calles y colonias legibles; un solo movimiento de botones; firma MIDOT Lab en letra sólida en el pie (los puntitos quedan en «Acerca de»); × del panel en computadora; página de campo con el mismo look; documentos al día.
- **Cambia D-89 en un punto:** en teléfonos de menos de 375 px de ancho, «Todas las rutas» va en 1 columna. Con letra de 13 px, dos columnas partían palabras.
- **Cambia D-55:** el nombre de la tarjeta ya no encoge su letra (de 11 a 7.5 px) para caber; va fijo en 13 px y la tarjeta crece.
- **Cambia D-84 y D-90 en un punto cada una:** la ★ de la mejor ruta ahora es RECOMENDADA, dentro de la tarjeta, y la firma del pie ya no lleva puntitos. Se adaptaron las dos pruebas que pedían lo anterior; no se borró ninguna.
- **Tres ajustes de Miguel sobre el PR 24 (26 dic 2026, 11:44 pm: «Sí, corrígelos»):** (1) la placa de la tarjeta mide 42 px en vez de 38, para que las claves de 4 caracteres (R11B, R15B, R24C) tengan aire: de 0.3 a 3.6 px por lado; (2) las próximas salidas son más angostas: desde 390 px caben las tres y, en teléfonos más chicos, la tercera se asoma; (3) a 320 px el tiempo de la segunda salida se lee completo. Con el teléfono parado, ESTIMADO y EJEMPLO van uno sobre otro y la tarjeta crece 20 px; acostado y en computadora conserva su alto.
- **Medido (490 pantallas por versión: 35 estados, 7 tamaños, claro y oscuro):** letra más chica, 7 → 11 px; en ruta, parada o minutos, 7.5 → 13 px; pantallas con bajo contraste, 168 → 0; con botones o ligas de menos de 44 px, 380 → 0; con nombres cortados, 42 → 0. El «después» dio lo mismo en Chrome y WebKit, también con la letra 4 % más ancha.
- **Control:** `pruebas-navegador/legible.spec.mjs` mide letra, contraste, toque y nombres cortados en 4 tamaños, claro y oscuro, y revisa los avisos de carga y de falla, el crédito del mapa, la 404, la página de campo, el movimiento, el aire de las placas y las próximas salidas. Se comprobó con 21 defectos puestos a propósito: los atrapó todos. `scripts/revisar-compilacion.mjs` revisa que exista la 404 con sus archivos.
- **Límites:** los pines y letreros del mapa no cuentan en la zona de toque; de lejos, los pines vecinos se siguen encimando. Los colores del mapa oscuro no tienen prueba automática.
- **Decidió:** Miguel.
- **Impacta:** `web/index.html`, `web/public/404.html`, `web/public/campo.html`, `web/public/fuentes/` (antes en `web/src/`), `web/src/*.ts`, `web/src/estilos.css`, `web/src/fuentes.css`, `scripts/revisar-compilacion.mjs`, `pruebas-navegador/`, `docs/maquetas/look-v019/`.

## D-96 · 30 dic 2026 · PWA pantalla completa (edge-to-edge) y Reporte ciudadano anónimo en 2 toques (v0.20) · VIGENTE (PR #25 `cd66f2f`, 30 dic 2026; maqueta v2 aprobada por Miguel, 30 dic 2026)
- **Pedido (Miguel, 30 dic 2026):** (1) al instalar la app como PWA en acceso directo, que el mapa cubra detrás de la barra de estado (hora, Isla Dinámica, señal y batería); (2) dar a la gente un canal 100 % anónimo para reportar cambios de horario, paradas o sugerencias, directo a su Google Sheet (\$0), con iconos SVG estilo MIDOT Lab (cero emojis) y cuadritos rápidos seleccionables en 2 toques sin texto largo ni escritura obligatoria.
- **PWA pantalla completa (1A):** meta tags `mobile-web-app-capable`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style="black-translucent"` y `apple-mobile-web-app-title="SJDR Bus"` en `web/index.html`, más un degradado superior sutil activo únicamente en `@media (display-mode: standalone)` en `web/src/estilos.css` para asegurar legibilidad de la hora y batería blancas sobre el mapa claro y oscuro.
- **Reporte anónimo en 2 toques (1B):** botón discreto «Reportar cambio» dentro del detalle de ruta (precarga ruta y sentido, ej. `R1 · Ida`) y dentro de «Acerca de» (`General`), manteniendo el pie legal intacto a 320 px. Modal `#modal-reportar` con 4 mosaicos SVG (`Horario`, `Parada`, `Recorrido`, `Otro`), 4 cuadritos rápidos dinámicos por categoría, nota opcional de 1 línea (máx. 200 caracteres), honeypot invisible y límite de 30 s vía `ahoraSJR()`. Envío `POST` (`no-cors`, `text/plain`) a `VITE_FEEDBACK_URL` (Google Apps Script → Google Sheet de 5 columnas: Fecha/Hora SJR, Ruta, Categoría, Detalle/Nota, Versión). Cero nombre, correo, cuenta o GPS. Verificado en producción (`HTTP 200 ok`).
- **Control:** `pruebas-navegador/feedback.spec.mjs` valida los meta tags PWA y el flujo completo en Chrome Móvil y Safari iPhone WebKit; `encimes.spec.mjs` y `legible.spec.mjs` vigilan cero encimes y criterios D-93/D-95.
- **Decidió:** Miguel.
- **Impacta:** `web/index.html`, `web/src/iconos.ts`, `web/src/feedback.ts`, `web/src/main.ts`, `web/src/estilos.css`, `pruebas-navegador/feedback.spec.mjs`.

## D-97 · 30 dic 2026 · Mega-Bloque de movilidad v0.21 (4 piezas) con auditoría estricta MIDOT D-93/D-95 · VIGENTE (PR #26 `b20fcaf`, 30 dic 2026; maqueta aprobada por Miguel, 30 dic 2026)
- **Pedido (Miguel, 30 dic 2026):** agrupar las 4 mejoras de producto en un solo gran bloque para valorarlas juntas, asegurando que todos los botones, avisos y paneles nuevos cumplan de forma estricta la auditoría del look MIDOT Lab (D-93 y D-95).
- **Pieza 1 · Avisos / Desvíos en vivo:** `datos/avisos.json` copiado por `scripts/datos-app.mjs` a `web/public/datos/avisos.json` y leído por `web/src/avisos.ts`. Filtra por fecha de vigencia en hora SJR (`ahoraSJR()`): los avisos vencidos desaparecen solos y cuando no hay avisos vigentes ocupa `0 px`. Banner de alto contraste (Claro `#fff3c4`/`#151412`, Oscuro `#352b0d`/`#efede4`) con icono SVG `ICONO_ALERTA` (cero emojis).
- **Pieza 2 · Alerta de último camión:** función pura `alertaUltimoCamion()` en `web/src/estimador.ts` que avisa cuando faltan ≤ 60 min para el cierre de servicio. Se muestra como insignia MIDOT (`#e2b100`/`#151412`) en el detalle de ruta (`Último camión · ~HH:MM`) y en «Cerca de ti» (`Último · ~HH:MM`).
- **Pieza 3 · Buscador inteligente por alias cotidianos:** `REGLAS_ALIAS` en `web/src/calcula-plan.ts` etiqueta lugares reales de zonas u OpenStreetMap con términos cotidianos de SJR (`UAQ`, `terminal`, `seguro`, `itsjr`, `ut`, `galerias`, `ayuntamiento`, `cecati`, `zocalo`, `super`) sin inventar jamás un lugar ni una coordenada.
- **Pieza 4 · Modo Viaje paso a paso (100 % local):** `web/src/modo-viaje.ts` activado desde «Iniciar viaje paso a paso» en el detalle de ruta. Muestra parada actual, progreso y alerta ámbar MIDOT (`Prepárate · Bajas en la siguiente`) cuando falta 1 parada para bajar, con avance manual (≥ 44 px) o por GPS estrictamente dentro del navegador (cero envíos externos). Integrado en `mapa-base.ts` y D-94 (acostado va a la izquierda con `width: var(--lado)`).
- **Control:** pruebas unitarias en `scripts/pruebas/calcula-plan.test.mjs` y `scripts/pruebas/estimador.test.mjs`; suite E2E + auditoría D-93/D-95 en `pruebas-navegador/v021-movilidad.spec.mjs` más `encimes.spec.mjs` y `legible.spec.mjs` en Chrome Móvil y Safari iPhone WebKit. Todos los botones nuevos integrados en la regla única de movimiento D-95 (`translate: 0 -2px` y `none` con `prefers-reduced-motion`).
- **Decidió:** Miguel.
- **Impacta:** `datos/avisos.json`, `scripts/datos-app.mjs`, `web/index.html`, `web/src/avisos.ts`, `web/src/estimador.ts`, `web/src/calcula-plan.ts`, `web/src/calcula.ts`, `web/src/cercana.ts`, `web/src/iconos.ts`, `web/src/mapa-base.ts`, `web/src/modo-viaje.ts`, `web/src/main.ts`, `web/src/estilos.css`, `pruebas-navegador/v021-movilidad.spec.mjs`.

## D-98 · 30 dic 2026 · Desambiguación por zona de SJR, alias ampliados, sugerencia de lugares y analítica anónima sin cookies (v0.22) · EN REVISIÓN
- **Hallazgo real de Miguel (30 dic 2026):** al probar `v0.21` en vivo, buscar `Soriana` mostraba varios resultados sin aclarar cuál es *Soriana Oriente* (`Soriana Súper` en OSM) y buscar `Coppel` no devolvía resultados porque no venía en el corte de 294 lugares de `datos/cache/overpass/lugares-amplio.json`.
- **Desambiguación por zona y búsqueda multi-palabra:** `sectorDePunto(lat, lon)` en `web/src/calcula-plan.ts` etiqueta cada lugar real de OSM con su sector (`Zona Oriente`, `Paseo Central`, `Centro`, `Poniente · Galerías`), visible en cada fila de «Calcula tu ruta». `buscarLugar` soporta búsqueda multi-palabra sobre `nombre + sector + alias` (`Soriana Oriente`, `Soriana Centro`, `Aurrera Central`, `Elektra Oriente`, `Cine Oriente`, `IMSS 7`, `COBAQ 10`, `Comercial Mexicana`, `HEB`, `Farmacia Guadalajara`).
- **Sugerir lugar faltante:** cuando un destino aún no existe en OpenStreetMap (ej. `Coppel`), «Calcula tu ruta» muestra el botón MIDOT `Sugerir «…» anónimamente` (≥ 44 px, regla D-95) que abre el modal de reporte precargado con `Agregar lugar: …` directo al Google Sheet.
- **Analítica anónima sin cookies ($0):** `web/src/analitica.ts` carga el script same-origin de Vercel Web Analytics (`/_vercel/insights/script.js`) únicamente en producción (`*.vercel.app`), respetando `Do Not Track`, sin cookies ni dependencias npm, registrando eventos agregados `ruta_vista` y `modo_viaje_inicio`. Se actualiza el bloque de privacidad de «Acerca de» para total transparencia.
- **Control:** 22/22 pruebas unitarias (`calcula-plan.test.mjs`) + E2E y auditoría D-93/D-95 en `v021-movilidad.spec.mjs` y `feedback.spec.mjs`.
- **Decidió:** Miguel.
- **Impacta:** `web/src/calcula-plan.ts`, `web/src/calcula.ts`, `web/src/feedback.ts`, `web/src/analitica.ts`, `web/src/main.ts`, `web/src/estilos.css`, `web/index.html`, `scripts/pruebas/calcula-plan.test.mjs`, `pruebas-navegador/v021-movilidad.spec.mjs`, `pruebas-navegador/feedback.spec.mjs`.



