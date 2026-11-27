// D-77 · Pantalla del estimador (maqueta integral, B1). Lee SJDR_EST (comun/estimador.js) y SJDR_CONFIG.
// - Al tocar una parada: «Próximo camión ESTIMADO ≈ N min», con su rango; si el tipo es EJEMPLO, la palabra
//   EJEMPLO va pegada al número. «¿Cómo se calcula?» abre la fórmula a un toque.
// - Si falta un dato (POR CAPTURAR) o es fuera de horario: no hay número y se dice el motivo.
// - Casillas de configuración por ruta y sentido, editables (solo para la demo, en localStorage), cada una
//   con la etiqueta de su tipo (POR CAPTURAR / EJEMPLO / DATO). Un valor escrito aquí es EJEMPLO: nunca DATO.
(function (g) {
  'use strict';

  const CLAVE = 'sjdrbus.maqueta.config';
  const NOMBRE_SENTIDO = { IDA: 'Ida', REGRESO: 'Vuelta' };
  const CERRAR = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#12262d" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function el(tag, clase, texto) {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto != null) e.textContent = texto;
    return e;
  }
  const clon = (x) => JSON.parse(JSON.stringify(x));
  function etiqueta(tipo) { return g.SJDR_RUTAS_UI.etiquetaTipo(tipo); }

  function montar({ cont, config, est, reloj, alCerrar, alCambiar }) {
    const original = clon(config);
    let sesion = null; // { modo:'parada'|'bus', entrada, key, datos, orden, info }
    let verFormula = false, verMueve = false;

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
        ul.append(li);
      };
      const v = (x, suf) => (x && x.tipo !== 'POR CAPTURAR' && x.valor != null ? x.valor + (suf || '') : 'por capturar');
      fila('Unidades', c.unidades, v(c.unidades));
      fila('Vueltas al día', c.vueltas_dia, v(c.vueltas_dia));
      fila('Horario', c.horario, c.horario && c.horario.valor ? c.horario.valor.inicio + ' a ' + c.horario.valor.fin : 'por capturar');
      fila('Duración de ' + NOMBRE_SENTIDO[key].toLowerCase(), c[key] && c[key].duracion_min, v(c[key] && c[key].duracion_min, ' min'));
      return ul;
    }

    function cabecera(titulo, sub, numero) {
      const cab = el('div', 'ficha-est-cab');
      if (numero != null) cab.append(el('span', 'ficha-orden', String(numero)));
      const t = el('div', 'ficha-est-titulo');
      t.append(el('b', null, titulo), el('small', null, sub));
      cab.append(t);
      const x = el('button', 'cerrar'); x.type = 'button'; x.id = 'cerrar-ficha-est'; x.setAttribute('aria-label', 'Cerrar');
      x.innerHTML = CERRAR;
      x.addEventListener('click', cerrar);
      cab.append(x);
      return cab;
    }

    function bloqueMueve() {
      const d = el('div', 'mueve');
      d.id = 'mueve-texto';
      d.append(el('b', null, '¿Qué lo mueve?'));
      d.append(el('p', null, 'El camión del mapa se mueve con la configuración de esta ruta (unidades, vueltas al día, horario y duración del recorrido), no con un GPS. Sin GPS no se sabe dónde va el camión de verdad: esta posición es ESTIMADA y coincide con el número de «Próximo camión». Cuando haya un GPS real se dirá aparte.'));
      return d;
    }

    function botones(conMueve = true) {
      const fila = el('div', 'ficha-botones');
      const f = el('button', 'sec'); f.type = 'button'; f.id = 'boton-formula';
      f.textContent = '¿Cómo se calcula?';
      f.setAttribute('aria-expanded', String(verFormula));
      f.addEventListener('click', () => { verFormula = !verFormula; render(); });
      fila.append(f);
      if (conMueve) {
        const m = el('button', 'sec'); m.type = 'button'; m.id = 'boton-mueve';
        m.textContent = '¿Qué lo mueve?';
        m.setAttribute('aria-expanded', String(verMueve));
        m.addEventListener('click', () => { verMueve = !verMueve; render(); });
        fila.append(m);
      }
      return fila;
    }

    function render() {
      cont.replaceChildren();
      if (!sesion) { cont.hidden = true; return; }
      cont.hidden = false;
      const { entrada, key, datos } = sesion;
      const n = datos.paradas.length;
      if (sesion.modo === 'bus') return renderBus(n);
      const p = datos.paradas.find((x) => x.orden === sesion.orden);
      cont.append(cabecera(p.nombre, p.numero + ' · parada ' + p.orden + ' de ' + n + ' · ' + NOMBRE_SENTIDO[key] + ' · ' + entrada.insignia, p.orden));
      const r = estimar();

      if (!r.mostrable) {
        const sin = el('div', 'est-sin');
        sin.append(el('b', null, 'Sin estimación'));
        sin.append(el('p', 'est-motivo', r.motivo));
        sin.append(el('p', 'nota', 'No hay número hasta tener el dato: no se inventa. Se captura en «Datos del estimador», en el menú.'));
        cont.append(sin);
      } else {
        const num = el('div', 'est-num');
        const linea = el('div', 'est-linea');
        linea.append(el('span', 'est-rot', 'Próximo camión'), el('span', 'etiqueta', 'ESTIMADO'));
        num.append(linea);
        if (r.proximo_min != null) {
          const gran = el('div', 'est-gran');
          const nowrap = el('span', 'est-nowrap');
          nowrap.append(el('span', 'approx', '≈ '), el('b', 'est-min', String(r.proximo_min)), el('span', 'min', ' min'));
          if (r.tipo === 'EJEMPLO') nowrap.append(el('span', 'etiqueta ejemplo pegada', 'EJEMPLO'));
          gran.append(nowrap);
          num.append(gran);
        } else {
          num.append(el('div', 'est-gran chica', 'Sin más salidas ESTIMADAS hoy en este sentido'));
        }
        const rango = el('p', 'est-rango');
        rango.append('Rango ESTIMADO: de ' + r.rango.min + ' a ' + r.rango.max + ' min');
        if (r.tipo === 'EJEMPLO') rango.append(' ', el('span', 'etiqueta ejemplo pegada', 'EJEMPLO'));
        rango.append(el('small', null, 'Sale un camión cada ' + r.frecuencia_min.toFixed(0) + ' min; sin GPS no se sabe en qué punto va. Es un rango, no un minuto exacto.'));
        num.append(rango);
        cont.append(num);
      }
      cont.append(botones());
      if (verFormula) cont.append(bloqueFormula(r, entrada, key));
      if (verMueve) cont.append(bloqueMueve());
    }

    function bloqueFormula(r, entrada, key) {
      const d = el('div', 'formula');
      d.id = 'formula-texto';
      d.append(el('b', null, 'Así se calcula (todo ESTIMADO)'));
      if (r.mostrable) {
        const ol = el('ol');
        r.formula.forEach((l) => ol.append(el('li', null, l)));
        d.append(ol);
      } else d.append(el('p', null, 'Faltan datos para calcular: ' + r.motivo.replace(/^Dato por capturar: /, '') + '.'));
      d.append(el('small', null, 'Datos de esta ruta y sentido:'));
      d.append(lineaInsumos(entrada, key));
      return d;
    }

    function renderBus(n) {
      const { entrada, key, info } = sesion;
      cont.append(cabecera('Autobús ' + entrada.insignia, NOMBRE_SENTIDO[key] + ' · ESTIMADO', null));
      const num = el('div', 'est-num');
      const l = el('div', 'est-linea');
      l.append(el('span', 'est-rot', 'Posición'), el('span', 'etiqueta', 'ESTIMADO'));
      if (config[entrada.route_id] && est.insumos(config, entrada.route_id, key).tipo === 'EJEMPLO') l.append(el('span', 'etiqueta ejemplo', 'EJEMPLO'));
      num.append(l);
      if (info) {
        const pct = Math.round(info.fraccion * 100);
        num.append(el('div', 'est-gran chica', 'Va al ' + pct + ' % del recorrido, rumbo a la parada ' + info.siguiente + ' de ' + n));
      }
      num.append(el('p', 'est-rango', 'Es una posición calculada, no medida: no hay GPS en el camión.'));
      cont.append(num);
      const mueve = bloqueMueve();
      cont.append(mueve);
    }

    function abrirParada(entrada, key, datos, orden) {
      verFormula = false; verMueve = false; // el estado de otra parada o ruta no se hereda
      sesion = { modo: 'parada', entrada, key, datos, orden };
      render();
    }
    function abrirBus(entrada, key, datos, info) {
      verMueve = true;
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
      nota.textContent = 'Casillas de la maqueta para esta ruta. Hoy ninguna es dato real: sin valor dice POR CAPTURAR (y no hay número), y lo que escribas aquí es EJEMPLO. Se guarda solo en este navegador.';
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
      contenedor.append(fila('cfg-unidades', 'Unidades', [iU], () => c.unidades.tipo));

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
      abrirParada, abrirBus, cerrar, cerrarSinAviso, refrescar, pintarConfig,
      abierta: () => !!sesion, sesion: () => sesion,
      verFormula(b) { verFormula = !!b; render(); },
      verMueve(b) { verMueve = !!b; render(); },
      estimar: (route_id, key, n, orden) => est.estimar({ config, route_id, sentido: key, paradasTotal: n, ordenMiParada: orden, ahora: reloj.ahora() }),
    };
  }

  g.SJDR_EST_UI = { montar };
})(window);
