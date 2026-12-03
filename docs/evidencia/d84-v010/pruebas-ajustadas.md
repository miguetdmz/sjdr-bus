# D-84 · v0.10 · pruebas existentes ajustadas (lección 20)

Ninguna prueba se borró ni perdió un caso: `git diff --diff-filter=D --name-only origin/main -- '*.test.mjs' '*.spec.mjs'` sale vacío.
Las secciones 1 y 2 solo **agregan** líneas (salvo los `import`, que agregan un nombre). **Dos líneas `expect(...)` sí cambiaron, una en
p5-h y otra en p3-i, con el sí de Miguel** (respuestas A y B de D-84, 3 dic, 4:09 pm): están al final, en «Con el sí de Miguel».
(Corregido en el retrabajo H-6 de la revisión independiente, 3 dic, 4:32 pm: antes decía que ningún `expect` se cambió y que p5-h
fallaba; las dos cosas quedaron viejas con las respuestas A y B.)

## 1. Las 38 que tocan la lista de paradas (renglón 13; respuesta 14 de Miguel, 3 dic 2026)
Cambio: se agrega UN paso antes de tocar la lista: abrir «Paradas (N)» con su botón, como la persona. Todo lo que miden sigue igual.
El paso es una ayuda nueva en `pruebas-navegador/v09-ayuda.mjs`:

```js
export async function abrirListaParadas(page) {
  const b = page.locator('#detalle-datos button[aria-controls="lista-paradas"]');
  if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click();
  await page.locator('.linea-paradas').waitFor({ state: 'visible' });
}
```

| Archivo | Dónde se agregó la línea `await abrirListaParadas(page);` | Pruebas que cubre | Cuántas |
|---|---|---|---|
| `v09-fable-a.spec.mjs` | en `abrirFicha()`, antes de tocar `.parada-fila` | fa-01 (5 horas), fa-02 | 6 |
| `v09-fable-a.spec.mjs` | en fa-02b, dentro de `if (r2)`, antes de tocar la fila | fa-02b | 1 |
| `v09-fable-a.spec.mjs` | en fa-07, después de `abrirMenu(page)` y antes de tocar la fila 10 | fa-07 | 1 |
| `v09-fable-b.spec.mjs` | en `abrirFicha()`, antes de tocar `.parada-fila` | fb-01 (2 tamaños), fb-01b, fb-02 (6 tamaños), fb-06 | 10 |
| `v09-fable-d.spec.mjs` | después de `elegirRuta(page, 'U-011')`, antes de tocar la fila 15 | fd-01 (13 tamaños) | 13 |
| `v09-parte4.spec.mjs` | después de `elegirRuta(page, R1)` | p4-c, p4-d | 2 |
| `v09-parte4.spec.mjs` | después de `elegirRuta(page, R1)` y ANTES de `vigilarRed(page)` (así la prueba sigue midiendo solo el toque a la fila) | p4-f | 1 |
| `v09-parte4.spec.mjs` | después de `elegirRuta(page, R1)` | p4-g (4 tamaños) | 4 |
| | | **Total** | **38** |

Diff de una línea (igual en los 4 archivos, más el `import`):
```
-import { fijarHora, mapaQuieto } from './v09-ayuda.mjs';
+import { abrirListaParadas, fijarHora, mapaQuieto } from './v09-ayuda.mjs';
+  await abrirListaParadas(page); // D-84 renglón 13: la lista nace plegada; se abre «Paradas (N)» (respuesta 14 de Miguel)
```

## 2. p5-b, p5-h y p5-k (renglón 4: «Ver en el mapa» ya no abre la ficha)
Cambio: el camino para abrir la ficha. Se deja el toque a «Ver en el mapa» (en teléfono es lo que cierra el menú y deja ver el
mapa) y se agrega el toque a tu parada en el mapa, que es el camino nuevo. En p5-b y p5-k ninguna aserción se tocó; en p5-h cambió
una (ver «Con el sí de Miguel», al final).

```
   await page.locator('.calc-enlace-mapa').click();
+  await page.locator('.calc-pin84.et-parada .calc-et').click(); // D-84 renglón 4 (maqueta aprobada el 3 dic 2026): «Ver en el mapa» ya no abre la ficha; se abre tocando tu parada en el mapa
```

## Resultado (Mac, compilación de v0.10) · HISTÓRICO, antes de las respuestas A y B
Lo de esta sección quedó viejo: con la respuesta A, p5-h ya no falla (pasa con su línea cambiada) y la pregunta de abajo ya se
respondió. Las cifras vigentes están en `verificar-mac-final.txt` y `linux-final.txt`.

Corrida de los 5 archivos tocados (`v09-fable-a`, `-b`, `-d`, `v09-parte4`, `v09-parte5`), salida completa en
`pruebas-ajustadas-mac.txt`: **102 pasan · 1 falla (103 pruebas)**.

- Antes del ajuste (maqueta, `docs/maquetas/d84/pruebas-existentes-maqueta.txt`): las 38 de la lista y p5-b, p5-h y p5-k fallaban
  (41). Después: las 38 pasan, p5-b y p5-k pasan.
- **p5-h sigue fallando y NO se tocó su aserción (lección 20; pregunta para Miguel).** Falla en
  `await expect(page.locator('#segmento input[value="vuelta"]')).toBeChecked();` (Expected: checked · Received: unchecked). Esa
  línea revisaba que «Ver en el mapa» abriera la ruta en **Rutas** con su sentido marcado en el selector Ida/Vuelta de Rutas. Con el
  renglón 4 aprobado, «Ver en el mapa» ya no lleva a Rutas: la ruta se dibuja en Calcula, y el selector de Rutas no se toca, así que
  esa aserción ya no puede cumplirse por el camino nuevo.
  - Diagnóstico (copia temporal fuera del repositorio, con solo esa línea quitada): el resto de p5-h **pasa** (1 de 1): la hoja se
    cierra, la ficha abre la parada de subida con «Vuelta, ruta R11», la barra de abajo se oculta y el número de la ficha es el
    mismo que en Calcula. Lo que p5-h vigila de la regla 10 (el sentido propio) también lo miden R1b y P5 de `d84-pasos.mjs`.
  - Opciones para Miguel (no se aplicó ninguna): (a) cambiar esa línea por la misma regla en el camino nuevo (la ficha dice
    «Vuelta» y en el mapa están las paradas de la vuelta), o (b) que «Ver en el mapa» también marque «Vuelta» en el selector de Rutas
    (cambio de la app que no estaba en la maqueta).

## Con el sí de Miguel (respuestas A y B de D-84, recibidas el 3 dic a las 4:09 pm)
- **p5-h** (`v09-parte5.spec.mjs`): la línea `#segmento input[value="vuelta"]` toBeChecked (y el abrir/cerrar del menú que la rodeaba)
  se cambió por la misma regla en el camino nuevo: las paradas dibujadas en el mapa son exactamente las de la VUELTA de la R11 (mismo
  número y ninguna ajena). Las demás aserciones de p5-h siguen igual. Validación (lección 15): comparando contra la IDA, p5-h falla 1 de
  1; contra la vuelta pasa 1 de 1.
- **p3-i** (`v09-parte3.spec.mjs`): el texto esperado pasa de «Sin autobús ESTIMADO: dato por capturar (unidades)» a «Dato por capturar:
  unidades», el mismo de la ficha (lección 3). Mide lo mismo: que el detalle diga qué dato falta. Pasa 1 de 1.
