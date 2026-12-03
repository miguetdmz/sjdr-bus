# Hoja de captura · Ruta 24 · datos de choferes (D-82)

Versión 1 · 2 dic 2026, 5:32 pm (hora de México). Primera ruta de prueba: si la R24 queda bien configurada, la misma hoja sirve
para la R2, la R11 y la R43.

**Reglas de la hoja:** sin nombres de choferes, sin números de camión y sin fotos en el repositorio (las fotos se quedan en
`referencias/choferes/`, fuera de git). Todo lo que sale de la tarjeta es un horario **programado**: en la app sigue diciendo
ESTIMADO. Cada sentido lleva sus propios minutos (regla 10).

## 1. Qué ruta es (confirmar)

| En nuestros datos | En la tarjeta |
|---|---|
| U-024 · R24 · Praderas del Sol – Centro | «Ruta 24», sale de Mercado Oriente |
| IDA: 34 paradas, de Prof. Mercedes Camacho (Praderas del Sol) a 5 de Mayo | Mercado Oriente → Retorno → Sale Floresta → Mercado Oriente → KMC (Kimberly Clark) → Guerrero → 5 de Mayo |
| REGRESO: 21 paradas, de 5 de Mayo a Prof. Mercedes Camacho (Praderas del Sol) | 5 de Mayo → Juárez → Intra (Av. Universidad) → Mercado Oriente |

Las dos terminan la ida en **5 de Mayo** y regresan por Benito Juárez y Av. Universidad: parece la misma ruta. La vuelta corta
del principio (Retorno y Sale Floresta) podría ser la vuelta por Av. Gandhi de nuestra lista (paradas 5 a 11). **POR VERIFICAR**
(lección 4: ningún punto se ubica a ojo).

## 2. Lo que ya sale de la tarjeta (lectura de la foto, POR CONFIRMAR)

| Dato | Valor | Cómo salió |
|---|---|---|
| Minutos de la IDA (Mercado Oriente → 5 de Mayo) | **45** | igual en las 5 vueltas de la mañana, que se leen claras |
| Minutos del REGRESO (5 de Mayo → Mercado Oriente) | **25** | de 5 de Mayo a la siguiente salida de Mercado Oriente |
| Vuelta completa de un camión | **70** | 45 + 25; cada salida de Mercado Oriente, 70 min después de la anterior |
| Vueltas completas de ese camión al día | **11** | renglones de la tarjeta; el último solo llega al Retorno (se guarda) |
| Horario de ese camión | primera salida 6:15 am · termina 7:50 pm | encabezado y pie de la tarjeta |

**Por qué el regreso da 25 y no 38:** de 5 de Mayo a Sale Floresta son 38 min, pero los últimos 13 (Mercado Oriente → Retorno →
Sale Floresta) son el principio de la **siguiente** ida: la tarjeta los anota dentro de la ida. Contarlos en las dos es contar
dos veces el mismo tramo, como cargarle el cambio de modelo al lote que sale y también al que entra. Comprobación:
45 + 25 = 70 = una salida cada 70 min. Con 45 + 38 saldrían 83, y la tarjeta dice 70.

## 3. Lo que falta: preguntas para el chofer

1. **¿Cuántos camiones trabajan la ruta 24 entre semana?** (si hay rol del día, contar los renglones de la ruta 24).
2. **¿Cada cuántos minutos sale un camión de Mercado Oriente?** Si se puede, anotar la hora de 3 salidas seguidas.
3. **¿A qué hora sale el primer camión del día y a qué hora sale el último?** (de la ruta, no de un solo camión).
4. **¿Sábado y domingo es igual?** (la tarjeta dice «lunes a viernes»).
5. **¿Dónde está cada punto?** Calle y esquina de: Mercado Oriente, Retorno, Sale Floresta, KMC (Kimberly Clark), Guerrero,
   Juárez e Intra.
6. **¿Pasa por Praderas del Sol y por Av. Gandhi?** Así se confirma que es la R24 de qrobus.gob.mx.
7. **Si se puede, foto de la tarjeta de 1 o 2 camiones más** de la R24: con varias se toma la mediana y se guarda el rango.

## 4. Revisión a prueba de errores (antes de cargar)

**Camiones × minutos entre salidas ≈ vuelta completa (70 min).** Es la ley de Little: lo que hay en la línea = tiempo de ciclo ÷
ritmo de salida.

| Lo que dijo el chofer | Cuenta | ¿Cuadra con 70? |
|---|---|---|
| 10 camiones, uno cada 10 min | 10 × 10 = 100 | **No** |
| 7 camiones, uno cada 10 min | 7 × 10 = 70 | Sí |
| 10 camiones, uno cada 7 min | 10 × 7 = 70 | Sí |

Las preguntas 1 y 2 deciden cuál es. Si no cuadra, el dato entra POR VERIFICAR y no se usa.

## 5. Cómo quedaría la R24 en la app (vista previa, sin aplicar)

El estimador calcula: minutos entre salidas = minutos de servicio ÷ (camiones × vueltas de cada camión). Con el horario de la
tarjeta (6:15 am a 7:50 pm = 815 min) y 11 vueltas:

| Si son… | Minutos entre salidas que calcularía | La ficha diría (parada 1 de la IDA) |
|---|---|---|
| 10 camiones | 815 ÷ 110 = **7.4** | «≈ N min» entre 0 y 7, ESTIMADO |
| 7 camiones | 815 ÷ 77 = **10.6** | «≈ N min» entre 0 y 11, ESTIMADO |

En `datos/estimador/config.json` la R24 pasaría de POR CAPTURAR a DATO, con su fuente («Tarjeta de despacho del operador» o
«Chofer»), la fecha y la huella sha256 de la foto. IDA = 45 y REGRESO = 25, cada uno en su sentido. **No se aplica hasta que
Miguel confirme las preguntas 1 a 3 y dé el sí (D-82).**
