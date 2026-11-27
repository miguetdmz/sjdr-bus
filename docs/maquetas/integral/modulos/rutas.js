// D-77 · Ruta y sentido en el mapa y en el detalle (maqueta integral, B1).
// - Trazo siempre PUNTEADO (estilo D-30: verde azulado #0d7a72 con borde blanco), nunca continuo (regla 8),
//   con «ESTIMADO · Nivel C» a la vista y el origen del trazo dicho tal cual (ESQUEMÁTICO u OSRM).
// - Paradas en orden con su número oficial; cada sentido trae SU conteo, SU duración y SU trazo (regla 10).
//   Cambiar de sentido reemplaza todo: no quedan restos del anterior.
(function (g) {
  'use strict';

  const ICO_PARADAS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><path d="M6 8v8"/></svg>';
  const ICO_BUS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10h14"/><circle cx="9" cy="13.5" r=".7" fill="currentColor"/><circle cx="15" cy="13.5" r=".7" fill="currentColor"/><path d="M8 20v-3M16 20v-3"/></svg>';
  const ICO_RELOJ = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';

  function el(tag, clase, texto) {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto != null) e.textContent = texto;
    return e;
  }
  function icono(svg) { const s = el('span', 'icono'); s.innerHTML = svg; return s; }

  // Etiqueta del tipo de un dato de configuración: POR CAPTURAR / EJEMPLO / DATO.
  function etiquetaTipo(tipo) {
    const clase = tipo === 'EJEMPLO' ? 'ejemplo' : tipo === 'DATO' ? 'dato' : 'captura';
    return el('span', 'etiqueta ' + clase, tipo);
  }

  const puntosDuracion = (min) => Math.max(3, Math.floor(min / 10) + 1);
  const TIPOS = { urbana: 'Urbana', intermunicipal: 'Intermunicipal' };

  function montar({ mapa, L, config, alParada }) {
    const capaTrazo = L.layerGroup().addTo(mapa);
    const capaParadas = L.layerGroup().addTo(mapa);
    let marcadores = new Map();     // orden → marcador
    let realce = null;
    let actual = null;              // { route_id, key, datos }
    let paradasVisibles = true;

    function ruta(route_id) { return (g.SJDR_RUTAS && g.SJDR_RUTAS.rutas || []).find((r) => r.route_id === route_id) || null; }
    // Los datos del sentido pedido; nunca los del otro (regla 10). null = «recorrido en verificación».
    function sentido(route_id, key) {
      const r = ruta(route_id);
      return r && r.sentidos && r.sentidos[key] && r.sentidos[key].paradas && r.sentidos[key].paradas.length ? r.sentidos[key] : null;
    }

    function iconoParada(p, n) {
      const extremo = p.orden === 1 ? ' inicio' : p.orden === n ? ' fin' : '';
      return L.divIcon({ className: 'parada-num' + extremo, html: '<span>' + p.orden + '</span>', iconSize: [44, 44], iconAnchor: [22, 22] });
    }

    function limpiar() {
      capaTrazo.clearLayers(); capaParadas.clearLayers();
      marcadores = new Map(); realce = null; actual = null;
    }

    // Dibuja el trazo punteado y las paradas con punto de ese sentido. Devuelve { limites } o null.
    function dibujar(route_id, key) {
      limpiar();
      const d = sentido(route_id, key);
      actual = { route_id, key, datos: d };
      if (!d) return null;
      const limites = [];
      if (d.estado === 'con trazo' && d.trazo && d.trazo.length > 1) {
        // Borde blanco y encima el trazo verde azulado, los dos PUNTEADOS (nunca línea continua).
        L.polyline(d.trazo, { color: '#ffffff', weight: 9, opacity: 1, dashArray: '10 9', lineCap: 'butt', interactive: false, className: 'trazo-borde' }).addTo(capaTrazo);
        L.polyline(d.trazo, { color: '#0d7a72', weight: 5, opacity: 1, dashArray: '10 9', lineCap: 'butt', interactive: false, className: 'trazo-punteado' }).addTo(capaTrazo);
        d.trazo.forEach((p) => limites.push(p));
      }
      const n = d.paradas.length;
      for (const p of d.paradas) {
        if (p.lat == null) continue;
        const m = L.marker([p.lat, p.lon], {
          icon: iconoParada(p, n), keyboard: true, zIndexOffset: 400,
          title: 'Parada ' + p.orden + ': ' + p.nombre, alt: 'Parada ' + p.orden + ': ' + p.nombre,
        });
        m.on('click', () => alParada && alParada(p.orden));
        marcadores.set(p.orden, m);
        if (paradasVisibles) m.addTo(capaParadas);
        if (!limites.length || d.estado !== 'con trazo') limites.push([p.lat, p.lon]);
      }
      return { limites, trazo: d.trazo, paradas: d.paradas, origen: d.trazo_origen };
    }

    function resaltar(orden) {
      if (realce) { capaParadas.removeLayer(realce); realce = null; }
      marcadores.forEach((m, o) => { const e = m.getElement(); if (e) e.classList.toggle('elegida', o === orden); });
      document.querySelectorAll('.parada-fila[aria-current]').forEach((b) => b.removeAttribute('aria-current'));
      const fila = document.querySelector('.parada-fila[data-orden="' + orden + '"]');
      if (fila) fila.setAttribute('aria-current', 'true');
    }

    function alternarParadas(visibles) {
      paradasVisibles = visibles == null ? !paradasVisibles : visibles;
      marcadores.forEach((m) => (paradasVisibles ? m.addTo(capaParadas) : capaParadas.removeLayer(m)));
      return paradasVisibles;
    }
    function puntoParada(orden) { const m = marcadores.get(orden); return m ? m.getLatLng() : null; }

    // ── Detalle en el menú ────────────────────────────────────────────────
    function filaDetalle(clase, dato, contenido) {
      const grupo = el('div', 'fila ' + clase);
      const dt = el('dt', 'solo-lector', dato);
      const dd = el('dd');
      dd.append(...contenido);
      grupo.append(dt, dd);
      return grupo;
    }

    function pintarDetalle(cont, entrada, key) {
      cont.replaceChildren();
      const lista = el('dl', 'detalle-filas');
      const d = sentido(entrada.route_id, key);
      const fila1 = el('div', 'fila-doble');
      fila1.append(filaDetalle('fila-tipo', 'Tipo', [el('span', 'chip-tipo', TIPOS[entrada.tipo])]));
      if (d) fila1.append(filaDetalle('fila-paradas', 'Paradas', [icono(ICO_PARADAS), el('span', 'valor', String(d.paradas.length)), ' paradas']));
      lista.append(fila1);

      const c = config[entrada.route_id];
      const dur = c && c[key] && c[key].duracion_min;
      const durFila = [];
      if (dur && dur.tipo !== 'POR CAPTURAR' && dur.valor != null) {
        const linea = el('span', 'linea-duracion');
        linea.append(icono(ICO_BUS));
        for (let i = 0; i < puntosDuracion(dur.valor); i++) linea.append(el('span', 'punto'));
        linea.append(icono(ICO_BUS));
        durFila.push(linea, el('span', 'valor', dur.valor + ' min'), etiquetaTipo(dur.tipo));
      } else {
        durFila.push(icono(ICO_BUS), el('span', 'valor', 'Duración: dato por capturar'), etiquetaTipo('POR CAPTURAR'));
      }
      lista.append(filaDetalle('fila-duracion', 'Duración del recorrido en este sentido', durFila));

      const h = c && c.horario;
      const hFila = [icono(ICO_RELOJ)];
      if (h && h.tipo !== 'POR CAPTURAR' && h.valor) hFila.push(el('span', 'valor', h.valor.inicio + ' a ' + h.valor.fin), etiquetaTipo(h.tipo));
      else hFila.push(el('span', 'valor', 'Horario: dato por capturar'), etiquetaTipo('POR CAPTURAR'));
      lista.append(filaDetalle('fila-horario', 'Horario de servicio', hFila));
      cont.append(lista);

      if (!d) {
        const aviso = el('div', 'en-verificacion');
        aviso.append(el('b', null, 'Recorrido en verificación'));
        aviso.append(el('p', null, 'Todavía no hay paradas ni trazo de esta ruta en la maqueta. No se dibuja nada hasta tener el dato: no se inventa.'));
        cont.append(aviso);
        cont.append(pie(null));
        return;
      }

      // Trazo: etiqueta de nivel y origen dichos tal cual.
      const traz = el('div', 'trazo-info');
      const e1 = el('div', 'trazo-etiquetas');
      e1.append(el('span', 'etiqueta', 'ESTIMADO · Nivel C'));
      if (d.estado === 'con trazo') e1.append(el('span', 'etiqueta ' + (d.trazo_origen === 'ESQUEMÁTICO' ? 'esq' : 'osrm'), d.trazo_origen === 'ESQUEMÁTICO' ? 'ESQUEMÁTICO' : 'calles OSM (OSRM)'));
      traz.append(e1);
      const con = d.paradas.filter((p) => p.lat != null).length;
      let txt;
      if (d.estado !== 'con trazo') txt = 'Sin trazo: ' + (d.motivo || 'falta el dato') + '.';
      else if (d.trazo_origen === 'ESQUEMÁTICO') txt = 'Trazo punteado ESQUEMÁTICO: ' + d.motivo + '. No sigue las calles ni es el recorrido real.';
      else txt = 'Trazo punteado ESTIMADO sobre calles de OpenStreetMap, calculado al construir el dato (no durante el uso). ' + con + ' de ' + d.paradas.length + ' paradas con punto; las SIN PUNTO no entran al trazo.';
      traz.append(el('p', null, txt));
      cont.append(traz);

      // Paradas en orden con su número oficial.
      const det = el('details', 'paradas-lista');
      det.open = true;
      det.append(el('summary', null, 'Paradas en orden · ' + d.paradas.length));
      const ol = el('ol');
      for (const p of d.paradas) {
        const li = el('li');
        const b = el('button', 'parada-fila');
        b.type = 'button'; b.dataset.orden = String(p.orden);
        b.setAttribute('aria-label', 'Parada ' + p.orden + ': ' + p.nombre + ', ' + p.numero + ', ' + p.estado);
        b.append(el('span', 'ord', String(p.orden)));
        const t = el('span', 'pf-texto');
        t.append(el('b', null, p.nombre));
        t.append(el('small', null, p.numero + ' · ' + p.estado));
        b.append(t);
        b.addEventListener('click', () => alParada && alParada(p.orden));
        li.append(b);
        ol.append(li);
      }
      det.append(ol);
      cont.append(det);
      cont.append(pie(d));
    }

    function pie(d) {
      const p = el('div', 'detalle-pie');
      p.append(el('span', 'etiqueta', 'Nivel C'));
      p.append(el('p', 'detalle-aviso', 'Datos en proceso de validación'));
      if (d) p.append(el('p', 'detalle-aviso', 'Paradas oficiales por sentido; el punto en el mapa es ESTIMADO (OpenStreetMap). Las que dicen SIN PUNTO no se dibujan.'));
      return p;
    }

    return {
      sentido, ruta, dibujar, limpiar, resaltar, alternarParadas, puntoParada, pintarDetalle, etiquetaTipo,
      actual: () => actual,
      paradasVisibles: () => paradasVisibles,
    };
  }

  g.SJDR_RUTAS_UI = { montar, etiquetaTipo, el };
})(window);
