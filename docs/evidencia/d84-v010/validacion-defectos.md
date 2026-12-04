# D-84 · v0.10 · las pruebas nuevas, validadas con el defecto puesto (lecciones 15 y 17)

Pruebas: `pruebas-navegador/d84-pasos.mjs` (pasos), `d84.spec.mjs` (Chromium: computadora 1280 × 800 y teléfono 320 × 658) y
`d84-iphone.spec.mjs` (WebKit, iPhone 13). 30 pasos: 13 de la parte A (renglones 1, 2, 3, 4, 5, 8, 9), 11 de la parte B (renglones 6,
7, 10, 11, 12, 13, 14, 15) y 6 de las respuestas de Miguel (P1, P3, P5, P9, P10, P15). P10, R7b y R12 son solo de teléfono: en
computadora no se registran. Total: 30 + 30 + 27 = **87 pruebas**.

## 1. Cada respuesta de Miguel con el defecto puesto (`validar-defectos.mjs`, salida en `validacion-defectos-mac.txt`)
El guion regresa SOLO esa respuesta a como estaba en la maqueta, compila (si la compilación no sale con código 0 la corrida no
cuenta), corre ese caso en los 3 equipos y restaura el archivo (comprobado byte a byte). Al final recompila la app buena (código 0).

| Caso | Defecto puesto | Compilación | Con el defecto | Con el arreglo |
|---|---|---|---|---|
| P1 | sin ruta elegida, «Tu parada» es la esquina agrupada | código 0 | **fallan 3 de 3** («antes “Av. Lomas del Pedregoso-Pedregoso”, después “Calle Cuarzo-Pedregoso”») | pasan 3 de 3 |
| P3 | la etiqueta dice solo «Destino» | código 0 | **fallan 3 de 3** («dice “Destino”, no el lugar “Galerías San Juan del Río”») | pasan 3 de 3 |
| P5 | sin «hacia …» junto a Ida/Vuelta | código 0 | **fallan 3 de 3** («la R2 (Ida) no dice “hacia MANDARINA-LA PALMA”») | pasan 3 de 3 |
| P9 | números desde zoom 15 | código 0 | **fallan 3 de 3** («a zoom 15 ya salen números en las paradas (23 de 26)») | pasan 3 de 3 |
| P10 | la ficha desde Calcula sin «Ver indicaciones» | código 0 | **fallan 2 de 2** (solo teléfono) | pasan 2 de 2 |
| P15 | el fondo del detalle con la línea de v0.9 | código 0 | **fallan 3 de 3** («no dice “Sin tiempo estimado todavía”») | pasan 3 de 3 |

Antes del cambio fallaban **17 de 17**; con el cambio pasan 17 de 17.

## 2. Las pruebas de la maqueta, ya como pruebas de la app, contra v0.9 (`probar-contra-v09.sh`, salida en `d84-contra-v09.txt`)
El guion pone de vuelta los 5 archivos de v0.9 en `web/src` (y quita los 3 nuevos de v0.10), compila (código 0, index.html
`0d77d51e1032`), corre las 87 pruebas de `d84.spec.mjs` y `d84-iphone.spec.mjs` y restaura v0.10 (recompilada: código 0).

Contra v0.9: **fallan 87 de 87** (`87 failed`). Con v0.10: pasan (ver `verificar-mac.txt` y `linux.txt`).

## 3. Una falla intermitente de la prueba (no de la app), con la carrera forzada (lección 16)
En la corrida completa de Linux (`linux.txt`), R2 en iPhone WebKit falló 1 vez («tapado: .calc-enlace-mapa»); sola, repetida 3
veces en Linux, pasó 3 de 3 (`linux-r2-repetida.txt`, junto con R3a y R4: 9 de 9). Causa: al elegir la ruta, la hoja de Calcula
se desplaza con animación suave; si el dedo de la prueba buscaba el botón mientras la hoja seguía moviéndose, la animación lo
volvía a sacar de la vista. Arreglo en `pruebas-navegador/d84-pasos.mjs` (`dedo`): espera a que el botón deje de moverse antes y
después de buscarlo (como el ojo de la persona), y si algo lo tapa dice qué es.
Validación (`carrera-forzada-mac.txt`): con la animación alargada a propósito a 2.5 s, el dedo viejo **falla 3 de 3** y el nuevo
**pasa 3 de 3**.
