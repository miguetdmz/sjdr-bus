// D-84 (maqueta): copia de web/src/ficha-est.ts con los renglones 7 (volver al detalle), 11 («¿Qué lo mueve?» dice la verdad de
// cada ruta) y 14 (el aviso de datos de las paradas va dentro de «¿Qué lo mueve?»).
// D-77 v0.9 parte 2 (maqueta aprobada: docs/maquetas/integral/modulos/estimador-ui.js): ficha de parada con el
// «próximo camión». Abajo, sobre el mapa, en el lugar del aviso de la ruta. Sin código de parada a la vista (solo en
// data-codigo para las pruebas). «¿Cómo se calcula?» es un texto de enlace chico y discreto, no un botón.
// Si falta un dato (POR CAPTURAR) o es fuera de horario no hay número y se dice el motivo (nunca «≈ 0 min»).
import type { Config } from './config';
import { esFueraDeHorario, esLlegando, estimar, horarioDeMotivo, insumos, posicionesBuses, TEXTO_LLEGANDO, type Estimado, type Sentido } from './estimador';
import type { InfoBus } from './autobus';
import { crearProximo, ICONO_BUS_PROXIMO } from './proximo';
import { AVISO_PARADAS, etiquetaTipo } from './rutas-mapa';
import type { ParadaTrazo, SentidoTrazo } from './trazos';

const NOMBRE_SENTIDO = { IDA: 'Ida', REGRESO: 'Vuelta' } as const;
const CERRAR = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#12262d" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const SENTIDO_FLECHA = {
  IDA: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>',
  REGRESO: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H4M10 6l-6 6 6 6"/></svg>',
};
const ICO_PARADA_MINI = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="6" r="2.4"/><circle cx="6" cy="18" r="2.4"/><path d="M6 8.6v6.8M13 6h7M13 18h7"/></svg>';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, clase?: string, texto?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto != null) e.textContent = texto;
  return e;
}

export interface EntradaFicha {
  route_id: string;
  insignia: string;
  nombre: string;
}

// modo «parada»: la ficha de una parada con el «próximo camión»; modo «bus»: la del camión (info) o, si se llega desde
// «¿Qué lo mueve?» del detalle (sin camión tocado), solo el aviso y la explicación (info null).
interface Sesion {
  modo: 'parada' | 'bus';
  entrada: EntradaFicha;
  key: Sentido;
  datos: SentidoTrazo;
  orden?: number;
  info?: InfoBus | null;
  vista?: VistaCamion | null;
}

interface VistaCamion {
  caja: HTMLElement;
  prox: HTMLElement;
  min: HTMLElement;
  nombre: HTMLElement;
  rotulo: HTMLElement;
  pasada: HTMLElement;
  total: HTMLElement;
}

interface Montaje {
  cont: HTMLElement;
  config: Config;
  ahora: () => Date;
  colorRuta?: (route_id: string) => { fondo: string; texto: string } | undefined;
  alCerrar?: () => void;
  // D-84 renglón 7: en teléfono, con la ficha abierta, un enlace para volver al detalle de la ruta (null = no se muestra).
  volver?: () => { texto: string; etiqueta: string; ir: () => void } | null;
}

export function montarFicha({ cont, config, ahora, colorRuta, alCerrar, volver }: Montaje) {
  let sesion: Sesion | null = null;
  let verFormula = false;
  let verMueve = false;
  let ultimoAbierto: 'formula' | 'mueve' | null = null;
  let ultimo = '';
  // D-80 H-09: arriba queda fija la cabecera (con la ✕ de cerrar); solo el cuerpo se desplaza, así la ✕ nunca sale de la vista.
  let cuerpo: HTMLElement = cont;
  const nuevoCuerpo = (): HTMLElement => {
    cuerpo = el('div', 'ficha-cuerpo');
    cont.append(cuerpo);
    return cuerpo;
  };
  const firmaDe = (r: Estimado): string => JSON.stringify([r.mostrable, r.motivo, r.proximo_min, r.rango]);

  const estimarAhora = (): Estimado => {
    const { entrada, key, datos, orden } = sesion!;
    return estimar({ config, route_id: entrada.route_id, sentido: key, paradasTotal: datos.paradas.length, ordenMiParada: orden as number, ahora: ahora() });
  };

  function lineaInsumos(entrada: EntradaFicha, key: Sentido): HTMLElement {
    const c = config[entrada.route_id];
    const ul = el('ul', 'insumos');
    const fila = (nombre: string, campo: { tipo: string; nota?: string } | undefined, txt: string) => {
      const li = el('li');
      li.append(el('span', undefined, `${nombre}: ${txt} `), etiquetaTipo(campo ? campo.tipo : 'POR CAPTURAR'));
      if (campo && campo.tipo === 'DATO' && campo.nota) li.append(el('small', 'insumo-nota', ` (${campo.nota})`));
      ul.append(li);
    };
    const v = (x: { tipo: string; valor: unknown } | undefined, suf = '') => (x && x.tipo !== 'POR CAPTURAR' && x.valor != null ? `${x.valor}${suf}` : 'por capturar');
    fila('Unidades', c.unidades, v(c.unidades));
    fila('Vueltas al día', c.vueltas_dia, v(c.vueltas_dia));
    fila('Horario', c.horario, c.horario?.valor ? `${c.horario.valor.inicio} a ${c.horario.valor.fin}` : 'por capturar');
    fila(`Duración de ${NOMBRE_SENTIDO[key].toLowerCase()}`, c[key]?.duracion_min, v(c[key]?.duracion_min, ' min'));
    return ul;
  }

  function botonCerrar(): HTMLButtonElement {
    const x = el('button', 'cerrar');
    x.type = 'button';
    x.id = 'cerrar-ficha-est';
    x.setAttribute('aria-label', 'Cerrar');
    x.innerHTML = CERRAR;
    x.addEventListener('click', cerrar);
    return x;
  }
  // Mini iconos de la ficha (ajuste 1): sentido (flecha), «5/29» y la insignia de la ruta.
  function iconoSentido(key: Sentido): HTMLElement {
    const s = el('span', 'mini-sentido');
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', NOMBRE_SENTIDO[key]);
    s.title = NOMBRE_SENTIDO[key];
    s.innerHTML = SENTIDO_FLECHA[key];
    s.dataset.sentido = key;
    return s;
  }
  function pastillaOrden(orden: number, n: number): HTMLElement {
    const s = el('span', 'mini-orden');
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', `Parada ${orden} de ${n}`);
    s.title = `Parada ${orden} de ${n}`;
    s.innerHTML = ICO_PARADA_MINI;
    s.append(el('b', undefined, `${orden}/${n}`));
    return s;
  }
  function insigniaMini(entrada: EntradaFicha): HTMLElement {
    const s = el('span', 'mini-insignia', entrada.insignia);
    const c = colorRuta?.(entrada.route_id);
    if (c) {
      s.style.background = c.fondo;
      s.style.color = c.texto;
    }
    s.setAttribute('aria-label', `Ruta ${entrada.insignia}`);
    return s;
  }

  function mosaico(clase = ''): HTMLElement {
    const m = el('span', `bus-mosaico ${clase}`.trim());
    m.innerHTML = ICONO_BUS_PROXIMO;
    m.setAttribute('aria-hidden', 'true');
    return m;
  }

  // D-84 renglón 11: la explicación dice la verdad de ESTA ruta y sentido. Si le falta un dato, no hay camión en el mapa y se dice
  // por qué (qué falta); si tiene sus datos pero a esta hora no hay ninguno, también se dice. Con camión, el texto de v0.9.
  // D-84 renglón 14: al final, el aviso de datos de las paradas que antes iba suelto al fondo del detalle.
  function bloqueMueve(): HTMLElement {
    const d = el('div', 'mueve');
    d.id = 'mueve-texto';
    d.append(el('b', undefined, '¿Qué lo mueve?'));
    const s = sesion!;
    const ins = insumos(config, s.entrada.route_id, s.key);
    if (ins.falta && ins.falta.length) {
      d.append(el('p', undefined, `Esta ruta todavía no tiene camión en el mapa: falta el dato de ${ins.falta.join(', ')}. Sin ese dato no se calcula dónde va el camión, y no se inventa.`));
      d.append(el('p', undefined, 'Cuando se capture, el camión se moverá con la configuración de esta ruta (unidades, vueltas al día, horario y duración del recorrido), no con un GPS: será una posición calculada, no medida (ESTIMADA).'));
    } else {
      d.append(el('p', undefined, 'Es una posición calculada, no medida: no hay GPS en el camión.'));
      if (!posicionesBuses({ config, route_id: s.entrada.route_id, sentido: s.key, ahora: ahora() }).length)
        d.append(el('p', undefined, 'A esta hora no hay camión de esta ruta en el mapa (fuera del horario de servicio o entre salidas). Cuando lo haya, se moverá con la configuración de esta ruta (unidades, vueltas al día, horario y duración del recorrido), no con un GPS: su posición será ESTIMADA y coincidirá con el número de «Próximo camión».'));
      else
        d.append(el('p', undefined, 'El camión del mapa se mueve con la configuración de esta ruta (unidades, vueltas al día, horario y duración del recorrido), no con un GPS. Sin GPS no se sabe dónde va el camión de verdad: esta posición es ESTIMADA y coincide con el número de «Próximo camión». Cuando haya un GPS real se dirá aparte.'));
    }
    const aviso = el('p', 'mueve-aviso84');
    aviso.append(el('b', undefined, 'Datos en proceso de validación'), ` · ${AVISO_PARADAS.charAt(0).toLowerCase()}${AVISO_PARADAS.slice(1)}`);
    d.append(aviso);
    return d;
  }

  // Enlace discreto al pie (≈13 px, subrayado); el área táctil mide 44 px de alto con padding.
  function enlace(id: string, texto: string, abierto: boolean, alTocar: () => void): HTMLButtonElement {
    const b = el('button', 'enlace');
    b.type = 'button';
    b.id = id;
    b.textContent = texto;
    b.setAttribute('aria-expanded', String(abierto));
    b.addEventListener('click', alTocar);
    return b;
  }
  function enlaces(conFormula: boolean): HTMLElement {
    const fila = el('div', 'ficha-enlaces');
    if (conFormula) fila.append(enlace('boton-formula', '¿Cómo se calcula?', verFormula, () => { verFormula = !verFormula; ultimoAbierto = 'formula'; render(); }));
    fila.append(enlace('boton-mueve', '¿Qué lo mueve?', verMueve, () => { verMueve = !verMueve; ultimoAbierto = 'mueve'; render(); }));
    const v = volver?.();
    if (v) {
      const b = el('button', 'enlace volver84');
      b.type = 'button';
      b.id = 'ficha-volver';
      b.textContent = v.texto;
      b.setAttribute('aria-label', v.etiqueta);
      b.addEventListener('click', v.ir);
      fila.append(b);
    }
    return fila;
  }

  // Al abrir una explicación la ficha crece (hasta ~85 % del alto visible, clase .expl) y desplaza sola su contenido
  // para que el PRIMER párrafo del bloque abierto («Sale un camión cada…», «no hay GPS…») quede a la vista. Al cerrar
  // vuelve a su tamaño. Sin animación: el último cuadro es el reposo (lección 5).
  function render(): void {
    pintar();
    if (!sesion) return;
    const f = verFormula && sesion.modo === 'parada';
    const m = verMueve;
    const abierto = f || m;
    cont.classList.toggle('expl', abierto);
    if (!abierto) {
      cuerpo.scrollTop = 0;
      return;
    }
    const p = cuerpo.querySelector(m && (!f || ultimoAbierto !== 'formula') ? '.mueve' : '.formula')?.querySelector('p');
    if (!p) return;
    const rc = cuerpo.getBoundingClientRect();
    const rp = p.getBoundingClientRect();
    const exceso = rp.bottom - (rc.bottom - 12);
    if (exceso > 0) cuerpo.scrollTop += exceso;
  }

  function pintar(): void {
    cont.replaceChildren();
    cuerpo = cont;
    if (!sesion) {
      cont.hidden = true;
      return;
    }
    cont.hidden = false;
    sesion.vista = null;
    const { entrada, key, datos } = sesion;
    const n = datos.paradas.length;
    if (sesion.modo === 'bus') return renderBus();
    const p = datos.paradas.find((x) => x.orden === sesion!.orden) as ParadaTrazo;
    // El código de parada (P-xxxx) no se muestra: queda solo en data-* para las pruebas.
    cont.dataset.codigo = p.numero;
    const t = el('div', 'ficha-est-titulo');
    const sub = el('div', 'ficha-minis');
    sub.append(pastillaOrden(p.orden, n), iconoSentido(key), insigniaMini(entrada));
    t.append(el('b', undefined, p.nombre), sub);
    const cab = el('div', 'ficha-est-cab');
    cab.setAttribute('role', 'group');
    cab.setAttribute('aria-label', `Parada ${p.orden} de ${n}: ${p.nombre}, ${NOMBRE_SENTIDO[key]}, ruta ${entrada.insignia}`);
    cab.append(el('span', 'ficha-orden', String(p.orden)), t, botonCerrar());
    cont.append(cab);
    const r = estimarAhora();
    ultimo = firmaDe(r); // el aviso de cada segundo no rehace lo que ya se ve (reiniciaría la animación)
    // D-80 R-02: el número con su ESTIMADO/EJEMPLO va FIJO (fuera del scroll), a cualquier alto: la regla 2 no se oculta bajo el desplazamiento.
    cont.append(crearProximo(r));
    const cu = nuevoCuerpo();
    // D-80 H-13: fuera de horario no falta ningún dato: no hay servicio a esa hora (el horario se dice con su EJEMPLO).
    if (!r.mostrable && !esFueraDeHorario(r)) cu.append(el('p', 'nota', 'No hay número hasta tener el dato: no se inventa.'));
    cu.append(enlaces(true));
    if (verFormula) cu.append(bloqueFormula(r, entrada, key));
    if (verMueve) cu.append(bloqueMueve());
  }

  function bloqueFormula(r: Estimado, entrada: EntradaFicha, key: Sentido): HTMLElement {
    const d = el('div', 'formula');
    d.id = 'formula-texto';
    d.append(el('b', undefined, 'Así se calcula (todo ESTIMADO)'));
    if (r.mostrable) {
      d.append(el('p', 'formula-frec', `Sale un camión cada ${r.frecuencia_min!.toFixed(0)} min; sin GPS no se sabe en qué punto va. Es un rango, no un minuto exacto.`));
      d.append(el('p', 'formula-rango', `Puede variar de ${r.rango!.min} a ${r.rango!.max} min: sin GPS no se sabe en qué punto va el camión.`));
      const ol = el('ol');
      r.formula!.forEach((l) => ol.append(el('li', undefined, l)));
      d.append(ol);
    } else if (esFueraDeHorario(r)) {
      // D-80 H-13: no falta ningún dato; a esta hora no hay servicio. El horario de muestra lleva su EJEMPLO.
      const p = el('p', 'formula-fuera', `A esta hora no hay servicio: el horario de esta ruta es ${horarioDeMotivo(r)}. `);
      if (r.tipo === 'EJEMPLO') p.append(el('span', 'px-chip px-ejemplo', 'EJEMPLO'));
      d.append(p);
    } else d.append(el('p', undefined, `Faltan datos para calcular: ${r.motivo!.replace(/^Dato por capturar: /, '')}.`));
    d.append(el('small', undefined, 'Datos de esta ruta y sentido:'));
    d.append(lineaInsumos(entrada, key));
    return d;
  }

  // ── Ficha del camión: mosaico con halo que late + próxima parada ──────────────────────────
  const acotar = (x: number) => Math.min(1, Math.max(0, x));
  // Minutos que le faltan al camión para llegar a su parada siguiente, del MISMO cálculo que lo mueve: tramos que faltan
  // × tiempo por tramo (= duración del sentido ÷ tramos; el mismo porTramo_s de estimar). «Tramos que faltan» =
  // (siguiente − 1) − fracción × (n − 1), con fracción y siguiente del camión del mapa (lección 3).
  function minutosAProxima(info: InfoBus, n: number): { min: number; tipo: string } | null {
    const { entrada, key } = sesion!;
    const ins = insumos(config, entrada.route_id, key);
    if (!ins.dato || (ins.falta && ins.falta.length)) return null;
    const dur = (key === 'IDA' ? ins.dato.dur_ida : ins.dato.dur_reg) as number;
    const tramos = Math.max(1, n - 1);
    const faltan = Math.max(0, info.siguiente - 1 - acotar(info.fraccion) * tramos);
    return { min: (faltan * ((dur * 60) / tramos)) / 60, tipo: ins.tipo as string };
  }
  // Destino del sentido, corto: el nombre de la ruta es «Origen – Destino»; en la IDA el destino es lo último y en la VUELTA
  // lo primero. Sin guion: la última parada de ese sentido (cada sentido lleva su propia lista).
  function destinoCorto(entrada: EntradaFicha, key: Sentido, datos: SentidoTrazo): string {
    const partes = String(entrada.nombre || '').split(/\s[–—-]\s/).map((x) => x.trim()).filter(Boolean);
    if (partes.length > 1) return key === 'IDA' ? partes[partes.length - 1] : partes[0];
    const ps = datos.paradas;
    return ps.length ? ps[ps.length - 1].nombre : '';
  }
  // Se actualiza solo el texto: el mosaico y su halo no se vuelven a crear (el latido no se reinicia).
  function pintarCamion(v: VistaCamion, info: InfoBus, n: number): void {
    const f = acotar(info.fraccion);
    // «Va en la parada N de M»: N = la última que ya pasó (la siguiente − 1, mínimo 1), del MISMO camión del mapa.
    const pasada = Math.max(1, info.siguiente - 1);
    const { entrada, key, datos } = sesion!;
    const m = minutosAProxima(info, n);
    const sig = datos.paradas.find((x) => x.orden === info.siguiente);
    const ej = insumos(config, entrada.route_id, key).tipo === 'EJEMPLO';
    v.caja.setAttribute('aria-label', `Autobús ${entrada.insignia}, ${NOMBRE_SENTIDO[key]}, va en la parada ${pasada} de ${n}, ESTIMADO${ej ? ', con valores de EJEMPLO' : ''}`);
    v.caja.dataset.pct = String(Math.round(f * 100));
    v.caja.dataset.parada = String(pasada);
    v.pasada.textContent = String(pasada);
    v.total.textContent = String(n);
    v.nombre.textContent = sig ? sig.nombre : '';
    v.rotulo.hidden = v.nombre.hidden = !sig;
    v.min.replaceChildren();
    if (!m || !sig) {
      delete v.prox.dataset.min;
      delete v.prox.dataset.siguiente;
      v.min.hidden = true;
      return;
    }
    v.min.hidden = false;
    const redondo = Math.round(m.min);
    v.prox.dataset.min = String(redondo);
    v.prox.dataset.siguiente = String(info.siguiente);
    if (esLlegando(redondo)) {
      v.min.className = 'cam-min corto';
      v.min.textContent = TEXTO_LLEGANDO; // D-80 H-01: el mismo «llegando» que la ficha de parada, Calcula, el tablero y la cápsula
    } else {
      v.min.className = 'cam-min';
      v.min.append(el('span', 'cam-aprox', '≈'), el('b', undefined, String(redondo)), el('span', 'cam-u', 'min'));
    }
  }
  function fichaCamion(info: InfoBus, datos: SentidoTrazo, ej: boolean): { v: VistaCamion; caja: HTMLElement; pie: HTMLElement } {
    const n = datos.paradas.length;
    const { entrada, key } = sesion!;
    const caja = el('div', 'cam');
    caja.setAttribute('role', 'group');
    const celda = el('div', 'cam-celda');
    const halo = el('span', 'cam-halo');
    halo.setAttribute('aria-hidden', 'true');
    celda.append(halo, mosaico());
    const cab = el('div', 'cam-cab');
    const rotulo = el('span', 'cam-rotulo', 'Próxima parada');
    const nombre = el('span', 'cam-nombre');
    cab.append(rotulo, nombre);
    const prox = el('div', 'cam-prox');
    prox.dataset.r = 'proxima-parada';
    const min = el('div', 'cam-min');
    const chips = el('div', 'cam-chips');
    chips.append(el('span', 'etiqueta', 'ESTIMADO'));
    if (ej) chips.append(el('span', 'etiqueta ejemplo', 'EJEMPLO'));
    prox.append(min, chips);
    caja.append(celda, cab, botonCerrar(), prox);
    const pie = el('p', 'cam-pie');
    pie.dataset.r = 'camion-pie';
    const pasada = el('b');
    const total = el('b');
    pie.append(el('span', undefined, 'parada '), pasada, el('span', undefined, ' de '), total);
    const ins = insigniaMini(entrada);
    ins.className = 'cam-ins';
    pie.append('·', ins, '→', el('span', 'cam-destino', destinoCorto(entrada, key, datos)));
    const v: VistaCamion = { caja, prox, min, nombre, rotulo, pasada, total };
    pintarCamion(v, info, n);
    return { v, caja, pie };
  }

  function renderBus(): void {
    const { entrada, key, info, datos } = sesion!;
    const ej = !!config[entrada.route_id] && insumos(config, entrada.route_id, key).tipo === 'EJEMPLO';
    if (info) {
      const b = fichaCamion(info, datos, ej);
      sesion!.vista = b.v;
      cont.append(b.caja);
      const cu = nuevoCuerpo();
      const base = el('div', 'ficha-bus-pie'); // la línea chica y el enlace comparten renglón (ahorra alto)
      base.append(b.pie, enlaces(false));
      cu.append(base);
    } else {
      // Desde «¿Qué lo mueve?» del detalle (sin camión tocado): solo el aviso y la explicación.
      const izq = el('div', 'ficha-bus-id');
      izq.append(mosaico(), insigniaMini(entrada), iconoSentido(key), el('span', 'etiqueta', 'ESTIMADO'));
      if (ej) izq.append(el('span', 'etiqueta ejemplo', 'EJEMPLO'));
      const cab = el('div', 'ficha-est-cab');
      cab.setAttribute('role', 'group');
      cab.setAttribute('aria-label', `Autobús ${entrada.insignia}, ${NOMBRE_SENTIDO[key]}, ESTIMADO${ej ? ', con valores de EJEMPLO' : ''}`);
      cab.append(izq, botonCerrar());
      cont.append(cab);
      nuevoCuerpo().append(enlaces(false));
    }
    if (verMueve) cuerpo.append(bloqueMueve());
  }

  // El camión del mapa se mueve: la ficha toma el MISMO camión (el más cercano a su última posición), sin calcular nada aparte.
  function actualizarBus(infos: InfoBus[]): void {
    if (!sesion || sesion.modo !== 'bus' || !sesion.info || !sesion.vista) return;
    let mejor: InfoBus | null = null;
    let md = 0.12;
    for (const i of infos || []) {
      const d = Math.abs(i.fraccion - sesion.info.fraccion);
      if (d <= md) {
        md = d;
        mejor = i;
      }
    }
    if (!mejor || mejor.fraccion === sesion.info.fraccion) return;
    sesion.info = mejor;
    pintarCamion(sesion.vista, mejor, sesion.datos.paradas.length);
  }

  function abrirParada(entrada: EntradaFicha, key: Sentido, datos: SentidoTrazo, orden: number): void {
    verFormula = false; // el estado de otra parada o ruta no se hereda
    verMueve = false;
    sesion = { modo: 'parada', entrada, key, datos, orden };
    render();
  }
  function abrirBus(entrada: EntradaFicha, key: Sentido, datos: SentidoTrazo, info: InfoBus | null): void {
    verMueve = !info; // desde «¿Qué lo mueve?» del detalle (sin camión tocado) se abre la explicación; al tocar el camión, solo con el enlace
    verFormula = false;
    sesion = { modo: 'bus', entrada, key, datos, info };
    render();
  }
  function cerrar(): void {
    sesion = null;
    verFormula = false;
    verMueve = false;
    render();
    alCerrar?.();
  }
  function cerrarSinAviso(): void {
    sesion = null;
    verFormula = false;
    verMueve = false;
    render();
  }
  // Cada segundo el «próximo» se recalcula con el reloj (sin tocar el DOM si no cambió).
  setInterval(() => {
    if (sesion && sesion.modo === 'parada' && firmaDe(estimarAhora()) !== ultimo) render();
  }, 1000);

  return {
    abrirParada,
    abrirBus,
    actualizarBus,
    cerrar,
    cerrarSinAviso,
    abierta: () => !!sesion,
    sesion: () => sesion,
  };
}

export type FichaEst = ReturnType<typeof montarFicha>;
