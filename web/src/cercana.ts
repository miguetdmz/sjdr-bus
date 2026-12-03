// D-79 (aprobada por Miguel, 27 nov 2026, 10:45 pm) · v0.9 parte 7: «Tu parada más cercana», portada de la maqueta aprobada
// (docs/maquetas/integral/modulos/cercana.js y cercana.css). Cápsula plegada bajo «¿A dónde quieres ir?» que se abre en un
// tablero tipo aeropuerto con las 2 próximas rutas que pasan por la parada más cercana a tu ubicación.
//
// Reglas que cumple (CLAUDE.md y D-79):
//  - Todo tiempo es ESTIMADO (regla 2) y EJEMPLO si algún insumo lo es (regla 1). Nunca se rotula como posición real de un
//    GPS (no lo es). Se siente viva por el movimiento (filas escalonadas, el número que rueda, filas que se reacomodan).
//  - Solo con la ubicación ya dada (en la app real es la del GPS del teléfono, nunca una de ejemplo): sin ella, la pastilla
//    «Activa tu ubicación» (que hace lo mismo que el círculo «mi ubicación»); nunca se pregunta sola al abrir.
//  - Datos: la parada más cercana sale de las paradas con punto (UBICADO o APROXIMADO) de los trazos ya cargados, sin red; las
//    rutas que pasan son los ruta-sentidos con ese mismo número de parada o la misma coordenada exacta. Tiempo: el estimador por
//    ruta-sentido con SU propio orden y total (regla 10). Sin dato: «dato por capturar», sin número.
//  - Ningún código de parada (P-xxxx) a la vista: solo en data-codigo.
//  - Animación (lección 5): ease-out, sin resorte (ninguna curva pasa de 1), y el último cuadro es el reposo: las animaciones
//    terminan en el estilo natural del elemento (no hay fill que lo cambie) y lo que sale se quita del documento.
//    Con «reducir movimiento» no hay animación.
import L from 'leaflet';
import type { Config } from './config';
import { esFueraDeHorario, esLlegando, estimar, horarioDeMotivo, TEXTO_LLEGANDO, textoMinutos, type Estimado } from './estimador';
import { RADIO_SALIDA_M } from './calcula-plan';
import type { DatosTrazos } from './trazos';

const M_POR_MIN = 80; // caminando, ESTIMADO
const PERIODO_MS = 15000; // se recalcula cada 15 s
const EASE = 'cubic-bezier(.2,.8,.2,1)'; // ease-out sin rebote (ningún valor de y pasa de 1)
const rad = Math.PI / 180;

export interface Punto {
  lat: number;
  lon: number;
}

export function metros(a: Punto, b: Punto): number {
  const dLa = (b.lat - a.lat) * rad;
  const dLo = (b.lon - a.lon) * rad;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLo / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}
export const textoMetros = (m: number): string => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);
export const minAPie = (m: number): number => Math.max(1, Math.round(m / M_POR_MIN));

const SVG_PARADA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2.2" fill="currentColor"/></svg>';
const SVG_PIE = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="4.5" r="1.8"/><path d="M12 8.5 9 12l3 3-1 6M12 8.5l3 3 3 1M9 12l-3 2"/></svg>';
const SVG_CHEV = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const SVG_UBIC = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, clase?: string, texto?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto != null) e.textContent = texto;
  return e;
}

interface Entrada {
  numero: string;
  nombre: string;
  lat: number;
  lon: number;
  estado: string;
  route_id: string;
  key: 'IDA' | 'REGRESO';
  orden: number;
  total: number;
  idxRuta: number;
}
export interface ParadaCercana {
  numero: string;
  nombre: string;
  lat: number;
  lon: number;
  estado: string;
  metros: number;
}
export interface Fila {
  k: string;
  route_id: string;
  key: 'IDA' | 'REGRESO';
  orden: number;
  total: number;
  idxRuta: number;
  insignia: string;
  nombre: string;
  destino: string;
  e: Estimado | null;
  conNumero: boolean;
  n: number | null;
  motivo: string;
  fuera: boolean; // D-80 H-02/H-08: fuera del horario (se dice igual en la cápsula y en el tablero)
}
interface FilaVista {
  el: HTMLButtonElement;
  nom: HTMLElement;
  sen: HTMLElement;
  tiempo: HTMLElement;
  modo: 'num' | 'sin' | null;
  valor: string | null;
  num: HTMLElement | null;
  item: Fila;
  saliendo?: boolean;
  motivoTxt?: string;
}

// Índice de paradas con punto (UBICADO o APROXIMADO) de todos los ruta-sentidos de los trazos ya cargados.
export function indiceParadas(trazos: DatosTrazos): Entrada[] {
  const entradas: Entrada[] = [];
  trazos.rutas.forEach((r, idxRuta) => {
    for (const key of ['IDA', 'REGRESO'] as const) {
      const d = r.sentidos?.[key];
      if (!d || !d.paradas || !d.paradas.length) continue;
      for (const p of d.paradas) {
        if (p.lat == null || p.lon == null || !(p.estado === 'UBICADO' || p.estado === 'APROXIMADO')) continue;
        entradas.push({ numero: p.numero, nombre: p.nombre, lat: p.lat, lon: p.lon, estado: p.estado, route_id: r.route_id, key, orden: p.orden, total: d.paradas.length, idxRuta });
      }
    }
  });
  return entradas;
}

export function masCercanaA(entradas: Entrada[], ll: Punto): ParadaCercana | null {
  let mejor: { m: number; x: Entrada } | null = null;
  for (const x of entradas) {
    const m = metros(ll, x);
    if (!mejor || m < mejor.m) mejor = { m, x };
  }
  return mejor && { numero: mejor.x.numero, nombre: mejor.x.nombre, lat: mejor.x.lat, lon: mejor.x.lon, estado: mejor.x.estado, metros: mejor.m };
}

export interface MontajeCercana {
  mapa: L.Map;
  app: HTMLElement;
  config: Config;
  trazos: () => DatosTrazos | null;
  menu: (route_id: string) => { insignia: string; nombre: string } | undefined;
  colorRuta: (route_id: string) => { fondo: string; texto: string } | undefined;
  irARuta: (route_id: string, sentido: string, orden: number) => void;
  escritorio: () => boolean;
  acostado: MediaQueryList;
  ficha: HTMLElement;
  hayRuta: () => boolean;
  alCambiar?: () => void;
  cerrarPanel?: () => void;
  // Lo que hace la pastilla «Activa tu ubicación»: lo mismo que el círculo «mi ubicación».
  pedir: () => void;
  ahora: () => Date;
}

export function montarCercana(o: MontajeCercana) {
  const { mapa, app, config, irARuta, escritorio, acostado, ficha, hayRuta, alCambiar } = o;
  const reducir = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let entradas: Entrada[] | null = null;
  const indice = (): Entrada[] | null => {
    if (!entradas) {
      const t = o.trazos();
      if (t) entradas = indiceParadas(t);
    }
    return entradas;
  };

  // Las rutas que pasan = mismo número de parada o misma coordenada exacta; una fila por ruta-sentido, con SU orden y SU total.
  function calcular(parada: ParadaCercana): Fila[] {
    const ahora = o.ahora();
    const vistos = new Set<string>();
    const items: Fila[] = [];
    for (const x of indice() ?? []) {
      if (!(x.numero === parada.numero || (x.lat === parada.lat && x.lon === parada.lon))) continue;
      const k = `${x.route_id}|${x.key}`;
      if (vistos.has(k)) continue;
      vistos.add(k);
      const e = estimar({ config, route_id: x.route_id, sentido: x.key, paradasTotal: x.total, ordenMiParada: x.orden, ahora });
      const m = o.menu(x.route_id) ?? { insignia: x.route_id, nombre: '' };
      const ex = m.nombre.split(' – ');
      const destino = ex.length === 2 ? (x.key === 'IDA' ? ex[1] : ex[0]) : x.key === 'IDA' ? 'Ida' : 'Vuelta';
      const conNumero = !!(e && e.mostrable && e.proximo_min != null);
      const motivo = !e || e.mostrable ? 'Sin más salidas hoy' : /^Dato por capturar/i.test(e.motivo ?? '') ? 'dato por capturar' : (e.motivo as string);
      items.push({ k, route_id: x.route_id, key: x.key, orden: x.orden, total: x.total, idxRuta: x.idxRuta, insignia: m.insignia, nombre: m.nombre, destino, e, conNumero, n: conNumero ? (e!.proximo_min as number) : null, motivo, fuera: esFueraDeHorario(e) });
    }
    // Con número primero (por proximo_min); sin dato al final y sin número. Empates: orden de routes.txt.
    const peso = (i: Fila) => (i.conNumero ? 0 : /por capturar/.test(i.motivo) ? 2 : 1);
    items.sort((a, b) => peso(a) - peso(b) || (a.conNumero ? (a.n as number) - (b.n as number) : 0) || a.idxRuta - b.idxRuta || (a.key < b.key ? -1 : 1));
    return items;
  }

  // ── DOM ──────────────────────────────────────────────────────────────────────
  const raiz = el('section', 'cercana');
  raiz.id = 'cercana';
  raiz.setAttribute('aria-label', 'Tu parada más cercana');
  raiz.dataset.abierto = 'false';
  raiz.dataset.estado = 'sin';

  const pill = el('button', 'cn-pill');
  pill.type = 'button';
  pill.id = 'cercana-pill';
  pill.innerHTML = `${SVG_UBIC}<span>Activa tu ubicación</span>`;

  const caja = el('div', 'cn-caja');
  caja.hidden = true;
  const cab = el('button', 'cn-cab');
  cab.type = 'button';
  cab.id = 'cercana-cab';
  cab.setAttribute('aria-expanded', 'false');
  const ico = el('span', 'cn-ico');
  ico.innerHTML = SVG_PARADA;
  const nombreP = el('span', 'cn-nombre');
  const pie = el('span', 'cn-pie');
  // D-80 H-04: lo primero que se recorta es el nombre, luego la distancia («150 m ·»); los minutos y sus etiquetas, nunca.
  const pieFila = el('span', 'cn-pie-fila');
  const pieTxt = el('span', 'cn-pie-txt');
  const pieDist = el('span', 'cn-dist');
  const pieMin = el('span', 'cn-min-pie');
  pieTxt.append(pieDist, pieMin);
  const apie = el('span', 'cn-apie', ' a pie');
  pieFila.innerHTML = SVG_PIE;
  pieFila.append(pieTxt, apie);
  // D-80 H-03: los minutos a pie son ESTIMADOS (regla 2), también con la cápsula plegada.
  const pieEst = el('span', 'cn-chips cn-pie-est');
  pieEst.append(el('i', 'est', 'ESTIMADO'));
  pie.append(pieFila, pieEst);
  const primera = el('span', 'cn-primera');
  const chev = el('span', 'cn-chev');
  chev.innerHTML = SVG_CHEV;
  cab.append(ico, nombreP, pie, primera, chev);
  // D-80 H-03: fuera de las paradas con punto (más de 1500 m, el mismo tope que «Calcula tu ruta») no se inventa una parada «cercana».
  const lejos = el('p', 'cn-lejos', `Ninguna parada a menos de ${(RADIO_SALIDA_M / 1000).toFixed(1).replace('.', ',')} km`);
  lejos.id = 'cercana-lejos';
  lejos.setAttribute('role', 'status');
  lejos.hidden = true;

  const cuerpo = el('div', 'cn-cuerpo');
  const cuerpoIn = el('div', 'cn-cuerpo-in');
  const lista = el('div', 'cn-lista');
  lista.id = 'cercana-lista';
  const piePanel = el('div', 'cn-pie-panel');
  const masTxt = el('span', 'cn-mas');
  masTxt.id = 'cercana-mas';
  piePanel.append(masTxt, el('span', 'cn-nota', 'A pie ≈ 80 m/min · ESTIMADO'));
  cuerpoIn.append(lista, piePanel);
  cuerpo.append(cuerpoIn);
  caja.append(lejos, cab, cuerpo);
  raiz.append(pill, caja);
  app.append(raiz);

  // ── Estado ───────────────────────────────────────────────────────────────────
  let ubic: Punto | null = null;
  let parada: ParadaCercana | null = null;
  let abierto = false;
  let ciclo = 0;
  let timer = 0;
  let items: Fila[] = [];
  let marcaParada: L.CircleMarker | null = null;
  let centrarPendiente = false;
  const filas = new Map<string, FilaVista>();

  // D-80 H-04: si la cápsula no cabe (zoom o letra grande), se recorta en este orden: primero el nombre (ya se corta solo con «…»),
  // luego la distancia, y al final el icono. Los minutos y sus etiquetas (ESTIMADO, EJEMPLO) nunca se recortan (reglas 1 y 2).
  function ajustar(): void {
    cab.classList.remove('cn-sin-dist', 'cn-sin-ico');
    if (caja.hidden || cab.hidden) return;
    const sobra = () => cab.scrollWidth > cab.clientWidth + 0.5;
    if (sobra()) cab.classList.add('cn-sin-dist');
    if (sobra()) cab.classList.add('cn-sin-ico');
  }

  // ── Filas ────────────────────────────────────────────────────────────────────
  function ponerColor(e: HTMLElement, c: { fondo: string; texto: string } | undefined): void {
    if (!c) return;
    e.style.setProperty('--c', c.fondo);
    e.style.setProperty('--ct', c.texto);
  }

  function chips(e: Estimado | null): HTMLElement {
    const c = el('span', 'cn-chips');
    c.append(el('i', 'est', 'ESTIMADO'));
    if (e && e.tipo === 'EJEMPLO') c.append(el('i', 'eje', 'EJEMPLO'));
    return c;
  }
  const valorTexto = (n: number): string => (esLlegando(n) ? TEXTO_LLEGANDO : String(n)); // D-80 H-01: la misma función que las demás pantallas
  // D-80 H-02 y H-08: el motivo sin número, igual en la cápsula plegada y en el tablero. Fuera de horario lleva EJEMPLO junto (regla 1).
  const motivoCorto = (it: Fila): string => (it.fuera ? 'Fuera del horario' : it.motivo);
  const motivoLargo = (it: Fila): string => (it.fuera ? `Fuera del horario (${horarioDeMotivo(it.e) ?? ''})` : it.motivo);
  const chipEjemplo = (): HTMLElement => {
    const c = el('span', 'cn-chips');
    c.append(el('i', 'eje', 'EJEMPLO'));
    return c;
  };

  function crearFila(it: Fila): FilaVista {
    const b = el('button', 'cn-fila');
    b.type = 'button';
    const ins = el('span', 'cn-ins', it.insignia);
    ponerColor(ins, o.colorRuta(it.route_id));
    const ruta = el('span', 'cn-ruta');
    const nom = el('b', 'cn-nom');
    const sen = el('small', 'cn-sen');
    ruta.append(nom, sen);
    const tiempo = el('span', 'cn-tiempo');
    b.append(ins, ruta, tiempo);
    const vista: FilaVista = { el: b, nom, sen, tiempo, modo: null, valor: null, num: null, item: it };
    b.addEventListener('click', () => {
      // Tocar una fila abre esa ruta, en SU sentido, y esa parada.
      const x = vista.item || it;
      plegar();
      irARuta(x.route_id, x.key, x.orden);
      if (escritorio()) o.cerrarPanel?.();
    });
    return vista;
  }

  function rodar(numEl: HTMLElement, nuevo: string): void {
    const viejo = numEl.lastElementChild as HTMLElement | null;
    const b = el('b', undefined, nuevo);
    numEl.append(b);
    if (reducir() || !viejo) {
      viejo?.remove();
      return;
    }
    const op = { duration: 380, easing: EASE };
    const a = viejo.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-100%)', opacity: 0 }], { ...op, fill: 'forwards' });
    a.onfinish = () => viejo.remove();
    b.animate([{ transform: 'translateY(100%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], op);
  }

  function pintarFila(f: FilaVista, it: Fila): void {
    f.item = it;
    f.el.dataset.key = it.k;
    f.el.dataset.sentido = it.key;
    f.el.dataset.proximo = it.conNumero ? String(it.n) : 'sin-dato';
    f.nom.textContent = it.nombre;
    f.sen.textContent = `→ ${it.destino}`;
    const ej = it.e && it.e.tipo === 'EJEMPLO';
    f.el.setAttribute(
      'aria-label',
      `${it.insignia}, ${it.nombre}, hacia ${it.destino}: ` + (it.conNumero ? (esLlegando(it.n as number) ? TEXTO_LLEGANDO : `llega en unos ${it.n} minutos`) + ', ESTIMADO' + (ej ? ', con valores de EJEMPLO' : '') : `${motivoLargo(it)}${it.fuera && ej ? ', con horario de EJEMPLO' : ''}, sin número`),
    );
    if (it.conNumero) {
      const v = valorTexto(it.n as number);
      if (f.modo !== 'num') {
        f.tiempo.replaceChildren();
        const val = el('span', 'cn-valor');
        const num = el('span', 'cn-num');
        num.append(el('b', undefined, v));
        val.append(el('span', 'cn-aprox', '≈'), num, el('span', 'cn-min', 'min'));
        f.tiempo.append(val, chips(it.e));
        f.modo = 'num';
        f.num = num;
        f.valor = v;
      } else if (f.valor !== v) {
        rodar(f.num as HTMLElement, v);
        f.valor = v;
      }
      f.tiempo.classList.toggle('cn-llegando', esLlegando(it.n as number));
      const c = f.tiempo.querySelector('.cn-chips') as HTMLElement;
      if (!!c.querySelector('.eje') !== !!ej) c.replaceWith(chips(it.e));
    } else if (f.modo !== 'sin' || f.motivoTxt !== it.motivo) {
      f.tiempo.replaceChildren(el('span', 'cn-sin', motivoLargo(it)));
      if (it.fuera && it.e && it.e.tipo === 'EJEMPLO') f.tiempo.append(chipEjemplo());
      f.tiempo.classList.remove('cn-llegando');
      f.modo = 'sin';
      f.num = null;
      f.valor = null;
      f.motivoTxt = it.motivo;
    }
  }

  function entrarFila(f: FilaVista, i: number, base = 0): void {
    if (reducir()) return;
    f.el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 380, delay: base + i * 130, easing: EASE, fill: 'backwards' });
  }

  function salirFila(f: FilaVista): void {
    const e = f.el;
    if (reducir() || !e.isConnected) {
      e.remove();
      return;
    }
    e.style.position = 'absolute';
    e.style.left = '8px';
    e.style.right = '8px';
    e.style.top = `${e.offsetTop}px`;
    e.style.pointerEvents = 'none';
    const a = e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: EASE, fill: 'forwards' });
    a.onfinish = () => e.remove();
  }

  // ── Pintar todo (cabecera, filas, pie) ───────────────────────────────────────
  function pintar({ animarEntrada = false } = {}): void {
    if (!parada) return;
    items = calcular(parada);
    const m = parada.metros;
    nombreP.textContent = parada.nombre;
    pieDist.textContent = `${textoMetros(m)} · `;
    pieMin.textContent = `${minAPie(m)} min`;
    raiz.dataset.codigo = parada.numero; // solo en el atributo: nunca a la vista
    raiz.dataset.ciclo = String(ciclo);

    // Cápsula plegada: la primera ruta (la más próxima con número).
    const p1 = items[0];
    primera.replaceChildren();
    if (p1 && p1.conNumero) {
      const ins = el('span', 'cn-mini-ins', p1.insignia);
      ponerColor(ins, o.colorRuta(p1.route_id));
      primera.append(ins, el('span', 'cn-mini-t', textoMinutos(p1.n as number)), chips(p1.e));
      primera.dataset.proximo = String(p1.n);
    } else {
      // D-80 H-08: el mismo motivo que dice el tablero (no siempre «dato por capturar»).
      primera.append(el('span', 'cn-mini-sin', p1 ? motivoCorto(p1) : 'dato por capturar'));
      if (p1 && p1.fuera && p1.e && p1.e.tipo === 'EJEMPLO') primera.append(chipEjemplo());
      primera.dataset.proximo = 'sin-dato';
    }
    cab.setAttribute('aria-label', `Tu parada más cercana: ${parada.nombre}, a ${textoMetros(m)}, unos ${minAPie(m)} minutos a pie, ESTIMADO. ${abierto ? 'Plegar' : 'Abrir el tablero'}`);
    cab.hidden = false;
    lejos.hidden = true;

    // Filas: las 2 primeras. Se conservan las que ya estaban (por ruta-sentido) para reacomodarlas sin saltos.
    const top = items.slice(0, 2);
    const antes = new Map<string, number>();
    for (const [k, f] of filas) if (f.el.isConnected && !f.saliendo) antes.set(k, f.el.getBoundingClientRect().top);
    const nuevas: FilaVista[] = [];
    const quedan = new Set(top.map((i) => i.k));
    for (const [k, f] of [...filas]) {
      if (!quedan.has(k)) {
        f.saliendo = true;
        filas.delete(k);
        if (abierto) salirFila(f);
        else f.el.remove();
      }
    }
    top.forEach((it) => {
      let f = filas.get(it.k);
      if (!f) {
        f = crearFila(it);
        filas.set(it.k, f);
        nuevas.push(f);
      }
      pintarFila(f, it);
    });
    lista.append(...top.map((it) => (filas.get(it.k) as FilaVista).el));
    if (abierto && !animarEntrada) {
      top.forEach((it, i) => {
        const f = filas.get(it.k) as FilaVista;
        if (nuevas.includes(f)) {
          entrarFila(f, i);
          return;
        }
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
    ajustar();
  }

  // ── Abrir / plegar ───────────────────────────────────────────────────────────
  function poner(v: boolean, { silencio = false } = {}): void {
    if (v === abierto) return;
    abierto = v;
    raiz.dataset.abierto = String(v);
    app.classList.toggle('cn-abierta', v); // D-80 R-03: con poco alto el tablero abierto aparta el aviso de la ruta
    cab.setAttribute('aria-expanded', String(v));
    pintar({ animarEntrada: v });
    if (v) filas.forEach((f, k) => entrarFila(f, items.findIndex((i) => i.k === k), 120));
    if (!silencio && alCambiar) alCambiar();
    window.setTimeout(ajustar, 340); // al terminar de plegarse o abrirse (la cápsula cambia de ancho)
  }
  const plegar = (): void => poner(false);
  cab.addEventListener('click', () => poner(!abierto));

  // ── Ubicación ────────────────────────────────────────────────────────────────
  // La ubicación la da la app (estado.yo: el GPS del teléfono, pedido por el círculo, la pastilla o Calcula tu ruta).
  // Mientras no haya trazos cargados no se sabe cuál es la parada más cercana: se espera a refrescar().
  function ponerUbicacion(yo: Punto, { animar = true, centrar = false } = {}): void {
    const nueva = !ubic;
    ubic = { lat: yo.lat, lon: yo.lon };
    if (centrar) centrarPendiente = true; // se centra cuando ya hay trazos (si llegan después de la ubicación)
    const idx = indice();
    if (!idx) return; // los trazos todavía se leen; refrescar() lo retoma
    const p = masCercanaA(idx, ubic);
    if (!p) return;
    raiz.dataset.estado = 'con';
    pill.hidden = true;
    caja.hidden = false;
    app.classList.add('cercana-con');
    marcaParada?.remove();
    marcaParada = null;
    if (p.metros > RADIO_SALIDA_M) {
      // D-80 H-03: demasiado lejos de toda parada: se dice, sin nombre ni minutos (nada inventado).
      parada = null;
      items = [];
      raiz.dataset.estado = 'lejos';
      delete raiz.dataset.codigo;
      if (abierto) poner(false, { silencio: true });
      cab.hidden = true;
      lejos.hidden = false;
      if (nueva && animar && !reducir()) caja.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 360, easing: EASE, fill: 'backwards' });
    } else {
      parada = p;
      if (nueva) {
        pintar();
        if (animar && !reducir()) caja.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 360, easing: EASE, fill: 'backwards' });
      } else pintar();
      marcaParada = L.circleMarker([p.lat, p.lon], { radius: 9, color: '#0d7a72', weight: 4, fillColor: '#fff', fillOpacity: 1, interactive: false, className: 'cn-marca-parada' }).addTo(mapa);
    }
    if (centrarPendiente && !hayRuta()) mapa.setView([ubic.lat, ubic.lon], Math.max(mapa.getZoom(), 15), { animate: animar });
    centrarPendiente = false;
    window.clearInterval(timer);
    timer = window.setInterval(() => {
      ciclo++;
      pintar();
    }, PERIODO_MS);
    if (nueva && alCambiar) alCambiar();
  }

  pill.addEventListener('click', () => o.pedir());

  // El zoom y «mi ubicación» (arriba a la derecha en teléfono parado) bajan lo que mide el tablero: así nada se encima.
  new ResizeObserver(() => {
    if (!caja.hidden) document.documentElement.style.setProperty('--cercana-alto', `${Math.round(caja.getBoundingClientRect().height)}px`);
    ajustar();
  }).observe(caja);

  // Con la ficha de parada abierta y el teléfono acostado no hay lugar: el tablero se pliega y se aparta.
  const vigiaFicha = (): void => {
    const tapar = acostado.matches && !ficha.hidden;
    raiz.classList.toggle('cn-tapada', tapar);
    if (tapar && abierto) plegar();
  };
  new MutationObserver(vigiaFicha).observe(ficha, { attributes: true, attributeFilter: ['hidden'] });
  acostado.addEventListener('change', vigiaFicha);

  // Lo que ocupa en pantalla (coordenadas del mapa) cuando ya terminó de abrirse: para encuadrar la ruta sin taparla.
  function ocupa(): { abajo: number; derecha: number; abierto: boolean } | null {
    if (!ubic || raiz.hidden || caja.hidden || raiz.classList.contains('cn-tapada')) return null;
    const m = app.getBoundingClientRect();
    const r = raiz.getBoundingClientRect();
    const alto = (cab.hidden ? lejos.offsetHeight : cab.offsetHeight) + (abierto ? cuerpoIn.scrollHeight : 0);
    return { abajo: r.top - m.top + alto, derecha: r.right - m.left, abierto };
  }

  return {
    // La app avisa cada vez que su ubicación cambia (ponerYo) y cuando terminan de llegar los trazos.
    ponerYo: (yo: Punto, opciones?: { animar?: boolean; centrar?: boolean }) => ponerUbicacion(yo, opciones),
    refrescar: () => {
      if (ubic) ponerUbicacion(ubic, { animar: false });
    },
    abrir: () => poner(true),
    plegar,
    ocupa,
    tieneUbicacion: () => !!ubic,
    abierto: () => abierto,
    parada: () => parada,
    items: () => items,
    raiz,
  };
}

export type Cercana = ReturnType<typeof montarCercana>;
