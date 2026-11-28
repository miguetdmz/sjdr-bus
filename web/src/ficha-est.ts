// D-77 v0.9 parte 2 (maqueta aprobada: docs/maquetas/integral/modulos/estimador-ui.js): ficha de parada con el
// «próximo camión». Abajo, sobre el mapa, en el lugar del aviso de la ruta. Sin código de parada a la vista (solo en
// data-codigo para las pruebas). «¿Cómo se calcula?» es un texto de enlace chico y discreto, no un botón.
// Si falta un dato (POR CAPTURAR) o es fuera de horario no hay número y se dice el motivo (nunca «≈ 0 min»).
import type { Config } from './config';
import { estimar, type Estimado, type Sentido } from './estimador';
import { crearProximo } from './proximo';
import { etiquetaTipo } from './rutas-mapa';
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
}

interface Sesion {
  entrada: EntradaFicha;
  key: Sentido;
  datos: SentidoTrazo;
  orden: number;
}

interface Montaje {
  cont: HTMLElement;
  config: Config;
  ahora: () => Date;
  colorRuta?: (route_id: string) => { fondo: string; texto: string } | undefined;
  alCerrar?: () => void;
}

export function montarFicha({ cont, config, ahora, colorRuta, alCerrar }: Montaje) {
  let sesion: Sesion | null = null;
  let verFormula = false;
  let ultimo = '';
  const firmaDe = (r: Estimado): string => JSON.stringify([r.mostrable, r.motivo, r.proximo_min, r.rango]);

  const estimarAhora = (): Estimado => {
    const { entrada, key, datos, orden } = sesion!;
    return estimar({ config, route_id: entrada.route_id, sentido: key, paradasTotal: datos.paradas.length, ordenMiParada: orden, ahora: ahora() });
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
  function enlaces(): HTMLElement {
    const fila = el('div', 'ficha-enlaces');
    fila.append(enlace('boton-formula', '¿Cómo se calcula?', verFormula, () => { verFormula = !verFormula; render(); }));
    return fila;
  }

  // Al abrir la explicación la ficha crece (hasta ~85 % del alto visible, clase .expl) y desplaza sola su contenido
  // para que el PRIMER párrafo del bloque abierto («Sale un camión cada…») quede a la vista. Al cerrar vuelve a su
  // tamaño. Sin animación: el último cuadro es el reposo (lección 5).
  function render(): void {
    pintar();
    if (!sesion) return;
    cont.classList.toggle('expl', verFormula);
    if (!verFormula) {
      cont.scrollTop = 0;
      return;
    }
    const p = cont.querySelector('.formula')?.querySelector('p');
    if (!p) return;
    const rc = cont.getBoundingClientRect();
    const rp = p.getBoundingClientRect();
    const exceso = rp.bottom - (rc.bottom - 12);
    if (exceso > 0) cont.scrollTop += exceso;
  }

  function pintar(): void {
    cont.replaceChildren();
    if (!sesion) {
      cont.hidden = true;
      return;
    }
    cont.hidden = false;
    const { entrada, key, datos } = sesion;
    const n = datos.paradas.length;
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
    cont.append(crearProximo(r));
    if (!r.mostrable) cont.append(el('p', 'nota', 'No hay número hasta tener el dato: no se inventa.'));
    cont.append(enlaces());
    if (verFormula) cont.append(bloqueFormula(r, entrada, key));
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
    } else d.append(el('p', undefined, `Faltan datos para calcular: ${r.motivo!.replace(/^Dato por capturar: /, '')}.`));
    d.append(el('small', undefined, 'Datos de esta ruta y sentido:'));
    d.append(lineaInsumos(entrada, key));
    return d;
  }

  function abrirParada(entrada: EntradaFicha, key: Sentido, datos: SentidoTrazo, orden: number): void {
    verFormula = false; // el estado de otra parada o ruta no se hereda
    sesion = { entrada, key, datos, orden };
    render();
  }
  function cerrar(): void {
    sesion = null;
    verFormula = false;
    render();
    alCerrar?.();
  }
  function cerrarSinAviso(): void {
    sesion = null;
    verFormula = false;
    render();
  }
  // Cada segundo el «próximo» se recalcula con el reloj (sin tocar el DOM si no cambió).
  setInterval(() => {
    if (sesion && firmaDe(estimarAhora()) !== ultimo) render();
  }, 1000);

  return {
    abrirParada,
    cerrar,
    cerrarSinAviso,
    abierta: () => !!sesion,
    sesion: () => sesion,
  };
}

export type FichaEst = ReturnType<typeof montarFicha>;
