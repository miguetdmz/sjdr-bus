// Rutas y sentido en el mapa y en el detalle (v0.11 · Rediseño Transit).
// - Trazo CONTINUO y ancho estilo Transit (color de la ruta con halo blanco), manteniendo la etiqueta
//   ESTIMADO en las tarjetas, el autobús y «ⓘ Cómo se estima».
// - Cada sentido trae SU conteo, SU duración y SU trazo; cambiar de sentido reemplaza todo.
// - Duración y horario salen de la configuración del estimador, cada uno con su tipo (POR CAPTURAR / EJEMPLO / DATO).
import L from 'leaflet';
import type { Config, Valor } from './config';
import { el } from './dom';
import { estimar } from './estimador';
import { distanciaMetros } from './geo';
import { esTemaOscuro } from './tema';
import { conexionesParada, horaEn, ICONO_INFO, insigniaRuta, paradaMasCercanaDeSentido } from './transit-ui';
import { sentidoDe, type DatosTrazos, type NombreSentidoDatos, type ParadaTrazo, type SentidoTrazo } from './trazos';

function estiloTrazoTema(color: string): { halo: string; linea: string } {
  if (!esTemaOscuro()) return { halo: '#ffffff', linea: color };
  const esIndigo = color.toLowerCase().includes('4b3f') || color.toLowerCase().includes('5244');
  return { halo: '#0b1317', linea: esIndigo ? '#8d82f0' : '#2dd4bf' };
}

export const AVISO_PARADAS = 'Paradas oficiales por sentido; el punto en el mapa es ESTIMADO (OpenStreetMap). Las de círculo hueco gris (sin punto) no se dibujan.';

export interface EntradaRuta {
  route_id: string;
  tipo: 'urbana' | 'intermunicipal';
  nombre: string;
  insignia: string;
}

export interface Dibujo {
  limites: [number, number][];
  trazo: [number, number][] | null;
  paradas: ParadaTrazo[];
  origen: string | null;
}

// Etiqueta del tipo de un dato de configuración: POR CAPTURAR / EJEMPLO / DATO.
export function etiquetaTipo(tipo: string): HTMLElement {
  const clase = tipo === 'EJEMPLO' ? 'ejemplo' : tipo === 'DATO' ? 'dato' : 'captura';
  return el('span', `etiqueta ${clase}`, tipo);
}

const TIPOS = { urbana: 'Urbana', intermunicipal: 'Intermunicipal' } as const;
const ESTADO_CLASE = { UBICADO: 'ubicado', APROXIMADO: 'aprox', 'SIN PUNTO': 'sinpunto' } as const;
const ESTADO_TXT = { UBICADO: 'en el mapa', APROXIMADO: 'ubicación aproximada', 'SIN PUNTO': 'sin punto en el mapa' } as const;
const conValor = <T>(v: Valor<T> | undefined): v is Valor<T> & { valor: T } => !!v && v.tipo !== 'POR CAPTURAR' && v.valor != null;

// D-84: el icono de parada sale de aquí para Rutas y para Calcula (el mismo dibujo en los dos, lección 3). `extra` agrega clases
// (Calcula: «sube», «baja», «tenue»).
// D-84 renglón 6: cada parada es el pin de la app (círculo levantado con el camión de frente, D-53) con el número chiquito dentro.
// La caja de toque sigue de 44 × 44 centrada en el punto de la parada (como v0.9); la cabeza del pin queda arriba y una guía de
// puntitos baja a la punta, que es el punto exacto. Alejado (zoom < 16 desde la respuesta 9; clase .zoom-lejos del mapa) el pin es más chico y sin
// número (salvo inicio, fin, la elegida y las de tu viaje, que ya lo llevaban en v0.9).
// D-84 renglón 15: `k` abre en abanico las paradas que comparten (casi) el mismo punto: la punta sigue en su punto real y solo la
// cabeza se aparta a un lado, para que ninguna quede debajo de otra al acercar (si tiene punto, se ve).
const BUS_PIN =
  '<svg class="pin84-bus" width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="2.5" width="15" height="15" rx="3" fill="currentColor"/>' +
  '<rect class="v" x="6.5" y="4.6" width="11" height="5.6" rx="1"/><circle class="v" cx="8.3" cy="13.8" r="1.2"/><circle class="v" cx="15.7" cy="13.8" r="1.2"/>' +
  '<rect x="6" y="17.5" width="3" height="3" rx=".7" fill="currentColor"/><rect x="15" y="17.5" width="3" height="3" rx=".7" fill="currentColor"/></svg>';
export const ABANICO_PX = 32; // separación entre cabezas encimadas (acercado): 30 px de cabeza + 2 de aire
export function iconoParada(p: ParadaTrazo, n: number, extra = '', k = 0): L.DivIcon {
  const extremo = p.orden === 1 ? ' inicio' : p.orden === n ? ' fin' : '';
  const dx = k * ABANICO_PX;
  const guia =
    `<svg class="pin84-guia" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">` +
    `<line class="g-c" x1="22" y1="22" x2="${22 + dx}" y2="14"/><line class="g-l" x1="22" y1="22" x2="22" y2="18"/><circle cx="22" cy="22" r="2.3"/>` +
    `<circle class="toque" cx="22" cy="22" r="8"/></svg>`;
  const html = `<i class="pin84" style="--k:${k}">${BUS_PIN}<b>${p.orden}</b></i>${guia}`;
  return L.divIcon({ className: `parada-num${extremo}${extra}${k ? ' abanico' : ''}`, html, iconSize: [44, 44], iconAnchor: [22, 22] });
}
// Grupos de paradas a 20 m o menos (encadenados): en cada grupo, la cabeza de cada una va a un lado (k = −0.5, +0.5; −1, 0, +1…).
export const MISMO_PUNTO_M = 20;
export function abanico(paradas: { orden: number; lat: number | null; lon: number | null }[]): Map<number, number> {
  const con = paradas.filter((p): p is { orden: number; lat: number; lon: number } => p.lat != null && p.lon != null);
  const grupo = new Map<number, number>();
  const raiz = (i: number): number => (grupo.get(i) === i || grupo.get(i) == null ? i : raiz(grupo.get(i)!));
  con.forEach((_, i) => grupo.set(i, i));
  for (let i = 0; i < con.length; i++)
    for (let j = i + 1; j < con.length; j++)
      if (metros([con[i].lat, con[i].lon], con[j]) <= MISMO_PUNTO_M) grupo.set(raiz(j), raiz(i));
  const miembros = new Map<number, number[]>();
  con.forEach((p, i) => miembros.set(raiz(i), [...(miembros.get(raiz(i)) ?? []), p.orden]));
  const k = new Map<number, number>();
  for (const lista of miembros.values()) {
    if (lista.length < 2) continue;
    lista.sort((a, b) => a - b).forEach((o, i) => k.set(o, i - (lista.length - 1) / 2));
  }
  return k;
}
// Inicio y fin van encima de sus vecinas (la «1» de la ida de la R24 quedaba debajo de la 14, a 7 m); la elegida, encima de todo (CSS).
const capaDe = (p: ParadaTrazo, n: number, base: number): number => (p.orden === 1 || p.orden === n ? base + 150 : base);

// D-84 renglón 1: el viaje de Calcula. Se dibuja el sentido que se toma con sus paradas; el tramo que recorres (de tu parada a la
// bajada) resaltado y el resto del sentido tenue (para ver qué otras paradas quedan cerca del destino). Siempre PUNTEADO (regla 8).
const metros = (a: [number, number], b: { lat: number; lon: number }): number => distanciaMetros({ lat: a[0], lon: a[1] }, b);
// Índice del trazo más cercano a cada parada, en orden y sin regresar (la ruta puede pasar dos veces cerca del mismo punto):
// se cobra un poco por avanzar (5 cm por metro de trazo) para que gane el paso que toca y no uno de más adelante.
function indicesEnTrazo(trazo: [number, number][], paradas: { orden: number; lat: number; lon: number }[]): Map<number, number> {
  const largo: number[] = [0];
  for (let k = 1; k < trazo.length; k++) largo.push(largo[k - 1] + metros(trazo[k - 1], { lat: trazo[k][0], lon: trazo[k][1] }));
  const r = new Map<number, number>();
  let desde = 0;
  for (const p of paradas) {
    let mejor = desde;
    let costo = Infinity;
    for (let k = desde; k < trazo.length; k++) {
      const c = metros(trazo[k], p) + 0.05 * (largo[k] - largo[desde]);
      if (c < costo) {
        costo = c;
        mejor = k;
      }
    }
    r.set(p.orden, mejor);
    desde = mejor;
  }
  return r;
}

export interface Viaje {
  marcadores: Map<number, L.Marker>;
  limites: [number, number][];
}
export function dibujarViaje(
  capa: L.LayerGroup,
  s: SentidoTrazo,
  desde: number,
  hasta: number,
  alParada?: (orden: number) => void,
  color = '#0d7a72',
): Viaje {
  const marcadores = new Map<number, L.Marker>();
  const limites: [number, number][] = [];
  const conPunto = s.paradas.filter((p): p is ParadaTrazo & { lat: number; lon: number } => p.lat != null && p.lon != null);
  if (s.estado === 'con trazo' && s.trazo && s.trazo.length > 1) {
    const idx = indicesEnTrazo(s.trazo, conPunto);
    const i = idx.get(desde) ?? 0;
    const j = Math.max(i, idx.get(hasta) ?? s.trazo.length - 1);
    const { halo, linea: colorLinea } = estiloTrazoTema(color);
    const linea = (puntos: [number, number][], tenue: boolean) => {
      L.polyline(puntos, {
        color: halo,
        weight: tenue ? 8 : 12,
        opacity: tenue ? 0.68 : 0.96,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
        className: `trazo-borde ${tenue ? 'viaje-tenue' : 'viaje-tramo'}`,
      }).addTo(capa);
      L.polyline(puntos, {
        color: colorLinea,
        weight: tenue ? 4.5 : 7,
        opacity: tenue ? 0.36 : 1,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
        className: `trazo-linea ${tenue ? 'viaje-tenue' : 'viaje-tramo'}`,
      }).addTo(capa);
    };
    linea(s.trazo, true);
    linea(s.trazo.slice(i, j + 1), false);
    s.trazo.forEach((p) => limites.push(p));
  }
  const n = s.paradas.length;
  const ab = abanico(conPunto);
  for (const p of conPunto) {
    const papel = p.orden === desde ? ' sube' : p.orden === hasta ? ' baja' : p.orden < desde || p.orden > hasta ? ' tenue' : ' en-tramo';
    const m = L.marker([p.lat, p.lon], {
      icon: iconoParada(p, n, papel, ab.get(p.orden) ?? 0),
      keyboard: true,
      zIndexOffset: papel === ' sube' || papel === ' baja' ? 600 : capaDe(p, n, 400),
      title: `Parada ${p.orden}: ${p.nombre}`,
      alt: `Parada ${p.orden}: ${p.nombre}`,
    });
    m.on('click', () => alParada?.(p.orden));
    m.addTo(capa);
    marcadores.set(p.orden, m);
    if (s.estado !== 'con trazo') limites.push([p.lat, p.lon]);
  }
  return { marcadores, limites };
}

interface Montaje {
  mapa: L.Map;
  config: Config;
  trazos: () => DatosTrazos | null;
  alParada?: (orden: number) => void;
}

export function montarRutas({ mapa, config, trazos, alParada }: Montaje) {
  const capaTrazo = L.layerGroup().addTo(mapa);
  const capaParadas = L.layerGroup().addTo(mapa);
  let marcadores = new Map<number, L.Marker>();
  let actual: { route_id: string; key: NombreSentidoDatos; datos: SentidoTrazo | null } | null = null;
  let paradasVisibles = true;
  let trazoAbierto = false; // «¿Cómo obtenemos el trazo?»: se cierra al cambiar de ruta o sentido
  // D-84 renglón 13: la lista de paradas nace plegada al elegir una ruta (también si vuelves a elegir la misma: retrabajo H-5, la
  // pliega plegarLista() desde elegirRuta); si la abres, se queda abierta al cambiar de sentido (respuesta 13).
  let listaAbierta = false;

  const sentido = (route_id: string, key: NombreSentidoDatos) => sentidoDe(trazos(), route_id, key);

  function limpiar(): void {
    capaTrazo.clearLayers();
    capaParadas.clearLayers();
    marcadores = new Map();
    actual = null;
  }

  // Dibuja el trazo continuo y ancho estilo Transit (con halo adaptado al tema) y las paradas con punto de ese sentido.
  function dibujar(route_id: string, key: NombreSentidoDatos, color = '#0d7a72'): Dibujo | null {
    limpiar();
    trazoAbierto = false;
    const d = sentido(route_id, key);
    actual = { route_id, key, datos: d };
    if (!d) return null;
    const limites: [number, number][] = [];
    if (d.estado === 'con trazo' && d.trazo && d.trazo.length > 1) {
      const { halo, linea: colorLinea } = estiloTrazoTema(color);
      L.polyline(d.trazo, {
        color: halo,
        weight: 12,
        opacity: 0.96,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
        className: 'trazo-borde',
      }).addTo(capaTrazo);
      L.polyline(d.trazo, {
        color: colorLinea,
        weight: 7,
        opacity: 1,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
        className: 'trazo-linea',
      }).addTo(capaTrazo);
      d.trazo.forEach((p) => limites.push(p));
    }
    const n = d.paradas.length;
    const ab = abanico(d.paradas);
    for (const p of d.paradas) {
      if (p.lat == null || p.lon == null) continue;
      const m = L.marker([p.lat, p.lon], {
        icon: iconoParada(p, n, '', ab.get(p.orden) ?? 0),
        keyboard: true,
        zIndexOffset: capaDe(p, n, 400),
        title: `Parada ${p.orden}: ${p.nombre}`,
        alt: `Parada ${p.orden}: ${p.nombre}`,
      });
      m.on('click', () => alParada?.(p.orden));
      marcadores.set(p.orden, m);
      if (paradasVisibles) m.addTo(capaParadas);
      if (!limites.length || d.estado !== 'con trazo') limites.push([p.lat, p.lon]);
    }
    return { limites, trazo: d.trazo, paradas: d.paradas, origen: d.trazo_origen };
  }

  function resaltar(orden: number | null): void {
    marcadores.forEach((m, o) => m.getElement()?.classList.toggle('elegida', o === orden));
    document.querySelectorAll('.parada-fila[aria-current]').forEach((b) => b.removeAttribute('aria-current'));
    if (orden != null) document.querySelector(`.parada-fila[data-orden="${orden}"]`)?.setAttribute('aria-current', 'true');
  }

  function alternarParadas(visibles?: boolean): boolean {
    paradasVisibles = visibles == null ? !paradasVisibles : visibles;
    marcadores.forEach((m) => (paradasVisibles ? m.addTo(capaParadas) : capaParadas.removeLayer(m)));
    return paradasVisibles;
  }
  const puntoParada = (orden: number) => marcadores.get(orden)?.getLatLng() ?? null;

  // ── Detalle en el menú ────────────────────────────────────────────────

  function pintarDetalle(
    cont: HTMLElement,
    entrada: EntradaRuta,
    key: NombreSentidoDatos,
    extras?: {
      ahora?: () => Date;
      yo?: { lat: number; lon: number } | null;
      colorRuta?: (route_id: string) => { fondo: string; texto: string } | undefined;
      alConexion?: (route_id: string) => void;
    },
  ): void {
    cont.replaceChildren();
    const d = sentido(entrada.route_id, key);
    const c = config[entrada.route_id];
    const dur = c?.[key]?.duracion_min;
    const h = c?.horario;

    // Resumen compacto para el pasajero (sin jerga interna).
    const resumen = el('div', 'det-resumen');
    resumen.append(el('span', 'chip-tipo', TIPOS[entrada.tipo]));
    if (d) {
      const conPunto = d.paradas.filter((p) => p.lat != null && p.lon != null).length;
      resumen.append(el('span', 'det-meta', `${d.paradas.length} paradas (${conPunto} en mapa)`));
    }
    if (conValor(dur)) resumen.append(el('span', 'det-meta', `~${dur.valor} min de recorrido`));
    if (conValor(h)) resumen.append(el('span', 'det-meta', `${h.valor.inicio}–${h.valor.fin}`));
    cont.append(resumen);

    if (!d) {
      const aviso = el('div', 'en-verificacion');
      aviso.append(el('b', undefined, 'Recorrido en verificación'));
      aviso.append(el('p', undefined, 'Todavía no hay paradas mapeadas para esta ruta. Cuando se midan en campo aparecerán aquí.'));
      cont.append(aviso, bloqueInfoTecnica(null, entrada, key));
      return;
    }

    // Línea vertical de paradas plegable con hora estimada, «tu parada» y conexiones (D-86 renglón 4).
    const n = d.paradas.length;
    const fecha = extras?.ahora?.() ?? null;
    const cercanaUsuario = extras?.yo ? paradaMasCercanaDeSentido(d.paradas, extras.yo) : null;
    const baseTrazos = trazos();

    const ol = el('ol', 'linea-paradas linea86');
    for (const p of d.paradas) {
      const esTuya = cercanaUsuario?.parada.orden === p.orden && cercanaUsuario.metros <= 1500;
      const li = el('li', [p.orden === 1 ? 'primera' : p.orden === n ? 'ultima' : '', esTuya ? 'es-tuya' : ''].filter(Boolean).join(' '));
      const b = el('button', 'parada-fila');
      b.type = 'button';
      b.dataset.orden = String(p.orden);
      b.dataset.codigo = p.numero;
      b.dataset.estado = p.estado;
      b.setAttribute('aria-label', `Parada ${p.orden}: ${p.nombre}, ${ESTADO_TXT[p.estado] ?? p.estado}`);

      const nodo = el('span', `pf-nodo ${ESTADO_CLASE[p.estado] ?? 'sinpunto'}`);
      nodo.setAttribute('aria-hidden', 'true');

      const cuerpo = el('span', 'pf-cuerpo');
      const lineaTop = el('span', 'pf-top');
      lineaTop.append(el('span', 'pf-nombre', p.nombre));

      // Hora estimada del próximo camión en esta parada.
      if (fecha && c) {
        const est = estimar({ config, route_id: entrada.route_id, sentido: key, paradasTotal: n, ordenMiParada: p.orden, ahora: fecha });
        if (est.mostrable && est.proximo_min != null) {
          lineaTop.append(el('span', 'pf-hora', `≈ ${horaEn(fecha, est.proximo_min)}`));
        }
      }
      cuerpo.append(lineaTop);

      if (esTuya && cercanaUsuario) {
        cuerpo.append(el('span', 'pf-tuya', `Tu parada · a pie ${Math.max(1, Math.round(cercanaUsuario.metros / 80))} min`));
      }

      // Conexiones con otras rutas a <= 20 m.
      const conx = conexionesParada(baseTrazos, entrada.route_id, p, MISMO_PUNTO_M);
      if (conx.length) {
        const filaConx = el('span', 'pf-conexiones');
        for (const cx of conx.slice(0, 6)) {
          const badge = insigniaRuta(cx.insignia, 'c', extras?.colorRuta?.(cx.route_id));
          badge.title = `Conecta con ${cx.insignia}`;
          filaConx.append(badge);
        }
        cuerpo.append(filaConx);
      }

      b.append(nodo, cuerpo);
      b.addEventListener('click', () => alParada?.(p.orden));
      li.append(b);
      ol.append(li);
    }

    const ley = el('p', 'lp-leyenda');
    for (const [clase, txt2] of [
      ['ubicado', 'En el mapa'],
      ['aprox', 'Aproximado'],
      ['sinpunto', 'Sin punto'],
    ]) {
      const it = el('span', 'lp-ley-item');
      it.append(el('span', `pf-nodo ${clase}`), txt2);
      ley.append(it);
    }

    const caja = el('div', 'lista84');
    caja.id = 'lista-paradas';
    caja.hidden = !listaAbierta;
    caja.append(ol, ley);

    const bl = el('button', 'lista84-boton');
    bl.type = 'button';
    bl.setAttribute('aria-controls', 'lista-paradas');
    bl.setAttribute('aria-expanded', String(listaAbierta));
    bl.append(el('span', undefined, `Paradas (${n})`));
    bl.insertAdjacentHTML(
      'beforeend',
      '<svg class="lista84-flecha" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    );
    bl.addEventListener('click', () => {
      listaAbierta = !listaAbierta;
      caja.hidden = !listaAbierta;
      bl.setAttribute('aria-expanded', String(listaAbierta));
      if (listaAbierta) {
        ol.querySelectorAll<HTMLLIElement>(':scope > li').forEach((li, idx) => {
          li.classList.remove('lab-stagger');
          if (idx < 9) {
            li.style.setProperty('--i', String(idx));
            void li.offsetWidth;
            li.classList.add('lab-stagger');
          }
        });
      }
    });

    cont.append(bl, caja, bloqueInfoTecnica(d, entrada, key));
  }

  // Jerga técnica, trazado y fuentes guardados detrás de un botón discreto «ⓘ Cómo se estima».
  function bloqueInfoTecnica(d: SentidoTrazo | null, entrada: EntradaRuta, key: NombreSentidoDatos): HTMLElement {
    const wrap = el('div', 'info-tecnica');
    const fila = el('div', 'info-tecnica-fila');
    fila.append(el('span', 'etiqueta trazo-pill', 'ESTIMADO'));

    const btn = el('button', 'btn-info-discreto');
    btn.type = 'button';
    btn.id = 'boton-trazo';
    btn.innerHTML = `${ICONO_INFO}<span>Cómo se estima</span>`;
    btn.setAttribute('aria-expanded', String(trazoAbierto));
    btn.setAttribute('aria-controls', 'trazo-texto');
    fila.append(btn);

    const expl = el('div', 'trazo-explica');
    expl.id = 'trazo-texto';
    expl.hidden = !trazoAbierto;

    const c = config[entrada.route_id];
    const conTrazo = d?.estado === 'con trazo';
    const esq = d?.trazo_origen === 'ESQUEMÁTICO';
    const tags = el('div', 'trazo-etiquetas');
    tags.append(el('span', 'etiqueta', 'ESTIMADO · Nivel C'));
    if (conTrazo) tags.append(el('span', `etiqueta ${esq ? 'esq' : 'osrm'}`, esq ? 'ESQUEMÁTICO' : 'Calles OpenStreetMap'));
    expl.append(tags);

    if (d) {
      const con = d.paradas.filter((p) => p.lat != null).length;
      const txt = !conTrazo
        ? `Todavía no hay suficientes paradas con punto (${con} de ${d.paradas.length}) para trazar esta ruta.`
        : esq
          ? `Trazo esquemático provisional: ${d.motivo}.`
          : `Trazo estimado sobre calles de OpenStreetMap pasando por ${con} de ${d.paradas.length} paradas. ${AVISO_PARADAS}`;
      expl.append(el('p', undefined, txt));
    }
    if (c) {
      const dur = c[key]?.duracion_min;
      const h = c.horario;
      const resumenDatos = `Horario: ${conValor(h) ? `${h.valor.inicio}–${h.valor.fin} (${h.tipo})` : 'por capturar'} · Duración: ${conValor(dur) ? `${dur.valor} min (${dur.tipo})` : 'por capturar'}.`;
      expl.append(el('p', undefined, resumenDatos));
    }

    btn.addEventListener('click', () => {
      trazoAbierto = !trazoAbierto;
      expl.hidden = !trazoAbierto;
      btn.setAttribute('aria-expanded', String(trazoAbierto));
    });

    wrap.append(fila, expl);
    return wrap;
  }

  return {
    sentido,
    dibujar,
    limpiar,
    resaltar,
    alternarParadas,
    puntoParada,
    pintarDetalle,
    plegarLista: () => {
      listaAbierta = false;
    },
    actual: () => actual,
    paradasVisibles: () => paradasVisibles,
  };
}

export type RutasMapa = ReturnType<typeof montarRutas>;
