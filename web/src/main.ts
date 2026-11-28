// SJDR Bus (D-28).
// M-01: mapa real de OpenStreetMap con Leaflet (HANDOFF §11.1). La atribución de
//       OpenStreetMap queda visible en todo momento (en el pie, D-53).
// M-04: detalle de la ruta elegida, del sentido elegido. Sin trazo en el mapa.
// M-05: paradas de OpenStreetMap, no ligadas a ninguna ruta.
// M-07: instalable (manifiesto e íconos en web/public) y service worker que
//       guarda la app y sus datos, no las teselas del mapa.
// D-48 a D-52: mapa completo, menú lateral izquierdo, tarjetas de rutas (D-50),
//       zonas probables de inicio y fin (ESTIMADO), detalle visual sin fuentes.
// D-53 (maqueta aprobada por Miguel, 20 nov 2026, docs/maquetas/d53/):
//   (a) sin desplegable: la ruta se elige en las tarjetas; el sentido vive en el
//       detalle, dentro del menú; pestañas arriba; menú cerrado = mapa completo;
//   (b) botón redondo de paradas; cada parada es un círculo levantado con el
//       camión y una guía de puntitos; ocultas hasta presionarlo;
//   (c) tarjetas más chicas, sin «Ruta 001», 20 colores;
//   (d) un solo pie legal, chico, verde y sin fondo; avisos discretos;
//   (e) «¿A dónde quieres ir?»: catálogo guardado, rutas que empiezan o terminan
//       a ≤ 1 km y parada de OSM más cercana con el GPS del teléfono. Nunca se
//       consulta Nominatim ni OSRM (regla 7) y la ubicación no sale del teléfono.
import 'leaflet/dist/leaflet.css';
import './estilos.css';
import L from 'leaflet';
import { cargarDatos, type Ruta } from './datos';
import type { NombreSentido } from './detalle';
import { cargarEstimador, type Config } from './config';
import { cargarTrazos, type DatosTrazos, type NombreSentidoDatos } from './trazos';
import { montarRutas } from './rutas-mapa';
import { montarFicha } from './ficha-est';
import { montarAutobus } from './autobus';
import { insumos, posicionesBuses } from './estimador';
import {
  ICONO_ACTUALIZAR,
  ICONO_BUS_CHICO,
  ICONO_CALCULA,
  ICONO_CERRAR,
  ICONO_FLECHA,
  ICONO_LUPA,
  ICONO_MENU,
  ICONO_RUTAS,
  ICONO_UBICAR,
  ICONO_MI_UBICACION,
  ICONO_LUGAR,
  ICONO_QUITAR,
  ICONO_SALIDA,
  ICONO_UBICAR_GRANDE,
  PARADA_CIRCULO,
  camioncito,
  iconoBus,
} from './iconos';
import {
  AVISO_COLORES,
  CLAVE_BIENVENIDA,
  CLAVE_RECIENTES,
  agregarReciente,
  colorTarjeta,
  elegirLetra,
  gruposNombre,
  insignia,
  leerRecientes,
  pesoLetra,
  type ColorTarjeta,
} from './tarjetas';
import { zonasRuta } from './zonas';
import { cargarParadas, fichaParada, type Parada } from './paradas';
import {
  LEYENDA_CERCA,
  PROXIMAMENTE,
  SIN_RESULTADOS,
  buscar,
  catalogo,
  catalogoAmplio,
  cargarLugares,
  distancia,
  leyendaLugares,
  masCercana,
  puntoCentro,
  rutasCerca,
  textoDistancia,
  textoFila,
  textoRepetido,
  textoVerMas,
  VISIBLES_LISTA,
  type LugarCatalogo,
  type Punto,
} from './destino';

// D-53: la vista inicial es la de la maqueta aprobada (la ciudad completa). Plaza
// Independencia (HANDOFF §11.3, coordenada verificada: 20.38883, -99.99639)
// queda a la vista, al oeste del centro de la pantalla.
const VISTA_CIUDAD: L.LatLngTuple = [20.389, -99.975];
// D-59, 2: computadora = ancho de 768 px o más Y alto de más de 500 px (igual que
// estilos.css): el teléfono acostado se queda con la vista de teléfono.
const escritorio = () => window.matchMedia('(min-width: 768px) and (min-height: 501px)').matches;

// D-59, 1: Safari de iPhone ignora user-scalable=no; se frena el pellizco de la
// página. El mapa no lo pierde: Leaflet usa eventos de toque, no estos.
for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });

const mapa = L.map('mapa', { zoomControl: false, attributionControl: false }).setView(VISTA_CIUDAD, escritorio() ? 14 : 13);
// D-58, 1: zoom «+ / −» en píldora, abajo a la derecha (teléfono y computadora).
// D-61 y D-62: parado y en computadora sube arriba a la derecha (ver «Círculo mi ubicación»).
const controlZoom = L.control.zoom({ position: 'bottomright', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(mapa);

// Teselas estándar de OpenStreetMap: solo las del área visible, con la caché
// normal del navegador (HANDOFF §11.6). La atribución va en el pie (#pie),
// siempre visible: «© colaboradores de OpenStreetMap» con su enlace
// https://www.openstreetmap.org/copyright (regla 6).
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(mapa);

// D-77 v0.9: con el mapa lejos (zoom menor a 15) las paradas de la ruta son puntos sin número.
const claseZoom = () => document.querySelector<HTMLElement>('#mapa')!.classList.toggle('zoom-lejos', mapa.getZoom() < 15);
mapa.on('zoomend', claseZoom);
claseZoom();

const app = document.querySelector<HTMLElement>('.app')!;
const barra = document.querySelector<HTMLElement>('#barra')!;
const hoja = document.querySelector<HTMLElement>('#hoja')!;
const chip = document.querySelector<HTMLElement>('#chip-ruta')!;
// D-58: el zoom va arriba del chip; si el nombre de la ruta ocupa más renglones el
// chip crece y el zoom sube con él (estilos.css usa --chip-alto, mínimo 60 px).
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--chip-alto', `${Math.max(chip.hidden ? 0 : chip.offsetHeight, 60)}px`);
}).observe(chip);

// La ficha de una parada o zona nunca queda debajo de la barra, del menú abierto
// o del aviso de la ruta: el mapa se mueve lo necesario. Se mide contra la caja
// del mapa (en computadora empieza debajo de la barra y se recorre con el menú).
function margenesFicha(): { arriba: L.Point; abajo: L.Point } {
  const m = document.querySelector<HTMLElement>('#mapa')!.getBoundingClientRect();
  const b = barra.getBoundingClientRect();
  const arriba = b.bottom > m.top ? b.bottom - m.top : 0;
  const izquierda = panelAbierto() ? Math.max(0, hoja.getBoundingClientRect().right - m.left) : 0;
  // Con la ficha de una parada abierta, lo de abajo es la ficha (D-77 v0.9); si no, el aviso de la ruta.
  const abajo = !fichaEl.hidden ? m.bottom - fichaEl.getBoundingClientRect().top : chip.hidden ? 40 : m.bottom - chip.getBoundingClientRect().top;
  return { arriba: L.point(izquierda + 16, arriba + 16), abajo: L.point(16, abajo + 16) };
}

function fichaConMargenes(ancho: number): L.Popup {
  const ficha = L.popup({ maxWidth: ancho });
  Object.defineProperty(ficha.options, 'autoPanPaddingTopLeft', { get: () => margenesFicha().arriba });
  Object.defineProperty(ficha.options, 'autoPanPaddingBottomRight', { get: () => margenesFicha().abajo });
  return ficha;
}

function cajaFicha(titulo: string, lineas: string[], marcada: (i: number, linea: string) => boolean, clase = ''): HTMLElement {
  const caja = document.createElement('div');
  caja.className = `ficha-parada ${clase}`.trim();
  const b = document.createElement('b');
  b.textContent = titulo;
  caja.append(b);
  lineas.forEach((linea, i) => {
    const renglon = document.createElement('span');
    renglon.textContent = linea;
    if (marcada(i, linea)) renglon.className = 'marca-verificar';
    caja.append(renglon);
  });
  return caja;
}

// --- Estado de la app ---------------------------------------------------------

interface Estado {
  ruta: Ruta | null;
  sentido: NombreSentido;
  destino: LugarCatalogo | null;
  yo: Punto | null;
  // D-56 fase 2: el lugar de salida escrito (null = se usa tu ubicación).
  salida: LugarCatalogo | null;
}

const estado: Estado = { ruta: null, sentido: 'ida', destino: null, yo: null, salida: null };
let rutas: Ruta[] = [];
let rutasPorId = new Map<string, Ruta>();
let lugares: LugarCatalogo[] = [];
const colores = new Map<string, ColorTarjeta>();

// D-77 v0.9: trazos por ruta y sentido (ya construidos, sin OSRM en vivo) y configuración del estimador.
let trazos: DatosTrazos | null = null;
const config: Config = {};
const claveSentido = (): NombreSentidoDatos => (estado.sentido === 'ida' ? 'IDA' : 'REGRESO');
const rutasUI = montarRutas({ mapa, config, trazos: () => trazos, alParada: (orden) => abrirParada(orden) });
// D-77 v0.9 parte 2: la ficha de la parada con el «próximo camión» (reloj real; nada en vivo, todo ESTIMADO).
const fichaEl = document.querySelector<HTMLElement>('#ficha-est')!;
const entradaFicha = (r: Ruta) => ({ route_id: r.route_id, insignia: insignia(r), nombre: r.nombre });
// D-77 v0.9 parte 3: el autobús ESTIMADO sobre el trazo (nunca EN VIVO: sale de la configuración, no de un GPS).
const bus = montarAutobus({
  mapa,
  config,
  ahora: () => new Date(),
  alToque: (info) => {
    const ruta = estado.ruta;
    const d = ruta && rutasUI.sentido(info.route_id, info.sentido);
    if (!ruta || !d) return;
    quitarPanelEnTelefono();
    chip.hidden = true;
    estUI.abrirBus(entradaFicha(ruta), claveSentido(), d, info);
  },
});
const estUI = montarFicha({
  cont: fichaEl,
  config,
  ahora: () => new Date(),
  colorRuta: (id) => colores.get(id),
  alCerrar: () => {
    rutasUI.resaltar(null);
    chip.hidden = !estado.ruta || panelAbierto();
  },
});
// ¿La ruta elegida tiene trazo en este sentido? Entonces se dibuja su trazo y sus paradas, no las zonas de D-50.
const rutaConTrazo = (): boolean => !!estado.ruta && rutasUI.sentido(estado.ruta.route_id, claveSentido())?.estado === 'con trazo';

// --- (b) Paradas de OpenStreetMap: ocultas hasta presionar el botón ----------

const capaParadas = L.layerGroup();
// Círculo levantado con el camión; la punta de la guía marca el lugar exacto.
const iconoParada = L.divIcon({ className: 'parada-toque', html: PARADA_CIRCULO, iconSize: [26, 44], iconAnchor: [13, 41.5], popupAnchor: [0, -32] });
let paradas: Parada[] = [];
const paradasListas = cargarParadas().then((d) => {
  paradas = d.paradas;
  dibujarParadas(paradas);
  return paradas;
});
paradasListas.catch((error: unknown) => console.error(error));

// La capa de paradas no depende de la ruta elegida: no se sabe qué ruta pasa por
// cada parada (R-07) y nunca se unen entre sí.
function dibujarParadas(lista: Parada[]): void {
  for (const p of lista) {
    const nombre = p.nombre ?? 'Parada sin nombre';
    const f = fichaParada(p);
    const ficha = fichaConMargenes(260);
    ficha.setContent(() => cajaFicha(f.nombre, f.lineas, (_, l) => l === f.lineas[2]));
    L.marker([p.lat, p.lon], { icon: iconoParada, title: nombre, alt: `Parada: ${nombre}`, keyboard: true })
      .bindPopup(ficha)
      .addTo(capaParadas);
  }
}

// Botón redondo de paradas (D-53, 1), con estado (aria-pressed).
const botonParadas = document.querySelector<HTMLButtonElement>('#boton-paradas')!;
const avisoParadas = document.querySelector<HTMLElement>('#aviso-paradas')!;
function pintarBotonParadas(): void {
  // D-77 v0.9: con una ruta con trazo elegida, el botón alterna SUS paradas numeradas (como la maqueta);
  // sin ruta (primera pantalla de D-53) sigue igual que en v0.8: las paradas de OpenStreetMap.
  const deRuta = rutaConTrazo();
  const activo = deRuta ? rutasUI.paradasVisibles() : mapa.hasLayer(capaParadas);
  botonParadas.setAttribute('aria-pressed', String(activo));
  // La ventana del camión toma el color del fondo del botón.
  botonParadas.innerHTML = iconoBus(activo ? (escritorio() ? '#f0a032' : '#0d7a72') : '#fff');
  avisoParadas.hidden = deRuta || !activo;
  avisoParadas.textContent = !deRuta && activo ? `${paradas.length} paradas de OpenStreetMap · por verificar en campo` : '';
}
botonParadas.addEventListener('click', () => {
  if (rutaConTrazo()) rutasUI.alternarParadas();
  else if (mapa.hasLayer(capaParadas)) capaParadas.remove();
  else capaParadas.addTo(mapa);
  pintarBotonParadas();
});
pintarBotonParadas();
paradasListas.then(pintarBotonParadas, () => undefined);

// --- Zonas probables de inicio, fin y destino (D-50, D-46) -------------------
// Su propio panel: el panel normal de líneas sigue vacío (regla 8: sin trazo).
mapa.createPane('zonas');
mapa.getPane('zonas')!.style.zIndex = '390';
// Las etiquetas van encima de las paradas (600).
mapa.createPane('etiquetas-zona');
mapa.getPane('etiquetas-zona')!.style.zIndex = '650';
const capaZonas = L.layerGroup().addTo(mapa);
const capaDestino = L.layerGroup().addTo(mapa);
const capaUbicacion = L.layerGroup().addTo(mapa);

function dibujarZona(capa: L.LayerGroup, clase: string, etiqueta: string, centro: Punto, radio: number, ficha: L.Popup): L.LatLngBounds {
  const circulo = L.circle([centro.lat, centro.lon], { pane: 'zonas', radius: radio, className: `zona ${clase}`, weight: 2, dashArray: '6 6', fillOpacity: 0.14 });
  circulo.bindPopup(ficha).addTo(capa);
  const ancho = Math.round(etiqueta.length * 7.2 + 26);
  L.marker([centro.lat, centro.lon], {
    pane: 'etiquetas-zona',
    icon: L.divIcon({ className: `punto-zona ${clase}`, html: `<span></span>`, iconSize: [ancho, 26], iconAnchor: [ancho / 2, 13] }),
    title: etiqueta,
    alt: etiqueta,
    keyboard: true,
  })
    .bindPopup(ficha)
    .on('add', (e) => {
      const span = (e.target as L.Marker).getElement()?.querySelector('span');
      if (span) span.textContent = etiqueta;
    })
    .addTo(capa);
  return circulo.getBounds();
}

// Un solo encuadre pendiente a la vez: si llegan dos seguidos (tu ubicación y
// luego el destino), gana el último. Leaflet ignora un acercamiento nuevo
// mientras anima el anterior, así que se espera a que termine (zoomend).
let encuadrePendiente: number | undefined;
function encuadrar(limites: L.LatLngBounds[]): void {
  if (!limites.length) return;
  const todo = limites.reduce((a, b) => a.extend(b), L.latLngBounds(limites[0].getSouthWest(), limites[0].getNorthEast()));
  const aplicar = () => {
    if ((mapa as unknown as { _animatingZoom?: boolean })._animatingZoom) {
      mapa.once('zoomend', aplicar);
      return;
    }
    mapa.invalidateSize();
    const m = margenesFicha();
    // D-60 (Miguel, 21 nov 2026, 2:05 am): con el teléfono acostado (500 px de alto o
    // menos) las márgenes normales se comían todo el alto y el mapa se alejaba hasta la
    // región. Acostado se reserva solo lo que tapa: la barra arriba, el pie abajo, el
    // chip vertical a la izquierda (su ancho máximo) y el zoom a la derecha.
    if (window.matchMedia('(max-height: 500px)').matches) {
      const izquierda = (parseFloat(getComputedStyle(chip).maxWidth) || 190) + 24;
      mapa.fitBounds(todo, { paddingTopLeft: L.point(izquierda, m.arriba.y + 4), paddingBottomRight: L.point(70, 34), maxZoom: 16 });
      return;
    }
    mapa.fitBounds(todo, { paddingTopLeft: L.point(44, m.arriba.y + 30), paddingBottomRight: L.point(44, Math.max(m.abajo.y, 100) + 20), maxZoom: 16 });
  };
  // Después de que el mapa se recorre (menú en computadora), con margen para la
  // barra de arriba y el aviso de abajo.
  window.clearTimeout(encuadrePendiente);
  encuadrePendiente = window.setTimeout(aplicar, 330);
}

function dibujarZonas(): void {
  capaZonas.clearLayers();
  if (!estado.ruta) return;
  const limites: L.LatLngBounds[] = [];
  for (const z of zonasRuta(estado.ruta, estado.sentido).zonas) {
    const clase = z.papel === 'Inicio' ? 'zona-inicio' : 'zona-fin';
    const ficha = fichaConMargenes(280);
    ficha.setContent(() => cajaFicha(z.titulo, z.lineas, (i) => i === 0, 'ficha-zona'));
    limites.push(dibujarZona(capaZonas, clase, `${z.papel}: ${z.lugar}`, z, z.radio_m, ficha));
  }
  encuadrar(limites);
}

// --- (c) Tarjetas de rutas (D-50, D-53) ---------------------------------------
const selectorVisual = document.querySelector<HTMLElement>('#selector-visual')!;
const contTarjetas = document.querySelector<HTMLElement>('#tarjetas')!;
const seccionRecientes = document.querySelector<HTMLElement>('#recientes')!;
const listaRecientes = document.querySelector<HTMLElement>('#lista-recientes')!;
document.querySelector<HTMLElement>('#aviso-colores')!.textContent = AVISO_COLORES;

function ponerColor(el: HTMLElement, c: ColorTarjeta): void {
  el.style.setProperty('--c', c.fondo);
  el.style.setProperty('--ct', c.texto);
  el.style.setProperty('--ci', c.insignia);
}

// «Ruta 001» es el nombre oficial y se queda solo en los datos (Miguel, 20 nov
// 2026, D-53): ni en pantalla ni en lo que lee el lector de pantalla.
function nombreAccesible(ruta: Ruta): string {
  return `${insignia(ruta)}: ${ruta.nombre}${ruta.tipo === 'intermunicipal' ? ' · Intermunicipal' : ''}`;
}

// D-55: el nombre de la tarjeta partida toma la letra más grande que cabe completa
// en su mitad, sin partir palabras (2 px libres arriba y abajo, como la maqueta).
function ajustarLetra(n: HTMLElement): void {
  const s = n.firstElementChild as HTMLElement | null;
  if (!s || n.clientWidth === 0) return;
  const f = elegirLetra((px) => {
    s.style.fontSize = `${px}px`;
    s.style.fontWeight = String(pesoLetra(px));
    return s.scrollWidth <= n.clientWidth && s.getBoundingClientRect().height <= n.clientHeight - 4;
  });
  s.style.fontSize = `${f}px`;
  s.style.fontWeight = String(pesoLetra(f));
  n.dataset.letra = String(f);
}

// Se ajusta cuando la tarjeta toma su tamaño: al dibujarse, al mostrarse (el menú
// «Rutas» o las recientes estaban ocultos) y al cambiar de teléfono a computadora.
const vigiaLetra = new ResizeObserver((cambios) => {
  for (const c of cambios) if (c.contentRect.width > 0) ajustarLetra(c.target as HTMLElement);
});

function tarjeta(ruta: Ruta, distancia?: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tarjeta-ruta';
  b.dataset.ruta = ruta.route_id;
  const color = colores.get(ruta.route_id)!;
  ponerColor(b, color);
  b.setAttribute('aria-label', distancia ? `${nombreAccesible(ruta)} · ${distancia}` : nombreAccesible(ruta));
  const nombre = document.createElement('span');
  nombre.className = 'tarjeta-nombre';
  if (distancia) {
    // «Rutas que empiezan o terminan cerca»: no estaba en la maqueta de D-55, se
    // queda como en D-53 (lección 14).
    b.innerHTML = camioncito(insignia(ruta));
    nombre.textContent = ruta.nombre;
  } else {
    // D-55: tarjeta partida. Izquierda: el camión de frente (el del botón de
    // paradas, con las ventanas del color de la tarjeta) y la insignia abajo.
    // Derecha: inicio – fin, sin negritas, con el «–» pegado a su vecina.
    b.classList.add('partida');
    const lado = document.createElement('span');
    lado.className = 'lado';
    lado.innerHTML = iconoBus(color.fondo);
    const ins = document.createElement('span');
    ins.className = 'insignia';
    ins.textContent = insignia(ruta);
    lado.append(ins);
    b.append(lado);
    const linea = document.createElement('span');
    gruposNombre(ruta.nombre).forEach((g, k) => {
      if (k > 0) linea.append(' ');
      if (g.pegado) {
        const p = document.createElement('b');
        p.textContent = g.texto;
        linea.append(p);
      } else linea.append(g.texto);
    });
    nombre.append(linea);
    vigiaLetra.observe(nombre);
  }
  b.append(nombre);
  if (distancia) {
    const d = document.createElement('span');
    d.className = 'dist';
    d.textContent = distancia;
    b.append(d);
  }
  b.addEventListener('click', () => elegirRuta(ruta.route_id));
  return b;
}

// «Tus rutas recientes»: solo en este navegador (localStorage), sin cookies.
function recientesGuardadas(): string[] {
  try {
    return leerRecientes(localStorage.getItem(CLAVE_RECIENTES), new Set(rutasPorId.keys()));
  } catch {
    return [];
  }
}

function guardarRecientes(lista: string[]): void {
  try {
    if (lista.length) localStorage.setItem(CLAVE_RECIENTES, JSON.stringify(lista));
    else localStorage.removeItem(CLAVE_RECIENTES);
  } catch {
    // Navegación privada sin almacenamiento: la app sigue igual, sin recientes.
  }
}

function pintarRecientes(): void {
  const lista = recientesGuardadas();
  seccionRecientes.hidden = lista.length === 0;
  listaRecientes.querySelectorAll('.tarjeta-nombre').forEach((n) => vigiaLetra.unobserve(n));
  listaRecientes.replaceChildren(...lista.map((id) => tarjeta(rutasPorId.get(id)!)));
}

document.querySelector<HTMLButtonElement>('#borrar-recientes')!.addEventListener('click', () => {
  guardarRecientes([]);
  pintarRecientes();
});

// --- (a) Ruta elegida y su detalle, con el sentido dentro del menú -----------
const rutaElegida = document.querySelector<HTMLElement>('#ruta-elegida')!;
const encabezado = document.querySelector<HTMLElement>('#encabezado-ruta')!;
const datosDetalle = document.querySelector<HTMLElement>('#detalle-datos')!;
const segmento = document.querySelector<HTMLElement>('#segmento')!;
const subIda = document.querySelector<HTMLElement>('#sub-ida')!;
const subVuelta = document.querySelector<HTMLElement>('#sub-vuelta')!;

function elegirRuta(id: string | null): void {
  const anterior = estado.ruta;
  estado.ruta = id ? rutasPorId.get(id) ?? null : null;
  if (estado.ruta && estado.ruta !== anterior) {
    // Una ruta nueva empieza en su ida (D-18).
    estado.sentido = 'ida';
    segmento.querySelector<HTMLInputElement>('input[value="ida"]')!.checked = true;
    guardarRecientes(agregarReciente(recientesGuardadas(), estado.ruta.route_id));
    // Elegir una ruta quita el destino del mapa: un solo tema a la vez.
    quitarDestino();
  }
  mostrarRuta();
  // D-49: al elegir una ruta nueva, el menú se abre solo en su detalle.
  if (estado.ruta && estado.ruta !== anterior) {
    ponerModo('rutas');
    ponerPanel(true, false);
    hoja.querySelector<HTMLElement>('.hoja-cuerpo')!.scrollTop = 0;
  }
}

segmento.addEventListener('change', () => {
  const marcado = segmento.querySelector<HTMLInputElement>('input[name="sentido"]:checked');
  estado.sentido = marcado?.value === 'vuelta' ? 'vuelta' : 'ida';
  mostrarRuta();
});

document.querySelector<HTMLButtonElement>('#cambiar-ruta')!.addEventListener('click', () => elegirRuta(null));

function texto(t: string, clase: string): HTMLElement {
  const e = document.createElement('span');
  e.className = clase;
  e.textContent = t;
  return e;
}

function ponerEncabezado(ruta: Ruta): void {
  // D-52: la tarjeta de la ruta, con el mismo camioncito y color que en la lista (lección 3).
  const color = colores.get(ruta.route_id);
  if (color) ponerColor(encabezado, color);
  const nombre = texto(ruta.nombre, 'enc-nombre');
  encabezado.innerHTML = camioncito(insignia(ruta));
  encabezado.append(nombre);
  encabezado.setAttribute('aria-label', nombreAccesible(ruta));
}

function ponerChip(ruta: Ruta | null): void {
  chip.replaceChildren();
  if (!ruta) return;
  const placa = document.createElement('span');
  placa.className = 'placa';
  const color = colores.get(ruta.route_id);
  if (color) ponerColor(placa, color);
  placa.innerHTML = camioncito(insignia(ruta));
  const nombre = document.createElement('span');
  nombre.className = 'nombre-chip';
  nombre.textContent = ruta.nombre;
  const sub = document.createElement('small');
  // Con trazo (D-77 v0.9) el aviso dice ESTIMADO; sin trazo se dibujan las zonas de D-50 y sigue el texto de v0.8.
  sub.textContent = `${estado.sentido === 'ida' ? 'Ida' : 'Vuelta'} · ${rutaConTrazo() ? 'ESTIMADO' : 'zonas aproximadas (estimado)'}`;
  nombre.append(sub);
  const ver = document.createElement('button');
  ver.type = 'button';
  ver.className = 'ver';
  ver.id = 'ver-detalle';
  ver.textContent = 'Ver detalle';
  ver.setAttribute('aria-controls', 'hoja');
  ver.addEventListener('click', () => {
    ponerModo('rutas');
    ponerPanel(true);
  });
  chip.append(placa, nombre, ver);
}

// D-77 v0.9 parte 3: bajo el detalle, cuántos autobuses ESTIMADOS hay ahora en este sentido y «¿Qué lo mueve?».
let estadoBus: HTMLElement | null = null;
function textoEstadoBus(): string {
  const ruta = estado.ruta;
  if (!ruta) return '';
  const d = rutasUI.sentido(ruta.route_id, claveSentido());
  if (!d || d.estado !== 'con trazo') return '';
  const ahora = new Date();
  const n = posicionesBuses({ config, route_id: ruta.route_id, sentido: claveSentido(), ahora }).length;
  const ins = insumos(config, ruta.route_id, claveSentido());
  if (ins.falta && ins.falta.length) return `Sin autobús ESTIMADO: dato por capturar (${ins.falta.join(', ')}).`;
  if (n === 0) return 'Ningún autobús ESTIMADO en este momento (fuera del horario o entre salidas).';
  const hhmm = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
  return `${n === 1 ? '1 autobús ESTIMADO' : `${n} autobuses ESTIMADOS`} en este sentido a las ${hhmm}${ins.tipo === 'EJEMPLO' ? ' (con valores EJEMPLO)' : ''}.`;
}
function pintarEstadoBus(): void {
  if (!estadoBus) return;
  const texto = textoEstadoBus();
  estadoBus.hidden = !texto;
  const span = estadoBus.querySelector('span')!;
  if (span.textContent !== texto) span.textContent = texto;
}
function bloqueBus(): HTMLElement {
  const d = estado.ruta && rutasUI.sentido(estado.ruta.route_id, claveSentido());
  estadoBus = document.createElement('div');
  estadoBus.className = 'bus-estado';
  estadoBus.id = 'bus-estado';
  estadoBus.append(document.createElement('span'));
  if (d && d.estado === 'con trazo') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'enlace';
    b.id = 'detalle-mueve';
    b.textContent = '¿Qué lo mueve?';
    b.addEventListener('click', () => {
      quitarPanelEnTelefono();
      chip.hidden = true;
      estUI.abrirBus(entradaFicha(estado.ruta!), claveSentido(), d, null);
    });
    estadoBus.append(b);
  }
  estadoBus.hidden = true;
  return estadoBus;
}
window.setInterval(pintarEstadoBus, 1000);
// La ficha del camión toma lo suyo del mismo camión del mapa (lección 3).
window.setInterval(() => estUI.actualizarBus(bus.infos()), 500);

// Cambiar de ruta o de sentido reemplaza TODO el detalle: no quedan restos.
// D-77 v0.9: con trazo se dibujan el trazo punteado y las paradas de ESE sentido; sin trazo (hoy las dos
// intermunicipales, sin ningún punto) siguen las zonas aproximadas de D-50.
let osmEstabaActiva = false;
function mostrarRuta(): void {
  const ruta = estado.ruta;
  estUI.cerrarSinAviso();
  rutasUI.limpiar();
  bus.detener();
  ponerChip(ruta);
  chip.hidden = !ruta || panelAbierto();
  selectorVisual.hidden = !!ruta;
  rutaElegida.hidden = !ruta;
  // Las paradas de OpenStreetMap se apartan mientras se ve una ruta con paradas propias; al salir vuelven.
  if (rutaConTrazo() && mapa.hasLayer(capaParadas)) {
    osmEstabaActiva = true;
    capaParadas.remove();
  } else if (!rutaConTrazo() && osmEstabaActiva) {
    osmEstabaActiva = false;
    capaParadas.addTo(mapa);
  }
  if (rutaConTrazo()) {
    capaZonas.clearLayers();
    const dib = rutasUI.dibujar(ruta!.route_id, claveSentido());
    if (dib) {
      encuadrar([L.latLngBounds(dib.limites)]);
      bus.mostrar({ route_id: ruta!.route_id, sentido: claveSentido(), insignia: insignia(ruta!), trazo: dib.trazo, paradas: dib.paradas });
    }
  } else dibujarZonas();
  pintarBotonParadas();
  if (!ruta) {
    encabezado.replaceChildren();
    datosDetalle.replaceChildren();
    pintarRecientes();
    return;
  }
  ponerEncabezado(ruta);
  // D-18: la ida sale del origen y la vuelta del destino; mismos dos lugares.
  const { origen, destino } = ruta.extremos;
  subIda.textContent = `${origen.lugar} → ${destino.lugar}`;
  subVuelta.textContent = `${destino.lugar} → ${origen.lugar}`;

  // Tipo, paradas, duración y horario con su tipo de dato (POR CAPTURAR / EJEMPLO / DATO) y el trazo (D-77).
  if (!trazos) {
    datosDetalle.replaceChildren(); // los trazos todavía se leen; al llegar se vuelve a pintar
    return;
  }
  rutasUI.pintarDetalle(datosDetalle, { route_id: ruta.route_id, tipo: ruta.tipo, nombre: ruta.nombre, insignia: insignia(ruta) }, claveSentido());
  datosDetalle.append(bloqueBus());
  pintarEstadoBus();
  // Abajo y en chico: lo que falta de las zonas (D-52), solo cuando se dibujan zonas.
  if (!rutaConTrazo()) {
    const pie = datosDetalle.querySelector<HTMLElement>('.detalle-pie');
    for (const f of zonasRuta(ruta, estado.sentido).faltantes) {
      const p = document.createElement('p');
      p.className = 'detalle-aviso';
      p.textContent = f.replace(' · FALTANTE', ': sin punto todavía (FALTANTE).');
      pie?.append(p);
    }
  }
}

// --- D-77 v0.9 parte 2: tocar una parada (en el mapa o en la lista) abre su ficha con el «próximo camión» ---
function quitarPanelEnTelefono(): void {
  if (panelAbierto() && !escritorio()) ponerPanel(false, false);
}

// La parada elegida nunca queda bajo la barra, el menú o la ficha. Si un acercamiento animado sigue en
// curso se espera a que termine (como encuadrar e irAParada, lección de D-56 fase 2).
function asegurarVisible(punto: L.LatLng): void {
  if ((mapa as unknown as { _animatingZoom?: boolean })._animatingZoom) {
    mapa.once('zoomend', () => asegurarVisible(punto));
    return;
  }
  mapa.invalidateSize();
  const m = document.querySelector<HTMLElement>('#mapa')!.getBoundingClientRect();
  const p = mapa.latLngToContainerPoint(punto);
  const arriba = barra.getBoundingClientRect().bottom - m.top + 24;
  const abajo = (fichaEl.hidden ? m.bottom : fichaEl.getBoundingClientRect().top) - m.top - 28;
  const izquierda = panelAbierto() ? hoja.getBoundingClientRect().right - m.left + 20 : 24;
  const dx = p.x < izquierda ? p.x - izquierda : p.x > m.width - 70 ? p.x - (m.width - 70) : 0;
  const dy = p.y < arriba ? p.y - arriba : p.y > abajo ? p.y - abajo : 0;
  if (dx || dy) mapa.panBy([dx, dy]);
}

function abrirParada(orden: number): void {
  const ruta = estado.ruta;
  if (!ruta) return;
  const d = rutasUI.sentido(ruta.route_id, claveSentido());
  if (!d) return;
  quitarPanelEnTelefono();
  chip.hidden = true;
  // Un encuadre pendiente de la ruta (330 ms) alejaría el mapa y dejaría la parada fuera de la vista.
  window.clearTimeout(encuadrePendiente);
  estUI.abrirParada(entradaFicha(ruta), claveSentido(), d, orden);
  rutasUI.resaltar(orden);
  const punto = rutasUI.puntoParada(orden);
  window.requestAnimationFrame(() => {
    if (punto) asegurarVisible(punto);
  });
}

// --- Menú lateral izquierdo (D-48): el mismo en teléfono y en computadora ----
// Cerrado al cargar: el mapa ocupa toda la pantalla (D-53, 5). Lo abren ☰,
// «¿A dónde quieres ir?» y «Ver detalle»; lo cierran su botón, Esc o el velo.
const botonMenu = document.querySelector<HTMLButtonElement>('#boton-menu')!;
const cerrarMenu = document.querySelector<HTMLButtonElement>('#cerrar-menu')!;
const velo = document.querySelector<HTMLElement>('#velo')!;
botonMenu.innerHTML = ICONO_MENU;
cerrarMenu.innerHTML = ICONO_CERRAR;

function panelAbierto(): boolean {
  return !hoja.classList.contains('cerrada');
}

function ponerPanel(abierto: boolean, enfocar = true): void {
  hoja.classList.toggle('cerrada', !abierto);
  app.classList.toggle('menu-abierto', abierto);
  // En computadora el mapa se recorre para quedar completo junto al menú.
  window.setTimeout(() => mapa.invalidateSize(), 320);
  hoja.toggleAttribute('inert', !abierto);
  velo.hidden = !abierto;
  chip.hidden = abierto || !estado.ruta || estUI.abierta();
  botonMenu.setAttribute('aria-expanded', String(abierto));
  if (abierto && enfocar) cerrarMenu.focus({ preventScroll: true });
}

hoja.toggleAttribute('inert', true);
botonMenu.addEventListener('click', () => ponerPanel(!panelAbierto()));
cerrarMenu.addEventListener('click', () => {
  ponerPanel(false);
  botonMenu.focus();
});
velo.addEventListener('click', () => ponerPanel(false));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && panelAbierto()) {
    ponerPanel(false);
    botonMenu.focus();
  } else if (e.key === 'Escape' && !bienvenida.hidden) {
    cerrarBienvenida(); // D-55: Esc también cierra la bienvenida
  }
});

// --- Pestañas «Rutas» / «Calcula tu ruta», arriba del menú (D-53, 8) ---------
const modoRutas = document.querySelector<HTMLElement>('#modo-rutas')!;
const modoCalcula = document.querySelector<HTMLElement>('#modo-calcula')!;
const pestanaRutas = document.querySelector<HTMLButtonElement>('#pestana-rutas')!;
const pestanaCalcula = document.querySelector<HTMLButtonElement>('#pestana-calcula')!;
pestanaRutas.insertAdjacentHTML('afterbegin', ICONO_RUTAS);
pestanaCalcula.insertAdjacentHTML('afterbegin', ICONO_CALCULA);

function ponerModo(modo: 'rutas' | 'calcula'): void {
  const calcula = modo === 'calcula';
  modoRutas.hidden = calcula;
  modoCalcula.hidden = !calcula;
  pestanaRutas.classList.toggle('activo', !calcula);
  pestanaCalcula.classList.toggle('activo', calcula);
  pestanaRutas.setAttribute('aria-pressed', String(!calcula));
  pestanaCalcula.setAttribute('aria-pressed', String(calcula));
}

pestanaRutas.addEventListener('click', () => ponerModo('rutas'));
pestanaCalcula.addEventListener('click', () => ponerModo('calcula'));

// --- D-55, 1: bienvenida «Así funciona» ---------------------------------------
// Como la hoja de instrucciones pegada en una estación nueva: se lee una vez y se
// quita. Sale solo si este navegador no la ha cerrado antes (localStorage, sin
// cookies). Mientras el menú está abierto no se ve (CSS), para no taparlo.
const bienvenida = document.querySelector<HTMLElement>('#bienvenida')!;

function bienvenidaVista(): boolean {
  try {
    return localStorage.getItem(CLAVE_BIENVENIDA) === '1';
  } catch {
    return false;
  }
}

function cerrarBienvenida(): void {
  bienvenida.hidden = true;
  try {
    localStorage.setItem(CLAVE_BIENVENIDA, '1');
  } catch {
    // Navegación privada sin almacenamiento: se cierra igual, solo no se recuerda.
  }
}

bienvenida.hidden = bienvenidaVista();
document.querySelector<HTMLButtonElement>('#bienvenida-cerrar')!.addEventListener('click', () => {
  cerrarBienvenida();
  botonMenu.focus({ preventScroll: true });
});
document.querySelector<HTMLButtonElement>('#bienvenida-rutas')!.addEventListener('click', () => {
  cerrarBienvenida();
  ponerModo('rutas');
  ponerPanel(true);
});
document.querySelector<HTMLButtonElement>('#bienvenida-destino')!.addEventListener('click', () => {
  cerrarBienvenida();
  botonDestino.click();
});
// --- (e) «¿A dónde quieres ir?» (D-53, 7) ------------------------------------
const botonDestino = document.querySelector<HTMLButtonElement>('#boton-destino')!;
const campoDestino = document.querySelector<HTMLInputElement>('#destino')!;
const bloqueLugares = document.querySelector<HTMLElement>('#bloque-lugares')!;
const listaLugares = document.querySelector<HTMLElement>('#lista-lugares')!;
const bloqueCerca = document.querySelector<HTMLElement>('#bloque-cerca')!;
const listaCerca = document.querySelector<HTMLElement>('#lista-cerca')!;
const botonUbicacion = document.querySelector<HTMLButtonElement>('#usar-ubicacion')!;
const paradaHallada = document.querySelector<HTMLElement>('#parada-hallada')!;
const verParada = document.querySelector<HTMLButtonElement>('#ver-parada')!;
const otraVez = document.querySelector<HTMLButtonElement>('#otra-vez')!;
const notaUbicacion = document.querySelector<HTMLElement>('#nota-ubicacion')!;
const leyendasDestino = document.querySelector<HTMLElement>('#leyendas-destino')!;
// D-56 fase 2: «Salgo de otro lugar», «¿Desde dónde sales?» y la parada del destino.
const miParada = document.querySelector<HTMLElement>('#mi-parada')!;
const salesDe = document.querySelector<HTMLElement>('#sales-de')!;
const salgoOtro = document.querySelector<HTMLButtonElement>('#salgo-otro')!;
const notaParada = document.querySelector<HTMLElement>('#nota-parada')!;
const elegirSalida = document.querySelector<HTMLElement>('#elegir-salida')!;
const campoSalida = document.querySelector<HTMLInputElement>('#salida')!;
const listaSalida = document.querySelector<HTMLElement>('#lista-salida')!;
const cancelarSalida = document.querySelector<HTMLButtonElement>('#cancelar-salida')!;
const salidaUbicacion = document.querySelector<HTMLButtonElement>('#salida-ubicacion')!;
const bloqueDestino = document.querySelector<HTMLElement>('#bloque-destino')!;
const bloqueParadaDestino = document.querySelector<HTMLElement>('#bloque-parada-destino')!;
const verParadaDestino = document.querySelector<HTMLButtonElement>('#ver-parada-destino')!;

botonDestino.innerHTML = `${ICONO_LUPA}<span>¿A dónde quieres ir?</span>`;
botonDestino.addEventListener('click', () => {
  ponerModo('calcula');
  ponerPanel(true, false);
  window.requestAnimationFrame(() => campoDestino.focus({ preventScroll: true }));
});

// D-56 fase 2: la leyenda de los lugares va entre «Tu ubicación no sale del
// teléfono.» y «Próximamente…» (como la maqueta); su fecha sale de lugares.json.
const leyendaOSM = document.createElement('p');
leyendaOSM.hidden = true;
{
  const cerca = document.createElement('p');
  cerca.textContent = LEYENDA_CERCA;
  const prox = document.createElement('p');
  prox.textContent = PROXIMAMENTE;
  leyendasDestino.prepend(cerca);
  leyendasDestino.append(leyendaOSM, prox);
}

// D-57: arriba y con poca letra; el botón de ícono no lleva texto (su nombre va
// en aria-label, para el lector de pantalla).
const TEXTO_UBICACION = `${ICONO_UBICAR}<span>Buscar mi parada más cercana</span>`;
botonUbicacion.innerHTML = TEXTO_UBICACION;
salidaUbicacion.innerHTML = TEXTO_UBICACION;
otraVez.innerHTML = ICONO_ACTUALIZAR;
salgoOtro.innerHTML = ICONO_SALIDA;
cancelarSalida.innerHTML = ICONO_QUITAR;
// La parada hallada: tocar su línea la muestra en el mapa con su ficha.
let marcadorCercana: L.Marker | null = null;
// D-56 fase 2: la parada más cercana al destino, igual.
let marcadorDestino: L.Marker | null = null;

// Ajuste «Orden» (D-56f2o): los repetidos se ordenan y se miden desde tu ubicación;
// sin ella, desde el «Centro» de inicio o fin de ruta.
function desdeLista(): { desde: Punto | null; deTi: boolean } {
  if (estado.yo) return { desde: estado.yo, deTi: true };
  return { desde: puntoCentro(lugares), deTi: false };
}
const buscarLugares = (texto: string): LugarCatalogo[] => buscar(lugares, texto, desdeLista().desde);

// D-56 fase 2: una fila de la lista dice su tipo y su fuente (criterio c3).
function filaLugar(l: LugarCatalogo, alElegir: () => void, elegido = false): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'resultado';
  b.setAttribute('aria-pressed', String(elegido));
  const tipo = document.createElement('span');
  tipo.className = l.osm ? 'tipo' : 'tipo extremo';
  tipo.innerHTML = l.osm ? ICONO_LUGAR : ICONO_BUS_CHICO;
  const t = document.createElement('span');
  t.textContent = l.lugar;
  const s = document.createElement('small');
  s.textContent = textoFila(l);
  // Ajuste «Orden»: un repetido dice a qué distancia está, en un solo pedazo.
  const { desde, deTi } = desdeLista();
  if (l.repetido && desde) {
    const lejos = document.createElement('span');
    lejos.className = 'lejos';
    lejos.textContent = textoRepetido(distancia(desde, l), deTi);
    s.append(' ', lejos);
  }
  t.append(s);
  b.append(tipo, t);
  b.addEventListener('click', alElegir);
  return b;
}

function sinResultados(): HTMLElement {
  const p = document.createElement('p');
  p.className = 'nota';
  p.textContent = SIN_RESULTADOS;
  return p;
}

// Ajuste «Resultados»: pinta los primeros `cuantos` lugares y, si quedan, el botón
// «Ver 5 más · quedan N»; cada toque agrega 5. Al escribir otra cosa vuelve a 5.
function pintarLista(cont: HTMLElement, encontrados: LugarCatalogo[], cuantos: number, fila: (l: LugarCatalogo) => HTMLElement, verMas: () => void): void {
  const filas: HTMLElement[] = encontrados.slice(0, cuantos).map(fila);
  const quedan = encontrados.length - cuantos;
  if (quedan > 0) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ver-mas';
    b.textContent = textoVerMas(quedan);
    b.addEventListener('click', verMas);
    filas.push(b);
  }
  cont.replaceChildren(...filas);
}

let visiblesDestino = VISIBLES_LISTA;
let visiblesSalida = VISIBLES_LISTA;

function pintarLugares(): void {
  bloqueLugares.hidden = !campoDestino.value.trim();
  // D-56 fase 2 (como la maqueta): ya elegido, «Resultados» muestra solo ese.
  if (estado.destino && campoDestino.value === estado.destino.lugar) {
    const d = estado.destino;
    listaLugares.replaceChildren(filaLugar(d, () => elegirDestino(d), true));
    return;
  }
  const encontrados = buscarLugares(campoDestino.value);
  if (!encontrados.length) {
    listaLugares.replaceChildren(sinResultados());
    return;
  }
  pintarLista(listaLugares, encontrados, visiblesDestino, (l) => filaLugar(l, () => elegirDestino(l), estado.destino?.lugar === l.lugar), () => {
    visiblesDestino += VISIBLES_LISTA;
    pintarLugares();
  });
}

campoDestino.addEventListener('input', () => {
  visiblesDestino = VISIBLES_LISTA;
  pintarLugares();
});
campoDestino.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const primero = buscarLugares(campoDestino.value)[0];
  if (primero) elegirDestino(primero);
});

function limitesUbicacion(): L.LatLngBounds[] {
  return capaUbicacion.getLayers().map((m) => L.latLngBounds([(m as L.Marker).getLatLng()]));
}

function limitesDestino(): L.LatLngBounds[] {
  return capaDestino.getLayers().map((m) => ('getBounds' in m ? (m as L.Circle).getBounds() : L.latLngBounds([(m as L.Marker).getLatLng()])));
}

// D-56 fase 2: el lugar elegido de OSM en el mapa: un punto y su etiqueta DEBAJO (para
// no tapar el ícono de la parada). Sin línea hacia la parada (regla 1).
function etiquetaLugar(capa: L.LayerGroup, p: Punto, texto: string, clase: 'salida' | 'destino'): void {
  // Un solo marcador: el punto (17 px, centrado en el lugar) y, 10 px debajo de su
  // centro, la etiqueta. No es una figura de Leaflet: en el mapa nada se dibuja que
  // pueda leerse como trazo (prueba de detalle, regla 8).
  L.marker([p.lat, p.lon], {
    icon: L.divIcon({ className: `pin-lugar ${clase}`, html: '<i class="punto-lugar"></i><span></span>', iconSize: [220, 46], iconAnchor: [110, 8.5] }),
    zIndexOffset: -100,
    title: texto,
    alt: texto,
    keyboard: false,
  })
    .on('add', (e) => {
      const span = (e.target as L.Marker).getElement()?.querySelector('span');
      if (span) span.textContent = texto;
    })
    .addTo(capa);
}

// Una parada con su ficha (nombre, fuente, fecha, POR VERIFICAR), como en D-57.
// La del destino lleva su propia clase (parada-destino) para distinguirla de la tuya.
const iconoParadaDestino = L.divIcon({ className: 'parada-toque parada-destino', html: PARADA_CIRCULO, iconSize: [26, 44], iconAnchor: [13, 41.5], popupAnchor: [0, -32] });
function marcaParada(capa: L.LayerGroup, p: Parada, alt: string, destino = false): L.Marker {
  const f = fichaParada(p);
  const ficha = fichaConMargenes(260);
  ficha.setContent(() => cajaFicha(f.nombre, f.lineas, (_, linea) => linea === f.lineas[2]));
  return L.marker([p.lat, p.lon], { icon: destino ? iconoParadaDestino : iconoParada, title: p.nombre ?? 'Parada sin nombre', alt, keyboard: true }).bindPopup(ficha).addTo(capa);
}

// La línea de una parada (botón de D-57): nombre y distancia, y el texto chico.
function pintarLinea(boton: HTMLButtonElement, p: Parada, metros: number, chico: string, ventana: string): void {
  const nombre = p.nombre ?? 'Parada sin nombre';
  const distancia = textoDistancia(metros);
  boton.innerHTML = `${iconoBus(ventana)}<span><b></b><small></small></span>${ICONO_FLECHA}`;
  boton.querySelector('b')!.textContent = `${nombre} · ${distancia}`;
  boton.querySelector('small')!.textContent = chico;
  boton.setAttribute('aria-label', `Ver en el mapa: ${nombre}, ${distancia}. ${chico}`);
}

function elegirDestino(l: LugarCatalogo): void {
  if (estado.ruta) elegirRuta(null);
  estado.destino = l;
  campoDestino.value = l.lugar;
  pintarLugares();
  capaDestino.clearLayers();
  marcadorDestino = null;
  bloqueParadaDestino.hidden = true;
  if (l.radio_m != null) {
    // Inicio o fin de ruta: zona aproximada, como en v0.2.
    const ficha = fichaConMargenes(280);
    ficha.setContent(() => cajaFicha(`Destino: ${l.lugar}`, ['Zona aproximada (estimado) · en proceso de validación'], (i) => i === 0, 'ficha-zona'));
    dibujarZona(capaDestino, 'zona-destino', `Destino: ${l.lugar}`, l, l.radio_m, ficha);
  } else {
    etiquetaLugar(capaDestino, l, `Destino: ${l.lugar}`, 'destino');
  }
  encuadrar([...limitesDestino(), ...limitesUbicacion()]);
  // (c) Rutas que empiezan o terminan a 1 km o menos, de la más cercana a la más lejana.
  listaCerca.replaceChildren(...rutasCerca(rutas, l).map(({ ruta, metros }) => tarjeta(ruta, textoDistancia(metros))));
  bloqueCerca.hidden = false;
  // D-56 fase 2: la parada más cercana al destino, en línea recta (estimado).
  paradasListas
    .then((lista) => {
      if (estado.destino !== l) return;
      const cercana = masCercana(lista, l);
      if (!cercana) return;
      marcadorDestino = marcaParada(capaDestino, cercana.punto, `Parada más cercana a tu destino: ${cercana.punto.nombre ?? 'Parada sin nombre'}`, true);
      pintarLinea(verParadaDestino, cercana.punto, cercana.metros, 'Parada más cercana a tu destino · en línea recta · por verificar', '#fbece7');
      bloqueParadaDestino.hidden = false;
      encuadrar([...limitesDestino(), ...limitesUbicacion()]);
    })
    .catch(() => undefined);
}

function quitarDestino(): void {
  if (!estado.destino) return;
  estado.destino = null;
  capaDestino.clearLayers();
  marcadorDestino = null;
  bloqueParadaDestino.hidden = true;
  bloqueCerca.hidden = true;
  listaCerca.replaceChildren();
  pintarLugares();
}

// (b) Parada de OSM más cercana con el GPS del teléfono. La ubicación se usa
// aquí y no se envía a ningún lado: no hay ninguna petición de red con ella.
function avisar(textoNota: string): void {
  notaUbicacion.textContent = textoNota;
  notaUbicacion.hidden = false;
}

// El punto «Tú» en el mapa: uno solo, lo ponen «Buscar mi parada más cercana» y el
// círculo «mi ubicación» (D-61).
let marcadorYo: L.Marker | null = null;
function ponerYo(yo: Punto): void {
  estado.yo = yo;
  if (marcadorYo && capaUbicacion.hasLayer(marcadorYo)) {
    marcadorYo.setLatLng([yo.lat, yo.lon]);
    return;
  }
  marcadorYo = L.marker([yo.lat, yo.lon], { icon: L.divIcon({ className: 'punto-yo', html: '<div class="yo"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }), title: 'Tú', alt: 'Tu ubicación', keyboard: false }).addTo(capaUbicacion);
}

// D-56 fase 2, opción C: la línea de tu parada (nombre a 10.5 px) y debajo, a todo el
// ancho, su texto chico.
function mostrarParadaHallada(p: Parada, metros: number, chico: string): void {
  marcadorCercana = marcaParada(capaUbicacion, p, `${estado.salida ? 'Parada más cercana a tu salida' : 'Tu parada más cercana'}: ${p.nombre ?? 'Parada sin nombre'}`);
  pintarLinea(verParada, p, metros, chico, '#e3f2ef');
  notaParada.textContent = chico;
  notaParada.hidden = false;
  botonUbicacion.hidden = true;
  paradaHallada.hidden = false;
  notaUbicacion.hidden = true;
}

// El botón de ícono: con tu ubicación vuelve a leer el GPS; con una salida escrita,
// regresa a tu ubicación (en la maqueta: «usar mi ubicación»).
function ponerBotonIcono(): void {
  if (estado.salida) {
    otraVez.innerHTML = ICONO_UBICAR_GRANDE;
    otraVez.setAttribute('aria-label', 'Usar mi ubicación');
  } else {
    otraVez.innerHTML = ICONO_ACTUALIZAR;
    otraVez.setAttribute('aria-label', 'Volver a buscar tu parada más cercana');
  }
}

function quitarSalida(): void {
  estado.salida = null;
  salesDe.hidden = true;
  ponerBotonIcono();
}

function buscarParada(fresca: boolean): void {
  if (!('geolocation' in navigator)) {
    avisar('Este navegador no puede dar tu ubicación.');
    return;
  }
  botonUbicacion.disabled = true;
  otraVez.disabled = true;
  botonUbicacion.innerHTML = `${ICONO_UBICAR}<span>Buscando tu ubicación…</span>`;
  const terminar = () => {
    botonUbicacion.disabled = false;
    otraVez.disabled = false;
    botonUbicacion.innerHTML = TEXTO_UBICACION;
  };
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const yo = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      const lista = await paradasListas.catch(() => [] as Parada[]);
      const cercana = masCercana(lista, yo);
      quitarSalida();
      capaUbicacion.clearLayers();
      marcadorCercana = null;
      ponerYo(yo);
      if (cercana) {
        // D-57: una línea corta en lugar de la nota larga del fondo.
        mostrarParadaHallada(cercana.punto, cercana.metros, 'Tu parada más cercana · en línea recta · por verificar');
      } else {
        avisar('Todavía no se cargan las paradas; intenta de nuevo en un momento.');
      }
      encuadrar([...limitesUbicacion(), ...limitesDestino()]);
      terminar();
    },
    (error) => {
      avisar(
        error.code === error.PERMISSION_DENIED
          ? 'No diste permiso para usar tu ubicación. Puedes darlo en los ajustes del navegador; la app sigue funcionando sin ella.'
          : 'No se pudo obtener tu ubicación. Intenta de nuevo.',
      );
      terminar();
    },
    // «Buscar de nuevo» pide una lectura nueva del GPS (sin la guardada de antes).
    { enableHighAccuracy: true, timeout: 15000, maximumAge: fresca ? 0 : 60000 },
  );
}

botonUbicacion.addEventListener('click', () => buscarParada(false));
// El botón de ícono vuelve a leer el GPS (o, con una salida escrita, usa tu ubicación).
otraVez.addEventListener('click', () => buscarParada(!estado.salida));

// --- D-56 fase 2: «Salgo de otro lugar» ---------------------------------------
// Como cambiar la estación de arranque en la hoja de ruta: se elige de la misma lista
// guardada (inicio o fin de ruta y lugares de OSM); nada se consulta en vivo (regla 7).
function pintarSalida(): void {
  const texto = campoSalida.value;
  if (!texto.trim()) {
    listaSalida.replaceChildren();
    return;
  }
  const encontrados = buscarLugares(texto);
  if (!encontrados.length) {
    listaSalida.replaceChildren(sinResultados());
    return;
  }
  pintarLista(listaSalida, encontrados, visiblesSalida, (l) => filaLugar(l, () => ponerSalida(l)), () => {
    visiblesSalida += VISIBLES_LISTA;
    pintarSalida();
  });
}

function abrirSalida(): void {
  miParada.hidden = true;
  bloqueDestino.hidden = true;
  elegirSalida.hidden = false;
  campoSalida.value = '';
  visiblesSalida = VISIBLES_LISTA;
  pintarSalida();
  window.requestAnimationFrame(() => campoSalida.focus({ preventScroll: true }));
}

function cerrarSalida(): void {
  elegirSalida.hidden = true;
  miParada.hidden = false;
  bloqueDestino.hidden = false;
}

async function ponerSalida(l: LugarCatalogo): Promise<void> {
  cerrarSalida();
  estado.salida = l;
  salesDe.textContent = `Sales de ${l.lugar}`;
  salesDe.hidden = false;
  ponerBotonIcono();
  capaUbicacion.clearLayers();
  marcadorCercana = null;
  marcadorYo = null;
  estado.yo = null;
  etiquetaLugar(capaUbicacion, l, `Sales de: ${l.lugar}`, 'salida');
  const lista = await paradasListas.catch(() => [] as Parada[]);
  if (estado.salida !== l) return;
  const cercana = masCercana(lista, l);
  if (cercana) mostrarParadaHallada(cercana.punto, cercana.metros, 'Cerca de tu salida · en línea recta · por verificar');
  else avisar('Todavía no se cargan las paradas; intenta de nuevo en un momento.');
  encuadrar([...limitesUbicacion(), ...limitesDestino()]);
}

salgoOtro.addEventListener('click', abrirSalida);
cancelarSalida.addEventListener('click', () => {
  cerrarSalida();
  salgoOtro.focus({ preventScroll: true });
});
campoSalida.addEventListener('input', () => {
  visiblesSalida = VISIBLES_LISTA;
  pintarSalida();
});
campoSalida.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') cancelarSalida.click();
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const primero = buscarLugares(campoSalida.value)[0];
  if (primero) void ponerSalida(primero);
});
salidaUbicacion.addEventListener('click', () => {
  cerrarSalida();
  buscarParada(false);
});

// D-57: tocar la línea de la parada. En el teléfono se cierra el menú (si no, tapa
// el mapa); en computadora se queda, porque el mapa está al lado. El mapa se
// centra en la parada y abre su ficha. D-56 fase 2: igual con la del destino.
function irAParada(m: L.Marker | null): void {
  if (!m) return;
  // El encuadre de «ubicarte» llega 330 ms después: si quedó pendiente, alejaría
  // el mapa y cortaría la ficha (defecto visto en las capturas de D-57).
  window.clearTimeout(encuadrePendiente);
  if (!escritorio()) ponerPanel(false, false);
  // Si un acercamiento animado sigue en curso (p. ej. el encuadre del destino), al
  // terminar regresaría el mapa a donde iba y la ficha quedaría fuera de la vista
  // (defecto visto al subir D-56 fase 2, 23 nov 2026). Se espera a que termine,
  // como encuadrar().
  const ir = () => {
    if ((mapa as unknown as { _animatingZoom?: boolean })._animatingZoom) {
      mapa.once('zoomend', ir);
      return;
    }
    mapa.setView(m.getLatLng(), Math.max(mapa.getZoom(), 17), { animate: false });
    m.openPopup();
  };
  ir();
}
verParada.addEventListener('click', () => irAParada(marcadorCercana));
verParadaDestino.addEventListener('click', () => irAParada(marcadorDestino));

// --- Círculo «mi ubicación» (D-61, maqueta aprobada por Miguel, 21 nov 2026) -------
// Con el teléfono parado el zoom sube arriba a la derecha, abajo del botón de
// paradas, y debajo va este círculo (D-62 lo lleva también a acostado y a
// computadora). Usa la ubicación como «Buscar mi parada más cercana» (D-57):
// se queda en el teléfono, sin ninguna petición de red (regla 7).
const acostado = window.matchMedia('(max-height: 500px)');
const botonUbicame = document.createElement('button');
botonUbicame.type = 'button';
botonUbicame.id = 'ubicame';
botonUbicame.className = 'ubicame';
botonUbicame.title = 'Mi ubicación';
botonUbicame.setAttribute('aria-label', 'Mostrar mi ubicación en el mapa');
botonUbicame.innerHTML = ICONO_MI_UBICACION;
L.DomEvent.disableClickPropagation(botonUbicame);
const ControlUbicame = L.Control.extend({ onAdd: () => botonUbicame });
const controlUbicame = new ControlUbicame({ position: 'topright' });

const avisoUbicacion = document.querySelector<HTMLElement>('#aviso-ubicacion')!;
let avisoUbicacionFin: number | undefined;
function avisarEnMapa(textoAviso: string): void {
  avisoUbicacion.textContent = textoAviso;
  avisoUbicacion.hidden = false;
  window.clearTimeout(avisoUbicacionFin);
  avisoUbicacionFin = window.setTimeout(() => {
    avisoUbicacion.hidden = true;
  }, 6000);
}

botonUbicame.addEventListener('click', () => {
  if (!('geolocation' in navigator)) {
    avisarEnMapa('Este navegador no da tu ubicación; la app sigue igual');
    return;
  }
  botonUbicame.disabled = true;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const yo = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      ponerYo(yo);
      avisoUbicacion.hidden = true;
      window.clearTimeout(encuadrePendiente);
      mapa.setView([yo.lat, yo.lon], Math.max(mapa.getZoom(), 16));
      botonUbicame.disabled = false;
    },
    (error) => {
      avisarEnMapa(
        error.code === error.PERMISSION_DENIED
          ? 'Sin permiso de ubicación; la app sigue igual'
          : 'No se pudo obtener tu ubicación; intenta de nuevo',
      );
      botonUbicame.disabled = false;
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
  );
});

// D-62 (maqueta aprobada por Miguel, 22 nov 2026, 3:47 pm): el círculo va en los
// tres. Parado y computadora: arriba a la derecha, primero «+ / −» y abajo el círculo.
// Acostado: el zoom abajo (D-60) y el círculo a su izquierda (estilos.css).
function acomodarControles(): void {
  const lugar = acostado.matches ? 'bottomright' : 'topright';
  controlUbicame.remove();
  controlZoom.setPosition(lugar);
  controlUbicame.setPosition(lugar);
  controlUbicame.addTo(mapa);
}
acomodarControles();
acostado.addEventListener('change', acomodarControles);

// --- Arranque ------------------------------------------------------------------
cargarDatos()
  .then((datos) => {
    rutas = datos.rutas;
    rutasPorId = new Map(rutas.map((r) => [r.route_id, r]));
    lugares = catalogo(rutas);
    // D-56 fase 2: el catálogo amplio con los lugares de OSM. Si no se pueden leer,
    // sigue el catálogo de inicio y fin de ruta (como v0.2).
    cargarLugares()
      .then((osm) => {
        lugares = catalogoAmplio(rutas, osm.lugares);
        leyendaOSM.textContent = leyendaLugares(osm.consultado);
        leyendaOSM.hidden = false;
        if (campoDestino.value.trim()) pintarLugares();
        if (campoSalida.value.trim()) pintarSalida();
      })
      .catch((error: unknown) => console.error(error));
    // D-77 v0.9: trazos y configuración del estimador (archivos ya construidos). Al llegar, si ya hay
    // una ruta elegida se vuelve a pintar con ellos.
    Promise.all([cargarTrazos(), cargarEstimador()])
      .then(([t, c]) => {
        trazos = t;
        Object.assign(config, c);
        if (estado.ruta) mostrarRuta();
        pintarBotonParadas();
      })
      .catch((error: unknown) => console.error(error));
    rutas.forEach((r, i) => colores.set(r.route_id, colorTarjeta(rutas, i)));
    contTarjetas.replaceChildren(...rutas.map((r) => tarjeta(r)));
    pintarRecientes();
  })
  .catch((error: unknown) => {
    console.error(error);
    document.querySelector<HTMLElement>('#hoja-titulo')!.textContent = 'No se pudieron cargar las rutas';
  });

// M-07: el service worker solo se registra en la app compilada (en desarrollo
// estorbaría al recargar).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error: unknown) => console.error(error));
  });
}
