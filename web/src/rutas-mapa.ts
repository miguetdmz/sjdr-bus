// D-77 v0.9 parte 1 (maqueta aprobada: docs/maquetas/integral/modulos/rutas.js): ruta y sentido en el
// mapa y en el detalle.
// - Trazo siempre PUNTEADO (verde azulado #0d7a72 con borde blanco), nunca continuo (regla 8), con el origen
//   dicho tal cual en «¿Cómo obtenemos el trazo?» (ESTIMADO · Nivel C).
// - Cada sentido trae SU conteo, SU duración y SU trazo (regla 10); cambiar de sentido reemplaza todo.
// - Duración y horario salen de la configuración del estimador, cada uno con su tipo (POR CAPTURAR / EJEMPLO / DATO).
import L from 'leaflet';
import type { Config, Valor } from './config';
import { sentidoDe, type DatosTrazos, type NombreSentidoDatos, type ParadaTrazo, type SentidoTrazo } from './trazos';
import { ICONO_BUS_CHICO, ICONO_PARADAS_DETALLE, ICONO_RELOJ } from './iconos';

// D-84 renglón 14: el aviso de datos de las paradas (antes, suelto al fondo del detalle). Lo usan el detalle (tras ESTIMADO) y
// «¿Qué lo mueve?» (ficha-est.ts).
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

function el<K extends keyof HTMLElementTagNameMap>(tag: K, clase?: string, texto?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto != null) e.textContent = texto;
  return e;
}
function icono(svg: string): HTMLElement {
  const s = el('span', 'icono');
  s.innerHTML = svg;
  return s;
}

// Etiqueta del tipo de un dato de configuración: POR CAPTURAR / EJEMPLO / DATO.
export function etiquetaTipo(tipo: string): HTMLElement {
  const clase = tipo === 'EJEMPLO' ? 'ejemplo' : tipo === 'DATO' ? 'dato' : 'captura';
  return el('span', `etiqueta ${clase}`, tipo);
}

// Escala visual de la duración (D-52): 3 puntos hasta 29 min, 4 desde 30 y uno más cada 10 min.
const puntosDuracion = (min: number) => Math.max(3, Math.floor(min / 10) + 1);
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
const rad = Math.PI / 180;
const metros = (a: [number, number], b: { lat: number; lon: number }): number => {
  const x = (b.lon - a[1]) * rad * Math.cos(((a[0] + b.lat) / 2) * rad);
  const y = (b.lat - a[0]) * rad;
  return Math.sqrt(x * x + y * y) * 6371000;
};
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
export function dibujarViaje(capa: L.LayerGroup, s: SentidoTrazo, desde: number, hasta: number, alParada?: (orden: number) => void): Viaje {
  const marcadores = new Map<number, L.Marker>();
  const limites: [number, number][] = [];
  const conPunto = s.paradas.filter((p): p is ParadaTrazo & { lat: number; lon: number } => p.lat != null && p.lon != null);
  if (s.estado === 'con trazo' && s.trazo && s.trazo.length > 1) {
    const idx = indicesEnTrazo(s.trazo, conPunto);
    const i = idx.get(desde) ?? 0;
    const j = Math.max(i, idx.get(hasta) ?? s.trazo.length - 1);
    const linea = (puntos: [number, number][], tenue: boolean) => {
      L.polyline(puntos, { color: '#ffffff', weight: tenue ? 7 : 10, opacity: tenue ? 0.6 : 1, dashArray: '10 9', lineCap: 'butt', interactive: false, className: `trazo-borde ${tenue ? 'viaje-tenue' : 'viaje-tramo'}` }).addTo(capa);
      L.polyline(puntos, { color: '#0d7a72', weight: tenue ? 4 : 6, opacity: tenue ? 0.38 : 1, dashArray: '10 9', lineCap: 'butt', interactive: false, className: `trazo-punteado ${tenue ? 'viaje-tenue' : 'viaje-tramo'}` }).addTo(capa);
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

  // Dibuja el trazo punteado y las paradas con punto de ese sentido. Devuelve los límites o null.
  function dibujar(route_id: string, key: NombreSentidoDatos): Dibujo | null {
    limpiar();
    trazoAbierto = false;
    const d = sentido(route_id, key);
    actual = { route_id, key, datos: d };
    if (!d) return null;
    const limites: [number, number][] = [];
    if (d.estado === 'con trazo' && d.trazo && d.trazo.length > 1) {
      // Borde blanco y encima el trazo verde azulado, los dos PUNTEADOS (nunca línea continua).
      L.polyline(d.trazo, { color: '#ffffff', weight: 9, opacity: 1, dashArray: '10 9', lineCap: 'butt', interactive: false, className: 'trazo-borde' }).addTo(capaTrazo);
      L.polyline(d.trazo, { color: '#0d7a72', weight: 5, opacity: 1, dashArray: '10 9', lineCap: 'butt', interactive: false, className: 'trazo-punteado' }).addTo(capaTrazo);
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
  function filaDetalle(clase: string, dato: string, contenido: (Node | string)[]): HTMLElement {
    const grupo = el('div', `fila ${clase}`);
    const dd = el('dd');
    dd.append(...contenido);
    grupo.append(el('dt', 'solo-lector', dato), dd);
    return grupo;
  }

  function pintarDetalle(cont: HTMLElement, entrada: EntradaRuta, key: NombreSentidoDatos): void {
    cont.replaceChildren();
    const lista = el('dl', 'detalle-filas');
    const d = sentido(entrada.route_id, key);
    const fila1 = el('div', 'fila-doble');
    fila1.append(filaDetalle('fila-tipo', 'Tipo', [el('span', 'chip-tipo', TIPOS[entrada.tipo])]));
    // D-84 renglón 15: junto al número de paradas, cuántas están en el mapa (las que tienen punto: las mismas que se dibujan).
    if (d) fila1.append(filaDetalle('fila-paradas', 'Paradas', [icono(ICONO_PARADAS_DETALLE), el('span', 'valor', String(d.paradas.length)), ' paradas', el('span', 'en-mapa84', `· ${d.paradas.filter((p) => p.lat != null && p.lon != null).length} en el mapa`)]));
    lista.append(fila1);

    const c = config[entrada.route_id];
    const dur = c?.[key]?.duracion_min;
    const durFila: (Node | string)[] = [];
    if (conValor(dur)) {
      const linea = el('span', 'linea-duracion');
      linea.append(icono(ICONO_BUS_CHICO));
      for (let i = 0; i < puntosDuracion(dur.valor); i++) linea.append(el('span', 'punto'));
      linea.append(icono(ICONO_BUS_CHICO));
      durFila.push(linea, el('span', 'valor', `${dur.valor} min`), etiquetaTipo(dur.tipo));
    } else {
      durFila.push(icono(ICONO_BUS_CHICO), el('span', 'valor', 'Duración: dato por capturar'), etiquetaTipo('POR CAPTURAR'));
    }
    lista.append(filaDetalle('fila-duracion', 'Duración del recorrido en este sentido', durFila));

    const h = c?.horario;
    const hFila: (Node | string)[] = [icono(ICONO_RELOJ)];
    if (conValor(h)) hFila.push(el('span', 'valor', `${h.valor.inicio} a ${h.valor.fin}`), etiquetaTipo(h.tipo));
    else hFila.push(el('span', 'valor', 'Horario: dato por capturar'), etiquetaTipo('POR CAPTURAR'));
    lista.append(filaDetalle('fila-horario', 'Horario de servicio', hFila));
    cont.append(lista);

    if (!d) {
      const aviso = el('div', 'en-verificacion');
      aviso.append(el('b', undefined, 'Recorrido en verificación'));
      aviso.append(el('p', undefined, 'Todavía no hay paradas ni trazo de esta ruta. No se dibuja nada hasta tener el dato: no se inventa.'));
      cont.append(aviso, pie(null));
      return;
    }

    // Trazo (ajuste 3): una mini pastilla con la palabra ESTIMADO siempre a la vista y un enlace discreto que
    // despliega el nivel, el origen y la explicación (reglas 2 y 8). El «N de M paradas con punto» va ahí, no en el mapa.
    const traz = el('div', 'trazo-info');
    const fila = el('div', 'trazo-fila');
    const conTrazo = d.estado === 'con trazo';
    const esq = d.trazo_origen === 'ESQUEMÁTICO';
    fila.append(el('span', `etiqueta trazo-pill${conTrazo && esq ? ' esq' : ''}`, !conTrazo ? 'Sin trazo' : esq ? 'Trazo ESQUEMÁTICO' : 'Trazo ESTIMADO'));
    const bt = el('button', 'enlace');
    bt.type = 'button';
    bt.id = 'boton-trazo';
    bt.textContent = '¿Cómo obtenemos el trazo?';
    bt.setAttribute('aria-expanded', String(trazoAbierto));
    bt.setAttribute('aria-controls', 'trazo-texto');
    fila.append(bt);
    const expl = el('div', 'trazo-explica');
    expl.id = 'trazo-texto';
    expl.hidden = !trazoAbierto;
    const e1 = el('div', 'trazo-etiquetas');
    e1.append(el('span', 'etiqueta', 'ESTIMADO · Nivel C'));
    if (conTrazo) e1.append(el('span', `etiqueta ${esq ? 'esq' : 'osrm'}`, esq ? 'ESQUEMÁTICO' : 'calles OSM (OSRM)'));
    expl.append(e1);
    const con = d.paradas.filter((p) => p.lat != null).length;
    let txt: string;
    // D-80 O-07: con 0 paradas con punto no se dice «solo 0 …»; y no se repite «Sin trazo» (ya lo dice la pastilla de al lado).
    if (!conTrazo) txt = con === 0 ? `Ninguna de sus ${d.paradas.length} paradas tiene punto aún: no hay con qué trazar (sin punto no se inventa).` : `Sin trazo: ${d.motivo || 'falta el dato'}.`;
    else if (esq) txt = `Trazo punteado ESQUEMÁTICO: ${d.motivo}. No sigue las calles ni es el recorrido real.`;
    else txt = `Trazo punteado ESTIMADO sobre calles de OpenStreetMap, calculado al construir el dato (no durante el uso). El trazo pasa por ${con} de las ${d.paradas.length} paradas de este sentido, las que tienen punto; las SIN PUNTO no entran al trazo.`;
    expl.append(el('p', undefined, txt));
    bt.addEventListener('click', () => {
      trazoAbierto = !trazoAbierto;
      expl.hidden = !trazoAbierto;
      bt.setAttribute('aria-expanded', String(trazoAbierto));
    });
    traz.append(fila, expl);
    cont.append(traz);

    // Paradas en orden (ajuste 1.5 y 2.3): línea de tiempo vertical, círculos unidos por una línea y el nombre a la
    // derecha; sin código de parada y sin encabezado repetido. El estado se ve en el círculo (lleno / punteado / hueco
    // gris); inicio y fin con iconos grandes; nombres y círculos intermedios 25 % más chicos.
    const n = d.paradas.length;
    const ol = el('ol', 'linea-paradas');
    for (const p of d.paradas) {
      const li = el('li', p.orden === 1 ? 'primera' : p.orden === n ? 'ultima' : '');
      const b = el('button', 'parada-fila');
      b.type = 'button';
      b.dataset.orden = String(p.orden);
      b.dataset.codigo = p.numero; // solo para pruebas: nunca visible
      b.dataset.estado = p.estado;
      b.setAttribute('aria-label', `Parada ${p.orden}: ${p.nombre}, ${ESTADO_TXT[p.estado] ?? p.estado}`);
      const nodo = el('span', `pf-nodo ${ESTADO_CLASE[p.estado] ?? 'sinpunto'}`);
      nodo.setAttribute('aria-hidden', 'true');
      b.append(nodo, el('span', 'pf-nombre', p.nombre));
      b.addEventListener('click', () => alParada?.(p.orden));
      li.append(b);
      ol.append(li);
    }
    const ley = el('p', 'lp-leyenda');
    for (const [clase, txt2] of [['ubicado', 'En el mapa'], ['aprox', 'Aproximado'], ['sinpunto', 'Sin punto']]) {
      const it = el('span', 'lp-ley-item');
      it.append(el('span', `pf-nodo ${clase}`), txt2);
      ley.append(it);
    }
    // D-84 renglón 13: la lista (con su leyenda) va plegada bajo «Paradas (N)» con flecha; un toque la abre y otro la cierra.
    const caja = el('div', 'lista84');
    caja.id = 'lista-paradas';
    caja.hidden = !listaAbierta;
    caja.append(ol, ley);
    const bl = el('button', 'lista84-boton');
    bl.type = 'button';
    bl.setAttribute('aria-controls', 'lista-paradas');
    bl.setAttribute('aria-expanded', String(listaAbierta));
    bl.append(el('span', undefined, `Paradas (${n})`));
    bl.insertAdjacentHTML('beforeend', '<svg class="lista84-flecha" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>');
    bl.addEventListener('click', () => {
      listaAbierta = !listaAbierta;
      caja.hidden = !listaAbierta;
      bl.setAttribute('aria-expanded', String(listaAbierta));
    });
    cont.append(bl, caja);
    cont.append(pie(d));
  }

  // D-84 renglón 14: el aviso de datos ya no va suelto al fondo: pasa a «¿Qué lo mueve?» (ficha-est.ts). Aquí se queda la etiqueta
  // ESTIMADO a la vista; su detalle aparece al pasar el cursor (computadora) o al tocarla (teléfono). La leyenda general «datos en
  // proceso de validación» del pie de la app sigue igual (D-52).
  function pie(d: SentidoTrazo | null): HTMLElement {
    const p = el('div', 'detalle-pie');
    const b = el('button', 'etiqueta est84', 'ESTIMADO');
    b.type = 'button';
    b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-controls', 'est84-detalle');
    const det = el('span', 'est84-detalle');
    det.id = 'est84-detalle';
    det.setAttribute('role', 'note');
    det.hidden = true;
    det.append(el('b', undefined, 'Datos en proceso de validación'));
    if (d) det.append(el('span', undefined, AVISO_PARADAS));
    let fijo = false;
    let encima = false;
    const ver = () => {
      det.hidden = !(fijo || encima);
      b.setAttribute('aria-expanded', String(!det.hidden));
    };
    // Tocar fija o quita el detalle; si ya se ve por el cursor, el clic lo deja fijo.
    b.addEventListener('click', () => {
      fijo = encima && !fijo ? true : !fijo;
      ver();
    });
    b.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') {
        encima = true;
        ver();
      }
    });
    b.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse') {
        encima = false;
        ver();
      }
    });
    b.addEventListener('focus', () => {
      if (!b.matches(':focus-visible')) return; // con teclado (Tab) se ve como con el cursor; un toque no cuenta como «encima»
      encima = true;
      ver();
    });
    b.addEventListener('blur', () => {
      encima = false;
      ver();
    });
    p.append(b, det);
    return p;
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
