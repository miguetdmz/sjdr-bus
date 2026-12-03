# D-79 · Validación de la maqueta «Tu parada más cercana» (27 nov 2026)

Todo lo de abajo es salida real de los guiones de esta carpeta (se corren desde la raíz del repositorio).

## Pruebas de usuario (solo toques) · `probar-cercana.mjs`
- iPhone 13 (WebKit, 390×664, con segunda parte a 320 px): **pasan 45, fallan 0**.
- Pixel 7 (Chromium, 412×839): **pasan 45, fallan 0**.
- Matriz D-78 (`bash docs/evidencia/d77/probar-telefonos.sh`), con la cápsula ya montada: 6 teléfonos, **30 pasan y 0 fallan en cada uno**; «Teléfonos con alguna falla: 0 de 6».

## Lecciones 15 y 17: la prueba con el defecto puesto debe FALLAR
El defecto se sirve como copia de `cercana.js` con el error puesto (el archivo real no se toca; no hay compilación: es HTML/JS directo, así que la copia sirve lo que se puso).
- `DEFECTO=cero` (el tablero muestra el 0 en vez de «llegando»): **antes fallaban 3 de 45** (pasos 12, 18 y 23); sin defecto, 0 de 45.
- `DEFECTO=sin-dato-numero` (una ruta sin dato recibe «≈ 7 min»): **antes fallaban 4 de 45** (pasos 23, 28, 38 y 39); sin defecto, 0 de 45.
- Nota honesta: con el defecto «cero» la primera versión del paso 18 (buscaba solo el texto «≈ 0 min») no lo veía, porque la hoja de estilos oculta «≈» y «min» cuando el valor es menor a 1; el paso 12 sí lo atrapó. Se reforzó el paso 18 (ahora busca también un «0» suelto en una fila) y se repitió: 3 de 45.

## Lección 5: el último cuadro = el reposo · `medir-animacion.mjs`
Reloj de la demo congelado, captura de la caja del módulo al terminar TODAS las animaciones y otra 1 s después; comparación byte por byte de las capturas PNG (sin dependencias nuevas):
- entrada del tablero (9 animaciones en curso al tocar): **0 bytes distintos**.
- abrir, plegar y abrir otra vez: mismo dibujo de reposo, **0 bytes distintos**.
- número que rueda y filas que se reacomodan (5 animaciones al cambiar): **0 bytes distintos**; queda 1 sola pieza por número (la vieja se quita).
Curvas: `cubic-bezier(.2,.8,.2,1)` (ease-out, ningún valor pasa de 1: sin resorte). Con `prefers-reduced-motion` no hay animación (transiciones y animaciones fuera).

## Lección 14: la primera pantalla no se mueve · `primera-pantalla.mjs`
Contra una copia del `app.html` anterior (commit e0e5076), bienvenida cerrada, sin ubicación, bytes de la captura:
- `?alt=sin-pill`: **idéntica** a 390×844, 1280×800 y 844×390.
- Por defecto: difiere solo por la pill «Activa tu ubicación».
`app.css` no se tocó.
