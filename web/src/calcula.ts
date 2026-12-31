// D-77 v0.9 parte 5 · «Calcula tu ruta» (D-72 A, B y C), portada de la maqueta aprobada
// (docs/maquetas/integral/modulos/calcula.js y calcula.css). Reemplaza el flujo de D-56 fase 2 del menú «Calcula tu
// ruta» (defecto de lo publicado, D-72 A): UNA parada sugerida, indicaciones compactas, la ruta con iconos y el
// siguiente camión con el MISMO componente de la ficha de parada (proximo.ts, lección 3). Sin red: ni OSRM, ni
// Nominatim, ni Overpass (regla 7). Todo tiempo y toda distancia son ESTIMADOS (regla 2).
// Diferencia con la maqueta (dicha en el reporte): aquí no hay «ubicación de ejemplo» de salida; el origen es tu
// ubicación (GPS, solo si la das) o un lugar que eliges.
// D-84 · v0.10 (maqueta aprobada, docs/maquetas/d84/, parte A): renglones 1 (la ruta elegida se dibuja aquí), 2 (un solo nombre para tu parada), 3 (borrar borra todo),
// 4 («Ver en el mapa» no saca de Calcula), 5 (etiquetas legibles), 8 (de un vistazo) y 9 (las tarjetas de Rutas).
import L from 'leaflet';
import type { Config } from './config';
import { estimar } from './estimador';
import { crearProximo, ICONO_BUS_PROXIMO } from './proximo';
import type { ParadaTrazo, RutaTrazos } from './trazos';
import type { ColorTarjeta } from './tarjetas';
import { dibujarViaje } from './rutas-mapa';
import { tarjetaPartida } from './tarjeta-ruta';
import { montarEtiquetas } from './etiquetas';
import {
  CAMINA_M_MIN,
  VISIBLES,
  armarCatalogo,
  bonito,
  buscarLugar,
  agruparParadas,
  mTxt,
  minTxt,
  nivelDe,
  norm,
  planear,
  distancia,
  textoRepetido,
  type Clave,
  type LugarBusqueda,
  type Opcion,
  type Plan,
} from './calcula-plan';

const SIN_RESULTADOS = 'No está entre los lugares guardados: las zonas de inicio o fin de ruta y los lugares con nombre de OpenStreetMap.';
const BUS =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10h14M8 20v-3M16 20v-3"/></svg>';
const IC = {
  lupa: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  gps: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="8"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/></svg>',
  lapiz:
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.2-4.6L16.4 4.2a1.6 1.6 0 0 1 2.3 0l1.1 1.1a1.6 1.6 0 0 1 0 2.3L8.6 18.8 4 20z"/><path d="M14 6.6l3.4 3.4"/></svg>',
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  flecha:
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  pie: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="13" cy="4.5" r="2"/><path d="M11 21l2-6-3-3 1-5 4 2 2 3M9 12l-3 2"/></svg>',
  ida: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
  vuelta:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6"/></svg>',
  paradas:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><path d="M6 8v8"/></svg>',
  mapa: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/></svg>',
};

import { esc } from './dom';

interface Origen {
  nombre: string;
  lat: number;
  lon: number;
  ejemplo?: boolean;
  gps?: boolean;
}
interface Estado {
  origen: Origen | null;
  destinoLugar: (LugarBusqueda & { tipo?: string; fuente?: string }) | null;
  texto: string;
  verMas: number;
  plan: Plan | null;
  verOtras: boolean;
  elegida: Opcion | null;
  capa: L.LayerGroup | null;
  dibujado: boolean; // D-84: la ruta elegida está en el mapa (Rutas puede quitarla al elegir otra ruta)
  eligiendoOrigen: boolean;
  origenPrevio: Origen | null; // D-81: para «Cancelar»
}

export interface MontajeCalcula {
  mapa: L.Map;
  rutas: RutaTrazos[];
  etiqueta: string;
  config: Config;
  zonas: { lugar: string; lat: number; lon: number }[];
  lugares: { nombre: string; lat: number; lon: number; tipo: string }[];
  colorRuta: (route_id: string) => ColorTarjeta | undefined;
  // D-84 renglón 1: antes de dibujar la consulta se quita del mapa la ruta de Rutas (una sola cosa en el mapa a la vez).
  quitarRutaDeRutas: () => void;
  // Retrabajo H-1: ¿hay una ruta elegida en Rutas? (entonces actualizar tu ubicación no redibuja la consulta en el mapa).
  hayRutaEnRutas: () => boolean;
  // D-84 renglones 2 y 5: tocar una parada del viaje (o su etiqueta) abre la misma ficha de parada que en Rutas.
  alParadaViaje: (route_id: string, sentido: Clave, orden: number, punto: { lat: number; lon: number }) => void;
  // D-84 renglón 4: «Ver en el mapa» (en teléfono cierra el menú y deja la barra «R2 · Ver indicaciones»).
  verViaje: () => void;
  // D-84 renglón 4: qué viaje queda en el mapa (para la barra de abajo); null = ninguno.
  alViaje: (v: { route_id: string; sentido: Clave; insignia: string; nombre: string } | null) => void;
  // v0.11: notifica si el usuario eligió un origen manual distinto a su GPS (para contextualizar «Cerca de …»).
  alOrigen?: (origen: { nombre: string; lat: number; lon: number } | null) => void;
  // Pide tu ubicación (la misma del círculo «mi ubicación»); rechaza si no hay permiso o GPS.
  ubicar: () => Promise<{ lat: number; lon: number }>;
  yo: () => { lat: number; lon: number } | null;
  ahora: () => Date;
  // D-81: cierra el menú en el teléfono, centra el mapa en el punto y abre su ficha.
  verEnMapa: (punto: { lat: number; lon: number }, titulo: string, lineas: string[]) => void;
  // v0.22 (D-98): si un lugar buscado aún no existe en OSM, permite reportarlo en 1 toque.
  alReportarLugar?: (texto: string, origen?: HTMLElement | null) => void;
  relleno?: () => { arriba?: number; abajo?: number; izq?: number; der?: number };
}

export function montarCalcula(cont: HTMLElement, op: MontajeCalcula) {
  const { mapa, rutas, config } = op;
  const ahora = op.ahora;
  const catalogo = armarCatalogo(op.zonas, op.lugares);
  const grupos = agruparParadas(rutas);
  const totalRutas = Object.keys(config || {}).length || rutas.length;
  const color = (id: string): ColorTarjeta => op.colorRuta(id) ?? { fondo: '#0d7a72', texto: '#fff', insignia: '#0d7a72' };

  const S: Estado = { origen: null, destinoLugar: null, texto: '', verMas: 0, plan: null, verOtras: false, elegida: null, capa: null, dibujado: false, eligiendoOrigen: false, origenPrevio: null };
  // Ejemplos ya calculados con el algoritmo (zonas de inicio/fin de ruta); solo se ofrecen los que salen directos.
  const zona = (n: string) => op.zonas.find((z) => norm(z.lugar) === norm(n));
  const EJEMPLOS = (
    [
      ['Granjas Banthí', 'Centro'],
      ['Pedregoso', 'Centro'],
    ] as const
  )
    .map(([a, b]) => {
      const A = zona(a);
      const B = zona(b);
      if (!A || !B) return null;
      const plan = planear({ rutas, origen: { nombre: A.lugar, lat: A.lat, lon: A.lon }, destino: { nombre: B.lugar, lat: B.lat, lon: B.lon }, grupos });
      return plan.tipo === 'directa' ? { A, B } : null;
    })
    .filter((x): x is { A: { lugar: string; lat: number; lon: number }; B: { lugar: string; lat: number; lon: number } } => !!x);

  cont.classList.add('calc');
  cont.innerHTML = '';
  const el = (html: string): HTMLElement => {
    const d = document.createElement('div');
    d.innerHTML = html.trim();
    return d.firstElementChild as HTMLElement;
  };
  const zonaSalida = el('<section class="calc-salida" aria-label="De dónde sales"></section>');
  const zonaCampo = el('<section class="calc-bloque"></section>');
  const zonaResultado = el('<section class="calc-resultado" aria-live="polite"></section>');
  const zonaLey = el('<section class="calc-leyendas"></section>');
  cont.append(zonaSalida, zonaCampo, zonaResultado, zonaLey);

  // ── Mapa: capa propia del módulo ──
  // D-84 renglón 1: la ruta elegida se dibuja AQUÍ (antes solo con «Ver en el mapa», que llamaba a irARuta y te sacaba a Rutas). Todo
  // lo de la consulta vive en esta capa: borrar la consulta o elegir otra ruta en Rutas la limpia completa (renglón 3).
  function capa(): L.LayerGroup {
    if (!S.capa) S.capa = L.layerGroup().addTo(mapa);
    return S.capa;
  }
  const libreMapa = () => {
    const m = mapa.getContainer().getBoundingClientRect();
    const r = op.relleno ? op.relleno() : {};
    return { l: m.left + (r.izq || 0), t: m.top + (r.arriba || 0), r: m.right - (r.der || 0), b: m.bottom - (r.abajo || 0) };
  };
  const etiquetas = montarEtiquetas(mapa, libreMapa);
  function limpiarMapa(): void {
    S.capa?.clearLayers();
    etiquetas.quitarTodas();
    if (S.dibujado) op.alViaje(null);
    S.dibujado = false;
  }
  // D-84 renglón 2: la parada que se muestra es aquella donde de verdad se sube a la ruta elegida (su nombre y su punto).
  // D-84 respuesta 1 de Miguel (3 dic 2026): sin ruta elegida, desde el inicio, la parada donde se sube a la ruta RECOMENDADA (así el
  // nombre no cambia al elegirla). Solo si no hay recomendada con punto, la esquina agrupada del plan (paradas a ≤ 60 m).
  function paradaMostrada(plan: Plan, elegida: Opcion | null): { nombre: string; lat: number; lon: number; m: number } | null {
    const de = elegida ?? (plan.tipo === 'directa' ? plan.recomendada ?? null : null);
    if (de && de.subida.lat != null && de.subida.lon != null) {
      const s = de.subida as ParadaTrazo & { lat: number; lon: number };
      return { nombre: bonito(s.nombre), lat: s.lat, lon: s.lon, m: distancia(plan.origen, s) };
    }
    const g = plan.parada || plan.paradaCerca;
    return g ? { nombre: bonito(g.nombre), lat: g.lat, lon: g.lon, m: plan.caminaA as number } : null;
  }
  function dibujar(plan: Plan, elegida: Opcion | null, encuadrar = true): void {
    // Una sola cosa en el mapa a la vez: la ruta que hubiera en Rutas se quita (renglón 1).
    op.quitarRutaDeRutas();
    limpiarMapa();
    const c = capa();
    const puntos: [number, number][] = [];
    // Con tu ubicación el punto «Tú» ya lo pone la app; con un lugar elegido se dibuja el punto de salida.
    if (!S.origen?.gps) L.marker([plan.origen.lat, plan.origen.lon], { icon: L.divIcon({ className: 'calc-yo', html: '<i></i>', iconSize: [16, 16], iconAnchor: [8, 8] }), keyboard: false, interactive: false }).addTo(c);
    puntos.push([plan.origen.lat, plan.origen.lon]);
    // Cualquier ruta elegida se dibuja; si no te acerca (sin bajada), el tramo resaltado va de tu parada al final del sentido.
    const conRuta = !!elegida;
    if (conRuta) {
      const o = elegida as Opcion;
      const s = o.ruta.sentidos[o.sentido];
      const hasta = o.directa && o.bajada ? o.bajada.orden : s.paradas[s.paradas.length - 1].orden;
      dibujarViaje(
        c,
        s,
        o.subida.orden,
        hasta,
        (orden) => {
          const p = s.paradas.find((x) => x.orden === orden);
          if (p && p.lat != null && p.lon != null) op.alParadaViaje(o.ruta.route_id, o.sentido, orden, { lat: p.lat, lon: p.lon });
        },
        op.colorRuta?.(o.ruta.route_id)?.fondo,
      );
      S.dibujado = true;
      op.alViaje({ route_id: o.ruta.route_id, sentido: o.sentido, insignia: o.ruta.insignia, nombre: o.ruta.nombre });
    }
    const p = paradaMostrada(plan, elegida);
    if (p) {
      const sub = plan.tipo === 'sin-directa' ? 'parada cercana' : 'tu parada';
      L.polyline([[plan.origen.lat, plan.origen.lon], [p.lat, p.lon]], { color: '#1d5b8f', weight: 3, dashArray: '2 8', lineCap: 'round', interactive: false }).addTo(c);
      const o = elegida;
      etiquetas.poner(c, [p.lat, p.lon], {
        titulo: p.nombre,
        sub,
        color: '#0d7a72',
        punto: !conRuta,
        clase: 'et-parada',
        alTocar: conRuta && o ? () => op.alParadaViaje(o.ruta.route_id, o.sentido, o.subida.orden, p) : undefined,
      });
      puntos.push([p.lat, p.lon]);
    }
    if (elegida && elegida.directa && elegida.bajada) {
      const o = elegida;
      const b = o.bajada as ParadaTrazo & { lat: number; lon: number };
      L.polyline([[b.lat, b.lon], [plan.destino.lat, plan.destino.lon]], { color: '#a8432a', weight: 3, dashArray: '2 8', lineCap: 'round', interactive: false }).addTo(c);
      etiquetas.poner(c, [b.lat, b.lon], { titulo: bonito(b.nombre), sub: 'bájate', color: '#12262d', punto: false, clase: 'et-bajada', alTocar: () => op.alParadaViaje(o.ruta.route_id, o.sentido, b.orden, b) });
      puntos.push([b.lat, b.lon]);
    }
    // D-84 respuesta 3 de Miguel (3 dic 2026): «Destino» lleva el nombre del lugar y abajo, más chico, «destino» (igual que tu parada y
    // la bajada, lección 3); se acomoda sin traslapes como las demás (renglón 5).
    etiquetas.poner(c, [plan.destino.lat, plan.destino.lon], { titulo: plan.destino.nombre, sub: 'destino', color: '#a8432a', punto: true, clase: 'et-destino' });
    puntos.push([plan.destino.lat, plan.destino.lon]);
    if (plan.tipo === 'sin-directa' && plan.paradaCercaDestino) {
      L.marker([plan.paradaCercaDestino.lat, plan.paradaCercaDestino.lon], { icon: L.divIcon({ className: 'calc-punto-destino', html: '<i></i>', iconSize: [16, 16], iconAnchor: [8, 8] }), keyboard: false, interactive: false }).addTo(c);
      puntos.push([plan.paradaCercaDestino.lat, plan.paradaCercaDestino.lon]);
    }
    if (encuadrar) encuadrarViaje(puntos);
  }
  // El mapa encuadra tu parada, la bajada y el destino (y la salida), descontando lo que lo tapa: el menú en computadora, la barra,
  // la cápsula de D-79, los controles y la barra de abajo (renglón 1).
  let ultimos: [number, number][] = [];
  function encuadrarViaje(puntos: [number, number][] = ultimos): void {
    ultimos = puntos;
    if (puntos.length < 2) return;
    const aplicar = () => {
      if ((mapa as unknown as { _animatingZoom?: boolean })._animatingZoom) {
        mapa.once('zoomend', aplicar);
        return;
      }
      mapa.invalidateSize({ animate: false, pan: false });
      const r = op.relleno ? op.relleno() : {};
      mapa.fitBounds(puntos, { paddingTopLeft: [(r.izq || 0) + 36, (r.arriba || 0) + 36], paddingBottomRight: [(r.der || 0) + 36, (r.abajo || 0) + 36], maxZoom: 16, animate: false });
      etiquetas.pedir();
    };
    // Después de pintar el resultado: en computadora el menú se ensancha a dos columnas (renglón 8) y cambia lo que tapa.
    window.requestAnimationFrame(aplicar);
  }

  // ── Pintar ──
  function pintarSalida(): void {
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
  // D-81 (D-56 f2): desde dónde se miden los lugares con el mismo nombre: desde ti si ya diste tu ubicación; si no, del Centro.
  function desdeLista(): { desde: { lat: number; lon: number } | null; deTi: boolean } {
    const yo = op.yo();
    if (yo && (!S.origen || S.origen.gps)) return { desde: yo, deTi: true };
    return { desde: zona('Centro') ?? null, deTi: false };
  }
  function filaLugar(l: LugarBusqueda, dato: 'i' | 'o'): string {
    const { desde, deTi } = desdeLista();
    const lejos = l.repetido && desde ? ` <span class="calc-lejos">${textoRepetido(distancia(desde, l), deTi)}</span>` : '';
    const zona = l.sector ? ` · ${esc(l.sector)}` : '';
    return `<button type="button" class="calc-lugar" data-${dato}="${catalogo.indexOf(l)}">
          <span class="calc-lugar-ic">${IC.lupa}</span><span><b>${esc(l.nombre)}</b><small>${esc(l.tipo)}${zona} · ${esc(l.fuente)}${lejos}</small></span></button>`;
  }
  function pintarCampo(): void {
    const dest = S.destinoLugar;
    const resultados = S.texto ? buscarLugar(catalogo, S.texto, desdeLista().desde) : [];
    const n = VISIBLES * (1 + S.verMas);
    const fila = (l: LugarBusqueda) => filaLugar(l, 'i');
    zonaCampo.innerHTML = `
        <label class="calc-mini" for="calc-destino">¿A dónde quieres ir?</label>
        <div class="calc-campo">${IC.lupa}<input id="calc-destino" type="text" inputmode="search" autocomplete="off" enterkeyhint="search"
          placeholder="Ej. Soriana Oriente, IMSS, Central, UAQ" value="${esc(dest ? dest.nombre : S.texto)}" aria-label="Destino">
          ${dest || S.texto ? `<button type="button" class="calc-quitar" data-acc="quitar" aria-label="Borrar la consulta" title="Borrar la consulta">${IC.x}</button>` : ''}</div>
        ${!dest && !S.texto && EJEMPLOS.length ? `<div class="calc-ejemplos"><p class="calc-mini">Un resultado ya calculado, para verlo</p>${EJEMPLOS.map((e, i) => `<button type="button" class="calc-ejemplo" data-ej="${i}"><b>${esc(e.A.lugar)} → ${esc(e.B.lugar)}</b><small>Calculado con las paradas de hoy · ESTIMADO · EJEMPLO</small></button>`).join('')}</div>` : ''}
        ${
          !dest && S.texto
            ? `<div class="calc-lugares">${
                resultados.length
                  ? resultados.slice(0, n).map(fila).join('') + (resultados.length > n ? `<button type="button" class="calc-vermas" data-acc="vermas">Ver ${Math.min(VISIBLES, resultados.length - n)} más · quedan ${resultados.length - n}</button>` : '')
                  : `<p class="calc-nota">${SIN_RESULTADOS}</p>${
                      op.alReportarLugar
                        ? `<button type="button" class="calc-reportar-lugar" data-acc="reportar-lugar">Sugerir «${esc(S.texto.trim())}» anónimamente</button>`
                        : ''
                    }`
              }</div>`
            : ''
        }`;
  }

  // D-84 renglón 9: las rutas que pasan por tu parada con la MISMA tarjeta de Rutas (tarjeta-ruta.ts), en grupos de 3; abajo, «te deja
  // a N m» y la marca de recomendada. Conserva las clases de estado de v0.9 (calc-ruta, sel, no, incierta) y el índice data-ruta.
  function tarjetaRuta(o: Opcion, i: number, elegida: Opcion | null, plan: Plan): HTMLElement {
    const ult = o.ruta.sentidos[o.sentido].paradas;
    const hacia = bonito(ult[ult.length - 1].nombre);
    const sel = !!elegida && elegida.ruta.route_id === o.ruta.route_id && elegida.sentido === o.sentido;
    // D-80 H-06: si después de tu parada hay paradas SIN PUNTO no se sabe si te acerca: no se afirma que «no te acerca».
    const incierta = !o.directa && o.finalSinPunto === true;
    const reco = o.directa && plan.recomendada === o;
    const texto = o.directa ? `Te deja a ${mTxt(o.caminaD as number)}` : incierta ? 'Final sin punto en mapa' : 'No te acerca al destino';
    const largo = o.directa
      ? `Te deja a ${mTxt(o.caminaD as number)} de tu destino`
      : incierta
        ? 'Pasa aquí; su final aún no está en el mapa'
        : 'Pasa aquí, pero no te acerca a tu destino';
    const b = tarjetaPartida({
      route_id: o.ruta.route_id,
      insignia: o.ruta.insignia,
      nombre: o.ruta.nombre,
      etiqueta: `${o.ruta.insignia}: ${o.ruta.nombre} · ${o.sentido === 'REGRESO' ? 'vuelta' : 'ida'}, hacia ${hacia} · ${largo}${reco ? ' · recomendada' : ''}`,
      color: color(o.ruta.route_id),
    });
    b.classList.add('calc-ruta');
    if (sel) b.classList.add('sel');
    if (!o.directa) b.classList.add('no');
    if (incierta) b.classList.add('incierta');
    b.dataset.ruta = String(i);
    b.setAttribute('aria-pressed', String(sel));
    const pie = document.createElement('span');
    pie.className = `calc-tr-pie ${o.directa ? 'si' : incierta ? 'incierta' : 'nope'}`;
    pie.innerHTML = `<span>${esc(texto)}</span>${reco ? '<strong class="calc-recom">RECOMENDADA</strong>' : ''}`;
    b.append(pie);
    return b;
  }

  // C) siguiente camión: el componente compartido (proximo.ts), el MISMO de la ficha de parada (lección 3).
  function cajaSiguiente(o: Opcion): HTMLElement {
    const s = o.ruta.sentidos[o.sentido];
    const e = estimar({ config, route_id: o.ruta.route_id, sentido: o.sentido, paradasTotal: s.paradas.length, ordenMiParada: o.subida.orden, ahora: ahora() });
    const caja = document.createElement('div');
    caja.className = 'calc-sig';
    caja.append(crearProximo(e));
    // Cómo se calcula: enlace chico y discreto (ajuste 1, punto 5). Lo largo va dentro.
    if (e.mostrable && e.formula) {
      const d = document.createElement('details');
      d.className = 'calc-enlace';
      d.innerHTML = `<summary>¿Cómo se calcula?</summary><ul>${e.formula.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
          <p class="calc-rango">Puede variar de ${e.rango!.min} a ${e.rango!.max} min: sin GPS no se sabe en qué punto va el camión.</p>
          <p>Sin GPS no se sabe dónde va el camión: es una estimación${e.tipo === 'EJEMPLO' ? ', con valores de EJEMPLO' : ''}, no su posición real.</p>`;
      caja.append(d);
    }
    const mapaBtn = document.createElement('button');
    mapaBtn.type = 'button';
    mapaBtn.className = 'calc-enlace-mapa';
    mapaBtn.dataset.acc = 'mapa';
    mapaBtn.innerHTML = `${IC.mapa}<span>Ver en el mapa</span>`;
    caja.append(mapaBtn);
    return caja;
  }
  // La ruta recomendada, anunciada con iconos: insignia grande con el camión, sentido, paradas y caminata.
  function bloqueRuta(o: Opcion, plan: Plan): string {
    const col = color(o.ruta.route_id);
    const s = o.ruta.sentidos[o.sentido];
    const vuelta = o.sentido === 'REGRESO';
    // D-84 respuesta 5 de Miguel (3 dic 2026): «hacia …» (el final del sentido, como en v0.9) vuelve junto a «Ida»/«Vuelta».
    const hacia = bonito(s.paradas[s.paradas.length - 1].nombre);
    const aPie = paradaMostrada(plan, o)?.m ?? (plan.caminaA as number); // D-84 renglón 2: hasta la parada donde de verdad subes
    const caminar = o.directa ? aPie + (o.caminaD as number) : aPie;
    return `<div class="calc-ruta-ficha" data-r="ruta-recomendada">
        <div class="calc-ruta-cab">
          <span class="calc-insignia" style="--c:${col.fondo};--ct:${col.texto}" aria-label="Ruta ${esc(o.ruta.insignia)}"><span class="calc-insignia-bus">${ICONO_BUS_PROXIMO}</span><strong>${esc(o.ruta.insignia)}</strong></span>
          <ul class="calc-iconos">
            <li data-r="ic-sentido" aria-label="${vuelta ? 'Vuelta' : 'Ida'}, hacia ${esc(hacia)}">${vuelta ? IC.vuelta : IC.ida}<span>${vuelta ? 'Vuelta' : 'Ida'}</span><span class="calc-hacia" data-r="hacia">hacia ${esc(hacia)}</span></li>
            <li data-r="ic-paradas" aria-label="${s.paradas.length} paradas">${IC.paradas}<span>${s.paradas.length} paradas</span></li>
            <li data-r="ic-pie" aria-label="Caminas ${mTxt(caminar)}">${IC.pie}<span>${mTxt(caminar)}</span><span class="calc-etq mini">ESTIMADO</span></li>
          </ul>
        </div>
        <div data-r="hueco-sig"></div></div>`;
  }

  // Ficha de la ruta elegida (su información)
  type Campo = { tipo: string; valor: unknown } | undefined;
  function filaCfg(x: Campo, fmt?: (v: never) => string): string {
    if (!x || x.tipo === 'POR CAPTURAR' || x.valor == null) return '<span class="calc-gris">dato por capturar</span>';
    return `${esc(fmt ? fmt(x.valor as never) : x.valor)} <span class="calc-etq ${x.tipo === 'EJEMPLO' ? 'ej' : 'dato'}">${x.tipo === 'EJEMPLO' ? 'EJEMPLO' : 'DATO'}</span>`;
  }
  function fichaRuta(o: Opcion): string {
    const c = config[o.ruta.route_id];
    const s = o.ruta.sentidos[o.sentido];
    return `<dl class="calc-ficha">
        <div><dt>Sentido</dt><dd>${o.sentido}</dd></div>
        <div><dt>Paradas de este sentido</dt><dd>${s.paradas.length} <span class="calc-mini">(lista oficial)</span></dd></div>
        <div><dt>Duración del recorrido</dt><dd>${filaCfg(c?.[o.sentido]?.duracion_min, (v: number) => `${v} min`)}</dd></div>
        <div><dt>Horario de servicio</dt><dd>${filaCfg(c?.horario, (v: { inicio: string; fin: string }) => `${v.inicio}–${v.fin}`)}</dd></div>
        <div><dt>Unidades</dt><dd>${filaCfg(c?.unidades)}</dd></div>
        <div><dt>Vueltas al día</dt><dd>${filaCfg(c?.vueltas_dia)}</dd></div>
      </dl>`;
  }

  function pasos(plan: Plan, elegida: Opcion | null): string {
    const directas = (plan.opciones as Opcion[]).filter((o) => o.directa);
    const rutasTxt = directas.map((o) => o.ruta.insignia).join(' · ');
    const est = '<span class="calc-etq mini">ESTIMADO</span>';
    const li = (n: number, ico: string, html: string) => `<li><span class="calc-num">${n}</span><span class="calc-paso-ic">${ico}</span><span class="calc-paso">${html}</span></li>`;
    // D-84 renglón 2: la indicación 1 dice a qué parada caminar (la misma de la tarjeta «Tu parada» y de la etiqueta del mapa).
    const p = paradaMostrada(plan, elegida);
    const caminaA = p ? p.m : (plan.caminaA as number);
    let h = li(1, IC.pie, `Desde <b>${esc(plan.origen.nombre)}</b> camina <b>${mTxt(caminaA)}</b> a tu parada, <b data-r="paso-parada">${esc(p ? p.nombre : '')}</b> · ≈ ${minTxt(caminaA)} min ${est}`);
    // Con una ruta elegida, el paso 2 nombra ESA ruta: lo que se ve junto es la misma ruta (ajuste 1, punto 4).
    h += li(2, BUS, elegida && elegida.directa ? `Toma la <b>${esc(elegida.ruta.insignia)}</b>` : `Ahí o muy cerca puedes tomar: <b>${esc(rutasTxt)}</b>`);
    if (elegida && elegida.directa) {
      const baj = elegida.bajada!;
      h += li(3, BUS, `Bájate en <b>${esc(bonito(baj.nombre))}</b> · ${elegida.nParadas} ${elegida.nParadas === 1 ? 'parada' : 'paradas'}${baj.estado !== 'UBICADO' ? ' (ubicación aproximada)' : ''}`);
      h += li(4, IC.pie, `Camina <b>${mTxt(elegida.caminaD as number)}</b> a ${esc(plan.destino.nombre)} · ≈ ${minTxt(elegida.caminaD as number)} min ${est}`);
    } else {
      h += '<li class="calc-pend"><span class="calc-num">3</span><span class="calc-paso-ic"></span><span class="calc-paso"><small>Elige una ruta para ver dónde bajarte y cuánto caminar.</small></span></li>';
    }
    return `<ol class="calc-pasos">${h}</ol>`;
  }

  function pintarResultado(): void {
    const plan = S.plan;
    if (!plan) cont.classList.remove('dos-col');
    if (!plan) {
      // Con destino pero sin salida: no se inventa el punto de partida (regla 1); se pide.
      zonaResultado.innerHTML =
        S.destinoLugar && !S.origen && !S.eligiendoOrigen
          ? `<div class="calc-tarjeta aviso" data-r="falta-salida"><b>Falta saber de dónde sales</b><p class="calc-nota">Toca <span class="calc-ic-linea">${IC.gps}</span>«Usar mi ubicación» (solo si quieres darla) o elige otro lugar de salida.</p></div>`
          : '';
      return;
    }
    const elegida = S.elegida;
    let h = '';
    let llenar: (() => void) | null = null;
    if (plan.tipo === 'caminar') {
      h = `<div class="calc-tarjeta"><b>Está cerca: ${mTxt(plan.directaMetros)} en línea recta</b>
          <p class="calc-nota">A ${mTxt(plan.directaMetros)} (≈ ${minTxt(plan.directaMetros)} min a pie, ESTIMADO) conviene caminar; no hace falta camión.</p></div>`;
    } else if (plan.tipo === 'sin-parada') {
      h = `<div class="calc-tarjeta aviso"><b>No hay una parada ubicada cerca de ti</b>
          <p class="calc-nota">${esc(plan.motivo)}. Hay ${plan.rutasConPunto} de ${totalRutas} rutas con paradas ubicadas; el resto sigue por ubicar.</p></div>`;
    } else if (plan.tipo === 'sin-directa') {
      const faltantes = (plan.sinPunto || []).map((x) => `${esc(x.insignia)} (${x.sentido}): le ${x.n === 1 ? 'falta' : 'faltan'} ${x.n} ${x.n === 1 ? 'parada' : 'paradas'} por ubicar después de la tuya, ahí podría estar la bajada, pero sin punto no se puede comprobar. `).join('');
      h = `<details class="calc-tarjeta aviso calc-mas"><summary><b>Sin ruta directa con los datos de hoy</b><span class="calc-mas-txt"><span class="calc-ver-mas">Ver más</span><span class="calc-ver-menos">Ver menos</span>${IC.flecha}</span></summary>
          <p>Ninguna ruta ubicada te lleva de ${esc(plan.origen.nombre)} a ${esc(plan.destino.nombre)} sin cambiar de camión. No se inventa un transbordo.</p>
          <p class="calc-nota">Tu parada más cercana: <b>${esc(bonito(plan.paradaCerca!.nombre))}</b> (${mTxt(plan.caminaA as number)} en línea recta, ESTIMADO); ahí pasan ${esc((plan.pasanAqui || []).join(', '))}.
          ${faltantes}Solo hay ${plan.rutasConPunto} de ${totalRutas} rutas con paradas ubicadas: puede existir una directa que todavía no se ve.</p></details>
          <button type="button" class="calc-parada-destino" data-acc="parada-destino" aria-label="Ver en el mapa la parada más cercana a tu destino: ${esc(bonito(plan.paradaCercaDestino!.nombre))}, a ${mTxt(plan.caminaD as number)}">
            <span class="calc-parada-ic">${BUS}</span>
            <span class="calc-parada-txt"><span class="calc-mini">Parada más cercana a tu destino</span><b>${esc(bonito(plan.paradaCercaDestino!.nombre))}</b>
              <small>a ${mTxt(plan.caminaD as number)} de ${esc(plan.destino.nombre)}, en línea recta · ESTIMADO</small></span>
            <span class="calc-chev lado">${IC.flecha}</span></button>`;
    } else {
      const p = paradaMostrada(plan, elegida)!;
      const opciones = plan.opciones as Opcion[];
      const usados = elegida ? [elegida] : opciones.filter((o) => o.directa);
      const nivel = nivelDe(usados);
      // D-80 H-06: las que pasan por tu parada y todavía tienen paradas sin punto después de ella van aparte (no se sabe si te acercan).
      const inciertas = opciones.map((o, i) => ({ o, i })).filter((x) => !x.o.directa && x.o.finalSinPunto === true);
      const otras = opciones.map((o, i) => ({ o, i })).filter((x) => !x.o.directa && !(x.o.finalSinPunto === true));
      // D-84 renglón 8: las rutas de tu parada se ven sin tocar «Tu parada» (ya no se despliega: es una tarjeta, no un botón). En
      // computadora, opciones a la izquierda e indicaciones a la derecha (d84.css); en teléfono primero van las indicaciones.
      h = `<div class="calc-r-cab"><div class="calc-destino-ok"><span class="calc-mini">Destino</span> <b>${esc(plan.destino.nombre)}</b>
            <span class="calc-etq" title="Nivel ${nivel} (ver «¿Cómo se calcula?»)">ESTIMADO</span></div>
          <div class="calc-parada" data-r="tu-parada">
            <span class="calc-parada-ic">${BUS}</span>
            <span class="calc-parada-txt"><span class="calc-mini">Tu parada</span><b>${esc(p.nombre)}</b>
              <small>a ${mTxt(p.m)} de ${S.origen?.gps ? 'ti' : esc(plan.origen.nombre)}, en línea recta · ESTIMADO</small></span></div></div>
          <div class="calc-r-ind"><h3 class="calc-h">Indicaciones</h3>${pasos(plan, elegida)}
          ${elegida ? `${bloqueRuta(elegida, plan)}${fichaRuta(elegida)}` : ''}</div>
          <div class="calc-r-ops"><div class="calc-rutas" role="list"><p class="calc-mini">Rutas que pasan cerca de tu parada</p><div class="rejilla calc-rejilla" data-r="r-directas"></div>${
            inciertas.length ? `<p class="calc-mini" data-r="inciertas">Pasan aquí; su final aún no está en el mapa</p><div class="rejilla calc-rejilla" data-r="r-inciertas"></div>` : ''
          }${
            otras.length
              ? (S.verOtras ? '<div class="rejilla calc-rejilla" data-r="r-otras"></div>' : '') +
                `<button type="button" class="calc-vermas" data-acc="otras">${S.verOtras ? 'Ocultar' : 'Ver'} ${otras.length} ${otras.length === 1 ? 'ruta que pasa' : 'rutas que pasan'} aquí sin acercarte a tu destino</button>`
              : ''
          }</div></div>`;
      llenar = () => {
        const poner = (r: string, lista: { o: Opcion; i: number }[]) => zonaResultado.querySelector(`[data-r="${r}"]`)?.append(...lista.map(({ o, i }) => tarjetaRuta(o, i, elegida, plan)));
        poner('r-directas', opciones.map((o, i) => ({ o, i })).filter((x) => x.o.directa));
        poner('r-inciertas', inciertas);
        if (S.verOtras) poner('r-otras', otras);
      };
    }
    zonaResultado.innerHTML = h;
    llenar?.();
    cont.classList.toggle('dos-col', plan.tipo === 'directa');
    const hueco = zonaResultado.querySelector('[data-r="hueco-sig"]');
    if (hueco && S.elegida) hueco.replaceWith(cajaSiguiente(S.elegida));
  }

  function pintarLeyendas(): void {
    zonaLey.innerHTML = `<details class="calc-enlace"><summary>Fuentes y por qué es ESTIMADO</summary>
        <p>${esc(op.etiqueta)}. Distancias en línea recta (sin consultar servicios de internet); a pie ≈ ${CAMINA_M_MIN} m por minuto, supuesto ESTIMADO.</p>
        <p>Paradas: lista oficial por sentido (solo el texto); puntos de OpenStreetMap (ODbL). Lugares: OpenStreetMap. Nada de esto viene de un GPS.</p></details>`;
  }

  // ── Acciones ──
  // Al aparecer la ruta elegida, la hoja se desplaza sola para que el borde inferior del siguiente camión quede visible,
  // sin pasarse de «Tu parada» (que sigue a la vista). Es el scroll de la hoja, no de la página.
  function desplazarAResultado(): void {
    const sig = cont.querySelector('.calc-sig .proximo') || cont.querySelector('.calc-sig');
    const parada = cont.querySelector('.calc-parada');
    if (!sig || !parada) return;
    let sc: HTMLElement | null = cont.parentElement;
    while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    if (!sc || sc === document.body) return;
    const vp = sc.getBoundingClientRect();
    const falta = sig.getBoundingClientRect().bottom - (vp.bottom - 6);
    if (falta <= 0) return;
    // Prioridad: que se vean la ruta recomendada y su siguiente camión. «Tu parada» se queda a la vista si cabe; en
    // pantallas chicas (320 × 640) puede subir, pero nunca se pasa del encabezado de la ruta.
    const ruta = cont.querySelector('[data-r="ruta-recomendada"]') || parada;
    const tope = ruta.getBoundingClientRect().top - vp.top - 4;
    const dy = Math.min(falta, Math.max(0, tope));
    const suave = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    sc.scrollTo({ top: sc.scrollTop + dy, behavior: suave ? 'smooth' : 'auto' });
  }

  // enMapa = false (retrabajo H-1): la consulta se recalcula solo en el menú y el mapa no se toca (ni la ruta de Rutas ni marcas nuevas).
  function calcular(enMapa = true): void {
    S.elegida = null;
    S.verOtras = false;
    if (!S.origen || !S.destinoLugar) {
      S.plan = null;
      limpiarMapa();
      return;
    }
    S.plan = planear({ rutas, origen: { nombre: S.origen.nombre, lat: S.origen.lat, lon: S.origen.lon }, destino: { nombre: S.destinoLugar.nombre, lat: S.destinoLugar.lat, lon: S.destinoLugar.lon }, grupos });
    if (enMapa) dibujar(S.plan, null);
    else limpiarMapa(); // solo la capa de la consulta (si quedara algo); la ruta de Rutas sigue
  }
  function elegirRuta(i: number): void {
    const o = (S.plan!.opciones as Opcion[])[i];
    S.elegida = o;
    // D-84 renglón 1: la ruta elegida (la recomendada o cualquier otra) se dibuja en el mapa en el sentido que se toma, y el mapa
    // encuadra tu parada, la bajada y el destino. Elegir NO cierra el menú: la hoja se queda con indicaciones y siguiente camión.
    dibujar(S.plan!, o);
  }
  function todo(): void {
    pintarSalida();
    pintarCampo();
    pintarResultado();
    pintarLeyendas();
  }

  cont.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest('button');
    if (!b || !cont.contains(b)) return;
    const acc = b.dataset.acc;
    if (b.dataset.i != null) {
      const l = catalogo[+b.dataset.i];
      S.destinoLugar = l;
      S.texto = l.nombre;
      S.verMas = 0;
      calcular();
      pintarCampo();
      pintarResultado();
      return;
    }
    if (b.dataset.ej != null) {
      const e = EJEMPLOS[+b.dataset.ej];
      S.origen = { nombre: e.A.lugar, lat: e.A.lat, lon: e.A.lon, ejemplo: true };
      S.destinoLugar = { nombre: e.B.lugar, lat: e.B.lat, lon: e.B.lon, tipo: '', fuente: '' };
      S.texto = e.B.lugar;
      notificarOrigen();
      calcular();
      todo();
      return;
    }
    if (b.dataset.ruta != null) {
      elegirRuta(+b.dataset.ruta);
      pintarResultado();
      desplazarAResultado();
      return;
    }
    // D-84 renglón 4: «Ver en el mapa» ya no te lleva a Rutas: se queda en Calcula, dibuja el viaje si Rutas lo había quitado y lo
    // encuadra. En teléfono el menú baja y queda la barra «R2 · Ver indicaciones».
    if (acc === 'reportar-lugar') {
      op.alReportarLugar?.(S.texto.trim(), b);
      return;
    }
    if (acc === 'mapa') {
      if (S.plan && S.elegida) {
        if (!S.dibujado) dibujar(S.plan, S.elegida, false);
        op.verViaje();
        encuadrarViaje();
      }
      return;
    }
    if (acc === 'parada-destino') {
      const g = S.plan!.paradaCercaDestino!;
      const pasan = [...new Set(g.miembros.map((m) => m.ruta.insignia))];
      const aprox = g.miembros.every((m) => m.parada.estado !== 'UBICADO');
      op.verEnMapa(g, bonito(g.nombre), [
        `A ${mTxt(S.plan!.caminaD as number)} de ${S.plan!.destino.nombre}, en línea recta · ESTIMADO`,
        `${pasan.length === 1 ? 'Pasa' : 'Pasan'}: ${pasan.join(', ')}`,
        'Nombre: lista oficial · punto: OpenStreetMap',
        aprox ? 'Ubicación aproximada · POR VERIFICAR EN CAMPO' : 'POR VERIFICAR EN CAMPO',
      ]);
      return;
    }
    if (acc === 'cancelar-salida') {
      S.eligiendoOrigen = false;
      S.origen = S.origenPrevio;
      S.origenPrevio = null;
      if (!S.origen) usarYo();
      else {
        notificarOrigen();
        if (S.destinoLugar && !S.plan) calcular();
      }
      todo();
      (zonaSalida.querySelector('[data-acc="otro"]') as HTMLElement | null)?.focus({ preventScroll: true });
      return;
    }
    if (acc === 'otras') {
      S.verOtras = !S.verOtras;
      pintarResultado();
      return;
    }
    if (acc === 'vermas') {
      S.verMas++;
      pintarCampo();
      return;
    }
    if (acc === 'quitar') {
      S.destinoLugar = null;
      S.texto = '';
      S.plan = null;
      S.elegida = null;
      limpiarMapa();
      pintarCampo();
      pintarResultado();
      (cont.querySelector('#calc-destino') as HTMLInputElement | null)?.focus();
      return;
    }
    if (acc === 'gps') {
      const aviso = cont.querySelector('[data-r="aviso-gps"]') as HTMLElement;
      const dec = (t: string) => {
        aviso.hidden = false;
        aviso.textContent = t;
      };
      if (!('geolocation' in navigator)) {
        dec('Este aparato no da su ubicación. Elige otro lugar de salida.');
        return;
      }
      dec('Buscando tu ubicación…');
      op.ubicar().then(
        (pos) => {
          S.origen = { nombre: 'Tu ubicación', lat: pos.lat, lon: pos.lon, gps: true };
          S.eligiendoOrigen = false;
          notificarOrigen();
          calcular();
          todo();
        },
        (e: unknown) => dec((e as { code?: number; PERMISSION_DENIED?: number })?.code === 1 ? 'No diste permiso para usar tu ubicación. Puedes elegir otro lugar de salida.' : 'No se pudo leer tu ubicación. Puedes elegir otro lugar de salida.'),
      );
      return;
    }
    if (acc === 'otro') {
      S.origenPrevio = S.origen;
      S.origen = null;
      S.eligiendoOrigen = true;
      pintarSalida();
      pedirOrigen();
      return;
    }
  });
  // «Salgo de otro lugar»: se escribe el lugar en una línea y se elige de la lista guardada.
  function pedirOrigen(): void {
    zonaSalida.innerHTML = `<label class="calc-mini" for="calc-origen">¿Desde dónde sales?</label>
        <div class="calc-campo salida">${IC.lupa}<input id="calc-origen" type="text" autocomplete="off" placeholder="Escribe el lugar" aria-label="Salida">
          <button type="button" class="calc-quitar" data-acc="cancelar-salida" aria-label="Cancelar">${IC.x}</button></div>
        <div class="calc-lugares" data-r="lista-origen"></div>
        <button type="button" class="calc-usar-gps" data-acc="gps">${IC.gps}<span>Usar mi ubicación</span></button>
        <p class="calc-aviso" data-r="aviso-gps" hidden></p>`;
    const inp = zonaSalida.querySelector('#calc-origen') as HTMLInputElement;
    const lista = zonaSalida.querySelector('[data-r="lista-origen"]') as HTMLElement;
    inp.focus({ preventScroll: true });
    let visibles = VISIBLES;
    const pintarLista = () => {
      const rs = buscarLugar(catalogo, inp.value, desdeLista().desde);
      lista.innerHTML = !inp.value.trim()
        ? ''
        : rs.length
          ? rs.slice(0, visibles).map((l) => filaLugar(l, 'o')).join('') +
            (rs.length > visibles ? `<button type="button" class="calc-vermas" data-vermas-salida>Ver ${Math.min(VISIBLES, rs.length - visibles)} más · quedan ${rs.length - visibles}</button>` : '')
          : `<p class="calc-nota">${SIN_RESULTADOS}</p>`;
    };
    inp.addEventListener('input', () => {
      visibles = VISIBLES;
      pintarLista();
    });
    lista.addEventListener('click', (ev) => {
      if ((ev.target as HTMLElement).closest('[data-vermas-salida]')) {
        visibles += VISIBLES;
        pintarLista();
        return;
      }
      const b = (ev.target as HTMLElement).closest('button[data-o]') as HTMLElement | null;
      if (!b) return;
      const l = catalogo[+(b.dataset.o as string)];
      S.origen = { nombre: l.nombre, lat: l.lat, lon: l.lon };
      S.eligiendoOrigen = false;
      notificarOrigen();
      calcular();
      todo();
    });
  }
  cont.addEventListener('input', (ev) => {
    const campo = ev.target as HTMLInputElement;
    if (campo.id !== 'calc-destino') return;
    S.texto = campo.value;
    S.destinoLugar = null;
    S.plan = null;
    S.elegida = null;
    S.verMas = 0;
    limpiarMapa();
    const pos = campo.selectionStart ?? campo.value.length;
    pintarCampo();
    pintarResultado();
    const i = cont.querySelector('#calc-destino') as HTMLInputElement;
    i.focus({ preventScroll: true });
    try {
      i.setSelectionRange(pos, pos);
    } catch {
      /* nada */
    }
  });

  function notificarOrigen(): void {
    op.alOrigen?.(S.origen && !S.origen.gps ? { nombre: S.origen.nombre, lat: S.origen.lat, lon: S.origen.lon } : null);
  }

  // Tu ubicación ya dada (círculo «mi ubicación», pastilla de D-79 o este mismo botón) es la salida, si no elegiste otra.
  function usarYo(): void {
    const yo = op.yo();
    if (!yo || S.eligiendoOrigen || (S.origen && !S.origen.gps)) return;
    S.origen = { nombre: 'Tu ubicación', lat: yo.lat, lon: yo.lon, gps: true };
    notificarOrigen();
    // Retrabajo H-1 (renglón 3 y respuesta 6 de D-84): solo escribir o elegir un destino quita la ruta de Rutas. Si hay una ruta
    // elegida en Rutas, actualizar tu ubicación recalcula la consulta por dentro (se ve al volver a Calcula) sin tocar el mapa.
    if (S.destinoLugar) calcular(!op.hayRutaEnRutas());
    todo();
  }

  function volverAGps(): void {
    const yo = op.yo();
    S.eligiendoOrigen = false;
    S.origenPrevio = null;
    S.destinoLugar = null;
    S.texto = '';
    S.plan = null;
    S.elegida = null;
    S.origen = yo ? { nombre: 'Tu ubicación', lat: yo.lat, lon: yo.lon, gps: true } : null;
    limpiarMapa();
    notificarOrigen();
    todo();
  }

  todo();
  usarYo();
  // El siguiente camión se recalcula cada vez que se pinta y cada 15 s mientras está a la vista, para que nunca difiera
  // de la ficha de parada a la misma hora (hallazgo «30 contra 29 min» de la maqueta).
  function refrescarSiguiente(): void {
    const caja = cont.querySelector('.calc-sig');
    if (!caja || !S.elegida) return;
    if (!cont.isConnected || !(cont.offsetWidth || cont.offsetHeight)) return; // fuera de la vista: no se recalcula
    const abierto = !!caja.querySelector('.calc-enlace[open]');
    const nuevo = cajaSiguiente(S.elegida);
    if (abierto) {
      const d = nuevo.querySelector('.calc-enlace') as HTMLDetailsElement | null;
      if (d) d.open = true;
    }
    caja.replaceWith(nuevo);
  }
  window.setInterval(refrescarSiguiente, 15000);
  // D-84 renglón 3: elegir otra ruta en Rutas quita del mapa lo de la consulta (la consulta sigue en el menú; «Ver en el mapa» la vuelve
  // a dibujar).
  const quitarDelMapa = (): void => limpiarMapa();
  return { refrescarSiguiente, usarYo, volverAGps, quitarDelMapa, estado: () => S };
}

export type Calcula = ReturnType<typeof montarCalcula>;
