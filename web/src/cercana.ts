// D-86 Opción A1 + B2 + estilo Muse: «Cerca de ti» como hoja inferior (Bottom Sheet)
// asomando sobre >= 70 % del mapa, con filas grandes estilo Transit (minutos >= 32 px),
// deslizar (swipe) + control de 2 puntos para cambiar de sentido y rutas fijadas primero.
import type L from 'leaflet';
import type { Config } from './config';
import { el } from './dom';
import { alertaUltimoCamion, esFueraDeHorario, esLlegando, estimar, horarioDeMotivo, TEXTO_LLEGANDO, type Estimado, type Sentido } from './estimador';
import { ICONO_RELOJ } from './iconos';
import { RADIO_SALIDA_M } from './calcula-plan';
import { distanciaMetros, type Punto } from './geo';
import { animarContador, animarDecode } from './lab-motion';
import {
  destinoDe,
  deslizable,
  entrar,
  estaDeslizando,
  insigniaRuta,
  leerFijadas,
  otroSentido,
  puntosSentido,
  recienDeslizado,
  type ColorRuta,
} from './transit-ui';
import type { DatosTrazos } from './trazos';

const M_POR_MIN = 80;
const PERIODO_MS = 15000;

export type { Punto };
export const metros = distanciaMetros;
export const textoMetros = (m: number): string =>
  m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1)} km`;
export const minAPie = (m: number): number => Math.max(1, Math.round(m / M_POR_MIN));

const SVG_PIE =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="4.5" r="1.8"/><path d="M12 8.5 9 12l3 3-1 6M12 8.5l3 3 3 1M9 12l-3 2"/></svg>';
const SVG_PIN_CTA =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/></svg>';

interface Entrada {
  numero: string;
  nombre: string;
  lat: number;
  lon: number;
  estado: string;
  route_id: string;
  key: Sentido;
  orden: number;
  total: number;
  idxRuta: number;
}

interface ItemRutaCerca {
  route_id: string;
  insignia: string;
  nombre: string;
  idxRuta: number;
  fijada: boolean;
  sentidos: Partial<Record<Sentido, { entrada: Entrada; metros: number; e: Estimado | null; n: number | null; conNumero: boolean }>>;
  activo: Sentido;
}

export interface ReferenciaCerca {
  nombre: string;
  lat: number;
  lon: number;
}

export interface MontajeCercana {
  mapa: L.Map;
  app: HTMLElement;
  config: Config;
  trazos: () => DatosTrazos | null;
  menu: (route_id: string) => { insignia: string; nombre: string } | undefined;
  colorRuta: (route_id: string) => ColorRuta | undefined;
  irARuta: (route_id: string, sentido: string, orden: number) => void;
  escritorio: () => boolean;
  acostado: MediaQueryList;
  ficha: HTMLElement;
  hayRuta: () => boolean;
  // D-94: acostado, la primera ruta de la lista se dibuja en el mapa (null = quitarla).
  alPrimera?: (primera: { route_id: string; sentido: Sentido } | null) => void;
  alCambiar?: () => void;
  cerrarPanel?: () => void;
  alVolverAGps?: () => void;
  pedir: () => void;
  ahora: () => Date;
  // 6 · Sin los datos de paradas no se dice «sin paradas cercanas»: se dice que están cargando o que fallaron.
  carga: () => HTMLElement | null;
}

function indiceParadas(trazos: DatosTrazos): Entrada[] {
  const entradas: Entrada[] = [];
  trazos.rutas.forEach((r, idxRuta) => {
    for (const key of ['IDA', 'REGRESO'] as const) {
      const d = r.sentidos?.[key];
      if (!d?.paradas?.length) continue;
      for (const p of d.paradas) {
        if (p.lat == null || p.lon == null || !(p.estado === 'UBICADO' || p.estado === 'APROXIMADO')) continue;
        entradas.push({
          numero: p.numero,
          nombre: p.nombre,
          lat: p.lat,
          lon: p.lon,
          estado: p.estado,
          route_id: r.route_id,
          key,
          orden: p.orden,
          total: d.paradas.length,
          idxRuta,
        });
      }
    }
  });
  return entradas;
}

export function montarCercana(op: MontajeCercana) {
  const { app, config, ahora } = op;

  let yo: Punto | null = null;
  let referencia: ReferenciaCerca | null = null;
  let abierta = false;
  let primera: ItemRutaCerca | null = null;
  let primeraAvisada = '';

  function avisarPrimera(item: ItemRutaCerca | null): void {
    primera = item;
    const visible = item && op.acostado.matches ? { route_id: item.route_id, sentido: item.activo } : null;
    const clave = visible ? `${visible.route_id}|${visible.sentido}` : '';
    if (clave === primeraAvisada) return;
    primeraAvisada = clave;
    op.alPrimera?.(visible);
  }

  let entradas: Entrada[] | null = null;
  let paradaCabeza = ''; // 10 · la parada que ya dice el encabezado no se repite en cada fila
  let reloj: number | undefined;
  const sentidoElegido = new Map<string, Sentido>();

  // Contenedor raíz (#cercana)
  const raiz = el('section', 'cercana-raiz');
  raiz.id = 'cercana';
  raiz.setAttribute('aria-label', 'Rutas cerca de ti');
  app.append(raiz);

  const franjasMidot = (): HTMLElement => {
    const f = el('div', 'midot-franjas');
    f.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 5; i++) f.append(el('i'));
    return f;
  };

  // Estado sin ubicación: hoja inferior impresa orientada al beneficio (look MIDOT Lab).
  const tarjetaCta = el('div', 'hoja-cerca hoja-cerca-cta');
  tarjetaCta.id = 'cercana-pedir';
  const cuerpoCta = el('div', 'cerca-cta-cuerpo');
  const headCta = el('div', 'cerca-cta-head');
  headCta.append(
    el('span', 'cerca-eyebrow', 'RUTAS CERCA DE TI'),
    el('span', 'cerca-cta-titulo', 'Encuentra tu parada y próximos camiones'),
  );
  const btnCta = el('button', 'cerca-cta-btn');
  btnCta.type = 'button';
  btnCta.id = 'cercana-btn-ubic';
  btnCta.innerHTML = `${SVG_PIN_CTA}<span>Ver camiones cerca de mí</span>`;
  btnCta.addEventListener('click', () => op.pedir());
  cuerpoCta.append(headCta, btnCta);
  tarjetaCta.append(franjasMidot(), cuerpoCta);

  // Estado con ubicación o referencia manual: Bottom Sheet (Opción A1 · hoja de papel MIDOT).
  const hoja = el('div', 'hoja-cerca');
  hoja.id = 'hoja-cerca';
  hoja.dataset.abierta = 'false';
  hoja.hidden = true;

  const manija = el('button', 'cerca-manija');
  manija.type = 'button';
  manija.setAttribute('aria-expanded', 'false');
  manija.setAttribute('aria-controls', 'cerca-lista');
  const barraManija = el('span', 'manija-barra');
  barraManija.setAttribute('aria-hidden', 'true');
  const titWrap = el('span', 'cerca-titulo');
  const titEyebrow = el('span', 'cerca-eyebrow', 'CERCA DE TI');
  const titSub = el('span', 'cerca-sub');
  titWrap.append(titEyebrow, titSub);
  manija.append(barraManija, titWrap);

  const barRef = el('div', 'cerca-ref-bar');
  barRef.hidden = true;
  const btnVolverGps = el('button', 'cerca-volver-gps');
  btnVolverGps.type = 'button';
  btnVolverGps.id = 'cerca-volver-gps';
  btnVolverGps.textContent = '↺ Volver a mi GPS';
  btnVolverGps.addEventListener('click', () => op.alVolverAGps?.());
  barRef.append(btnVolverGps);

  const lista = el('div', 'cerca-lista');
  lista.id = 'cerca-lista';
  lista.setAttribute('aria-live', 'polite');

  const nota = el('p', 'cerca-nota', 'Desliza una fila para ver el otro sentido · tiempos ESTIMADOS');
  hoja.append(franjasMidot(), manija, barRef, lista, nota);
  raiz.append(tarjetaCta, hoja);

  function ponerAbierta(valor: boolean): void {
    abierta = valor;
    hoja.dataset.abierta = String(abierta);
    manija.setAttribute('aria-expanded', String(abierta));
    lista.scrollTop = 0;
    if (abierta) {
      op.cerrarPanel?.();
      lista.querySelectorAll<HTMLElement>('.fila-cerca').forEach((fila, idx) => {
        fila.classList.remove('lab-stagger');
        if (idx < 6) {
          fila.style.setProperty('--i', String(idx));
          void fila.offsetWidth;
          fila.classList.add('lab-stagger');
          fila.addEventListener('animationend', () => fila.classList.remove('lab-stagger'), { once: true });
        }
      });
    } else {
      lista.querySelectorAll<HTMLElement>('.fila-cerca.lab-stagger').forEach((fila) => fila.classList.remove('lab-stagger'));
    }
    op.alCambiar?.();
  }

  // Arrastrar o tocar la manija del Bottom Sheet.
  let y0 = 0;
  let arrastro = false;
  manija.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    y0 = e.clientY;
    arrastro = false;
  });
  manija.addEventListener('pointerup', (e) => {
    const dy = e.clientY - y0;
    if (Math.abs(dy) >= 28) {
      arrastro = true;
      ponerAbierta(dy < 0);
    }
  });
  manija.addEventListener('click', () => {
    if (arrastro) {
      arrastro = false;
      return;
    }
    ponerAbierta(!abierta);
  });

  function calcularRutasCerca(): { items: ItemRutaCerca[]; paradaPrincipal: { nombre: string; metros: number } | null } {
    const t = op.trazos();
    const base = referencia ?? yo;
    if (!base || !t) return { items: [], paradaPrincipal: null };
    if (!entradas) entradas = indiceParadas(t);

    const fijadas = new Set(leerFijadas());
    const porRuta = new Map<string, ItemRutaCerca>();
    let paradaPrincipal: { nombre: string; metros: number } | null = null;
    const fecha = ahora();

    for (const ent of entradas) {
      const m = distanciaMetros(base, { lat: ent.lat, lon: ent.lon });
      if (m > RADIO_SALIDA_M) continue;
      if (!paradaPrincipal || m < paradaPrincipal.metros) paradaPrincipal = { nombre: ent.nombre, metros: m };

      const infoMenu = op.menu(ent.route_id);
      if (!infoMenu) continue;
      let item = porRuta.get(ent.route_id);
      if (!item) {
        item = {
          route_id: ent.route_id,
          insignia: infoMenu.insignia,
          nombre: infoMenu.nombre,
          idxRuta: ent.idxRuta,
          fijada: fijadas.has(ent.route_id),
          sentidos: {},
          activo: 'IDA',
        };
        porRuta.set(ent.route_id, item);
      }
      const previo = item.sentidos[ent.key];
      if (!previo || m < previo.metros) {
        const e = config[ent.route_id]
          ? estimar({ config, route_id: ent.route_id, sentido: ent.key, paradasTotal: ent.total, ordenMiParada: ent.orden, ahora: fecha })
          : null;
        const conNumero = !!(e && e.mostrable && e.proximo_min != null);
        item.sentidos[ent.key] = { entrada: ent, metros: m, e, n: conNumero ? e!.proximo_min! : null, conNumero };
      }
    }

    // Por defecto todas las rutas nacen en sentido IDA (si existe); solo cambian si el usuario las voltea.
    const items = [...porRuta.values()].map((item) => {
      const pref = sentidoElegido.get(item.route_id);
      if (pref && item.sentidos[pref]) {
        item.activo = pref;
      } else if (item.sentidos.IDA) {
        item.activo = 'IDA';
      } else {
        item.activo = 'REGRESO';
      }
      return item;
    });

    // Orden estable por ruta (independiente de qué sentido esté volteado), para que deslizar nunca desaparezca ni mueva una fila.
    const mejorMin = (it: ItemRutaCerca): number | null => {
      const mins = (['IDA', 'REGRESO'] as const)
        .map((k) => it.sentidos[k])
        .filter((s): s is NonNullable<typeof s> => !!s && s.conNumero && s.n != null)
        .map((s) => s.n!);
      return mins.length ? Math.min(...mins) : null;
    };
    const mejorMetros = (it: ItemRutaCerca): number =>
      Math.min(
        ...(['IDA', 'REGRESO'] as const)
          .map((k) => it.sentidos[k]?.metros)
          .filter((m): m is number => m != null),
      );

    items.sort((a, b) => {
      if (a.fijada !== b.fijada) return a.fijada ? -1 : 1;
      const ma = mejorMin(a);
      const mb = mejorMin(b);
      if ((ma != null) !== (mb != null)) return ma != null ? -1 : 1;
      if (ma != null && mb != null && ma !== mb) return ma - mb;
      const da = mejorMetros(a);
      const db = mejorMetros(b);
      if (da !== db) return da - db;
      return a.idxRuta - b.idxRuta;
    });

    return { items, paradaPrincipal };
  }

  function construirFila(item: ItemRutaCerca, animarCambio?: { minPrevio: number | null }): HTMLElement {
    const s = item.sentidos[item.activo]!;
    const otro = otroSentido(item.activo);
    const tieneOtro = !!item.sentidos[otro];

    const fila = el('div', 'fila-cerca');
    fila.dataset.ruta = item.route_id;
    fila.dataset.sentido = item.activo;
    fila.setAttribute('role', 'button');
    fila.tabIndex = 0;

    const girarSentido = (): HTMLElement => {
      const minPrevio = s.conNumero && s.n != null ? s.n : null;
      sentidoElegido.set(item.route_id, otro);
      item.activo = otro;
      const nueva = construirFila(item, { minPrevio });
      fila.replaceWith(nueva);
      if (item.route_id === primera?.route_id) avisarPrimera(item);
      return nueva;
    };

    // Lado izquierdo: insignia B2 + control de 2 puntos si tiene ambos sentidos.
    const izq = el('div', 'fc-izq');
    izq.append(insigniaRuta(item.insignia, 'm', op.colorRuta(item.route_id)));
    if (tieneOtro) {
      izq.append(
        puntosSentido(item.activo, destinoDe(item.nombre, otro), () => {
          const nueva = girarSentido();
          entrar(nueva, -1);
        }),
      );
    }

    // Centro: → destino, parada, tiempo a pie y marca fijada.
    const centro = el('div', 'fc-centro');
    const textoDestino = `→ ${destinoDe(item.nombre, item.activo)}`;
    const dest = el('b', 'fc-destino');
    const destTxt = el('span', 'fc-dest-txt', textoDestino);
    dest.append(destTxt);
    if (item.fijada) dest.append(el('span', 'fc-pin-badge', 'Fijada'));
    if (animarCambio) animarDecode(destTxt, textoDestino);
    const parada = el('span', 'fc-parada', s.entrada.nombre);
    const pie = el('span', 'fc-pie');
    // Espacio que no se rompe: «470 m» baja completo si no cabe, nunca se corta ni deja la «m» sola.
    pie.innerHTML = `${SVG_PIE}<span>a pie ${minAPie(s.metros)} min · ${textoMetros(s.metros).replace(' ', '\u00a0')}</span>`;
    const ultimo = alertaUltimoCamion(config, item.route_id, item.activo, ahora());
    const ultBadge = ultimo ? el('span', 'fc-ultimo') : null;
    if (ultBadge && ultimo) {
      ultBadge.innerHTML = `${ICONO_RELOJ.replace('width="18" height="18"', 'width="13" height="13"')}<span>Último · ~${ultimo.horaCierre}</span>`;
    }
    centro.append(dest, ...(s.entrada.nombre === paradaCabeza ? [] : [parada]), pie, ...(ultBadge ? [ultBadge] : []));

    // Derecha: minutos grandes >= 32 px + ESTIMADO/EJEMPLO (o motivo honesto).
    const der = el('div', 'fc-der');
    if (s.conNumero && s.n != null) {
      const llega = esLlegando(s.n);
      const num = el('span', `fc-min${llega ? ' llegando' : ''}`, llega ? TEXTO_LLEGANDO : String(Math.round(s.n)));
      if (animarCambio && !llega) animarContador(num, animarCambio.minPrevio ?? 0, s.n);
      der.append(num);
      if (!llega) der.append(el('span', 'fc-u', 'min'));
      const chips = el('span', 'fc-chips');
      chips.append(el('span', 'est', 'ESTIMADO'));
      if (s.e?.tipo === 'EJEMPLO') chips.append(el('span', 'eje', 'EJEMPLO'));
      der.append(chips);
    } else if (esFueraDeHorario(s.e)) {
      const hr = horarioDeMotivo(s.e);
      der.append(el('span', 'fc-sin', hr ? `Fuera de horario (${hr})` : 'Fuera de horario'));
    } else {
      der.append(el('span', 'fc-sin', 'Sin horarios aún'));
    }

    fila.append(izq, centro, der);

    // Al tocar una fila abrimos directo el Bottom Sheet de detalle de la ruta (orden = 0).
    const abrir = () => {
      if (recienDeslizado()) return;
      ponerAbierta(false);
      op.irARuta(item.route_id, item.activo, 0);
    };
    fila.addEventListener('click', abrir);
    fila.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        abrir();
      }
    });

    if (tieneOtro) {
      deslizable(fila, () => girarSentido());
    }

    return fila;
  }

  function pintar(): void {
    const base = referencia ?? yo;
    const ocultar = op.hayRuta() || !op.ficha.hidden;
    app.classList.toggle('cercana-con', !!base && !ocultar);

    if (!base) {
      tarjetaCta.hidden = ocultar;
      hoja.hidden = true;
      avisarPrimera(null);
      return;
    }

    tarjetaCta.hidden = true;
    hoja.hidden = ocultar;
    if (ocultar) {
      avisarPrimera(null);
      return;
    }

    titEyebrow.textContent = referencia ? `CERCA DE ${referencia.nombre.toUpperCase()}` : 'CERCA DE TI';
    barRef.hidden = !referencia;
    btnVolverGps.textContent = yo ? '↺ Volver a mi GPS' : '× Quitar punto elegido';

    const estadoCarga = op.carga();
    if (estadoCarga) {
      titSub.textContent = '';
      lista.replaceChildren(estadoCarga);
      nota.hidden = true;
      avisarPrimera(null);
      return;
    }

    const scrollPrevio = abierta ? lista.scrollTop : 0;
    const { items, paradaPrincipal } = calcularRutasCerca();
    lista.replaceChildren();

    if (!paradaPrincipal || !items.length) {
      titSub.textContent = 'Sin paradas cercanas registradas';
      lista.append(el('p', 'cerca-lejos', 'No hay paradas con punto a menos de 1.5 km de este punto.'));
      nota.hidden = true;
      avisarPrimera(null);
      return;
    }

    titSub.textContent = `${paradaPrincipal.nombre} · a pie ${minAPie(paradaPrincipal.metros)} min`;
    paradaCabeza = paradaPrincipal.nombre;
    nota.hidden = false;
    for (const item of items) lista.append(construirFila(item));
    lista.scrollTop = abierta ? scrollPrevio : 0;
    avisarPrimera(items[0]);
  }

  // Al cambiar de tema el trazo cambia de color: se vuelve a dibujar.
  function redibujarPrimera(): void {
    primeraAvisada = '';
    avisarPrimera(primera);
  }
  op.acostado.addEventListener('change', () => pintar());

  function refrescar(): void {
    entradas = null;
    pintar();
  }

  function iniciarReloj(): void {
    window.clearInterval(reloj);
    reloj = window.setInterval(() => {
      if (!estaDeslizando()) pintar();
    }, PERIODO_MS);
  }

  function ponerYo(punto: Punto, _opciones?: { centrar?: boolean }): void {
    yo = punto;
    pintar();
    iniciarReloj();
  }

  function ponerReferencia(ref: ReferenciaCerca | null): void {
    referencia = ref;
    sentidoElegido.clear();
    pintar();
    if (ref || yo) iniciarReloj();
  }

  // Ocupación del Bottom Sheet (o tarjeta CTA) para encuadres del mapa.
  function ocupa(): { abierto: boolean; abajo: number; derecha: number } | null {
    const activo = !hoja.hidden ? hoja : !tarjetaCta.hidden ? tarjetaCta : null;
    if (!activo) return null;
    const r = activo.getBoundingClientRect();
    return { abierto: !hoja.hidden && abierta, abajo: r.height, derecha: r.right };
  }

  return {
    redibujarPrimera,
    ponerYo,
    ponerReferencia,
    refrescar,
    pintar,
    ocupa,
    plegar: () => ponerAbierta(false),
  };
}

export type Cercana = ReturnType<typeof montarCercana>;
