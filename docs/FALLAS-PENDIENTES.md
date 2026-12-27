# Fallas pendientes de revisión (se revisan con Miguel el domingo 29 nov 2026)

Esta lista junta las fallas que costaron retrabajo o que Miguel corrigió. No se convierten en lección al momento: se acumulan aquí y el domingo 29 nov 2026 Miguel decide, una por una, si se vuelve lección nueva, si suma una ocurrencia a una lección existente de `CLAUDE.md`, o si se descarta. Pedido por Miguel el 26 nov 2026, 1:57 pm (hora de México).

Cómo se agrega una: la registra un subagente, con fecha y hora sacadas de `TZ=America/Mexico_City date` o de un registro, nunca de memoria. Ninguna se sube a `CLAUDE.md` ni a `standards.md` sin el sí de Miguel.

## F-01 · El visual de aprobación se ató al tipo de cambio, no a lo que se aprueba

- **Fecha:** 25 nov 2026, 11:54 pm (hora del mensaje de Miguel, según el hook `reloj`).
- **Bloque · Tarea:** B3 · R-03 fase 1 (D-76).
- **Qué pasó:** Claude escribió el criterio medible de D-76 y pidió el sí de Miguel solo con texto. Miguel preguntó: «¿Esperando antes de construir siempre generas el visual para mí? ¿Eso no es una lección aprendida?». La regla escrita (D-54, maqueta primero) solo cubre cambios de pantalla; D-76 cambia un dato (puntos en un mapa), así que Claude la aplicó al pie de la letra. Al hacer el visual pedido (mapa en `docs/evidencia/d76/`, 26 nov, 1:21 a 1:26 pm) salió un hallazgo que el texto no mostraba (un punto falso, «SAN JUAN DEL RÍO» → «Unidad Deportiva San Juan del Río»), y Miguel aprobó con dos ajustes.
- **Causa raíz:** la regla de visual se ató al tipo de cambio (pantalla) y no a lo que se aprueba (algo que se ve en un mapa o en pantalla).
- **Lección relacionada en CLAUDE.md:** ninguna numerada (D-54 y la memoria «maqueta primero»).
- **Regla propuesta:** toda aprobación de algo que se ve en un mapa o en pantalla lleva su visual (capturas a 390 y 1280 px), aunque no cambie la app.
- **Control posible:** en el prompt de aprobación, revisar que el mensaje que pide el sí traiga capturas cuando la decisión mueve puntos o pantallas.
- **Estado:** REVISADA (24 dic 2026) — se conserva como lección activa en `LESSONS.md`.

## F-02 · El guion de validación restauró en orden equivocado y dejó un defecto puesto

- **Fecha:** 26 nov 2026, entre la 1:34 pm (primera generación con D-76, según el hook `hora-real`) y la 1:45 pm (`date`, al anotar el resultado en D-76).
- **Bloque · Tarea:** B3 · R-03 fase 1 (D-76).
- **Qué pasó:** el guion `docs/evidencia/d76/validar-defectos.mjs` pone defectos a propósito y luego restaura los archivos. Cuando un defecto cambiaba dos veces el mismo archivo (`scripts/cruces.mjs`), restauraba en el orden equivocado y dejó puesto el primer cambio: el ajuste A quedó desactivado. Lo delató la corrida de control (c2), que falló cuando debía pasar, y los conteos que cambiaron (dudosos de 8 a 4). Se arregló restaurando en orden inverso y comparando al final la huella sha256 de `scripts/cruces.mjs` y `scripts/datos-app.mjs` contra la de antes; se repitió todo desde cero. No llegó a ningún commit.
- **Causa raíz:** el guion de validación no comprobaba que el código quedara igual que antes; la restauración se dio por buena sin medirla.
- **Lección relacionada en CLAUDE.md:** 17 (validación con el defecto puesto que corrió contra otro estado) y 15.
- **Regla propuesta:** todo guion que pone defectos a propósito restaura en orden inverso y termina comparando la huella sha256 de cada archivo tocado contra la de antes; si no coincide, lo dice fuerte.
- **Control posible:** `scripts/validar-defecto.mjs` (ya propuesto en la lección 17) con esa comparación incluida.
- **Estado:** REVISADA (24 dic 2026) — se conserva como lección activa en `LESSONS.md`.

## F-03 · Una prueba de «10 de 10» se hizo en el arnés y no en la app que usará Miguel

- **Fecha:** 26 nov 2026, 5:02 pm (`TZ=America/Mexico_City date` al anotarla).
- **Bloque · Tarea:** B3 · maqueta integral (D-77), `docs/maquetas/integral/`.
- **Qué pasó:** el subagente B2 reportó «Calcula tu ruta» con 10 de 10 pasos en WebKit con iPhone 13 y 0 fallas en sus capturas, pero lo había probado en su arnés (`prueba-calcula.html`), no en `app.html`. La prueba de usuario de la fase C (`docs/evidencia/d77/probar-iphone.mjs`) encontró que en `app.html`, al escribir «centro», no salía ningún lugar: `app.html` no cargaba el catálogo de lugares ni las zonas. También: el rango del próximo camión era distinto en la ficha de parada (1 a 32 min) y en Calcula (0–31 min), y el ✕ de la ficha quedaba bajo el botón de zoom a 390 px.
- **Causa raíz:** se probó la pieza en un arnés propio y no el camino completo por el que el usuario llega a ella en `app.html`; el «10 de 10» medía el arnés.
- **Cómo se detectó:** prueba como usuario desde cero en `app.html`, antes de mandarle nada a Miguel.
- **Arreglo:** en curso por los subagentes B1 y B2 (cargar lugares y zonas en `app.html`, un solo rango `rango` del estimador, reloj compartido, ✕ por encima de los controles, zonas táctiles ≥ 44 px).
- **Lección relacionada en CLAUDE.md:** 5 (se probó un camino que no es el del usuario).
- **Regla propuesta:** todo reporte de pruebas de una pieza dice en qué archivo se corrieron; solo cuentan las hechas en la app integrada (`app.html`), no en un arnés aparte.
- **Control posible:** que la prueba de usuario de la fase C corra antes de aceptar el reporte de cualquier subagente de pantalla.
- **Estado:** RESUELTA EN CI (24 dic 2026) — cubierta por `pruebas-navegador/*.spec.mjs` sobre la app compilada real (`web/dist`) en Chrome Móvil y Safari iPhone WebKit; retirada de `LESSONS.md`.

## F-04 · Una medida de alto se tomó en el tamaño de captura y no en el teléfono real

- **Fecha:** 27 nov 2026, 6:01 pm (`TZ=America/Mexico_City date` al anotarla).
- **Bloque · Tarea:** B3 · maqueta integral (D-77), ajuste 1.
- **Qué pasó:** el subagente de «Calcula tu ruta» midió que la ruta recomendada y su siguiente camión cabían sin scroll a 390×844 (borde 767 ≤ 808) y lo reportó como hecho. La prueba de usuario en WebKit con iPhone 13 (viewport real 390×664) mostró que faltaban 129 px; además, al elegir la ruta, la app cerraba la hoja y el usuario nunca veía las indicaciones.
- **Causa raíz:** se midió en un tamaño de captura (390×844) y no en el alto visible real del teléfono (iPhone 13 en Playwright: 390×664), y la medida se hizo en el arnés de captura, no recorriendo el flujo como usuario.
- **Cómo se detectó:** la prueba de usuario del orquestador (`docs/evidencia/d77/probar-iphone.mjs`, capturas `iphone/17` y `iphone/18`) antes de mostrarle nada a Miguel.
- **Arreglo:** en curso en la misma sesión.
- **Estado:** RESUELTA EN CI (24 dic 2026) — cubierta por `pruebas-navegador/*.spec.mjs` a `320×664` y `390×664` en Chrome Móvil y Safari iPhone WebKit; retirada de `LESSONS.md`.

## F-05 · La CI salió en rojo tres veces por textos que en la Mac cabían justos

- **Fecha:** 26 Dec 2026, 22:26 (`TZ=America/Mexico_City date` al anotarla).
- **Bloque · Tarea:** Entrega 1 del look MIDOT (D-93 y D-94), PR 23.
- **Qué pasó:** la prueba nueva de encimes pasaba en la Mac y fallaba en GitHub Actions. En Linux la misma letra sale cerca de 4 % más ancha y se cortaban «Sin conexión» y «a pie 6 min · 470 m» a 320 px. Se corrigió de uno en uno y cada subida descubrió el siguiente.
- **Causa raíz:** se corrigió el texto que falló sin buscar los demás textos justos, y no se probó con letra más ancha antes de subir.
- **Cómo se detectó:** GitHub Actions. Nada llegó a producción.
- **Arreglo:** se simuló la letra de Linux en la Mac con `size-adjust: 104%` en todas las `@font-face` de `web/dist`, y se corrigieron juntos todos los textos justos.
- **Regla propuesta:** antes de subir un cambio de pantalla, correr `encimes.spec.mjs` una vez con la letra 4 % más ancha, en Chrome y Safari.
- **Control posible:** un comando `npm run navegador:ancha` que lo haga solo.
- **Estado:** PENDIENTE (revisión del domingo).
