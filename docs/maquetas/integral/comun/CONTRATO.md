# Contrato de la maqueta integral (D-77)

Lo comparten todos los módulos. Lo escribió el orquestador; nadie lo cambia sin avisarle.

## Archivos y dueños
| Archivo | Dueño |
|---|---|
| `comun/estimador.js`, `comun/CONTRATO.md` | orquestador |
| `datos/config.js` (valores iniciales) | orquestador; B1 puede editar los EJEMPLO |
| `app.html`, `app.css`, `modulos/rutas.js`, `modulos/estimador-ui.js`, `modulos/autobus.js`, `datos/piloto.js` | subagente B1 (interfaz de ruta) |
| `modulos/calcula.js`, `modulos/calcula.css`, `ficha.html` | subagente B2 (Calcula tu ruta y ficha) |
| `datos/rutas-trazos.js` | subagente A (datos) |
| `index.html` (explicación inicial), capturas, prueba iPhone | orquestador (fase C) |

## Datos: `window.SJDR_RUTAS`
`datos/piloto.js` (3 rutas, mientras) y `datos/rutas-trazos.js` (84 ruta-sentidos, al final) tienen
la MISMA forma. `app.html` carga `rutas-trazos.js` si existe y si no, `piloto.js`.

```js
window.SJDR_RUTAS = {
  generado: '2026-11-26T15:30:00-06:00',
  fuente: 'paradas: qrobus.gob.mx (texto, D-71); puntos: OSM (ODbL); trazo: OSRM al construir',
  etiqueta: 'ESTIMADO · Nivel C',
  rutas: [ {                       // en el orden de routes.txt
    route_id: 'U-001', numero: '001', insignia: 'R1', nombre: 'Pedregoso – Centro',
    sentidos: {
      IDA: {                       // y REGRESO, cada uno con SU propio dato (regla 10)
        estado: 'con trazo' | 'sin trazo',  motivo: '...',
        paradas: [ { orden, numero: 'P-3537', nombre, lat, lon, estado: 'UBICADO'|'APROXIMADO'|'SIN PUNTO' } ],
        trazo: [[lat, lon], ...] | null,
        trazo_origen: 'OSRM' | 'ESQUEMÁTICO',   // ESQUEMÁTICO = líneas rectas entre paradas (piloto)
        largo_m: 1234 | null
      } } } ]
};
```
`lat`/`lon` = null cuando estado = SIN PUNTO.

## Configuración del estimador: `window.SJDR_CONFIG`
Por ruta y sentido. Cada valor es `{ valor, tipo }` con tipo `'POR CAPTURAR'` (valor null),
`'EJEMPLO'` (valor de muestra, siempre se muestra con la palabra EJEMPLO) o `'DATO'` (lo dio Miguel o
el campo, con `fuente` y `fecha`). Hoy no hay ningún `'DATO'`: todo es POR CAPTURAR o EJEMPLO.

```js
{ 'U-001': { unidades, vueltas_dia, horario: { inicio: '05:30', fin: '22:00' },  // por ruta
             IDA: { duracion_min }, REGRESO: { duracion_min } } }               // por sentido
```

## Estimador: `comun/estimador.js` (funciones puras, sin DOM)
- `SJDR_EST.estimar({ config, route_id, sentido, paradasTotal, ordenMiParada, ahora })` →
  `{ mostrable, motivo, tipo, porTramo_s, enRuta_min, frecuencia_min, espera: {min, max}, total: {min, max}, rango: {min, max}, proximo_min, formula }`
  **`rango` es el ÚNICO rango que se muestra** (ficha de parada y Calcula): 0 a una frecuencia.
  `total` es interno (HANDOFF §5.2: tiempo de un camión que sale de la terminal), no se muestra.
  `proximo_min` usa el mismo supuesto que `posicionesBuses` (salidas parejas): el número y el autobús
  del mapa siempre cuadran (lección 3). Se muestra como «≈ N min» junto al rango y la palabra ESTIMADO.
- `SJDR_EST.posicionesBuses({ config, route_id, sentido, ahora })` → `[fraccion 0..1]` sobre el trazo.
Si un insumo es POR CAPTURAR: `mostrable: false` y el motivo dice cuál falta. Si alguno es EJEMPLO:
`tipo: 'EJEMPLO'` y la pantalla lo dice junto al número.
