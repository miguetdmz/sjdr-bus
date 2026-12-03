// D-77 · Pantalla del estimador (maqueta integral, B1). Lee SJDR_EST (comun/estimador.js) y SJDR_CONFIG.
// - Al tocar una parada: el componente compartido SJDR_PROXIMO.crear(e) (comun/proximo.js: camión llegando,
//   «≈ N min», ESTIMADO, EJEMPLO y rango). Sin código de parada a la vista (ajuste 1). «¿Cómo se calcula?» y
//   «¿Qué lo mueve?» son enlaces discretos al pie.
// - Al tocar el camión (ajuste 4): mosaico con halo que late, «Próxima parada», su nombre y «≈ N min» ESTIMADO al lado, y
//   una línea «parada N de M · R1 → destino». Todo sale del MISMO bus.infos() que mueve el camión del mapa (lección 3).
// - Si falta un dato (POR CAPTURAR) o es fuera de horario: no hay número y se dice el motivo.
// - Casillas de configuración por ruta y sentido, editables (solo para la demo, en localStorage), cada una
//   con la etiqueta de su tipo (POR CAPTURAR / EJEMPLO / DATO). Un valor escrito aquí es EJEMPLO: nunca DATO.
(function (g) {
  'use strict';

  const CLAVE = 'sjdrbus.maqueta.config';
  const NOMBRE_SENTIDO = { IDA: 'Ida', REGRESO: 'Vuelta' };
  const CERRAR = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#12262d" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  const SENTIDO_FLECHA = {
    IDA: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>',
    REGRESO: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H4M10 6l-6 6 6 6"/></svg>',
  };
  const ICO_PARADA_MINI = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="6" r="2.4"/><circle cx="6" cy="18" r="2.4"/><path d="M6 8.6v6.8M13 6h7M13 18h7"/></svg>';

  function el(tag, clase, texto) {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto != null) e.textContent = texto;
    return e;
  }
  const clon = (x) => JSON.parse(JSON.stringify(x));
  function etiqueta(tipo) { return g.SJDR_RUTAS_UI.etiquetaTipo(tipo); }

  function montar({ cont, config, est, reloj, alCerrar, alCambiar, colorRuta }) {
    const original = clon(config);
    let sesion = null; // { modo:'parada'|'bus', entrada, key, datos, orden, info }
    let verFormula = false, verMueve = false, ultimoAbierto = null;

    // ── localStorage de la demo ───────────────────────────────────────
    function cargarGuardado() {
      try {
        const s = JSON.parse(localStorage.getItem(CLAVE) || '{}');
        for (const id of Object.keys(s)) if (config[id]) config[id] = s[id];
      } catch (e) { /* sin almacenamiento: la demo sigue sin recordar */ }
    }
    function guardar() {
      try {
        const dif = {};
        for (const id of Object.keys(config)) if (JSON.stringify(config[id]) !== JSON.stringify(original[id])) dif[id] = config[id];
        if (Object.keys(dif).length) localStorage.setItem(CLAVE, JSON.stringify(dif));
        else localStorage.removeItem(CLAVE);
      } catch (e) { /* idem */ }
    }
    cargarGuardado();

    // ── Ficha de parada / de autobús ───────────────────────────────────
    function estimar() {
      const { entrada, key, datos, orden } = sesion;
      return est.estimar({ config, route_id: entrada.route_id, sentido: key, paradasTotal: datos.paradas.length, ordenMiParada: orden, ahora: reloj.ahora() });
    }

    function lineaInsumos(entrada, key) {
      const c = config[entrada.route_id];
      const ul = el('ul', 'insumos');
      const fila = (nombre, campo, txt) => {
        const li = el('li');
        li.append(el('span', null, nombre + ': ' + txt + ' '), etiqueta(campo ? campo.tipo : 'POR CAPTURAR'));
        if (campo && campo.tipo === 'DATO' && campo.nota) li.append(el('small', 'insumo-nota', ' (' + campo.nota + ')'));
        ul.append(li);
      };
      const v = (x, suf) => (x && x.tipo !== 'POR CAPTURAR' && x.valor != null ? x.valor + (suf || '') : 'por capturar');
      fila('Unidades', c.unidades, v(c.unidades));
      fila('Vueltas al día', c.vueltas_dia, v(c.vueltas_dia));
      fila('Horario', c.horario, c.horario && c.horario.valor ? c.horario.valor.inicio + ' a ' + c.horario.valor.fin : 'por capturar');
      fila('Duración de ' + NOMBRE_SENTIDO[key].toLowerCase(), c[key] && c[key].duracion_min, v(c[key] && c[key].duracion_min, ' min'));
      return ul;
    }

    // Cabecera: lo de la izquierda (nodos) + botón de cerrar.
    function cabecera(izq, etiquetaAria) {
      const cab = el('div', 'ficha-est-cab');
      if (etiquetaAria) { cab.setAttribute('role', 'group'); cab.setAttribute('aria-label', etiquetaAria); }
      cab.append(...izq);
      cab.append(botonCerrar());
      return cab;
    }
    function botonCerrar() {
      const x = el('button', 'cerrar'); x.type = 'button'; x.id = 'cerrar-ficha-est'; x.setAttribute('aria-label', 'Cerrar');
      x.innerHTML = CERRAR;
      x.addEventListener('click', cerrar);
      return x;
    }
    // Mini iconos de la ficha (ajuste 1): sentido (flecha), «5/29» y la insignia de la ruta.
    function iconoSentido(key) {
      const s = el('span', 'mini-sentido');
      s.setAttribute('role', 'img'); s.setAttribute('aria-label', NOMBRE_SENTIDO[key]); s.title = NOMBRE_SENTIDO[key];
      s.innerHTML = SENTIDO_FLECHA[key];
      s.dataset.sentido = key;
      return s;
    }
    function pastillaOrden(orden, n) {
      const s = el('span', 'mini-orden');
      s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Parada ' + orden + ' de ' + n); s.title = 'Parada ' + orden + ' de ' + n;
      s.innerHTML = ICO_PARADA_MINI;
      s.append(el('b', null, orden + '/' + n));
      return s;
    }
    function insigniaMini(entrada) {
      const s = el('span', 'mini-insignia', entrada.insignia);
      const c = colorRuta && colorRuta(entrada.route_id);
      if (c) { s.style.background = c.fondo; s.style.color = c.texto; }
      s.setAttribute('aria-label', 'Ruta ' + entrada.insignia);
      return s;
    }
    function mosaico(clase) {
      const m = el('span', 'bus-mosaico ' + (clase || ''));
      m.innerHTML = g.SJDR_PROXIMO.ICONO_BUS;
      m.setAttribute('aria-hidden', 'true');
      return m;
    }

    function bloqueMueve() {
      const d = el('div', 'mueve');
      d.id = 'mueve-texto';
      d.append(el('b', null, '¿Qué lo mueve?'));
      d.append(el('p', null, 'Es una posición calculada, no medida: no hay GPS en el camión.'));
      d.append(el('p', null, 'El camión del mapa se mueve con la configuración de esta ruta (unidades, vueltas al día, horario y duración del recorrido), no con un GPS. Sin GPS no se sabe dónde va el camión de verdad: esta posición es ESTIMADA y coincide con el número de «Próximo camión». Cuando haya un GPS real se dirá aparte.'));
      return d;
    }

    // Enlaces discretos al pie (≈13 px, subrayados); el área táctil mide 44 px de alto con padding.
    function enlace(id, texto, abierto, alTocar) {
      const b = el('button', 'enlace'); b.type = 'button'; b.id = id;
      b.textContent = texto;
      b.setAttribute('aria-expanded', String(abierto));
      b.addEventListener('click', alTocar);
      return b;
    }
    function enlaces(conFormula) {
      const fila = el('div', 'ficha-enlaces');
      if (conFormula) fila.append(enlace('boton-formula', '¿Cómo se calcula?', verFormula, () => { verFormula = !verFormula; ultimoAbierto = 'formula'; render(); }));
      fila.append(enlace('boton-mueve', '¿Qué lo mueve?', verMueve, () => { verMueve = !verMueve; ultimoAbierto = 'mueve'; render(); }));
      return fila;
    }

    // Al abrir una explicación la ficha crece (hasta ~85 % del alto visible, clase .expl) y desplaza sola su
    // contenido para que el PRIMER párrafo del bloque abierto («Sale un camión cada…», «no hay GPS…») quede a
    // la vista. Al cerrar vuelve a su tamaño. Sin animación: el último cuadro es el reposo (lección 5).
    function render() {
      pintar();
      if (!sesion) return;
      const f = verFormula && sesion.modo === 'parada', m = verMueve;
      const abierto = f || m;
      cont.classList.toggle('expl', abierto);
      if (!abierto) { cont.scrollTop = 0; return; }
      const bloque = cont.querySelector(m && (!f || ultimoAbierto !== 'formula') ? '.mueve' : '.formula');
      const p = bloque && bloque.querySelector('p');
      if (!p) return;
      const rc = cont.getBoundingClientRect(), rp = p.getBoundingClientRect();
      const exceso = rp.bottom - (rc.bottom - 12);
      if (exceso > 0) cont.scrollTop += exceso;
    }

    function pintar() {
      cont.replaceChildren();
      sesion && (sesion.vista = null);
      if (!sesion) { cont.hidden = true; return; }
      cont.hidden = false;
      const { entrada, key, datos } = sesion;
      const n = datos.paradas.length;
      if (sesion.modo === 'bus') return renderBus(n);
      const p = datos.paradas.find((x) => x.orden === sesion.orden);
      // El código de parada (P-xxxx) no se muestra: queda solo en data-* para las pruebas.
      cont.dataset.codigo = p.numero;
      const t = el('div', 'ficha-est-titulo');
      const sub = el('div', 'ficha-minis');
      sub.append(pastillaOrden(p.orden, n), iconoSentido(key), insigniaMini(entrada));
      t.append(el('b', null, p.nombre), sub);
      cont.append(cabecera([el('span', 'ficha-orden', String(p.orden)), t], 'Parada ' + p.orden + ' de ' + n + ': ' + p.nombre + ', ' + NOMBRE_SENTIDO[key] + ', ruta ' + entrada.insignia));
      const r = estimar();

      if (!r.mostrable) {
        cont.append(g.SJDR_PROXIMO.crear(r));
        cont.append(el('p', 'nota', 'No hay número hasta tener el dato: no se inventa. Se captura en «Datos del estimador», en el menú.'));
      } else {
        cont.append(g.SJDR_PROXIMO.crear(r));
      }
      cont.append(enlaces(true));
      if (verFormula) cont.append(bloqueFormula(r, entrada, key));
      if (verMueve) cont.append(bloqueMueve());
    }

    function bloqueFormula(r, entrada, key) {
      const d = el('div', 'formula');
      d.id = 'formula-texto';
      d.append(el('b', null, 'Así se calcula (todo ESTIMADO)'));
      if (r.mostrable) {
        d.append(el('p', 'formula-frec', 'Sale un camión cada ' + r.frecuencia_min.toFixed(0) + ' min; sin GPS no se sabe en qué punto va. Es un rango, no un minuto exacto.'));
        d.append(el('p', 'formula-rango', 'Puede variar de ' + r.rango.min + ' a ' + r.rango.max + ' min: sin GPS no se sabe en qué punto va el camión.'));
        const ol = el('ol');
        r.formula.forEach((l) => ol.append(el('li', null, l)));
        d.append(ol);
      } else d.append(el('p', null, 'Faltan datos para calcular: ' + r.motivo.replace(/^Dato por capturar: /, '') + '.'));
      d.append(el('small', null, 'Datos de esta ruta y sentido:'));
      d.append(lineaInsumos(entrada, key));
      return d;
    }

    // ── Ficha del autobús: mosaico con halo + próxima parada ──────────────────────────
    const acotar = (x) => Math.min(1, Math.max(0, x));
    // Minutos que le faltan al camión para llegar a su parada siguiente, del MISMO cálculo que lo mueve:
    // tramos que faltan × tiempo por tramo (= duración del sentido ÷ tramos; el mismo porTramo_s de SJDR_EST.estimar).
    // «Tramos que faltan» = (siguiente − 1) − fracción × (n − 1), con fracción y siguiente de bus.infos().
    // Se prefiere esto a «fracción × duración» porque el estimador reparte el tiempo en tramos iguales: así el
    // número es exactamente lo que el camión del mapa recorre en ese tiempo (lección 3).
    function minutosAProxima(info, n) {
      const { entrada, key } = sesion;
      const ins = est.insumos(config, entrada.route_id, key);
      if (!ins.dato || (ins.falta && ins.falta.length)) return null;
      const dur = key === 'IDA' ? ins.dato.dur_ida : ins.dato.dur_reg;
      const tramos = Math.max(1, n - 1);
      const faltan = Math.max(0, (info.siguiente - 1) - acotar(info.fraccion) * tramos);
      return { min: (faltan * (dur * 60 / tramos)) / 60, tipo: ins.tipo };
    }
    // Destino del sentido, corto: el nombre de la ruta es «Origen – Destino»; en la IDA el destino es lo último y en la
    // VUELTA lo primero (así «Pedregoso – Centro» va a «Centro» en la ida y a «Pedregoso» en la vuelta). Sin guion: la última parada de ese sentido (cada sentido lleva su propia lista).
    function destinoCorto(entrada, key, datos) {
      const partes = String(entrada.nombre || '').split(/\s[–—-]\s/).map((x) => x.trim()).filter(Boolean);
      if (partes.length > 1) return key === 'IDA' ? partes[partes.length - 1] : partes[0];
      const ps = datos.paradas; return ps.length ? ps[ps.length - 1].nombre : '';
    }
    // Se actualiza solo el texto: el mosaico y su halo no se vuelven a crear (el latido no se reinicia).
    function pintarCamion(v, info, n) {
      const f = acotar(info.fraccion);
      // «Va en la parada N de M»: N = la última que ya pasó (la siguiente − 1, mínimo 1), del MISMO bus.infos() que mueve el camión.
      const pasada = Math.max(1, info.siguiente - 1);
      const { entrada, key, datos } = sesion;
      const m = minutosAProxima(info, n);
      const sig = datos.paradas.find((x) => x.orden === info.siguiente);
      const ej = est.insumos(config, entrada.route_id, key).tipo === 'EJEMPLO';
      v.caja.setAttribute('aria-label', 'Autobús ' + entrada.insignia + ', ' + NOMBRE_SENTIDO[key] + ', va en la parada ' + pasada + ' de ' + n + ', ESTIMADO' + (ej ? ', con valores de EJEMPLO' : ''));
      v.caja.dataset.pct = String(Math.round(f * 100)); v.caja.dataset.parada = String(pasada);
      v.pasada.textContent = String(pasada); v.total.textContent = String(n);
      v.nombre.textContent = sig ? sig.nombre : '';
      v.rotulo.hidden = v.nombre.hidden = !sig;
      v.min.replaceChildren();
      if (!m || !sig) { delete v.prox.dataset.min; delete v.prox.dataset.siguiente; v.min.hidden = true; return; }
      v.min.hidden = false;
      const redondo = Math.round(m.min);
      v.prox.dataset.min = String(redondo); v.prox.dataset.siguiente = String(info.siguiente);
      if (redondo < 1) { v.min.className = 'cam-min corto'; v.min.textContent = 'menos de 1 min'; }
      else { v.min.className = 'cam-min'; v.min.append(el('span', 'cam-aprox', '≈'), el('b', null, String(redondo)), el('span', 'cam-u', 'min')); }
    }
    function fichaCamion(info, datos, ej) {
      const n = datos.paradas.length;
      const { entrada, key } = sesion;
      const caja = el('div', 'cam'); caja.setAttribute('role', 'group');
      const celda = el('div', 'cam-celda');
      const halo = el('span', 'cam-halo'); halo.setAttribute('aria-hidden', 'true');
      celda.append(halo, mosaico());
      const cab = el('div', 'cam-cab');
      const rotulo = el('span', 'cam-rotulo', 'Próxima parada'), nombre = el('span', 'cam-nombre');
      cab.append(rotulo, nombre);
      const prox = el('div', 'cam-prox'); prox.dataset.r = 'proxima-parada';
      const min = el('div', 'cam-min');
      const chips = el('div', 'cam-chips');
      chips.append(el('span', 'etiqueta', 'ESTIMADO'));
      if (ej) chips.append(el('span', 'etiqueta ejemplo', 'EJEMPLO'));
      prox.append(min, chips);
      caja.append(celda, cab, botonCerrar(), prox);
      const pie = el('p', 'cam-pie'); pie.dataset.r = 'camion-pie';
      const pasada = el('b'), total = el('b');
      pie.append(el('span', null, 'parada '), pasada, el('span', null, ' de '), total);
      const ins = insigniaMini(entrada); ins.className = 'cam-ins';
      pie.append('·', ins, '→', el('span', 'cam-destino', destinoCorto(entrada, key, datos)));
      const v = { caja, prox, min, nombre, rotulo, pasada, total };
      pintarCamion(v, info, n);
      return { v, caja, pie };
    }

    function renderBus(n) {
      const { entrada, key, info, datos } = sesion;
      const ej = config[entrada.route_id] && est.insumos(config, entrada.route_id, key).tipo === 'EJEMPLO';
      if (info) {
        const b = fichaCamion(info, datos, ej);
        sesion.vista = b.v;
        cont.append(b.caja);
        const base = el('div', 'ficha-bus-pie');   // la línea chica y el enlace comparten renglón (ahorra alto)
        base.append(b.pie, enlaces(false));
        cont.append(base);
      } else {
        // Desde «¿Qué lo mueve?» del menú (sin camión tocado): solo el aviso y la explicación.
        const izq = el('div', 'ficha-bus-id');
        izq.append(mosaico(), insigniaMini(entrada), iconoSentido(key), el('span', 'etiqueta', 'ESTIMADO'));
        if (ej) izq.append(el('span', 'etiqueta ejemplo', 'EJEMPLO'));
        cont.append(cabecera([izq], 'Autobús ' + entrada.insignia + ', ' + NOMBRE_SENTIDO[key] + ', ESTIMADO' + (ej ? ', con valores de EJEMPLO' : '')));
        cont.append(enlaces(false));
      }
      if (verMueve) cont.append(bloqueMueve());
    }

    // El camión del mapa se mueve: la ficha toma de bus.infos() el MISMO camión (el más cercano a su última
    // posición), sin calcular nada aparte.
    function actualizarBus(infos) {
      if (!sesion || sesion.modo !== 'bus' || !sesion.info || !sesion.vista) return;
      let mejor = null, md = 0.12;
      for (const i of infos || []) { const d = Math.abs(i.fraccion - sesion.info.fraccion); if (d <= md) { md = d; mejor = i; } }
      if (!mejor || mejor.fraccion === sesion.info.fraccion) return;
      sesion.info = mejor;
      pintarCamion(sesion.vista, mejor, sesion.datos.paradas.length);
    }

    function abrirParada(entrada, key, datos, orden) {
      verFormula = false; verMueve = false; // el estado de otra parada o ruta no se hereda
      sesion = { modo: 'parada', entrada, key, datos, orden };
      render();
    }
    function abrirBus(entrada, key, datos, info) {
      verMueve = !info; // desde «¿Qué lo mueve?» del menú (sin camión tocado) se abre la explicación; al tocar el camión, solo con el enlace
      sesion = { modo: 'bus', entrada, key, datos, info };
      render();
    }
    function cerrar() { sesion = null; verFormula = false; verMueve = false; render(); alCerrar && alCerrar(); }
    function cerrarSinAviso() { sesion = null; verFormula = false; verMueve = false; render(); }
    // Cada segundo el «próximo» se recalcula con el reloj de la demostración (sin tocar el DOM si no cambió).
    let ultimo = '';
    setInterval(() => {
      if (!sesion || sesion.modo !== 'parada') return;
      const r = estimar();
      const firma = JSON.stringify([r.mostrable, r.motivo, r.proximo_min, r.rango]);
      if (firma !== ultimo) { ultimo = firma; render(); }
    }, 1000);
    function refrescar() { ultimo = ''; if (sesion) render(); }

    // ── Casillas de configuración (por ruta y sentido) ───────────────────
    function pintarConfig(contenedor, entrada, key) {
      contenedor.replaceChildren();
      const id = entrada.route_id;
      const c = config[id];
      contenedor.append(el('h3', 'titulo-seccion', 'Datos del estimador'));
      const nota = el('p', 'nota');
      nota.textContent = 'Casillas de la maqueta para esta ruta. Casi ninguna es dato real (la que lo es dice DATO): sin valor dice POR CAPTURAR (y no hay número), y lo que escribas aquí es EJEMPLO. Se guarda solo en este navegador.';
      contenedor.append(nota);
      if (!c) { contenedor.append(el('p', 'nota', 'Esta ruta no tiene configuración.')); return; }

      const tags = [];
      function fila(idCampo, etiquetaTxt, entradas, tipoDe) {
        const f = el('div', 'cfg-fila');
        const lab = el('label', null, etiquetaTxt); lab.htmlFor = idCampo;
        f.append(lab);
        const caja = el('div', 'cfg-campos');
        entradas.forEach((x) => caja.append(x));
        const tag = el('span', 'cfg-tag');
        tag.append(etiqueta(tipoDe()));
        caja.append(tag);
        f.append(caja);
        tags.push({ tag, tipoDe });
        return f;
      }
      const retag = () => tags.forEach(({ tag, tipoDe }) => tag.replaceChildren(etiqueta(tipoDe())));
      const numero = (idCampo, valor, max) => {
        const i = el('input'); i.type = 'number'; i.id = idCampo; i.min = '1'; i.max = String(max); i.step = '1'; i.inputMode = 'numeric';
        if (valor != null) i.value = String(valor);
        return i;
      };
      function ligarNumero(i, tomar, poner) {
        i.addEventListener('input', () => {
          const t = i.value.trim();
          if (t === '') { poner({ valor: null, tipo: 'POR CAPTURAR' }); i.removeAttribute('aria-invalid'); }
          else {
            const v = Number(t);
            if (!Number.isFinite(v) || v < 1 || v > Number(i.max)) { i.setAttribute('aria-invalid', 'true'); return; }
            i.removeAttribute('aria-invalid');
            poner({ valor: v, tipo: 'EJEMPLO' });
          }
          guardar(); retag(); alCambiar && alCambiar();
        });
      }
      const v = (x) => (x && x.valor != null ? x.valor : null);

      const iU = numero('cfg-unidades', v(c.unidades), 99);
      ligarNumero(iU, () => c.unidades, (x) => { c.unidades = x; });
      const filaU = fila('cfg-unidades', 'Unidades', [iU], () => c.unidades.tipo);
      // Nota del dato (D-77 ajuste 4: «hay días con 4»): solo mientras el valor siga siendo el DATO; si se edita pasa a EJEMPLO y se oculta.
      const notaU = el('small', 'cfg-nota', c.unidades.nota || ''); notaU.dataset.r = 'nota-unidades';
      const verNotaU = () => { notaU.hidden = !(c.unidades.tipo === 'DATO' && c.unidades.nota); };
      verNotaU(); filaU.append(notaU); tags.push({ tag: { replaceChildren: verNotaU }, tipoDe: () => '' });
      contenedor.append(filaU);

      const iV = numero('cfg-vueltas', v(c.vueltas_dia), 99);
      ligarNumero(iV, () => c.vueltas_dia, (x) => { c.vueltas_dia = x; });
      contenedor.append(fila('cfg-vueltas', 'Vueltas al día', [iV], () => c.vueltas_dia.tipo));

      const h = c.horario && c.horario.valor ? c.horario.valor : { inicio: '', fin: '' };
      const iI = el('input'); iI.type = 'time'; iI.id = 'cfg-inicio'; iI.value = h.inicio || '';
      const iF = el('input'); iF.type = 'time'; iF.id = 'cfg-fin'; iF.value = h.fin || '';
      iI.setAttribute('aria-label', 'Horario de servicio: inicio'); iF.setAttribute('aria-label', 'Horario de servicio: fin');
      const alHorario = () => {
        if (!iI.value || !iF.value) { c.horario = { valor: null, tipo: 'POR CAPTURAR' }; iI.removeAttribute('aria-invalid'); iF.removeAttribute('aria-invalid'); }
        else if (iF.value <= iI.value) { iF.setAttribute('aria-invalid', 'true'); return; }
        else { iI.removeAttribute('aria-invalid'); iF.removeAttribute('aria-invalid'); c.horario = { valor: { inicio: iI.value, fin: iF.value }, tipo: 'EJEMPLO' }; }
        guardar(); retag(); alCambiar && alCambiar();
      };
      iI.addEventListener('input', alHorario); iF.addEventListener('input', alHorario);
      const sep = el('span', 'sep', 'a');
      contenedor.append(fila('cfg-inicio', 'Horario de servicio', [iI, sep, iF], () => c.horario.tipo));

      // Cada sentido con SU duración (regla 10): la del sentido elegido va resaltada.
      for (const k of ['IDA', 'REGRESO']) {
        if (!c[k]) c[k] = { duracion_min: { valor: null, tipo: 'POR CAPTURAR' } };
        const i = numero('cfg-dur-' + k.toLowerCase(), v(c[k].duracion_min), 600);
        ligarNumero(i, () => c[k].duracion_min, (x) => { c[k].duracion_min = x; });
        const f = fila('cfg-dur-' + k.toLowerCase(), 'Duración de ' + NOMBRE_SENTIDO[k].toLowerCase() + ' (min)', [i], () => c[k].duracion_min.tipo);
        if (k === key) f.classList.add('actual');
        contenedor.append(f);
      }

      // Reloj de la demostración: no es un dato de la ruta, solo mueve el camión y cambia el «próximo».
      const rel = el('div', 'cfg-reloj');
      rel.append(el('b', null, 'Reloj de la demostración'));
      const rf = el('div', 'cfg-fila');
      const lh = el('label', null, 'Hora'); lh.htmlFor = 'cfg-hora'; rf.append(lh);
      const rc = el('div', 'cfg-campos');
      const ih = el('input'); ih.type = 'time'; ih.id = 'cfg-hora'; ih.value = reloj.hhmm();
      ih.addEventListener('input', () => { if (ih.value) { reloj.fijar(ih.value); alCambiar && alCambiar(); } });
      const sel = el('select'); sel.id = 'cfg-vel'; sel.setAttribute('aria-label', 'Velocidad del reloj');
      [['1', 'Tiempo real'], ['60', '×60 (1 min por segundo)'], ['300', '×300']].forEach(([val, t]) => {
        const o = el('option', null, t); o.value = val; if (Number(val) === reloj.vel && !reloj.congelado) o.selected = true; sel.append(o);
      });
      sel.addEventListener('change', () => { reloj.congelar(false); reloj.velocidad(Number(sel.value)); });
      const ahora = el('button', 'borrar'); ahora.type = 'button'; ahora.textContent = 'Hora real';
      ahora.addEventListener('click', () => { reloj.ahoraReal(); ih.value = reloj.hhmm(); sel.value = '1'; alCambiar && alCambiar(); });
      rc.append(ih, sel, ahora);
      rf.append(rc);
      rel.append(rf);
      contenedor.append(rel);

      const rest = el('button', 'borrar restablecer'); rest.type = 'button'; rest.id = 'cfg-restablecer';
      rest.textContent = 'Restablecer los valores de esta ruta';
      rest.addEventListener('click', () => {
        config[id] = clon(original[id]);
        guardar(); pintarConfig(contenedor, entrada, key); alCambiar && alCambiar();
      });
      contenedor.append(rest);
    }

    return {
      abrirParada, abrirBus, cerrar, cerrarSinAviso, refrescar, pintarConfig, actualizarBus,
      abierta: () => !!sesion, sesion: () => sesion,
      verFormula(b) { verFormula = !!b; ultimoAbierto = 'formula'; render(); },
      verMueve(b) { verMueve = !!b; ultimoAbierto = 'mueve'; render(); },
      estimar: (route_id, key, n, orden) => est.estimar({ config, route_id, sentido: key, paradasTotal: n, ordenMiParada: orden, ahora: reloj.ahora() }),
    };
  }

  g.SJDR_EST_UI = { montar };
})(window);
