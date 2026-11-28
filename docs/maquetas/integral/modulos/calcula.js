// D-77 · «Calcula tu ruta» de la maqueta integral (D-72 A, B y C). Módulo de B2.
// Contrato: window.montarCalcula(contenedor, { mapa, rutas, config, est, irARuta [, lugares, zonas, ahora] }).
// Lee solo la forma de comun/CONTRATO.md (SJDR_RUTAS, SJDR_CONFIG, SJDR_EST). Sin red: ni OSRM, ni
// Nominatim, ni Overpass, ni servicios de mapas de terceros (reglas 6 y 7). Toda distancia es en línea recta y ESTIMADA.
// Como el checador de una línea: primero se halla UNA parada, luego qué rutas pasan por ella, luego a
// dónde te deja cada una. Si no hay ruta directa lo dice; no inventa un transbordo.
(function (g) {
  'use strict';

  // ───────────── Constantes (supuestos, todos ESTIMADOS) ─────────────
  const CAMINA_M_MIN = 80;        // ≈ 4.8 km/h
  const RADIO_SALIDA_M = 1500;    // hasta dónde se busca una parada desde donde estás
  const RADIO_DESTINO_M = 1000;   // hasta dónde se acepta bajarse de tu destino (RADIO_CERCA_M de D-53)
  const MISMA_PARADA_M = 60;      // dos paradas con punto a 60 m o menos son la misma parada
  const CAMINAR_MEJOR_M = 400;    // si el destino está a 400 m o menos, mejor caminar
  const VISIBLES = 5;             // lista de lugares: 5 y «Ver 5 más» (D-56 f2, aprobada)

  // ───────────── Lógica pura (se prueba sin navegador) ─────────────
  const rad = Math.PI / 180;
  function distancia(a, b) {
    const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * 6371000 * Math.asin(Math.sqrt(h));
  }
  const norm = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const listaRutas = (r) => (Array.isArray(r) ? r : (r && r.rutas) || []);

  // Una parada = un grupo de paradas con punto a ≤ MISMA_PARADA_M (misma esquina en varias rutas).
  function agruparParadas(rutas) {
    const grupos = [];
    for (const ruta of listaRutas(rutas)) {
      for (const sentido of ['IDA', 'REGRESO']) {
        const s = ruta.sentidos && ruta.sentidos[sentido];
        if (!s) continue;
        for (const p of s.paradas || []) {
          if (p.lat == null || p.lon == null) continue;
          let gr = grupos.find((x) => distancia(x, p) <= MISMA_PARADA_M);
          if (!gr) { gr = { lat: p.lat, lon: p.lon, miembros: [], nombres: new Map() }; grupos.push(gr); }
          gr.miembros.push({ ruta, sentido, parada: p });
          gr.nombres.set(p.nombre, (gr.nombres.get(p.nombre) || 0) + 1);
        }
      }
    }
    for (const gr of grupos) {
      gr.nombre = [...gr.nombres.entries()].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0];
      const n = gr.miembros.length;
      gr.lat = gr.miembros.reduce((a, m) => a + m.parada.lat, 0) / n;
      gr.lon = gr.miembros.reduce((a, m) => a + m.parada.lon, 0) / n;
    }
    return grupos;
  }

  // Resultado: { tipo: 'directa' | 'sin-directa' | 'caminar' | 'sin-parada', ... }
  function planear({ rutas, origen, destino, grupos }) {
    const todas = listaRutas(rutas);
    const sentidosTotal = todas.length * 2;
    const conPunto = todas.reduce((a, r) => a + ['IDA', 'REGRESO'].filter((s) => r.sentidos && r.sentidos[s] &&
      (r.sentidos[s].paradas || []).filter((p) => p.lat != null).length >= 2).length, 0);
    const rutasConPunto = todas.filter((r) => ['IDA', 'REGRESO'].some((s) => r.sentidos && r.sentidos[s] &&
      (r.sentidos[s].paradas || []).filter((p) => p.lat != null).length >= 2)).length;
    const base = { origen, destino, sentidosTotal, sentidosConPunto: conPunto, rutasConPunto, directaMetros: distancia(origen, destino) };
    if (base.directaMetros <= CAMINAR_MEJOR_M) return { ...base, tipo: 'caminar' };
    const G = grupos || agruparParadas(rutas);
    const cercaSalida = G.map((gr) => ({ gr, m: distancia(origen, gr) })).filter((x) => x.m <= RADIO_SALIDA_M).sort((a, b) => a.m - b.m);
    if (!cercaSalida.length) return { ...base, tipo: 'sin-parada', motivo: 'ninguna parada con punto a ' + RADIO_SALIDA_M + ' m o menos de ti' };
    const masCercanaDestino = G.map((gr) => ({ gr, m: distancia(destino, gr) })).sort((a, b) => a.m - b.m)[0];

    let mejor = null;
    for (const { gr, m: caminaA } of cercaSalida) {
      const opciones = [];   // una por ruta (y sentido) que pasa por esta parada
      for (const mi of gr.miembros) {
        const paradas = mi.ruta.sentidos[mi.sentido].paradas;
        let op = null;
        for (const p of paradas) {
          if (p.lat == null || p.orden <= mi.parada.orden) continue;
          const m = distancia(destino, p);
          if (m > RADIO_DESTINO_M) continue;
          if (!op || m < op.caminaD - 1e-6 || (Math.abs(m - op.caminaD) < 1e-6 && p.orden < op.bajada.orden))
            op = { bajada: p, caminaD: m, nParadas: p.orden - mi.parada.orden };
        }
        opciones.push({ ruta: mi.ruta, sentido: mi.sentido, subida: mi.parada, total: paradas.length, ...(op || {}), directa: !!op });
      }
      // una misma ruta puede entrar dos veces (otra esquina del mismo grupo): se queda la mejor
      const porRuta = new Map();
      for (const o of opciones) {
        const k = o.ruta.route_id + '|' + o.sentido;
        const previa = porRuta.get(k);
        if (!previa || (o.directa && (!previa.directa || o.caminaD < previa.caminaD))) porRuta.set(k, o);
      }
      const lista = [...porRuta.values()];
      // si una ruta tiene sentido directo, su otro sentido (sin directa) no se enlista: no confunde
      const conDirecta = new Set(lista.filter((o) => o.directa).map((o) => o.ruta.route_id));
      const depurada = lista.filter((o) => o.directa || !conDirecta.has(o.ruta.route_id));
      depurada.sort((a, b) => (b.directa - a.directa) || ((a.caminaD || 0) - (b.caminaD || 0)) || a.nParadas - b.nParadas);
      const directas = depurada.filter((o) => o.directa);
      if (!directas.length) continue;
      const total = caminaA + directas[0].caminaD;
      if (!mejor || total < mejor.total) mejor = { gr, caminaA, opciones: depurada, total };
    }
    if (mejor) {
      return { ...base, tipo: 'directa', parada: mejor.gr, caminaA: mejor.caminaA, opciones: mejor.opciones, recomendada: mejor.opciones[0] };
    }
    const unaParada = cercaSalida[0];
    const pasanAqui = [...new Set(unaParada.gr.miembros.map((m) => m.ruta.insignia))];
    // Paradas que siguen a la tuya y todavía no tienen punto: ahí podría estar la bajada que no se ve.
    const sinPunto = unaParada.gr.miembros.map((m) => ({ insignia: m.ruta.insignia, sentido: m.sentido,
      n: m.ruta.sentidos[m.sentido].paradas.filter((p) => p.orden > m.parada.orden && p.lat == null).length })).filter((x) => x.n > 0);
    return { ...base, tipo: 'sin-directa', paradaCerca: unaParada.gr, caminaA: unaParada.m, pasanAqui, sinPunto,
      paradaCercaDestino: masCercanaDestino.gr, caminaD: masCercanaDestino.m };
  }

  // Nivel más bajo de las rutas usadas (A mejor, C peor). Hoy todo es C (HANDOFF §11.4).
  function nivelDe(rutaSentidos, datos) {
    let peor = 'A';
    for (const { ruta, sentido } of rutaSentidos) {
      const s = ruta.sentidos[sentido];
      let n = s.nivel || ruta.nivel || ((s.trazo_origen === 'ESQUEMÁTICO' || (s.paradas || []).some((p) => p.estado !== 'UBICADO')) ? 'C' : 'B');
      if (!/^[ABC]$/.test(n)) n = 'C';
      if (n > peor) peor = n;
    }
    return peor;
  }

  // ───────────── Textos ─────────────
  const mTxt = (m) => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1)} km`);
  const minTxt = (m) => Math.max(1, Math.round(m / CAMINA_M_MIN));
  const MINUSCULAS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'en']);
  function bonito(t) {
    return String(t).toLocaleLowerCase('es').replace(/[a-záéíóúñü0-9]+/g, (w, i) =>
      (i > 0 && MINUSCULAS.has(w) ? w : w[0].toLocaleUpperCase('es') + w.slice(1)));
  }
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  g.SJDR_CALCULA = { planear, agruparParadas, distancia, nivelDe, norm, mTxt, minTxt, bonito, CAMINA_M_MIN, RADIO_SALIDA_M, RADIO_DESTINO_M, MISMA_PARADA_M };

  // ───────────── Interfaz ─────────────
  if (typeof document === 'undefined') return;

  const FONDOS = ['#0d7a72', '#b5462c', '#1d5b8f', '#f0a032', '#12262d', '#2e7d32', '#9c3d6e', '#8a5a00', '#0f6e8c', '#c2410c',
    '#3d5a40', '#e8b84a', '#7a3b2e', '#1b7f5a', '#a33b3b', '#5b6b2f', '#9ad1c8', '#2f4a6d', '#f2c6a0', '#6d4c41'];
  const CLAROS = new Set(['#f0a032', '#e8b84a', '#9ad1c8', '#f2c6a0']);
  // El color va por posición entre las urbanas del orden de routes.txt (el de config), como en las tarjetas.
  function colorRuta(config, route_id) {
    if (/^I-/.test(route_id)) return { fondo: '#4b3f8f', texto: '#fff' };
    const ids = Object.keys(config || {}).filter((k) => !/^I-/.test(k));
    const i = Math.max(0, ids.indexOf(route_id));
    const f = FONDOS[i % FONDOS.length];
    return { fondo: f, texto: CLAROS.has(f) ? '#12262d' : '#fff' };
  }
  const BUS = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10h14M8 20v-3M16 20v-3"/></svg>';
  const IC = {
    lupa: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    gps: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="8"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/></svg>',
    lapiz: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-5.2-6-10a6 6 0 0 1 12 0"/><path d="M14 18l5-5 2 2-5 5-3 1z"/></svg>',
    x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    flecha: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    pie: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="13" cy="4.5" r="2"/><path d="M11 21l2-6-3-3 1-5 4 2 2 3M9 12l-3 2"/></svg>',
    ida: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
    vuelta: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6"/></svg>',
    paradas: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><path d="M6 8v8"/></svg>',
    mapa: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/></svg>',
    reloj: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  };

  const TIPO_LUGAR_ORDEN = ['Terminal', 'Hospital', 'Clínica', 'Plaza comercial', 'Mercado', 'Gobierno', 'Supermercado', 'Tienda', 'Servicio público', 'Banco', 'Cultura', 'Hotel', 'Deportivo', 'Zona industrial', 'Ciudad', 'Localidad', 'Colonia', 'Fraccionamiento', 'Barrio', 'Escuela', 'Templo', 'Centro penitenciario', 'Parque'];

  // Catálogo de destinos: primero zonas de inicio/fin de ruta, luego lugares de OSM (como D-56 f2).
  function armarCatalogo(zonas, lugares) {
    const lista = [];
    const vistos = new Set();
    for (const z of zonas || []) {
      lista.push({ nombre: z.lugar, lat: z.lat, lon: z.lon, tipo: 'Inicio o fin de ruta', fuente: 'zona aproximada · POR VERIFICAR', zona: true });
      vistos.add(norm(z.lugar));
    }
    for (const o of (lugares && lugares.lugares) || []) {
      if (vistos.has(norm(o.nombre))) continue;
      if (lista.some((l) => !l.zona && norm(l.nombre) === norm(o.nombre) && distancia(l, o) <= 100)) continue;
      lista.push({ nombre: o.nombre, lat: o.lat, lon: o.lon, tipo: o.tipo, fuente: 'OpenStreetMap' });
    }
    return lista;
  }
  function buscarLugar(cat, texto) {
    const t = norm(texto);
    if (!t) return [];
    const c = (n) => (n.startsWith(t) ? 0 : n.split(/[^a-z0-9]+/).some((w) => w.startsWith(t)) ? 1 : 2);
    return cat.filter((l) => norm(l.nombre).includes(t)).map((l) => ({ l, c: c(norm(l.nombre)),
      p: l.zona ? 0 : (TIPO_LUGAR_ORDEN.indexOf(l.tipo) + 1 || 99) }))
      .sort((a, b) => a.c - b.c || a.p - b.p || a.l.nombre.localeCompare(b.l.nombre, 'es')).map((x) => x.l);
  }

  g.montarCalcula = function montarCalcula(cont, op) {
    const { mapa, rutas, config, est, irARuta } = op;
    const lugares = op.lugares || g.SJDR_LUGARES || g.LUGARES || null;
    const zonas = op.zonas || g.SJDR_ZONAS || [];
    // op.ahora: una función que devuelve Date (app.html pasa () => RELOJ) o un Date fijo; sin nada, la hora real.
    const ahora = typeof op.ahora === 'function' ? op.ahora : (op.ahora instanceof Date ? () => op.ahora : () => new Date());
    const catalogo = armarCatalogo(zonas, lugares);
    const grupos = agruparParadas(rutas);
    const totalRutas = Object.keys(config || {}).length || listaRutas(rutas).length;
    const etiquetaGlobal = (rutas && rutas.etiqueta) || 'ESTIMADO · Nivel C';

    // Estado
    const S = { origen: null, destinoLugar: null, texto: '', verMas: 0, plan: null, abierta: false, elegida: null, capa: null };
    // Ejemplos ya calculados con el algoritmo (zonas de inicio/fin de ruta); solo se ofrecen los que salen directos.
    const zona = (n) => zonas.find((z) => norm(z.lugar) === norm(n));
    const EJEMPLOS = (op.ejemplos || [['Granjas Banthí', 'Centro'], ['Pedregoso', 'Centro']]).map(([a, b]) => {
      const A = zona(a), B = zona(b); if (!A || !B) return null;
      const plan = planear({ rutas, origen: { nombre: A.lugar, lat: A.lat, lon: A.lon }, destino: { nombre: B.lugar, lat: B.lat, lon: B.lon }, grupos });
      return plan.tipo === 'directa' ? { A, B, plan } : null;
    }).filter(Boolean);
    const ejemploOrigen = zonas.find((z) => norm(z.lugar) === 'pedregoso') || zonas[0] || null;
    if (ejemploOrigen) S.origen = { nombre: ejemploOrigen.lugar, lat: ejemploOrigen.lat, lon: ejemploOrigen.lon, ejemplo: true };

    cont.classList.add('calc');
    cont.innerHTML = '';
    const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
    const zonaSalida = el('<section class="calc-salida" aria-label="De dónde sales"></section>');
    const zonaCampo = el('<section class="calc-bloque"></section>');
    const zonaResultado = el('<section class="calc-resultado" aria-live="polite"></section>');
    const zonaLey = el('<section class="calc-leyendas"></section>');
    cont.append(zonaSalida, zonaCampo, zonaResultado, zonaLey);

    // ── Mapa: capa propia del módulo (la ruta la dibuja irARuta) ──
    const L = g.L;
    function capa() {
      if (!mapa || !L) return null;
      if (!S.capa) S.capa = L.layerGroup().addTo(mapa);
      return S.capa;
    }
    function limpiarMapa() { if (S.capa) S.capa.clearLayers(); }
    const pin = (color, texto, abajo) => L.divIcon({ className: 'calc-pin' + (abajo ? ' abajo' : ''), iconSize: [0, 0], iconAnchor: [0, 0],
      html: `<span style="--pc:${color}">${esc(texto)}</span><i style="--pc:${color}"></i>` });
    function dibujar(plan, elegida) {
      const c = capa(); if (!c) return;
      c.clearLayers();
      const puntos = [];
      const yo = L.marker([plan.origen.lat, plan.origen.lon], { icon: L.divIcon({ className: 'calc-yo', html: '<i></i>', iconSize: [16, 16], iconAnchor: [8, 8] }), keyboard: false, interactive: false }).addTo(c);
      puntos.push([plan.origen.lat, plan.origen.lon]);
      L.marker([plan.destino.lat, plan.destino.lon], { icon: pin('#a8432a', 'Destino', true), keyboard: false, interactive: false }).addTo(c);
      puntos.push([plan.destino.lat, plan.destino.lon]);
      const p = plan.parada || plan.paradaCerca;
      if (p) {
        L.marker([p.lat, p.lon], { icon: pin('#0d7a72', plan.tipo === 'sin-directa' ? 'Parada cercana' : 'Tu parada'), keyboard: false, interactive: false }).addTo(c);
        L.polyline([[plan.origen.lat, plan.origen.lon], [p.lat, p.lon]], { color: '#1d5b8f', weight: 3, dashArray: '2 8', lineCap: 'round' }).addTo(c);
        puntos.push([p.lat, p.lon]);
      }
      if (elegida && elegida.bajada) {
        L.marker([elegida.bajada.lat, elegida.bajada.lon], { icon: pin('#12262d', 'Bájate'), keyboard: false, interactive: false }).addTo(c);
        L.polyline([[elegida.bajada.lat, elegida.bajada.lon], [plan.destino.lat, plan.destino.lon]], { color: '#a8432a', weight: 3, dashArray: '2 8', lineCap: 'round' }).addTo(c);
        puntos.push([elegida.bajada.lat, elegida.bajada.lon]);
      }
      if (plan.tipo === 'sin-directa' && plan.paradaCercaDestino) puntos.push([plan.paradaCercaDestino.lat, plan.paradaCercaDestino.lon]);
      if (mapa.fitBounds && puntos.length > 1) {
        // op.relleno() (opcional): márgenes {arriba, abajo, izq, der} para que la hoja no tape los puntos.
        const r = typeof op.relleno === 'function' ? op.relleno() : {};
        mapa.fitBounds(puntos, { paddingTopLeft: [(r.izq || 0) + 40, (r.arriba || 0) + 40], paddingBottomRight: [(r.der || 0) + 40, (r.abajo || 0) + 40], maxZoom: 16, animate: false });
      }
    }

    // ── Pintar ──
    function pintarSalida() {
      const o = S.origen;
      zonaSalida.innerHTML = `
        <div class="calc-fila-salida">
          <div class="calc-salida-texto"><span class="calc-mini">Sales de</span>
            <b>${o ? esc(o.nombre) : 'Elige de dónde sales'}</b>
            ${o && o.ejemplo ? '<span class="calc-etq">UBICACIÓN DE EJEMPLO</span>' : ''}${o && o.gps ? '<span class="calc-etq">TU UBICACIÓN</span>' : ''}</div>
          <button type="button" class="calc-redondo" data-acc="gps" aria-label="Usar mi ubicación">${IC.gps}</button>
          <button type="button" class="calc-redondo borde" data-acc="otro" aria-label="Salgo de otro lugar">${IC.lapiz}</button>
        </div>
        <p class="calc-aviso" data-r="aviso-gps" hidden></p>`;
    }
    function pintarCampo() {
      const dest = S.destinoLugar;
      const resultados = S.texto ? buscarLugar(catalogo, S.texto) : [];
      const n = VISIBLES * (1 + S.verMas);
      const fila = (l, i) => `<button type="button" class="calc-lugar" data-i="${catalogo.indexOf(l)}">
          <span class="calc-lugar-ic">${IC.lupa}</span><span><b>${esc(l.nombre)}</b><small>${esc(l.tipo)} · ${esc(l.fuente)}</small></span></button>`;
      zonaCampo.innerHTML = `
        <label class="calc-mini" for="calc-destino">¿A dónde quieres ir?</label>
        <div class="calc-campo">${IC.lupa}<input id="calc-destino" type="text" inputmode="search" autocomplete="off" enterkeyhint="search"
          placeholder="Escribe el lugar (Centro, Hospital General…)" value="${esc(dest ? dest.nombre : S.texto)}" aria-label="Destino">
          ${dest || S.texto ? `<button type="button" class="calc-quitar" data-acc="quitar" aria-label="Borrar destino">${IC.x}</button>` : ''}</div>
        ${!dest && !S.texto && EJEMPLOS.length ? `<div class="calc-ejemplos"><p class="calc-mini">Un resultado ya calculado, para verlo</p>${EJEMPLOS.map((e, i) => `<button type="button" class="calc-ejemplo" data-ej="${i}"><b>${esc(e.A.lugar)} → ${esc(e.B.lugar)}</b><small>Calculado con las paradas de hoy · ESTIMADO · EJEMPLO</small></button>`).join('')}</div>` : ''}
        ${!dest && S.texto ? `<div class="calc-lugares">${resultados.length
          ? resultados.slice(0, n).map(fila).join('') + (resultados.length > n ? `<button type="button" class="calc-vermas" data-acc="vermas">Ver ${Math.min(VISIBLES, resultados.length - n)} más · quedan ${resultados.length - n}</button>` : '')
          : '<p class="calc-nota">No está entre los lugares guardados: las zonas de inicio o fin de ruta y los lugares con nombre de OpenStreetMap.</p>'}</div>` : ''}`;
    }

    function tarjetaRutaHTML(o, i, elegida) {
      const col = colorRuta(config, o.ruta.route_id);
      const ult = o.ruta.sentidos[o.sentido].paradas;
      const hacia = bonito(ult[ult.length - 1].nombre);
      const sel = elegida && elegida.ruta.route_id === o.ruta.route_id && elegida.sentido === o.sentido;
      return `<button type="button" class="calc-ruta${sel ? ' sel' : ''}${o.directa ? '' : ' no'}" data-ruta="${i}">
        <span class="calc-camion" style="--c:${col.fondo};--ct:${col.texto}">${BUS}<strong>${esc(o.ruta.insignia)}</strong></span>
        <span class="calc-ruta-txt"><b>${esc(o.ruta.nombre)}</b>
          <small>${o.sentido} · hacia ${esc(hacia)}</small>
          <small class="${o.directa ? 'si' : 'nope'}">${o.directa ? `Te deja a ${mTxt(o.caminaD)} de tu destino` : 'Pasa aquí, pero no te acerca a tu destino'}</small></span></button>`;
    }

    // C) siguiente camión: el componente compartido SJDR_PROXIMO (comun/proximo.js), el MISMO de la ficha de parada (lección 3).
    // Si el estimador no trae «próximo» (ya no hay más salidas hoy) no se le pasa un número inventado: se le pasa el motivo.
    function cajaSiguiente(o) {
      const s = o.ruta.sentidos[o.sentido];
      const e = est.estimar({ config, route_id: o.ruta.route_id, sentido: o.sentido, paradasTotal: s.paradas.length, ordenMiParada: o.subida.orden, ahora: ahora() });
      const caja = document.createElement('div');
      caja.className = 'calc-sig';
      if (!g.SJDR_PROXIMO) { caja.textContent = 'Falta comun/proximo.js'; return caja; }
      const dato = e.mostrable && e.proximo_min == null ? { mostrable: false, motivo: 'Ya no hay más salidas hoy' } : e;
      caja.append(g.SJDR_PROXIMO.crear(dato));
      // Cómo se calcula: enlace chico y discreto (ajuste 1, punto 5). Lo largo va dentro.
      if (e.mostrable && e.formula) {
        const d = document.createElement('details');
        d.className = 'calc-enlace';
        d.innerHTML = `<summary>¿Cómo se calcula?</summary><ul>${e.formula.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
          <p class="calc-rango">Puede variar de ${e.rango.min} a ${e.rango.max} min: sin GPS no se sabe en qué punto va el camión.</p>
          <p>Sin GPS no se sabe dónde va el camión: es una estimación${e.tipo === 'EJEMPLO' ? ', con valores de EJEMPLO' : ''}, no su posición real.</p>`;
        caja.append(d);
      }
      const mapaBtn = document.createElement('button');
      mapaBtn.type = 'button'; mapaBtn.className = 'calc-enlace-mapa'; mapaBtn.dataset.acc = 'mapa';
      mapaBtn.innerHTML = `${IC.mapa}<span>Ver en el mapa</span>`;
      caja.append(mapaBtn);
      return caja;
    }
    // La ruta recomendada, anunciada con iconos: insignia grande con el camión, sentido, paradas y caminata.
    function bloqueRuta(o, plan) {
      const col = colorRuta(config, o.ruta.route_id);
      const s = o.ruta.sentidos[o.sentido];
      const vuelta = o.sentido === 'REGRESO';
      const camion = (g.SJDR_PROXIMO && g.SJDR_PROXIMO.ICONO_BUS) || BUS;
      const caminar = o.directa ? plan.caminaA + o.caminaD : plan.caminaA;
      return `<div class="calc-ruta-ficha" data-r="ruta-recomendada">
        <div class="calc-ruta-cab">
          <span class="calc-insignia" style="--c:${col.fondo};--ct:${col.texto}" aria-label="Ruta ${esc(o.ruta.insignia)}"><span class="calc-insignia-bus">${camion}</span><strong>${esc(o.ruta.insignia)}</strong></span>
          <ul class="calc-iconos">
            <li data-r="ic-sentido" aria-label="${vuelta ? 'Vuelta' : 'Ida'}">${vuelta ? IC.vuelta : IC.ida}<span>${vuelta ? 'Vuelta' : 'Ida'}</span></li>
            <li data-r="ic-paradas" aria-label="${s.paradas.length} paradas">${IC.paradas}<span>${s.paradas.length} paradas</span></li>
            <li data-r="ic-pie" aria-label="Caminas ${mTxt(caminar)}">${IC.pie}<span>${mTxt(caminar)}</span><span class="calc-etq mini">ESTIMADO</span></li>
          </ul>
        </div>
        <div data-r="hueco-sig"></div></div>`;
    }

    // Ficha de la ruta elegida (su información)
    function filaCfg(x, fmt) {
      if (!x || x.tipo === 'POR CAPTURAR' || x.valor == null) return '<span class="calc-gris">dato por capturar</span>';
      return `${esc(fmt ? fmt(x.valor) : x.valor)} <span class="calc-etq ${x.tipo === 'EJEMPLO' ? 'ej' : 'dato'}">${x.tipo === 'EJEMPLO' ? 'EJEMPLO' : 'DATO'}</span>`;
    }
    function fichaRuta(o) {
      const c = (config && config[o.ruta.route_id]) || {};
      const s = o.ruta.sentidos[o.sentido];
      return `<dl class="calc-ficha">
        <div><dt>Sentido</dt><dd>${o.sentido}</dd></div>
        <div><dt>Paradas de este sentido</dt><dd>${s.paradas.length} <span class="calc-mini">(lista oficial)</span></dd></div>
        <div><dt>Duración del recorrido</dt><dd>${filaCfg(c[o.sentido] && c[o.sentido].duracion_min, (v) => v + ' min')}</dd></div>
        <div><dt>Horario de servicio</dt><dd>${filaCfg(c.horario, (v) => v.inicio + '–' + v.fin)}</dd></div>
        <div><dt>Unidades</dt><dd>${filaCfg(c.unidades)}</dd></div>
        <div><dt>Vueltas al día</dt><dd>${filaCfg(c.vueltas_dia)}</dd></div>
      </dl>`;
    }

    function pasos(plan, elegida) {
      const directas = plan.opciones.filter((o) => o.directa);
      const rutasTxt = directas.map((o) => o.ruta.insignia).join(' · ');
      const est_ = '<span class="calc-etq mini">ESTIMADO</span>';
      const li = (n, ico, html) => `<li><span class="calc-num">${n}</span><span class="calc-paso-ic">${ico}</span><span class="calc-paso">${html}</span></li>`;
      let h = li(1, IC.pie, `Desde <b>${esc(plan.origen.nombre)}</b> camina <b>${mTxt(plan.caminaA)}</b> a tu parada · ~${minTxt(plan.caminaA)} min ${est_}`);
      // Con una ruta elegida, el paso 2 nombra ESA ruta: lo que se ve junto es la misma ruta (ajuste 1, punto 4).
      h += li(2, BUS, elegida && elegida.directa ? `Toma la <b>${esc(elegida.ruta.insignia)}</b>` : `Ahí puedes tomar: <b>${esc(rutasTxt)}</b>`);
      if (elegida && elegida.directa) {
        h += li(3, BUS, `Bájate en <b>${esc(bonito(elegida.bajada.nombre))}</b> · ${elegida.nParadas} ${elegida.nParadas === 1 ? 'parada' : 'paradas'}${elegida.bajada.estado !== 'UBICADO' ? ' (ubicación aproximada)' : ''}`);
        h += li(4, IC.pie, `Camina <b>${mTxt(elegida.caminaD)}</b> a ${esc(plan.destino.nombre)} · ~${minTxt(elegida.caminaD)} min ${est_}`);
      } else {
        h += `<li class="calc-pend"><span class="calc-num">3</span><span class="calc-paso-ic"></span><span class="calc-paso"><small>Elige una ruta para ver dónde bajarte y cuánto caminar.</small></span></li>`;
      }
      return `<ol class="calc-pasos">${h}</ol>`;
    }

    function pintarResultado() {
      const plan = S.plan;
      if (!plan) { zonaResultado.innerHTML = ''; return; }
      const elegida = S.elegida;
      let h = '';
      if (plan.tipo === 'caminar') {
        h = `<div class="calc-tarjeta"><b>Está cerca: ${mTxt(plan.directaMetros)} en línea recta</b>
          <p class="calc-nota">A ${mTxt(plan.directaMetros)} (~${minTxt(plan.directaMetros)} min a pie, ESTIMADO) conviene caminar; no hace falta camión.</p></div>`;
      } else if (plan.tipo === 'sin-parada') {
        h = `<div class="calc-tarjeta aviso"><b>No hay una parada ubicada cerca de ti</b>
          <p class="calc-nota">${esc(plan.motivo)}. Hay ${plan.rutasConPunto} de ${totalRutas} rutas con paradas ubicadas; el resto sigue por ubicar.</p></div>`;
      } else if (plan.tipo === 'sin-directa') {
        const faltantes = plan.sinPunto.map((x) => `${esc(x.insignia)} (${x.sentido}): le ${x.n === 1 ? 'falta' : 'faltan'} ${x.n} ${x.n === 1 ? 'parada' : 'paradas'} por ubicar después de la tuya, ahí podría estar la bajada, pero sin punto no se puede comprobar. `).join('');
        h = `<div class="calc-tarjeta aviso"><b>Sin ruta directa con los datos de hoy</b>
          <p>Ninguna ruta ubicada te lleva de ${esc(plan.origen.nombre)} a ${esc(plan.destino.nombre)} sin cambiar de camión. No se inventa un transbordo.</p>
          <p class="calc-nota">Tu parada más cercana: <b>${esc(bonito(plan.paradaCerca.nombre))}</b> (${mTxt(plan.caminaA)} en línea recta, ESTIMADO); ahí pasan ${esc(plan.pasanAqui.join(', '))}.
          La parada más cercana a tu destino queda a ${mTxt(plan.caminaD)} de él.
          ${faltantes}Solo hay ${plan.rutasConPunto} de ${totalRutas} rutas con paradas ubicadas: puede existir una directa que todavía no se ve.</p></div>`;
      } else {
        const p = plan.parada;
        const usados = elegida ? [elegida] : plan.opciones.filter((o) => o.directa);
        const nivel = nivelDe(usados, rutas);
        const otras = plan.opciones.map((o, i) => ({ o, i })).filter((x) => !x.o.directa);
        h = `<div class="calc-destino-ok"><span class="calc-mini">Destino</span> <b>${esc(plan.destino.nombre)}</b>
            <span class="calc-etq" title="Nivel ${nivel} (ver «¿Cómo se calcula?»)">ESTIMADO</span></div>
          <button type="button" class="calc-parada${S.abierta ? ' abierta' : ''}" data-acc="parada" aria-expanded="${S.abierta}"${elegida ? ' aria-label="Tu parada: toca para cambiar de ruta"' : ''}>
            <span class="calc-parada-ic">${BUS}</span>
            <span class="calc-parada-txt"><span class="calc-mini">Tu parada</span><b>${esc(bonito(p.nombre))}</b>
              <small>a ${mTxt(plan.caminaA)} de ti, en línea recta · ESTIMADO</small></span>
            <span class="calc-chev">${IC.flecha}</span></button>
          ${S.abierta ? `<div class="calc-rutas" role="list"><p class="calc-mini">Rutas que pasan por esta parada</p>${plan.opciones.map((o, i) => (o.directa ? tarjetaRutaHTML(o, i, elegida) : '')).join('')}${otras.length ? (S.verOtras ? otras.map(({ o, i }) => tarjetaRutaHTML(o, i, elegida)).join('') : '') + `<button type="button" class="calc-vermas" data-acc="otras">${S.verOtras ? 'Ocultar' : 'Ver'} ${otras.length} ${otras.length === 1 ? 'ruta que pasa' : 'rutas que pasan'} aquí sin acercarte a tu destino</button>` : ''}</div>` : (elegida ? '' : '<p class="calc-nota calc-toca">Toca la parada para ver qué rutas pasan.</p>')}
          <h3 class="calc-h">Indicaciones</h3>${pasos(plan, elegida)}
          ${elegida ? `${bloqueRuta(elegida, plan)}${fichaRuta(elegida)}` : ''}`;
      }
      zonaResultado.innerHTML = h;
      const hueco = zonaResultado.querySelector('[data-r="hueco-sig"]');
      if (hueco && S.elegida) hueco.replaceWith(cajaSiguiente(S.elegida));
    }

    function pintarLeyendas() {
      zonaLey.innerHTML = `<details class="calc-enlace"><summary>Fuentes y por qué es ESTIMADO</summary>
        <p>${esc(etiquetaGlobal)}. Distancias en línea recta (sin consultar servicios de internet); a pie ≈ ${CAMINA_M_MIN} m por minuto, supuesto ESTIMADO.</p>
        <p>Paradas: texto oficial de qrobus.gob.mx; puntos de OpenStreetMap (ODbL). Lugares: OpenStreetMap. Nada de esto viene de un GPS.</p></details>`;
    }

    // ── Acciones ──
    // Ronda 2: al aparecer la ruta elegida, la hoja se desplaza sola para que el borde inferior del siguiente camión
    // quede visible, sin pasarse de «Tu parada» (que sigue a la vista). Es el scroll de la hoja, no de la página.
    function desplazarAResultado() {
      const sig = cont.querySelector('.calc-sig .proximo') || cont.querySelector('.calc-sig');
      const parada = cont.querySelector('.calc-parada');
      if (!sig || !parada) return;
      let sc = cont.parentElement;
      while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
      if (!sc || sc === document.body) return;
      const vp = sc.getBoundingClientRect();
      const falta = sig.getBoundingClientRect().bottom - (vp.bottom - 6);
      if (falta <= 0) return;
      // Prioridad: que se vean la ruta recomendada y su siguiente camión (pedido de Miguel). «Tu parada» se queda a la
      // vista si cabe; en pantallas chicas (320×640) puede subir, pero nunca se pasa del encabezado de la ruta.
      const ruta = cont.querySelector('[data-r="ruta-recomendada"]') || parada;
      const tope = ruta.getBoundingClientRect().top - vp.top - 4;
      const dy = Math.min(falta, Math.max(0, tope));
      const suave = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      sc.scrollTo({ top: sc.scrollTop + dy, behavior: suave ? 'smooth' : 'auto' });
    }

    function calcular() {
      S.elegida = null; S.abierta = false; S.verOtras = false;
      if (!S.origen || !S.destinoLugar) { S.plan = null; limpiarMapa(); return; }
      S.plan = planear({ rutas, origen: { nombre: S.origen.nombre, lat: S.origen.lat, lon: S.origen.lon }, destino: { nombre: S.destinoLugar.nombre, lat: S.destinoLugar.lat, lon: S.destinoLugar.lon }, grupos });
      dibujar(S.plan, null);
    }
    function elegirRuta(i) {
      const o = S.plan.opciones[i];
      S.elegida = o; S.abierta = false;   // la lista se cierra: lo visible es la ruta elegida (no otra tarjeta)
      dibujar(S.plan, o.directa ? o : null);
      // Ronda 2: elegir NO manda al mapa; la hoja se queda con indicaciones y siguiente camión. «Ver en el mapa» sí llama a irARuta.
    }
    function todo() { pintarSalida(); pintarCampo(); pintarResultado(); pintarLeyendas(); }

    cont.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b || !cont.contains(b)) return;
      const acc = b.dataset.acc;
      if (b.dataset.i != null) {
        const l = catalogo[+b.dataset.i];
        S.destinoLugar = l; S.texto = l.nombre; S.verMas = 0; calcular(); pintarCampo(); pintarResultado(); return;
      }
      if (b.dataset.ej != null) {
        const e = EJEMPLOS[+b.dataset.ej];
        S.origen = { nombre: e.A.lugar, lat: e.A.lat, lon: e.A.lon, ejemplo: true };
        S.destinoLugar = { nombre: e.B.lugar, lat: e.B.lat, lon: e.B.lon }; S.texto = e.B.lugar;
        calcular(); todo(); return;
      }
      if (b.dataset.ruta != null) { elegirRuta(+b.dataset.ruta); pintarResultado(); desplazarAResultado(); return; }
      if (acc === 'mapa') { const o = S.elegida; if (o && typeof irARuta === 'function') irARuta(o.ruta.route_id, o.sentido, o.subida.orden); return; }
      if (acc === 'parada') { S.abierta = !S.abierta; pintarResultado(); return; }
      if (acc === 'otras') { S.verOtras = !S.verOtras; pintarResultado(); return; }
      if (acc === 'vermas') { S.verMas++; pintarCampo(); return; }
      if (acc === 'quitar') { S.destinoLugar = null; S.texto = ''; S.plan = null; S.elegida = null; limpiarMapa(); pintarCampo(); pintarResultado(); const i = cont.querySelector('#calc-destino'); if (i) i.focus(); return; }
      if (acc === 'gps') {
        const aviso = cont.querySelector('[data-r="aviso-gps"]');
        const dec = (t) => { aviso.hidden = false; aviso.textContent = t; };
        if (!navigator.geolocation) { dec('Este aparato no da su ubicación. Se queda la salida de ejemplo.'); return; }
        dec('Buscando tu ubicación…');
        navigator.geolocation.getCurrentPosition((pos) => {
          S.origen = { nombre: 'Tu ubicación', lat: pos.coords.latitude, lon: pos.coords.longitude, gps: true };
          calcular(); todo();
        }, () => dec('No se pudo leer tu ubicación. Se queda la salida de ejemplo; también puedes elegir otro lugar.'), { timeout: 8000, maximumAge: 60000 });
        return;
      }
      if (acc === 'otro') { S.origen = null; S.eligiendoOrigen = true; pintarSalida(); pedirOrigen(); return; }
    });
    // «Salgo de otro lugar»: se escribe el lugar en una línea y se elige de la lista guardada.
    function pedirOrigen() {
      zonaSalida.innerHTML = `<label class="calc-mini" for="calc-origen">¿Desde dónde sales?</label>
        <div class="calc-campo salida">${IC.lupa}<input id="calc-origen" type="text" autocomplete="off" placeholder="Escribe el lugar" aria-label="Salida"></div>
        <div class="calc-lugares" data-r="lista-origen"></div>`;
      const inp = zonaSalida.querySelector('#calc-origen'); const lista = zonaSalida.querySelector('[data-r="lista-origen"]');
      inp.focus();
      inp.addEventListener('input', () => {
        const rs = buscarLugar(catalogo, inp.value).slice(0, VISIBLES);
        lista.innerHTML = rs.map((l) => `<button type="button" class="calc-lugar" data-o="${catalogo.indexOf(l)}"><span class="calc-lugar-ic">${IC.lupa}</span><span><b>${esc(l.nombre)}</b><small>${esc(l.tipo)} · ${esc(l.fuente)}</small></span></button>`).join('');
      });
      lista.addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-o]'); if (!b) return;
        const l = catalogo[+b.dataset.o];
        S.origen = { nombre: l.nombre, lat: l.lat, lon: l.lon }; calcular(); todo();
      });
    }
    cont.addEventListener('input', (ev) => {
      if (ev.target.id !== 'calc-destino') return;
      S.texto = ev.target.value; S.destinoLugar = null; S.plan = null; S.elegida = null; S.verMas = 0; limpiarMapa();
      const pos = ev.target.selectionStart;
      pintarCampo(); pintarResultado();
      const i = cont.querySelector('#calc-destino'); i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) { /* nada */ }
    });

    todo();
    // El siguiente camión se recalcula cada vez que se pinta y cada 15 s mientras está a la vista, para que
    // nunca difiera de la ficha de parada a la misma hora (hallazgo «30 contra 29 min»).
    function refrescarSiguiente() {
      const caja = cont.querySelector('.calc-sig');
      if (!caja || !S.elegida) return;
      if (!cont.isConnected || !(cont.offsetWidth || cont.offsetHeight)) return;     // fuera de la vista: no se recalcula
      const abierto = !!caja.querySelector('.calc-enlace[open]');
      const nuevo = cajaSiguiente(S.elegida);
      if (abierto) { const d = nuevo.querySelector('.calc-enlace'); if (d) d.open = true; }
      caja.replaceWith(nuevo);
    }
    const reloj = setInterval(() => { if (!cont.isConnected) { clearInterval(reloj); return; } refrescarSiguiente(); }, 15000);
    // Para el arnés y las capturas: calcular un ejemplo sin teclear.
    return {
      probar({ origen, destino, ruta }) {
        S.origen = { nombre: origen.nombre, lat: origen.lat, lon: origen.lon, ejemplo: !!origen.ejemplo };
        S.destinoLugar = { nombre: destino.nombre, lat: destino.lat, lon: destino.lon, tipo: destino.tipo || '', fuente: destino.fuente || '' };
        S.texto = destino.nombre; calcular(); todo();
        if (ruta != null && S.plan.opciones) { S.abierta = true; elegirRuta(ruta); todo(); }
        return S.plan;
      },
      estado: () => S,
      refrescarSiguiente,
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
