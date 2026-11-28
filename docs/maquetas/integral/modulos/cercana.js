// D-79 · «Tu parada más cercana» (maqueta integral, Fase A). Cápsula plegada bajo «¿A dónde quieres ir?» que se abre en un
// tablero tipo aeropuerto con las 2 próximas rutas que pasan por la parada más cercana a tu ubicación.
//
// Reglas que cumple (CLAUDE.md y D-79):
//  - Nunca dice EN VIVO ni «tiempo real»: todo tiempo es ESTIMADO (regla 2) y EJEMPLO si algún insumo lo es (regla 1).
//    Se siente viva por el movimiento (filas escalonadas, el número que rueda, filas que se reacomodan), no por la palabra.
//  - Solo con ubicación ya dada. En la maqueta no hay GPS: la ubicación es de EJEMPLO (UBICACION_EJEMPLO), con su punto azul
//    y la leyenda «ubicación de EJEMPLO». Sin ubicación: pill «Activa tu ubicación» (nunca se pregunta sola al abrir).
//  - Datos: la parada más cercana sale de las paradas con punto (UBICADO o APROXIMADO) de SJDR_RUTAS; las rutas que pasan son
//    los ruta-sentidos con ese mismo número de parada o la misma coordenada exacta. Tiempo: SJDR_EST.estimar por ruta-sentido
//    con SU propio orden y total (regla 10: nunca el dato de un sentido para el otro). Sin dato: «dato por capturar», sin número.
//  - Ningún código de parada (P-xxxx) a la vista: solo en data-codigo.
//  - Animación (lección 5): ease-out, sin resorte (ninguna curva pasa de 1), y el último cuadro es el reposo: las animaciones
//    terminan en el estilo natural del elemento (no hay fill que lo cambie) y lo que sale se quita del documento.
//    Con «reducir movimiento» no hay animación.
(function (g) {
  'use strict';

  const CLAVE = 'sjdrbus.maqueta.ubicacion';          // «ya se dio la ubicación» (simula el permiso concedido)
  // Ubicación de EJEMPLO: a 150 m (haversine) de la parada AV. RÍO MOCTEZUMA-GRAL. VÍCTOR HERNÁNDEZ COBARUBIAS (UBICADA), por la
  // que pasan 12 ruta-sentidos, entre ellos R1 IDA, R11 IDA y R14 IDA (las tres con valores). No es la ubicación de nadie.
  const UBICACION_EJEMPLO = [20.38529, -99.96639];
  const M_POR_MIN = 80;                                // caminando, ESTIMADO
  const PERIODO_MS = 15000;                            // se recalcula cada 15 s
  const EASE = 'cubic-bezier(.2,.8,.2,1)';             // ease-out sin rebote (ningún valor de y pasa de 1)
  const rad = Math.PI / 180;

  function metros(a, b) {
    const dLa = (b[0] - a[0]) * rad, dLo = (b[1] - a[1]) * rad;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLo / 2) ** 2;
    return 12742000 * Math.asin(Math.sqrt(h));
  }
  const textoMetros = (m) => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);
  const minAPie = (m) => Math.max(1, Math.round(m / M_POR_MIN));

  const SVG_PARADA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2.2" fill="currentColor"/></svg>';
  const SVG_PIE = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="4.5" r="1.8"/><path d="M12 8.5 9 12l3 3-1 6M12 8.5l3 3 3 1M9 12l-3 2"/></svg>';
  const SVG_CHEV = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const SVG_UBIC = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>';

  const el = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto != null) e.textContent = texto; return e; };

  function montar(o) {
    const { mapa, L, app, config, est, reloj, menu, colorRuta, irARuta, escritorio, acostado, ficha, hayRuta, alCambiar } = o;
    const params = new URLSearchParams(location.search);
    const alt = params.get('alt') || '';
    const ALT_ABIERTO = alt === 'abierto', ALT_SIN_PILL = alt === 'sin-pill', ALT_HOJA = alt === 'hoja';
    const reducir = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ── Índice de paradas con punto (UBICADO o APROXIMADO) de todos los ruta-sentidos ──────────────────────
    const rutasDatos = (g.SJDR_RUTAS && g.SJDR_RUTAS.rutas) || [];
    const entradas = [];
    rutasDatos.forEach((r, idxRuta) => {
      for (const key of ['IDA', 'REGRESO']) {
        const d = r.sentidos && r.sentidos[key];
        if (!d || !d.paradas || !d.paradas.length) continue;
        for (const p of d.paradas) {
          if (p.lat == null || p.lon == null || !(p.estado === 'UBICADO' || p.estado === 'APROXIMADO')) continue;
          entradas.push({ numero: p.numero, nombre: p.nombre, lat: p.lat, lon: p.lon, estado: p.estado, route_id: r.route_id, key, orden: p.orden, total: d.paradas.length, idxRuta });
        }
      }
    });

    function masCercana(ll) {
      let mejor = null;
      for (const x of entradas) { const m = metros(ll, [x.lat, x.lon]); if (!mejor || m < mejor.m) mejor = { m, x }; }
      return mejor && { numero: mejor.x.numero, nombre: mejor.x.nombre, lat: mejor.x.lat, lon: mejor.x.lon, estado: mejor.x.estado, metros: mejor.m };
    }

    // Las rutas que pasan = mismo número de parada o misma coordenada exacta; una fila por ruta-sentido, con SU orden y SU total.
    function calcular(parada) {
      const ahora = reloj.ahora();
      const vistos = new Set(), items = [];
      for (const x of entradas) {
        if (!(x.numero === parada.numero || (x.lat === parada.lat && x.lon === parada.lon))) continue;
        const k = x.route_id + '|' + x.key;
        if (vistos.has(k)) continue;
        vistos.add(k);
        const e = est.estimar({ config, route_id: x.route_id, sentido: x.key, paradasTotal: x.total, ordenMiParada: x.orden, ahora });
        const m = menu.get(x.route_id) || { insignia: x.route_id, nombre: '' };
        const ex = m.nombre.split(' – ');
        const destino = ex.length === 2 ? (x.key === 'IDA' ? ex[1] : ex[0]) : (x.key === 'IDA' ? 'Ida' : 'Vuelta');
        const conNumero = !!(e && e.mostrable && e.proximo_min != null);
        const motivo = !e || e.mostrable ? 'Sin más salidas hoy' : /^Dato por capturar/i.test(e.motivo) ? 'dato por capturar' : e.motivo;
        items.push({ k, route_id: x.route_id, key: x.key, orden: x.orden, total: x.total, idxRuta: x.idxRuta, insignia: m.insignia, nombre: m.nombre, destino, e, conNumero, n: conNumero ? e.proximo_min : null, motivo });
      }
      // Con número primero (por proximo_min); sin dato al final y sin número. Empates: orden de routes.txt.
      const peso = (i) => (i.conNumero ? 0 : /por capturar/.test(i.motivo) ? 2 : 1);
      items.sort((a, b) => peso(a) - peso(b) || (a.conNumero ? a.n - b.n : 0) || a.idxRuta - b.idxRuta || (a.key < b.key ? -1 : 1));
      return items;
    }

    // ── DOM ──────────────────────────────────────────────────────────────────────
    const raiz = el('section', 'cercana' + (ALT_HOJA ? ' alt-hoja' : '') + (ALT_ABIERTO ? ' alt-abierto' : ''));
    raiz.id = 'cercana'; raiz.setAttribute('aria-label', 'Tu parada más cercana'); raiz.dataset.abierto = 'false'; raiz.dataset.estado = 'sin';

    const pill = el('button', 'cn-pill');
    pill.type = 'button'; pill.id = 'cercana-pill';
    pill.innerHTML = SVG_UBIC + '<span>Activa tu ubicación</span>';

    const caja = el('div', 'cn-caja'); caja.hidden = true;
    const cab = el('button', 'cn-cab'); cab.type = 'button'; cab.id = 'cercana-cab'; cab.setAttribute('aria-expanded', 'false');
    const ico = el('span', 'cn-ico'); ico.innerHTML = SVG_PARADA;
    const nombreP = el('span', 'cn-nombre');
    const pie = el('span', 'cn-pie');
    const pieTxt = el('span', 'cn-pie-txt');
    const apie = el('span', 'cn-apie', ' a pie');
    pie.innerHTML = SVG_PIE; pie.append(pieTxt, apie);
    const primera = el('span', 'cn-primera');
    const chev = el('span', 'cn-chev'); chev.innerHTML = SVG_CHEV;
    cab.append(ico, nombreP, pie, primera, chev);

    const cuerpo = el('div', 'cn-cuerpo');
    const cuerpoIn = el('div', 'cn-cuerpo-in');
    const lista = el('div', 'cn-lista'); lista.id = 'cercana-lista';
    const piePanel = el('div', 'cn-pie-panel');
    const masTxt = el('span', 'cn-mas'); masTxt.id = 'cercana-mas';
    piePanel.append(masTxt, el('span', 'cn-nota', 'A pie ≈ 80 m/min · ESTIMADO'));
    cuerpoIn.append(lista, piePanel); cuerpo.append(cuerpoIn);
    caja.append(cab, cuerpo);
    raiz.append(pill, caja);
    raiz.hidden = ALT_SIN_PILL;
    app.append(raiz);

    // ── Estado ───────────────────────────────────────────────────────────────────
    let ubic = null, parada = null, abierto = false, ciclo = 0, timer = 0, items = [];
    let marcaYo = null, marcaParada = null;
    const filas = new Map();       // k → { el, nom, sen, tiempo, modo, valor }

    // ── Filas ────────────────────────────────────────────────────────────────────
    function ponerColor(e, c) { if (!c) return; e.style.setProperty('--c', c.fondo); e.style.setProperty('--ct', c.texto); }

    function chips(e) {
      const c = el('span', 'cn-chips');
      c.append(el('i', 'est', 'ESTIMADO'));
      if (e.tipo === 'EJEMPLO') c.append(el('i', 'eje', 'EJEMPLO'));
      return c;
    }
    const valorTexto = (n) => (n >= 1 ? String(n) : 'llegando');

    function crearFila(it) {
      const b = el('button', 'cn-fila'); b.type = 'button';
      const ins = el('span', 'cn-ins', it.insignia); ponerColor(ins, colorRuta(it.route_id));
      const ruta = el('span', 'cn-ruta');
      const nom = el('b', 'cn-nom'), sen = el('small', 'cn-sen');
      ruta.append(nom, sen);
      const tiempo = el('span', 'cn-tiempo');
      b.append(ins, ruta, tiempo);
      b.addEventListener('click', () => {
        // Tocar una fila abre esa ruta, en SU sentido, y esa parada (irARuta usa elegirRuta + abrirParada de la maqueta).
        const f = filas.get(it.k); const actual = f && f.item;
        const x = actual || it;
        plegar(); irARuta(x.route_id, x.key, x.orden);
        if (escritorio()) o.cerrarPanel && o.cerrarPanel();
      });
      return { el: b, nom, sen, tiempo, modo: null, valor: null, num: null, item: it };
    }

    function rodar(numEl, nuevo) {
      const viejo = numEl.lastElementChild;
      const b = el('b', null, nuevo);
      numEl.append(b);
      if (reducir() || !viejo) { if (viejo) viejo.remove(); return; }
      const op = { duration: 380, easing: EASE };
      const a = viejo.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-100%)', opacity: 0 }], { ...op, fill: 'forwards' });
      a.onfinish = () => viejo.remove();
      b.animate([{ transform: 'translateY(100%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], op);
    }

    function pintarFila(f, it) {
      f.item = it;
      f.el.dataset.key = it.k; f.el.dataset.sentido = it.key;
      f.el.dataset.proximo = it.conNumero ? String(it.n) : 'sin-dato';
      f.nom.textContent = it.nombre;
      f.sen.textContent = '→ ' + it.destino;
      f.el.setAttribute('aria-label', `${it.insignia}, ${it.nombre}, hacia ${it.destino}: ` + (it.conNumero
        ? (it.n >= 1 ? `llega en unos ${it.n} minutos` : 'llegando') + ', ESTIMADO' + (it.e.tipo === 'EJEMPLO' ? ', con valores de EJEMPLO' : '')
        : it.motivo + ', sin número'));
      if (it.conNumero) {
        const v = valorTexto(it.n);
        if (f.modo !== 'num') {
          f.tiempo.replaceChildren();
          const val = el('span', 'cn-valor');
          const num = el('span', 'cn-num'); num.append(el('b', null, v));
          val.append(el('span', 'cn-aprox', '≈'), num, el('span', 'cn-min', 'min'));
          f.tiempo.append(val, chips(it.e));
          f.modo = 'num'; f.num = num; f.valor = v;
        } else if (f.valor !== v) {
          rodar(f.num, v); f.valor = v;
        }
        f.tiempo.classList.toggle('cn-llegando', it.n < 1);
        const c = f.tiempo.querySelector('.cn-chips');
        const quiereEje = it.e.tipo === 'EJEMPLO';
        if (!!c.querySelector('.eje') !== quiereEje) c.replaceWith(chips(it.e));
      } else if (f.modo !== 'sin' || f.motivoTxt !== it.motivo) {
        f.tiempo.replaceChildren(el('span', 'cn-sin', it.motivo));
        f.tiempo.classList.remove('cn-llegando');
        f.modo = 'sin'; f.num = null; f.valor = null; f.motivoTxt = it.motivo;
      }
    }

    function entrarFila(f, i, base = 0) {
      if (reducir()) return;
      f.el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 380, delay: base + i * 130, easing: EASE, fill: 'backwards' });
    }

    function salirFila(f) {
      const e = f.el;
      if (reducir() || !e.isConnected) { e.remove(); return; }
      e.style.position = 'absolute'; e.style.left = '8px'; e.style.right = '8px'; e.style.top = e.offsetTop + 'px'; e.style.pointerEvents = 'none';
      const a = e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: EASE, fill: 'forwards' });
      a.onfinish = () => e.remove();
    }

    // ── Pintar todo (cabecera, filas, pie) ───────────────────────────────────────
    function pintar({ animarEntrada = false } = {}) {
      if (!parada) return;
      items = calcular(parada);
      const m = parada.metros;
      nombreP.textContent = parada.nombre;
      pieTxt.textContent = `${textoMetros(m)} · ${minAPie(m)} min`;
      raiz.dataset.codigo = parada.numero;     // solo en el atributo: nunca a la vista
      raiz.dataset.ciclo = String(ciclo);

      // Cápsula plegada: la primera ruta (la más próxima con número).
      const p1 = items[0];
      primera.replaceChildren();
      if (p1 && p1.conNumero) {
        const ins = el('span', 'cn-mini-ins', p1.insignia); ponerColor(ins, colorRuta(p1.route_id));
        primera.append(ins, el('span', 'cn-mini-t', p1.n >= 1 ? `≈ ${p1.n} min` : 'llegando'), chips(p1.e));
        primera.dataset.proximo = String(p1.n);
      } else {
        primera.append(el('span', 'cn-mini-sin', 'dato por capturar'));
        primera.dataset.proximo = 'sin-dato';
      }
      cab.setAttribute('aria-label', `Tu parada más cercana: ${parada.nombre}, a ${textoMetros(m)}, unos ${minAPie(m)} minutos a pie, ESTIMADO. ${abierto ? 'Plegar' : 'Abrir el tablero'}`);

      // Filas: las 2 primeras. Se conservan las que ya estaban (por ruta-sentido) para reacomodarlas sin saltos.
      const top = items.slice(0, 2);
      const antes = new Map();
      for (const [k, f] of filas) if (f.el.isConnected && !f.saliendo) antes.set(k, f.el.getBoundingClientRect().top);
      const nuevas = [];
      const quedan = new Set(top.map((i) => i.k));
      for (const [k, f] of [...filas]) if (!quedan.has(k)) { f.saliendo = true; filas.delete(k); if (abierto) salirFila(f); else f.el.remove(); }
      top.forEach((it) => {
        let f = filas.get(it.k);
        if (!f) { f = crearFila(it); filas.set(it.k, f); nuevas.push(f); }
        pintarFila(f, it);
      });
      lista.append(...top.map((it) => filas.get(it.k).el));
      if (abierto && !animarEntrada) {
        top.forEach((it, i) => {
          const f = filas.get(it.k);
          if (nuevas.includes(f)) { entrarFila(f, i); return; }
          const t0 = antes.get(it.k);
          if (t0 == null || reducir()) return;
          const delta = t0 - f.el.getBoundingClientRect().top;
          if (Math.abs(delta) > 1) f.el.animate([{ transform: `translateY(${delta}px)` }, { transform: 'translateY(0)' }], { duration: 420, easing: EASE });
        });
      }
      const resto = Math.max(0, items.length - top.length);
      masTxt.textContent = resto ? `+${resto} ${resto === 1 ? 'ruta más' : 'rutas más'}` : '';
      masTxt.hidden = !resto;
      raiz.dataset.rutas = String(items.length);
    }

    // ── Abrir / plegar ───────────────────────────────────────────────────────────
    function poner(v, { silencio = false } = {}) {
      if (ALT_ABIERTO) v = true;
      if (v === abierto) return;
      abierto = v;
      raiz.dataset.abierto = String(v);
      cab.setAttribute('aria-expanded', String(v));
      pintar({ animarEntrada: v });
      if (v) filas.forEach((f, k) => entrarFila(f, items.findIndex((i) => i.k === k), 120));
      if (!silencio && alCambiar) alCambiar();
    }
    const plegar = () => poner(false);
    cab.addEventListener('click', () => { if (!ALT_ABIERTO) poner(!abierto); });

    // ── Ubicación ────────────────────────────────────────────────────────────────
    function darUbicacion({ persistir = true, animar = true } = {}) {
      if (ubic) return false;
      ubic = UBICACION_EJEMPLO.slice();
      parada = masCercana(ubic);
      if (!parada) { ubic = null; return false; }
      if (persistir) { try { localStorage.setItem(CLAVE, '1'); } catch (e) { /* sin almacenamiento */ } }
      raiz.hidden = false; raiz.dataset.estado = 'con';
      pill.hidden = true; caja.hidden = false;
      app.classList.add('cercana-con');
      pintar();
      if (animar && !reducir()) caja.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 360, easing: EASE, fill: 'backwards' });
      // El punto azul de «tú» y la parada: en el mapa, con su leyenda de EJEMPLO.
      marcaYo = L.marker(ubic, {
        icon: L.divIcon({ className: 'cn-yo', html: '<span class="cn-yo-punto"></span><span class="cn-yo-leyenda">ubicación de EJEMPLO</span>', iconSize: [16, 16], iconAnchor: [8, 8] }),
        interactive: false, keyboard: false, zIndexOffset: 500,
      }).addTo(mapa);
      marcaParada = L.circleMarker([parada.lat, parada.lon], { radius: 9, color: '#0d7a72', weight: 4, fillColor: '#fff', fillOpacity: 1, interactive: false, className: 'cn-marca-parada' }).addTo(mapa);
      if (!hayRuta()) mapa.setView(ubic, Math.max(mapa.getZoom(), 15), { animate: animar && !params.get('vista') });
      if (ALT_ABIERTO) poner(true, { silencio: true });
      window.clearInterval(timer);
      timer = window.setInterval(() => { ciclo++; pintar(); }, PERIODO_MS);
      if (alCambiar) alCambiar();
      return true;
    }

    // El círculo «mi ubicación» y la pill hacen lo mismo. Con la ubicación ya dada, el círculo solo vuelve a centrar.
    function pedirUbicacion() {
      if (!ubic) { darUbicacion({ persistir: true, animar: true }); return 'nueva'; }
      if (!hayRuta()) mapa.setView(ubic, Math.max(mapa.getZoom(), 15), { animate: !params.get('vista') });
      return 'ya';
    }
    pill.addEventListener('click', () => pedirUbicacion());

    function quitarUbicacion() {
      ubic = null; parada = null; abierto = false; window.clearInterval(timer);
      if (marcaYo) { marcaYo.remove(); marcaYo = null; }
      if (marcaParada) { marcaParada.remove(); marcaParada = null; }
      filas.forEach((f) => f.el.remove()); filas.clear();
      raiz.dataset.abierto = 'false'; raiz.dataset.estado = 'sin';
      pill.hidden = false; caja.hidden = true; raiz.hidden = ALT_SIN_PILL;
      app.classList.remove('cercana-con');
      document.documentElement.style.removeProperty('--cercana-alto');
      try { localStorage.removeItem(CLAVE); } catch (e) { /* sin almacenamiento */ }
    }

    // El zoom y «mi ubicación» (arriba a la derecha en teléfono parado) bajan lo que mide el tablero: así nada se encima.
    new ResizeObserver(() => {
      if (!caja.hidden) document.documentElement.style.setProperty('--cercana-alto', `${Math.round(caja.getBoundingClientRect().height)}px`);
    }).observe(caja);

    // Con la ficha de parada abierta y el teléfono acostado no hay lugar: el tablero se pliega y se aparta.
    const vigiaFicha = () => {
      const tapar = acostado.matches && !ficha.hidden;
      raiz.classList.toggle('cn-tapada', tapar);
      if (tapar && abierto && !ALT_ABIERTO) plegar();
    };
    new MutationObserver(vigiaFicha).observe(ficha, { attributes: true, attributeFilter: ['hidden'] });
    acostado.addEventListener('change', vigiaFicha);

    // Lo que ocupa en pantalla (coordenadas del mapa) cuando ya terminó de abrirse: para encuadrar la ruta sin taparla.
    function ocupa() {
      if (!ubic || raiz.hidden || caja.hidden || raiz.classList.contains('cn-tapada')) return null;
      const m = app.getBoundingClientRect(), r = raiz.getBoundingClientRect();
      const alto = cab.offsetHeight + (abierto ? cuerpoIn.scrollHeight : 0);
      return { abajo: r.top - m.top + alto, derecha: r.right - m.left, abierto };
    }

    // ── Arranque ─────────────────────────────────────────────────────────────────
    let guardada = false;
    try { guardada = localStorage.getItem(CLAVE) === '1'; } catch (e) { /* sin almacenamiento */ }
    if (guardada) darUbicacion({ persistir: false, animar: false });

    return {
      darUbicacion, pedirUbicacion, quitarUbicacion, abrir: () => poner(true), plegar, ocupa, refrescar: () => { ciclo++; pintar(); },
      tieneUbicacion: () => !!ubic, abierto: () => abierto, parada: () => parada, items: () => items, UBICACION_EJEMPLO, raiz,
    };
  }

  g.SJDR_CERCANA = { montar, UBICACION_EJEMPLO, M_POR_MIN, PERIODO_MS };
})(typeof window !== 'undefined' ? window : globalThis);
