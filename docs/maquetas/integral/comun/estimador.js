// D-77 · Estimador de la maqueta integral. Fórmula de HANDOFF §5.2. Funciones puras, sin DOM.
// Todo resultado es ESTIMADO. Si falta un insumo (POR CAPTURAR) no se calcula.
// Si algún insumo es EJEMPLO, el resultado sale con tipo EJEMPLO.
(function (g) {
  'use strict';
  const v = (x) => (x && x.tipo !== 'POR CAPTURAR' && x.valor != null ? x.valor : null);
  const minutos = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

  function insumos(config, route_id, sentido) {
    const c = config[route_id];
    if (!c || !c[sentido]) return { falta: ['configuración de la ruta'] };
    const h = c.horario || {};
    const dato = {
      unidades: v(c.unidades), vueltas_dia: v(c.vueltas_dia),
      inicio: h.tipo === 'POR CAPTURAR' || !h.valor ? null : h.valor.inicio,
      fin: h.tipo === 'POR CAPTURAR' || !h.valor ? null : h.valor.fin,
      dur_ida: v(c.IDA && c.IDA.duracion_min), dur_reg: v(c.REGRESO && c.REGRESO.duracion_min),
    };
    const nombres = { unidades: 'unidades', vueltas_dia: 'vueltas al día', inicio: 'horario de servicio',
      dur_ida: 'duración de IDA', dur_reg: 'duración de REGRESO' };
    const falta = Object.keys(nombres).filter((k) => dato[k] == null).map((k) => nombres[k]);
    const campos = [c.unidades, c.vueltas_dia, h, c.IDA && c.IDA.duracion_min, c.REGRESO && c.REGRESO.duracion_min];
    const tipo = campos.some((x) => x && x.tipo === 'EJEMPLO') ? 'EJEMPLO' : 'ESTIMADO';
    return { dato, falta, tipo };
  }

  // Frecuencia = minutos de servicio / salidas del día en ese sentido.
  // Salidas por sentido = unidades × vueltas al día (una vuelta = IDA + REGRESO).
  function estimar({ config, route_id, sentido, paradasTotal, ordenMiParada, ahora }) {
    const r = insumos(config, route_id, sentido);
    if (r.falta && r.falta.length) return { mostrable: false, motivo: 'Dato por capturar: ' + r.falta.join(', ') };
    const d = r.dato;
    const dur = sentido === 'IDA' ? d.dur_ida : d.dur_reg;
    const servicio = minutos(d.fin) - minutos(d.inicio);
    const t = ahora ? ahora.getHours() * 60 + ahora.getMinutes() : null;
    const fuera = { mostrable: false, motivo: 'Fuera del horario de servicio (' + d.inicio + '–' + d.fin + ')', tipo: r.tipo };
    if (t != null && t < minutos(d.inicio)) return fuera;
    const salidas = d.unidades * d.vueltas_dia;
    const frecuencia = servicio / salidas;
    const tramos = Math.max(1, paradasTotal - 1);
    const porTramo_s = (dur * 60) / tramos;
    const faltan = Math.max(0, ordenMiParada - 1);
    const enRuta = (porTramo_s * faltan) / 60;
    const espera = { min: 0, max: frecuencia };            // rango: de 0 a una frecuencia completa
    const total = { min: Math.round(enRuta), max: Math.round(enRuta + frecuencia) };
    // Rango que se MUESTRA (D-77, consistencia): sin GPS, por tu parada pasa un camión cada
    // «frecuencia»; el siguiente llega entre 0 y una frecuencia. Ficha de parada y Calcula usan este.
    const rango = { min: 0, max: Math.round(frecuencia) };
    // Próximo camión con el MISMO supuesto que la animación (salidas parejas desde el inicio
    // del servicio): así el número y el autobús del mapa siempre cuadran (lección 3).
    let proximo_min = null;
    if (t != null) {
      const desde = t - minutos(d.inicio);                 // minutos desde la primera salida
      const k = Math.max(0, Math.ceil((desde - enRuta) / frecuencia));
      if (k * frecuencia <= servicio) proximo_min = Math.round(k * frecuencia + enRuta - desde);
    }
    // D-80 H-07 (mismo arreglo que web/src/estimador.ts): después del cierre siguen los camiones que salieron antes del
    // cierre; si ya no le falta ninguno a esta parada, sigue «Fuera del horario».
    if (t != null && t > minutos(d.fin) && proximo_min == null) return fuera;
    return {
      mostrable: true, tipo: r.tipo, porTramo_s: Math.round(porTramo_s), enRuta_min: +enRuta.toFixed(1),
      frecuencia_min: +frecuencia.toFixed(1), espera, total, rango, proximo_min,
      formula: [
        `frecuencia = ${servicio} min de servicio ÷ (${d.unidades} unidades × ${d.vueltas_dia} vueltas) = ${frecuencia.toFixed(1)} min`,
        `tiempo por tramo = ${dur} min ÷ ${tramos} tramos = ${Math.round(porTramo_s)} s`,
        `en ruta a tu parada = ${Math.round(porTramo_s)} s × ${faltan} tramos = ${enRuta.toFixed(1)} min`,
        `espera = entre 0 y ${frecuencia.toFixed(0)} min (sin GPS no se sabe dónde va el camión)`,
        `próximo ≈ suponiendo salidas parejas cada ${frecuencia.toFixed(0)} min desde las ${d.inicio}`,
      ],
    };
  }

  // Posiciones ESTIMADAS de los camiones en un sentido: salidas parejas cada «frecuencia»
  // desde el inicio del servicio. Devuelve fracciones 0..1 del recorrido. Nunca EN VIVO.
  function posicionesBuses({ config, route_id, sentido, ahora }) {
    const r = insumos(config, route_id, sentido);
    if (r.falta && r.falta.length) return [];
    const d = r.dato;
    const dur = sentido === 'IDA' ? d.dur_ida : d.dur_reg;
    const servicio = minutos(d.fin) - minutos(d.inicio);
    const frecuencia = servicio / (d.unidades * d.vueltas_dia);
    const t = ahora.getHours() * 60 + ahora.getMinutes() + ahora.getSeconds() / 60 - minutos(d.inicio);
    if (t < 0 || t > servicio + dur) return [];
    const out = [];
    for (let k = Math.max(0, Math.ceil((t - dur) / frecuencia)); k * frecuencia <= Math.min(t, servicio); k++) {
      const f = (t - k * frecuencia) / dur;
      if (f >= 0 && f <= 1) out.push(f);
    }
    return out;
  }

  g.SJDR_EST = { estimar, posicionesBuses, insumos };
})(typeof window !== 'undefined' ? window : globalThis);
