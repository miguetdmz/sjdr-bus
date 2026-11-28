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

  const sentido = (route_id: string, key: NombreSentidoDatos) => sentidoDe(trazos(), route_id, key);

  function iconoParada(p: ParadaTrazo, n: number): L.DivIcon {
    const extremo = p.orden === 1 ? ' inicio' : p.orden === n ? ' fin' : '';
    return L.divIcon({ className: `parada-num${extremo}`, html: `<span>${p.orden}</span>`, iconSize: [44, 44], iconAnchor: [22, 22] });
  }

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
    for (const p of d.paradas) {
      if (p.lat == null || p.lon == null) continue;
      const m = L.marker([p.lat, p.lon], {
        icon: iconoParada(p, n),
        keyboard: true,
        zIndexOffset: 400,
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
    if (d) fila1.append(filaDetalle('fila-paradas', 'Paradas', [icono(ICONO_PARADAS_DETALLE), el('span', 'valor', String(d.paradas.length)), ' paradas']));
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
    cont.append(ol);
    const ley = el('p', 'lp-leyenda');
    for (const [clase, txt2] of [['ubicado', 'En el mapa'], ['aprox', 'Aproximado'], ['sinpunto', 'Sin punto']]) {
      const it = el('span', 'lp-ley-item');
      it.append(el('span', `pf-nodo ${clase}`), txt2);
      ley.append(it);
    }
    cont.append(ley);
    cont.append(pie(d));
  }

  function pie(d: SentidoTrazo | null): HTMLElement {
    const p = el('div', 'detalle-pie');
    p.append(el('span', 'etiqueta', 'ESTIMADO'));
    p.append(el('p', 'detalle-aviso', 'Datos en proceso de validación'));
    if (d) p.append(el('p', 'detalle-aviso', 'Paradas oficiales por sentido; el punto en el mapa es ESTIMADO (OpenStreetMap). Las de círculo hueco gris (sin punto) no se dibujan.'));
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
    actual: () => actual,
    paradasVisibles: () => paradasVisibles,
  };
}

export type RutasMapa = ReturnType<typeof montarRutas>;
