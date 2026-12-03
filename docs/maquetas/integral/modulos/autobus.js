// D-77 · Autobús ESTIMADO sobre el trazo (maqueta integral, B1).
// Ajuste 1 (Miguel, 27 nov 2026): el camión del mapa se ve como el botón de paradas: el MISMO dibujo de
// camión (SJDR_PROXIMO.ICONO_BUS, de línea y de un solo color) en BLANCO dentro de un mosaico redondeado
// verde (#0d7a72) con sombra suave (cambia Q-3 solo para el autobús del mapa). Se distingue por su insignia
// de ruta. Va marcado ESTIMADO (pastilla pegada al mosaico) y nunca dice que sea en tiempo real (regla 2):
// sale de la configuración (unidades, vueltas, horario, duración), no de un GPS.
// Las fracciones salen de SJDR_EST.posicionesBuses (el mismo supuesto que el «Próximo camión» del
// estimador: lección 3 global, el número y el camión cuadran). Como el estimador reparte el tiempo en
// tramos iguales entre paradas, la fracción de TIEMPO se convierte a distancia por tramos entre las
// paradas que tienen punto (si fuera una sola regla de tres sobre toda la distancia, el camión pasaría
// por la parada a una hora distinta de la que dice el número).
// Animación: la posición se calcula del reloj en cada cuadro (sin resorte, sin pasarse del destino); al
// llegar al final se queda en la última parada y se desvanece (el último cuadro es el reposo).
(function (g) {
  'use strict';

  // ── Reloj de la demostración ──────────────────────────────────────────────
  // Real por omisión. Se puede fijar una hora, congelar o acelerar para ver el camión moverse.
  const reloj = {
    _ancla: performance.now(), _virtual: Date.now(), _vel: 1, _congelado: false,
    ahora() {
      const ms = this._congelado ? this._virtual : this._virtual + (performance.now() - this._ancla) * this._vel;
      return new Date(ms);
    },
    _reanclar() { this._virtual = this.ahora().getTime(); this._ancla = performance.now(); },
    fijar(hhmm) {
      const [h, m] = hhmm.split(':').map(Number);
      const d = new Date(); d.setHours(h, m, 0, 0);
      this._virtual = d.getTime(); this._ancla = performance.now();
    },
    velocidad(v) { this._reanclar(); this._vel = v; },
    congelar(b) { this._reanclar(); this._congelado = !!b; },
    ahoraReal() { this._virtual = Date.now(); this._ancla = performance.now(); this._vel = 1; this._congelado = false; },
    get vel() { return this._vel; }, get congelado() { return this._congelado; },
    hhmm() { const d = this.ahora(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); },
  };

  // El dibujo del camión es el del componente compartido (comun/proximo.js), no una copia.
  const ICONO_BUS = () => g.SJDR_PROXIMO.ICONO_BUS;

  const rad = Math.PI / 180;
  function metros(a, b) {
    const dLa = (b[0] - a[0]) * rad, dLo = (b[1] - a[1]) * rad;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLo / 2) ** 2;
    return 12742000 * Math.asin(Math.sqrt(h));
  }

  // Camino: distancias acumuladas del trazo y anclas (fracción de tiempo → distancia).
  function armarCamino(trazo, paradas) {
    const cum = [0];
    for (let i = 1; i < trazo.length; i++) cum.push(cum[i - 1] + metros(trazo[i - 1], trazo[i]));
    const total = cum[cum.length - 1];
    const n = paradas.length;
    const anclas = [{ tf: 0, d: 0 }];
    let desde = 0;
    for (const p of paradas) {
      if (p.lat == null) continue;
      // Vértice del trazo más cercano a la parada, buscando solo hacia adelante (el trazo va en orden).
      let mejor = desde, md = Infinity;
      for (let i = desde; i < trazo.length; i++) {
        const dd = metros(trazo[i], [p.lat, p.lon]);
        if (dd < md) { md = dd; mejor = i; }
      }
      desde = mejor;
      const tf = n > 1 ? (p.orden - 1) / (n - 1) : 0;
      const prev = anclas[anclas.length - 1];
      if (tf > prev.tf) anclas.push({ tf, d: Math.max(prev.d, cum[mejor]) });
    }
    const ult = anclas[anclas.length - 1];
    if (ult.tf < 1) anclas.push({ tf: 1, d: Math.max(ult.d, total) });
    return { trazo, cum, total, anclas };
  }

  function puntoEn(camino, d) {
    const { trazo, cum } = camino;
    if (d <= 0) return trazo[0];
    if (d >= camino.total) return trazo[trazo.length - 1];
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const t = (d - cum[i - 1]) / Math.max(1e-9, cum[i] - cum[i - 1]);
    return [trazo[i - 1][0] + (trazo[i][0] - trazo[i - 1][0]) * t, trazo[i - 1][1] + (trazo[i][1] - trazo[i - 1][1]) * t];
  }

  function posicion(camino, f) {
    const a = camino.anclas;
    const x = Math.min(1, Math.max(0, f));
    let i = 1;
    while (i < a.length - 1 && a[i].tf < x) i++;
    const t = (x - a[i - 1].tf) / Math.max(1e-9, a[i].tf - a[i - 1].tf);
    return puntoEn(camino, a[i - 1].d + (a[i].d - a[i - 1].d) * Math.min(1, Math.max(0, t)));
  }

  const SUAVE_MS = 450;
  const sale = (t) => 1 - Math.pow(1 - t, 3); // sin resorte: nunca pasa de 1

  function montar({ mapa, L, config, est, alToque }) {
    let ctx = null;           // { route_id, sentido, insignia, camino, nParadas }
    let buses = [];           // { m, el, target, v, ganar:{desde,t0}|null, saliendo }
    let raf = 0, ultimoCambio = 0, rank = false, capa = L.layerGroup().addTo(mapa);

    function rotulo(insignia) { return insignia + ' · ESTIMADO'; }
    function icono(insignia) {
      return L.divIcon({
        className: 'bus-mapa', iconSize: [44, 44], iconAnchor: [22, 22],
        html: '<span class="bus-mosaico bus-mosaico-mapa" aria-hidden="true">' + ICONO_BUS() + '</span><span class="bus-rotulo">' + rotulo(insignia) + '</span>',
      });
    }
    function nuevo(f) {
      const m = L.marker(posicion(ctx.camino, f), {
        icon: icono(ctx.insignia), keyboard: true, zIndexOffset: 800,
        title: 'Autobús ESTIMADO de la ruta ' + ctx.insignia, alt: 'Autobús ESTIMADO de la ruta ' + ctx.insignia,
      }).addTo(capa);
      const b = { m, el: m.getElement(), target: f, v: f, ganar: null, saliendo: false };
      if (b.el) { b.el.style.opacity = '0'; requestAnimationFrame(() => b.el && (b.el.style.opacity = '1')); }
      m.on('click', () => alToque && alToque(info(b)));
      return b;
    }
    function quitar(b) {
      b.saliendo = true;
      if (b.el) b.el.style.opacity = '0';
      setTimeout(() => capa.removeLayer(b.m), 520);
    }
    function info(b) {
      const n = ctx.nParadas;
      const f = Math.min(1, Math.max(0, b.target));
      const sig = Math.min(n, Math.max(1, Math.ceil(f * (n - 1)) + 1));
      return { route_id: ctx.route_id, sentido: ctx.sentido, insignia: ctx.insignia, fraccion: f, siguiente: sig, nParadas: n };
    }

    function cuadro() {
      raf = requestAnimationFrame(cuadro);
      if (!ctx) return;
      const ahora = reloj.ahora();
      const fs = est.posicionesBuses({ config, route_id: ctx.route_id, sentido: ctx.sentido, ahora }).sort((a, b) => b - a);
      const vivos = buses.filter((b) => !b.saliendo).sort((a, b) => b.target - a.target);
      const usados = new Set();
      const nuevosB = [];
      if (rank) {
        // Tras cambiar la configuración: por orden (el más adelantado con el más adelantado).
        fs.forEach((f, i) => {
          const b = vivos[i];
          if (b) { usados.add(b); b.ganar = { desde: b.v, t0: performance.now() }; b.target = f; nuevosB.push(b); }
          else nuevosB.push(nuevo(f));
        });
        rank = false;
      } else {
        for (const f of fs) {
          let mejor = null, md = 0.12;
          for (const b of vivos) { if (usados.has(b)) continue; const dd = Math.abs(b.target - f); if (dd <= md) { md = dd; mejor = b; } }
          if (mejor) { usados.add(mejor); mejor.target = f; nuevosB.push(mejor); }
          else nuevosB.push(nuevo(f));
        }
      }
      // El que ya llegó al final se queda en la última parada y se desvanece (sin salto ni resorte).
      for (const b of vivos) if (!usados.has(b)) { if (b.target > 0.9) b.m.setLatLng(posicion(ctx.camino, 1)); quitar(b); }
      buses = nuevosB;
      const t = performance.now();
      for (const b of buses) {
        let v = b.target;
        if (b.ganar) {
          const w = (t - b.ganar.t0) / SUAVE_MS;
          if (w >= 1) b.ganar = null; else v = b.ganar.desde + (b.target - b.ganar.desde) * sale(w);
        }
        b.v = v;
        b.m.setLatLng(posicion(ctx.camino, v));
      }
    }

    function limpiar() { buses.forEach((b) => capa.removeLayer(b.m)); buses = []; }

    return {
      // trazo = [[lat,lon]...]; paradas = las de ese sentido (para ubicar las anclas por tramos).
      mostrar({ route_id, sentido, insignia, trazo, paradas }) {
        limpiar(); cancelAnimationFrame(raf);
        if (!trazo || trazo.length < 2) { ctx = null; return; }
        ctx = { route_id, sentido, insignia, camino: armarCamino(trazo, paradas), nParadas: paradas.length };
        raf = requestAnimationFrame(cuadro);
      },
      detener() { limpiar(); ctx = null; cancelAnimationFrame(raf); },
      // La configuración cambió: el camión se acomoda sin brincar.
      refrescar() { rank = true; },
      // Para pruebas y capturas: posiciones actuales (fracción de tiempo) y su punto en el mapa.
      estado() { return buses.filter((b) => !b.saliendo).map((b) => ({ fraccion: b.target, punto: posicion(ctx.camino, b.target) })); },
      infos() { return ctx ? buses.filter((b) => !b.saliendo).map(info) : []; },
      camino() { return ctx && ctx.camino; },
      posicion: (f) => ctx && posicion(ctx.camino, f),
    };
  }

  g.SJDR_AUTOBUS = { reloj, montar, _armarCamino: armarCamino, _posicion: posicion };
})(window);
