# v0.10 (D-84) · lista de retrabajo

Hallazgos de la revisión de especificación independiente (revisor-spec con Fable, 3 dic 2026, recibida a las 4:17 pm), antes del commit.
Veredicto: DEVUELTO. Los 15 renglones y las 18 respuestas cumplen leyendo el código; quedan estos:

| # | Hallazgo | Gravedad | Qué se hace |
|---|---|---|---|
| H-1 | Con salida «Tu ubicación» y destino, ir a Rutas, elegir la R1 y tocar «mi ubicación» recalcula la consulta, quita la R1 y redibuja tu parada y destino (`main.ts` ponerYo → `calcula.usarYo` → `calcular` → `quitarRutaDeRutas`). Contradice el renglón 3 y la respuesta 6 (solo escribir un destino quita la ruta). Ninguna prueba lo cubre. | mayor | Arreglo + prueba nueva validada con el defecto (lección 15) |
| H-2 | Falta la corrida completa (Mac y Linux) después de A, B y C. | bloquea cierre | Se repite al terminar el retrabajo |
| H-3 | La puerta de calidad ahora exige WebKit (prueba de iPhone en `npm run verificar` y en GitHub Actions); es la propuesta de control de la lección 5 y no tiene el sí de Miguel. | pregunta | Pregunta a Miguel |
| H-4 | Sin ruta elegida, la indicación 2 dice «Ahí puedes tomar: R2 · R5 · R39…», pero R5, R39… paran en otra parada de la esquina (mismo problema que C). | pregunta | Pregunta a Miguel |
| H-5 | Volver a elegir la misma ruta deja la lista de paradas abierta (el renglón 13 dice que nace plegada). | menor | Arreglo + prueba |
| H-6 | `pruebas-ajustadas.md` y DECISIONES aún dicen que ningún `expect` cambió y que p5-h falla. | menor | Se corrigen |
| H-7 | `irARuta` en el montaje de Calcula y `S.abierta` quedaron sin uso. | trivial | Se quitan |

## Cierre del retrabajo (revisado por el orquestador, 3 dic, 5:43 pm)
H-1, H-4, H-5 arreglados con prueba nueva (con el defecto: 9 fallan de 9; con el arreglo: 9 pasan; `retrabajo-con-defecto-mac.txt`,
`retrabajo-con-arreglo-mac.txt`). H-6 y H-7 corregidos. H-3 con el sí de Miguel. Puerta completa: Mac 394 de 394 (`verificar-mac-final.txt`,
gitleaks sin fugas) y Linux con la letra de GitHub 394 de 394 (`linux-final.txt`). Pregunta abierta para Miguel: con la R1 elegida en
Rutas, cambiar la salida dentro de Calcula («Salgo de otro lugar» o «Usar mi ubicación») sí quita la R1 (caminos A y B).
