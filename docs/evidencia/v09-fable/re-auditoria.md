# Re-auditoría D-80 · SJDR Bus v0.9

Auditor: agente Fable. Rama `b3/d77-integral`, HEAD `7869a8d`. App compilada (`npm run build`, código 0) y servida con `vite preview` en el puerto 4331; servidor apagado al terminar. 28 nov 2026, de las 4:37 a las 4:47 am, hora de México. No se arregló nada, sin commit ni push.

> Nota del orquestador (corregida el 28 nov 2026): es un RESUMEN del orquestador del texto que devolvió el auditor, no la copia íntegra; conserva estados, conteos y capturas. El recorrido completo (`capturas/R/`, 29 MB) quedó en `referencias/` (fuera de git).

## Resumen
De los 19 puntos pedidos: **15 CERRADO, 4 PARCIAL (H-05, H-06, H-10, H-12), 0 ABIERTO.** Regresiones o defectos nuevos: **3** (R-01 Menor, R-02 Mayor, R-03 Menor) y 2 observaciones.

Sin regresión en lo vecino: primera pantalla a 390 px (iPhone 13, WebKit) 0 píxeles distintos contra la captura de la primera auditoría (c75ebc7), igual bienvenida, menú, detalle y mapa de la R1 (5 de 5 idénticas, `salidas-R/R-16-primera-pantalla.txt`); girar en 6 teléfonos × 45 estados sin pérdidas ni desbordes; D-79 a 320 px sin encimarse; fichas de parada y camión sin desborde en los 6 teléfonos; 0 «≈ 0 min», 0 códigos P-xxxx, 0 «EN VIVO», 0 tiempos sin ESTIMADO, 0 peticiones a Google/OSRM/Nominatim u otro servidor; animaciones sin pasarse ni retroceder, último cuadro = reposo; consola solo con el aviso conocido de WebKit.

## Tabla por hallazgo
| Hallazgo | Estado | Evidencia (N de M) | Captura |
|---|---|---|---|
| H-01 «≈ 0 min» | CERRADO | «llegando» 5 de 5 teléfonos a las 06:46 y 3 de 3 horas (05:30, 07:09, 22:00); Calcula R11 «llegando»; tablero contra ficha 16 de 16; estimador: 0 de 192 186 momentos con «≈ 0 min» | `capturas/R-H-01-ficha-llegando-0646.png` |
| H-02 horario sin EJEMPLO | CERRADO | «Fuera del horario de servicio (05:30–22:00) EJEMPLO» en ficha, explicación, cápsula y tablero: 5 de 5 horas | `capturas/R-H-02-*.png` |
| H-03 sin límite de distancia | CERRADO | 5 de 5 ubicaciones lejanas: solo «Ninguna parada a menos de 1.5 km»; a 0,9 y 2,5 km sí da parada | `capturas/R-H-03-lejos-cdmx.png` |
| H-04 recorte de ESTIMADO/EJEMPLO | CERRADO | completas a 260, 288 px y letra ×1.3 (3 de 3); a 260 px ya no se lee el nombre (O-R1) | `capturas/R-H-04-*.jpg` |
| H-05 parado bajito como acostado | PARCIAL | la ficha cabe y la ✕ se toca (2 de 2); faltan R-02 y R-03 | `capturas/R-H-05-*.jpg` |
| H-06 «no te acerca» | PARCIAL | R5, R11 y R28 ya no lo dicen (2 de 2); el texto nuevo es falso en 8 de 11 rutas (R-01) | `capturas/R-H-06-calcula-central.png` |
| H-07 camión después del cierre | CERRADO | 22:03, 22:15, 22:19, 22:21 coherentes (4 de 4) | `capturas/R-H-07-parada-10-a-las-2203.png` |
| H-08 motivos distintos de madrugada | CERRADO | 00:10 cápsula y tablero iguales, «2 min ESTIMADO» (1 de 1) | `capturas/R-H-08-capsula-0010.png` |
| H-09 la ✕ se va de la vista | CERRADO | cabecera fija en 6 de 6 teléfonos y a 1024×700 | `capturas/R-H-09-ficha-con-cerrar-a-la-vista.jpg` |
| H-10 (solo el enlace) | PARCIAL (a propósito) | los dos enlaces abren otra pestaña (2 de 2); el pie sigue encima del menú: pregunta para Miguel | `capturas/R-H-10-enlace.png` |
| H-12 la ficha tapa al camión, acostado | PARCIAL | ya acostado y tocar: libre 6 de 6; tocar parado y luego girar: tapado 3 de 6 (iPhone 13 10 px, Galaxy S24 25 px, Galaxy S9+ entero) | `capturas/R-H-12-*.png` |
| H-13 (texto fuera de horario) | CERRADO | «A esta hora no hay servicio: el horario de esta ruta es 05:30–22:00. EJEMPLO» (2 de 2) | `capturas/R-H-13-fuera-de-horario-texto.png` |
| H-14 (tocar «mi ubicación») | CERRADO | tras moverse 1,5 km, tocar el círculo cambia la parada (1 de 1) | `capturas/R-H-14-antes-de-tocar.png`, `salidas-R/06-ubicacion.txt` |
| H-15 teclado | CERRADO | bienvenida con foco y `aria-modal`, 14 de 14 tabuladores dentro, Escape la cierra; menú retiene el foco 8 de 8; Escape cierra la ficha | `capturas/R-H-15-teclado.png` |
| H-16 nombre en el tablero | CERRADO | completo en 2 renglones, 6 de 6 (320 a 440 px) | `capturas/R-H-16-tablero-*.png` |
| O-01 «+N rutas más» | CERRADO | texto gris sin subrayado, 6 de 6 | `capturas/R-H-16-tablero-440.png` |
| O-05 doble toque | CERRADO | menú cerrado 0 de 72 | `salidas-R/R-14-c.txt` |
| O-07 intermunicipales | CERRADO | «Ninguna de sus 12 paradas tiene punto aún: no hay con qué trazar», 4 de 4 | `salidas-R/09-repros.txt` |
| O-09 «~» y «de ti» | CERRADO | «a 70 m de Pedregoso», «≈ 1 min»; con ubicación propia «de ti» (2 de 2) | `salidas-R/03-calcula.txt` |

## Regresiones y defectos nuevos
**R-01 · Menor · «Su final aún no está en el mapa» es falso en 8 de 11 rutas.** Pasos: ubicación de la maqueta → «¿A dónde quieres ir?» → «central» → «Central de Autobuses» → «Tu parada». 11 rutas lo dicen; solo R5, R11 y R28 tienen el final («HIDALGO») sin punto; R1, R2, R4, R12, R14, R19, R25 y R31 tienen su final UBICADO y solo les faltan intermedias. Causa: la condición es `sinPuntoDespues > 0`, no «el final no tiene punto». Efecto: el grupo «sin acercarte» queda casi vacío. 2 de 2. Captura `capturas/R-H-06-calcula-central.png`; texto en `salidas-R/12-consistencia.txt`.

**R-02 · Mayor · A 260×443 la ficha muestra «≈ 12 min» y ESTIMADO queda fuera de la vista.** Adulto mayor, zoom 150 % en iPhone 13 (WebKit). Pasos: «Elegir ruta» → R11 → parada 15. El cuerpo de la ficha mide 37 px visibles de 166; ESTIMADO, EJEMPLO y los enlaces quedan abajo, sin indicio de que se puede deslizar (regla 2). Nuevo por el arreglo de H-05. 1 de 1 a 260×443; a 288×624, 240×520 y 320×460 ESTIMADO sí se ve. Captura `capturas/R-R02-ficha-260x443-sin-ESTIMADO-a-la-vista.png`; medidas en `salidas-R/R-15.txt`.

**R-03 · Menor · Parado y bajito, con el tablero abierto, zoom y «mi ubicación» caen sobre «Ver detalle».** 320×460 y 260×443 (WebKit). Pasos: dar la ubicación → tocar una fila del tablero → cerrar la ficha → abrir el tablero. A 320×460 el zoom se encima 46×50 px y «mi ubicación» 46×35 px con el aviso de la ruta; a 260×443 el tablero tapa 236×54 px del aviso. Nuevo: antes esos tamaños iban como acostado. 2 de 2 tamaños; 0 de 6 en los teléfonos de D-78. Capturas `capturas/R-R03-*.jpg`.

**Observaciones nuevas:** O-R1 · a 260 px la cápsula ya no dice a qué parada se refiere («2 min ESTIMADO · R11 ≈ 12 min»). O-R2 · «1.5 km» con punto; el resto de la app usa coma («42,9 km»).

## Límites
Emulación (motor y tamaño reales, no el teléfono físico); letra ×1.3 emulada. La primera pantalla se comparó contra las capturas de c75ebc7 (para v0.8 vale la medición del equipo). No se repitió el recorrido de las 42 rutas. Tiempo usado: 10 de 45 minutos.

## Cómo repetir
```
npm run build && npx vite preview --port 4331 --strictPort       # en otra terminal
cd docs/evidencia/v09-fable && export CAP_DIR=capturas/R
node 09-repros.mjs a c d e g h
HORAS="05:30,06:46,07:09,22:00,22:03,22:15,00:10" node 01-horas.mjs
PARADA=25 HORAS="22:15,22:19,22:21" node 01-horas.mjs
node R-10-cuenta-cero-min.mjs
node R-14-reauditoria.mjs a b c d e
node 12-consistencia.mjs
node R-15-ficha-260.mjs
VISTA=320x460 DISPOSITIVO="iPhone 13" node 05-matriz.mjs
node 07-compu.mjs
node R-16-comparar.mjs capturas/x00-02-primera.png capturas/R/R00-02-primera.png
```
