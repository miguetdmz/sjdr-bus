# D-86 · Pruebas existentes contra la maqueta (una sola corrida)

Corrida única: `bash scripts/navegador.sh > docs/maquetas/d86/pruebas-existentes-maqueta.txt 2>&1`, con la maqueta compilada en
`web/dist` (`SALIDA=web/dist npx vite build -c docs/maquetas/d86/vite.config.mjs`, código 0; index.html 33e11721b671), 4 dic 2026,
1:58 a 2:41 am (date). Ninguna prueba se editó ni se borró (lección 20).

**Resultado: 394 pruebas · 313 pasan · 81 fallan.** De las 81: **76 por cambio pedido** y **5 por defecto de la maqueta** (los 5
arreglados y confirmados corriendo solo esas pruebas). La verificación de la lección 20 encontró **1 defecto más** (opción A2), también
arreglado y confirmado.

Las pruebas abren la app en `/`, sin parámetros: ven la opción **A1** y **B1** (por omisión).

## Fallas por cambio pedido (76)

| Grupo | Fallan | Por qué falla | Cambio pedido |
|---|---|---|---|
| Cápsula de D-79 (`#cercana .cn-caja`) | 55 | En A1, con ubicación, la cápsula de arriba no se muestra: «Cerca de ti» vive en la hoja de abajo. `v09-parte7` (16), `v09-fable-a` (18), `v09-fable-b` fb-02 (6), `v09-fable-d` fd-01, fd-02 y fd-02b (14), `v09-d81` d81-h (1). | Opción **A1** (ESPEC, «Opciones»: «reemplaza a la cápsula de D-79… cambia D-79») |
| Camión del mapa (`.bus-mapa .bus-mosaico`) | 12 | El camión ya no es el mosaico verde: es el círculo blanco con el logo (`.bus86`). `v09-fable-b` fb-03 (6) y `v09-fable-d` fd-03 (6), se acaban los 30 s buscando el mosaico. | **Renglón 5** («círculo blanco con su icono de camión») |
| Rótulo del camión «R1 · ESTIMADO» | 2 | El rótulo dice «ESTIMADO»; la insignia queda en el título del marcador («Autobús ESTIMADO de la ruta R1»). `v09-parte0` p0-b y `v09-parte3` p3-a. | **Renglón 5** («una etiqueta chica «ESTIMADO»») |
| Espacio zoom → «mi ubicación» (≤ 14 px) | 7 | Con una ruta elegida, cerrar y fijar van entre el zoom y «mi ubicación»: el espacio mide 122 px. `d61` p1–p3 (3), `d62` c1–c3 (2) y a1–a3 acostado (2). | **Renglón 5** (columna cerrar · fijar · ubicarme) |

## Fallas por defecto de la maqueta (5, arregladas)

| Prueba | Defecto | Arreglo | Confirmación (solo esa prueba) |
|---|---|---|---|
| `d62` t2 (girar el teléfono) | Justo al girar, «mi ubicación» quedaba oculta: la revisión de encimados medía la columna en su lugar anterior, «chocaba» con la hoja de A1 y escondía los controles hasta la siguiente revisión (250 ms). | `src/main.ts`: se vuelve a medir al cambiar de parado a acostado (`acostado.addEventListener('change', acomodarEncimados)`). | pasa |
| `v09-parte1` p1-h (320 px) | El detalle se salía de lado (270 > 250): junto a la insignia grande quedaban ~70 px y «Activa tu ubicación» empujaba; con una sola tarjeta «Fuera del horario», la tarjeta medía lo que su texto. | `d86.css`: a menos de 360 px la insignia y los dos puntos van arriba y el texto abajo; la tarjeta única ocupa el ancho y se parte; «Activa tu ubicación» se parte en dos renglones. | pasa (390 y 320) |
| `v09-parte4` p4-g (320 × 658) | El mismo desborde de lado. | El mismo arreglo. | pasa (los 4 tamaños) |
| `v09-parte2` p2-i (320 × 658) | La parada elegida quedaba bajo «mi ubicación»: la columna de botones baja más que en v0.10 y el acomodo de la parada solo dejaba 70 px a la derecha. | `src/main.ts` (`asegurarVisible`): el límite derecho es la orilla izquierda de la columna de botones. | pasa (los 4 tamaños) |
| `v09-parte4` p4-c (ajuste 2.3) | La maqueta cambió los tamaños de letra de los nombres de la línea de paradas (13 px en medio y 14 px en inicio y fin); el renglón 4 no lo pedía (lección 14). | `d86.css`: se quitaron esos tamaños; quedan los de v0.10 (13 px inicio y fin, 9,75 px en medio). | pasa |

## Lección 20: ¿siguen las funciones aprobadas que esas fallas dicen que desaparecieron?

Para no borrar ni editar pruebas, se corrieron las mismas pruebas (sin cambiarlas) contra una copia de la maqueta compilada (fuera de
git) que (1) abre la opción **A2** por omisión, donde la cápsula de D-79 se queda, y (2) le pone al camión nuevo también el nombre de
clase que buscan las pruebas de v0.10 (`.bus-mosaico`), sin cambiar su dibujo ni su lugar. Configuración aparte de Playwright con el
mismo `playwright.config.mjs` de base.

**Resultado: 73 pruebas (las 67 de los dos primeros grupos y las demás de `v09-parte7`) · 53 pasan · 20 fallan.**
- Las 12 del camión (fb-03 y fd-03): **pasan**. La ficha del camión no tapa al camión, también al girar: la función sigue.
- De las 55 de la cápsula: con A2 pasan 35 (la cápsula, el motivo, «llegando», lejos de toda parada, tope de 1,5 km, ESTIMADO y EJEMPLO
  completos en la cápsula plegada, nombre completo abierto, la ✕ de la ficha a la vista, etc.).
- Siguen fallando 20, todas por lo que la opción A2 cambia a propósito («el tablero ya no tiene 2 rutas en letra chica sino las filas
  grandes del renglón 1»): 18 buscan las filas chicas `.cn-fila` y 1 busca «+N rutas más» (`#cercana-mas`; en A2 ya se ven todas las
  rutas y la maqueta lo oculta). Lo que esas pruebas revisaban de fondo (orden por el próximo camión, ESTIMADO y EJEMPLO junto a cada
  tiempo, «dato por capturar» sin número, «llegando», tocar la fila abre ESA ruta en SU sentido con el mismo número, recálculo cada 15 s)
  lo revisan en las filas nuevas los casos R1, R2b y R3a de `probar.mjs` (pasan). **Hueco:** p7-i (recálculo cada 15 s), p7-j (animación
  sin resorte de la cápsula) y p7-l (acostado) no tienen par en `probar.mjs`; no se midieron en las filas nuevas.
- **1 defecto más (A2):** `v09-fable-d` fd-02b (D-80 R-03, «los teléfonos altos no cambian: el aviso de la ruta sigue visible con el
  tablero abierto, 390 × 844»). Con el tablero de A2 a 52vh y una ruta elegida, el zoom y la columna de botones bajaban hasta 858 px (fuera
  de la pantalla) y el aviso «Ver detalle» se escondía. Arreglo en `d86.css`: `.cerca-a2` a `min(36vh, 440px)` (las demás filas se
  deslizan dentro). Confirmado: fd-02b pasa; medido, zoom 463–555, botones 565–723 y el aviso 740–800, visible.
- **Hueco:** fd-02 (teléfonos bajos, 320 × 460 y menores, con el tablero abierto: «nada se encima con el aviso de la ruta») falla con A2
  porque toca una fila chica `.cn-fila`; esa función no se pudo comprobar con las filas nuevas.
- Rótulo «R1 · ESTIMADO» (p0-b, p3-a): la insignia de la ruta sigue en el título del marcador; lo demás que revisa p0-b (el camión a la
  vista con la ficha abierta) no se comprobó aparte.
- Columna de botones (d61, d62): «nada se encima» lo revisa R5c de `probar.mjs` a 320, 390 y 1280 (pasa). **Hueco:** acostado (844 ×
  280 y 844 × 212) no lo revisa `probar.mjs`.
