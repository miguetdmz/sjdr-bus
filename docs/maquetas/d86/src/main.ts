// Maqueta D-86 (hacia v0.11, docs/maquetas/d86/ESPEC.md): copia de web/src/main.ts (v0.10, main 9a927e5). Lo que agrega D-86 va
// marcado «D-86»: detalle con insignia grande, siguiente camión y los 2 siguientes, «a pie» (renglón 3); cambiar de sentido con el
// control de dos puntos o deslizando, con el mapa acercado al tramo de tu parada (renglón 2); hora estimada y rutas que conectan en
// «Paradas (N)» (renglón 4); columna de botones redondos cerrar / fijar / ubicarme (renglón 5). Opciones ?a=1|2&b=1|2.
// Sin service worker (como las maquetas D-81, D-83 y D-84).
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
import './acomodo'; // D-83: acomodar el número de la ficha si no cabe
import L from 'leaflet';
import { cargarDatos, type Ruta } from './datos';
import type { NombreSentido } from './detalle';
import { cargarEstimador, type Config } from './config';
import { cargarTrazos, type DatosTrazos, type NombreSentidoDatos } from './trazos';
import { montarRutas } from './rutas-mapa';
import { montarFicha } from './ficha-est';
import { montarAutobus } from './autobus';
import { insumos, posicionesBuses } from './estimador';
import { ahoraSJR } from './hora';
import {
  ICONO_CALCULA,
  ICONO_CERRAR,
  ICONO_LUPA,
  ICONO_MENU,
  ICONO_RUTAS,
  ICONO_MI_UBICACION,
  ICONO_QUITAR,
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
  insignia,
  leerRecientes,
  type ColorTarjeta,
} from './tarjetas';
import { ponerColor, tarjetaPartida, vigiaLetra } from './tarjeta-ruta';
import './d84.css'; // D-84: después de estilos.css, para que sus reglas ganen con la misma especificidad
import './d86.css'; // D-86: después de d84.css
import {
  ICONO_CERRAR86,
  ICONO_FIJAR,
  OPCION_A,
  OPCION_B,
  alternarFijada,
  deslizable,
  destinoDe,
  entrar,
  horaEn,
  insignia86,
  tonoLogo,
  leerFijadas,
  otroSentido,
  puntosSentido,
} from './camion86';
import { estimar, esFueraDeHorario, horarioDeMotivo, textoMinutos, type Estimado } from './estimador';
import { metros as metros86, minAPie } from './cercana';
import { MISMO_PUNTO_M } from './rutas-mapa';
import type { SentidoTrazo } from './trazos';
import { zonasRuta } from './zonas';
import { cargarParadas, fichaParada, type Parada } from './paradas';
import { catalogo, cargarLugares, type Punto } from './destino';
import { montarCalcula, type Calcula } from './calcula';
import { montarCercana, type Cercana } from './cercana';

// D-53: la vista inicial es la de la maqueta aprobada (la ciudad completa). Plaza
// Independencia (HANDOFF §11.3, coordenada verificada: 20.38883, -99.99639)
// queda a la vista, al oeste del centro de la pantalla.
const VISTA_CIUDAD: L.LatLngTuple = [20.389, -99.975];
// D-59, 2: computadora = ancho de 768 px o más Y alto de más de 500 px (igual que
// estilos.css): el teléfono acostado se queda con la vista de teléfono.
// D-80 H-05: «acostado» = 500 px de alto o menos Y más ancho que alto (orientación horizontal). Un teléfono parado con poco alto
// visible (zoom de página, iPhone SE) NO está acostado: usa la vista de teléfono parado.
const ACOSTADO = '(max-height: 500px) and (orientation: landscape)';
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

// D-77 v0.9: con el mapa lejos las paradas de la ruta van sin número. D-84 respuesta 9 de Miguel (3 dic 2026): el número sale desde
// zoom 16 (a zoom 15 las cabezas de dos paradas a ~100 m se tocan). Inicio, fin, la elegida, tu parada y la bajada lo conservan
// alejado (respuesta 7, d84.css).
const ZOOM_NUMEROS = 16;
const claseZoom = () => document.querySelector<HTMLElement>('#mapa')!.classList.toggle('zoom-lejos', mapa.getZoom() < ZOOM_NUMEROS);
mapa.on('zoomend', claseZoom);
claseZoom();

const app = document.querySelector<HTMLElement>('.app')!;
app.classList.add(`a86-${OPCION_A}`, `b86-${OPCION_B}`); // D-86: opciones A y B (d86.css)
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
// D-79 (v0.9 parte 7): «Tu parada más cercana»; se monta con el círculo «mi ubicación» (más abajo).
let cercana: Cercana | null = null;

function margenesFicha(): { arriba: L.Point; abajo: L.Point } {
  const m = document.querySelector<HTMLElement>('#mapa')!.getBoundingClientRect();
  const b = barra.getBoundingClientRect();
  let arriba = b.bottom > m.top ? b.bottom - m.top : 0;
  // D-79: la ruta no queda bajo la cápsula o el tablero de «tu parada más cercana» (teléfono parado y computadora).
  const oc = cercana?.ocupa();
  if (oc && !window.matchMedia(ACOSTADO).matches) arriba = Math.max(arriba, oc.abajo + 8);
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
  yo: Punto | null;
}

const estado: Estado = { ruta: null, sentido: 'ida', yo: null };
let rutas: Ruta[] = [];
let rutasPorId = new Map<string, Ruta>();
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
  ahora: ahoraSJR,
  alToque: (info) => {
    const ruta = estado.ruta;
    const d = ruta && rutasUI.sentido(info.route_id, info.sentido);
    if (!ruta || !d) return;
    quitarPanelEnTelefono();
    chip.hidden = true;
    estUI.abrirBus(entradaFicha(ruta), claveSentido(), d, info);
    // D-80 H-12: acostado, la ficha del camión queda al lado del camión que se tocó, no encima de él.
    const punto = L.latLng(info.ll[0], info.ll[1]);
    window.requestAnimationFrame(() => asegurarVisible(punto, true));
  },
});
const estUI = montarFicha({
  cont: fichaEl,
  config,
  ahora: ahoraSJR,
  colorRuta: (id) => colores.get(id),
  alCerrar: () => {
    rutasUI.resaltar(null);
    chip.hidden = !(estado.ruta || viajeCalcula) || panelAbierto();
  },
  // D-84 renglón 7: en teléfono la ficha tapa la barra «R24 · Ver detalle»; la ficha lleva su propio «Ver detalle» de la ruta de Rutas.
  // D-84 respuesta 10 de Miguel (3 dic 2026): la ficha abierta desde Calcula (tu parada en el mapa) lleva «Ver indicaciones», que
  // regresa a Calcula (como la barra de abajo).
  volver: () => {
    const s = estUI.sesion();
    const ruta = estado.ruta;
    if (escritorio() || !s) return null;
    if (!ruta && viajeCalcula && s.entrada.route_id === viajeCalcula.route_id) {
      return {
        texto: 'Ver indicaciones',
        etiqueta: `Ver indicaciones de Calcula tu ruta (${viajeCalcula.insignia})`,
        ir: () => {
          estUI.cerrar();
          ponerModo('calcula');
          ponerPanel(true);
        },
      };
    }
    if (!ruta || s.entrada.route_id !== ruta.route_id) return null;
    return {
      texto: 'Ver detalle',
      etiqueta: `Ver detalle de la ruta ${insignia(ruta)}`,
      ir: () => {
        estUI.cerrar();
        ponerModo('rutas');
        ponerPanel(true);
      },
    };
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
  // En computadora el botón es mostaza siempre (ajuste 1 de D-77): la ventana del camión toma ese color.
  botonParadas.innerHTML = iconoBus(escritorio() ? '#f0a032' : activo ? '#0d7a72' : '#fff');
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
// Computadora (v0.9 parte 6, maqueta aprobada): el menú es una tarjeta flotante de 16 + 400 px sobre el mapa; el encuadre de
// la ruta deja ese espacio libre y, al abrir o cerrar el menú, se repite con la última caja.
const PANEL_ANCHO = 416;
let ultimaCaja: L.LatLngBounds[] | null = null;
function encuadrar(limites: L.LatLngBounds[]): void {
  if (!limites.length) return;
  ultimaCaja = limites;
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
    if (window.matchMedia(ACOSTADO).matches) {
      // D-79: acostado, la tarjeta de «tu parada más cercana» queda en la esquina: abierta ocupa su ancho; plegada, su alto.
      const oc = cercana?.ocupa();
      const izquierda = Math.max((parseFloat(getComputedStyle(chip).maxWidth) || 190) + 24, oc && oc.abierto ? oc.derecha + 12 : 0);
      const arriba = Math.max(m.arriba.y + 4, oc && !oc.abierto ? oc.abajo + 8 : 0);
      mapa.fitBounds(todo, { paddingTopLeft: L.point(izquierda, arriba), paddingBottomRight: L.point(70, 34), maxZoom: 16 });
      return;
    }
    mapa.fitBounds(todo, { paddingTopLeft: L.point(44 + (escritorio() && panelAbierto() ? PANEL_ANCHO : 0), m.arriba.y + 30), paddingBottomRight: L.point(44, Math.max(m.abajo.y, 100) + 20), maxZoom: 16 });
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

// «Ruta 001» es el nombre oficial y se queda solo en los datos (Miguel, 20 nov
// 2026, D-53): ni en pantalla ni en lo que lee el lector de pantalla.
function nombreAccesible(ruta: Ruta): string {
  return `${insignia(ruta)}: ${ruta.nombre}${ruta.tipo === 'intermunicipal' ? ' · Intermunicipal' : ''}`;
}

function tarjeta(ruta: Ruta, distancia?: string): HTMLButtonElement {
  const color = colores.get(ruta.route_id)!;
  // D-84 renglón 9: la tarjeta partida de D-55 sale del componente único (tarjeta-ruta.ts), el mismo de Calcula.
  if (!distancia) {
    const t = tarjetaPartida({ route_id: ruta.route_id, insignia: insignia(ruta), nombre: ruta.nombre, etiqueta: nombreAccesible(ruta), color });
    t.addEventListener('click', () => elegirRuta(ruta.route_id));
    return t;
  }
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tarjeta-ruta';
  b.dataset.ruta = ruta.route_id;
  ponerColor(b, color);
  b.setAttribute('aria-label', `${nombreAccesible(ruta)} · ${distancia}`);
  const nombre = document.createElement('span');
  nombre.className = 'tarjeta-nombre';
  // «Rutas que empiezan o terminan cerca»: no estaba en la maqueta de D-55, se
  // queda como en D-53 (lección 14).
  b.innerHTML = camioncito(insignia(ruta));
  nombre.textContent = ruta.nombre;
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

function elegirRuta(id: string | null, sentido?: NombreSentido): void {
  const anterior = estado.ruta;
  // D-84 renglón 3: ir a Rutas y elegir otra ruta quita del mapa las marcas de la consulta (Tu parada, Bájate, Destino y su ruta).
  if (id) calcula?.quitarDelMapa();
  estado.ruta = id ? rutasPorId.get(id) ?? null : null;
  if (estado.ruta && estado.ruta !== anterior) {
    // Una ruta nueva empieza en su ida (D-18).
    estado.sentido = 'ida';
    guardarRecientes(agregarReciente(recientesGuardadas(), estado.ruta.route_id));
  }
  // «Ver en el mapa» de Calcula trae el sentido que se va a tomar.
  if (estado.ruta && sentido) estado.sentido = sentido;
  if (estado.ruta) segmento.querySelector<HTMLInputElement>(`input[value="${estado.sentido}"]`)!.checked = true;
  // D-84 renglón 13 (retrabajo H-5): elegir una ruta, también la misma otra vez, deja la lista de paradas plegada.
  if (id) rutasUI.plegarLista();
  mostrarRuta();
  // D-49: al elegir una ruta nueva, el menú se abre solo en su detalle.
  if (estado.ruta && estado.ruta !== anterior) {
    ponerModo('rutas');
    ponerPanel(true, false);
    hoja.querySelector<HTMLElement>('.hoja-cuerpo')!.scrollTop = 0;
    // D-80 H-15: al elegir una ruta el foco va a su detalle (si no, se perdía al desaparecer la tarjeta tocada).
    encabezado.tabIndex = -1;
    encabezado.focus({ preventScroll: true });
  }
}

segmento.addEventListener('change', () => {
  const marcado = segmento.querySelector<HTMLInputElement>('input[name="sentido"]:checked');
  estado.sentido = marcado?.value === 'vuelta' ? 'vuelta' : 'ida';
  mostrarRuta();
});

document.querySelector<HTMLButtonElement>('#cambiar-ruta')!.addEventListener('click', () => elegirRuta(null));

// D-84 renglón 3: junto a la ruta elegida, un botón con icono (×) que la quita del mapa y regresa a las tarjetas. «Cambiar ruta» se queda.
const quitarRuta = document.createElement('button');
quitarRuta.type = 'button';
quitarRuta.id = 'quitar-ruta';
quitarRuta.className = 'quitar-ruta';
quitarRuta.setAttribute('aria-label', 'Quitar la ruta del mapa');
quitarRuta.title = 'Quitar la ruta del mapa';
quitarRuta.innerHTML = ICONO_QUITAR.replace('width="16" height="16"', 'width="20" height="20"');
quitarRuta.addEventListener('click', () => elegirRuta(null));
const filaEncabezado = document.createElement('div');
filaEncabezado.className = 'enc-fila';
encabezado.replaceWith(filaEncabezado);
filaEncabezado.append(encabezado, quitarRuta);

// D-84 renglón 7: la cabecera del detalle («Tu ruta», «Cambiar ruta», la ruta y su ×) se queda fija arriba al bajar en el panel.
// D-84 renglón 12: en esa cabecera, en teléfono, «Ver mapa» cierra el panel y deja la barra «R24 · Ver detalle» (el mapa con la
// ruta ya está detrás). En computadora no sale: el mapa se ve junto al menú.
const filaTituloRuta = rutaElegida.querySelector<HTMLElement>('.fila-titulo')!;
const cabFija = document.createElement('div');
cabFija.className = 'cab84';
filaTituloRuta.before(cabFija);
cabFija.append(filaTituloRuta, filaEncabezado);
const verMapa = document.createElement('button');
verMapa.type = 'button';
verMapa.id = 'ver-mapa';
verMapa.className = 'ver-mapa84';
verMapa.setAttribute('aria-label', 'Ver mapa');
verMapa.innerHTML =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/></svg><span>Ver mapa</span>';
verMapa.addEventListener('click', () => ponerPanel(false, false));
filaTituloRuta.querySelector('#cambiar-ruta')!.before(verMapa);
// Al tocar algo de la lista, el navegador lo trae a la vista sin dejarlo bajo la cabecera fija (scroll-padding con su alto).
const cuerpoHoja = hoja.querySelector<HTMLElement>('.hoja-cuerpo')!;
// En pantallas bajas solo la fila de «Cambiar ruta» se queda fija (d84.css): se mide lo que de verdad queda fijo.
const altoFijo = (): number => (getComputedStyle(cabFija).display === 'contents' ? filaTituloRuta.offsetHeight : cabFija.offsetHeight);
const vigiaCab = new ResizeObserver(() => cuerpoHoja.style.setProperty('--cab84', `${altoFijo()}px`));
vigiaCab.observe(cabFija);
vigiaCab.observe(filaTituloRuta);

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

// D-84 renglón 4: con la ruta de Calcula en el mapa (y el menú cerrado), la barra de abajo dice esa ruta y «Ver indicaciones».
let viajeCalcula: { route_id: string; sentido: 'IDA' | 'REGRESO'; insignia: string; nombre: string } | null = null;
const chipVisible = (): boolean => !!(estado.ruta || viajeCalcula) && !panelAbierto() && !estUI.abierta();
function ponerChipCalcula(v: NonNullable<typeof viajeCalcula>): void {
  const placa = document.createElement('span');
  placa.className = 'placa';
  const color = colores.get(v.route_id);
  if (color) ponerColor(placa, color);
  placa.innerHTML = camioncito(v.insignia);
  const nombre = document.createElement('span');
  nombre.className = 'nombre-chip';
  nombre.textContent = v.nombre;
  const sub = document.createElement('small');
  sub.textContent = `Calcula tu ruta · ${v.sentido === 'IDA' ? 'Ida' : 'Vuelta'} · ESTIMADO`;
  nombre.append(sub);
  const ver = document.createElement('button');
  ver.type = 'button';
  ver.className = 'ver';
  ver.id = 'ver-indicaciones';
  ver.textContent = 'Ver indicaciones';
  ver.setAttribute('aria-controls', 'hoja');
  ver.addEventListener('click', () => {
    ponerModo('calcula');
    ponerPanel(true);
  });
  chip.dataset.modo = 'calcula';
  chip.append(placa, nombre, ver);
}
function ponerChip(ruta: Ruta | null): void {
  chip.replaceChildren();
  delete chip.dataset.modo;
  if (!ruta) {
    if (viajeCalcula) ponerChipCalcula(viajeCalcula);
    return;
  }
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
  const ahora = ahoraSJR();
  const n = posicionesBuses({ config, route_id: ruta.route_id, sentido: claveSentido(), ahora }).length;
  const ins = insumos(config, ruta.route_id, claveSentido());
  if (ins.falta && ins.falta.length) return `Dato por capturar: ${ins.falta.join(', ')}`; // D-84 (sí de Miguel, 3 dic 2026): el mismo texto que la ficha (lección 3)
  if (n === 0) return 'Ningún autobús ESTIMADO en este momento (fuera del horario o entre salidas).';
  const hhmm = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
  return `${n === 1 ? '1 autobús ESTIMADO' : `${n} autobuses ESTIMADOS`} en este sentido a las ${hhmm}${ins.tipo === 'EJEMPLO' ? ' (con valores EJEMPLO)' : ''}.`;
}
function pintarEstadoBus(): void {
  if (!estadoBus) return;
  const texto = textoEstadoBus();
  estadoBus.hidden = !texto;
  const span = estadoBus.querySelector('span')!;
  // D-84 respuesta 15 de Miguel (3 dic 2026): cuando falta el dato, el fondo del detalle dice de titular «Sin tiempo estimado todavía»
  // y abajo, en letra chica, el detalle de qué falta (el mismo texto de v0.9: nada se quita), igual que la ficha y Calcula (lección 3).
  const falta = /^Dato por capturar: /.test(texto);
  const clave = `${falta ? 'falta' : 'texto'}|${texto}`;
  if (span.dataset.pintado === clave) return;
  span.dataset.pintado = clave;
  estadoBus.classList.toggle('bus-falta84', falta);
  if (!falta) {
    span.textContent = texto;
    return;
  }
  const titular = document.createElement('b');
  titular.className = 'bus-titular84';
  titular.textContent = 'Sin tiempo estimado todavía';
  const detalle = document.createElement('small');
  detalle.className = 'bus-detalle84';
  detalle.textContent = texto;
  span.replaceChildren(titular, detalle);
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

// ══ D-86 · detalle de la ruta (renglones 2, 3 y 4) ═════════════════════════════════════════════════════════════════════
// Los tiempos salen del estimador de v0.10 con su mismo supuesto (salidas parejas desde el inicio del servicio): el próximo es
// proximo_min; los siguientes, proximo_min + k × frecuencia_min (k = 1, 2) mientras salgan dentro del servicio. Nada se inventa.
const detalleSec = document.querySelector<HTMLElement>('#detalle')!;
let tramo86 = false;
const keyDe = (s: NombreSentido): NombreSentidoDatos => (s === 'ida' ? 'IDA' : 'REGRESO');
const miParada86 = (route_id: string, key: NombreSentidoDatos) => cercana?.paradaPara(route_id, key) ?? null;
const SVG_PIE86 =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="4.5" r="1.8"/><path d="M12 8.5 9 12l3 3-1 6M12 8.5l3 3 3 1M9 12l-3 2"/></svg>';

function chips86(ejemplo: boolean): HTMLElement {
  const c = document.createElement('span');
  c.className = 'chips86';
  c.append(texto('ESTIMADO', 'px-chip px-estimado'));
  if (ejemplo) c.append(texto('EJEMPLO', 'px-chip px-ejemplo'));
  return c;
}

function proximos86(route_id: string, key: NombreSentidoDatos, total: number, orden: number): { e: Estimado; lista: { min: number; hora: string }[] } {
  const ahora = ahoraSJR();
  const e = estimar({ config, route_id, sentido: key, paradasTotal: total, ordenMiParada: orden, ahora });
  if (!e.mostrable || e.proximo_min == null || e.frecuencia_min == null) return { e, lista: [] };
  const dato = insumos(config, route_id, key).dato!;
  const [hf, mf] = (dato.fin as string).split(':').map(Number);
  const t = ahora.getHours() * 60 + ahora.getMinutes();
  const lista: { min: number; hora: string }[] = [];
  for (let k = 0; k < 3; k++) {
    const min = e.proximo_min + k * e.frecuencia_min;
    // La salida de ese camión desde el inicio del recorrido tiene que caer dentro del servicio (la primera ya la revisó el estimador).
    if (k > 0 && t + min - (e.enRuta_min ?? 0) > hf * 60 + mf + 0.5) break;
    lista.push({ min, hora: horaEn(ahora, min) });
  }
  return { e, lista };
}

function pintar86(forzar = false): void {
  const viejo = document.querySelector<HTMLElement>('#det86');
  const ruta = estado.ruta;
  if (!ruta || !trazos) {
    viejo?.remove();
    return;
  }
  const key = claveSentido();
  const d = rutasUI.sentido(ruta.route_id, key);
  const otro = otroSentido(key);
  const hayOtro = !!rutasUI.sentido(ruta.route_id, otro);
  const p = miParada86(ruta.route_id, key);
  const total = p?.total ?? d?.paradas.length ?? 1;
  const orden = p?.orden ?? 1;
  const { e, lista } = proximos86(ruta.route_id, key, total, orden);
  const firma = [ruta.route_id, key, orden, p ? minAPie(p.metros) : '-', estado.yo ? 1 : 0, ...lista.map((x) => `${Math.round(x.min)}@${x.hora}`), e.motivo ?? ''].join('|');
  if (!forzar && viejo && viejo.dataset.firma === firma) return;
  const destino = destinoDe(ruta.nombre, key);
  const color = colores.get(ruta.route_id);

  const sec = document.createElement('section');
  sec.id = 'det86';
  sec.className = 'det86';
  sec.dataset.firma = firma;
  sec.dataset.sentido = key;
  sec.dataset.destino = destino;
  sec.dataset.proximo = lista.length ? String(Math.round(lista[0].min)) : 'sin-dato';
  if (p) sec.dataset.orden = String(p.orden);
  sec.setAttribute('aria-label', `${insignia(ruta)} hacia ${destino}`);

  const cab = document.createElement('div');
  cab.className = 'det86-cab';
  const lado = document.createElement('span');
  lado.className = 'det86-lado';
  lado.append(insignia86(insignia(ruta), 'g', color && { fondo: color.fondo, texto: color.texto }));
  if (hayOtro) lado.append(puntosSentido(key, destinoDe(ruta.nombre, otro), () => cambiarSentido86(-1, true)));
  const txt = document.createElement('div');
  txt.className = 'det86-txt';
  const h = document.createElement('h3');
  h.className = 'det86-destino';
  h.textContent = `→ ${destino}`;
  txt.append(h, texto(p ? `Tu parada: ${p.nombre}` : 'Tiempos desde el inicio del recorrido', 'det86-parada'));
  if (p) {
    const pie = texto('', 'det86-pie');
    pie.innerHTML = SVG_PIE86;
    pie.append(texto(`a pie ${minAPie(p.metros)} min`, 'det86-apie'), texto('ESTIMADO', 'px-chip px-estimado'));
    txt.append(pie);
  } else if (!estado.yo) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'det86-ubic';
    b.innerHTML = ICONO_MI_UBICACION.replace('width="22" height="22"', 'width="18" height="18"');
    b.append(texto('Activa tu ubicación', ''));
    b.addEventListener('click', () => ubicarmeEnMapa()); // solo al tocarlo: nunca pregunta sola (D-79)
    txt.append(b);
  }
  cab.append(lado, txt);

  const prox = document.createElement('div');
  prox.id = 'proximos';
  prox.className = 'proximos86';
  if (!lista.length) {
    const c = document.createElement('div');
    c.className = 'prox86 prox86-sin';
    c.dataset.proximo = 'sin-dato';
    const fuera = esFueraDeHorario(e);
    c.append(texto(fuera ? `Fuera del horario (${horarioDeMotivo(e) ?? ''})` : e.mostrable ? 'Sin más salidas hoy' : 'Sin tiempo estimado todavía', 'prox86-titular'));
    if (fuera && e.tipo === 'EJEMPLO') c.append(texto('EJEMPLO', 'px-chip px-ejemplo'));
    prox.append(c);
  } else {
    lista.forEach((x, k) => {
      const c = document.createElement('div');
      c.className = `prox86${k === 0 ? ' prox86-1' : ''}`;
      c.dataset.min = String(Math.round(x.min));
      c.dataset.hora = x.hora;
      c.append(texto(k === 0 ? 'Siguiente' : k === 1 ? 'Después' : 'Luego', 'prox86-rotulo'));
      c.append(texto(textoMinutos(x.min), 'prox86-min'));
      c.append(texto(x.hora, 'prox86-hora'));
      c.append(chips86(e.tipo === 'EJEMPLO'));
      if (!p) c.append(texto('desde el inicio', 'prox86-desde'));
      c.setAttribute('aria-label', `${k === 0 ? 'Siguiente camión' : 'Otro camión'}: ${textoMinutos(x.min)}, a las ${x.hora}, ESTIMADO${e.tipo === 'EJEMPLO' ? ', con valores de EJEMPLO' : ''}${p ? '' : ', desde el inicio del recorrido'}`);
      c.setAttribute('role', 'group');
      prox.append(c);
    });
  }
  sec.append(cab, prox);
  deslizable(sec, (dir) => cambiarSentido86(dir, false));
  if (viejo) viejo.replaceWith(sec);
  else detalleSec.prepend(sec);
}

// Cambiar al otro sentido desde el control de dos puntos o deslizando: el segmento Ida / Vuelta queda marcado igual y el mapa se
// acerca al tramo de tu parada en el sentido nuevo. Todo sale del sentido nuevo (regla 10).
function cambiarSentido86(dir: -1 | 1, animar: boolean): HTMLElement | void {
  const ruta = estado.ruta;
  if (!ruta) return;
  const nuevo: NombreSentido = estado.sentido === 'ida' ? 'vuelta' : 'ida';
  if (!rutasUI.sentido(ruta.route_id, keyDe(nuevo))) return;
  estado.sentido = nuevo;
  segmento.querySelector<HTMLInputElement>(`input[value="${nuevo}"]`)!.checked = true;
  tramo86 = true;
  mostrarRuta();
  const sec = document.querySelector<HTMLElement>('#det86');
  if (sec && animar) entrar(sec, dir);
  return sec ?? undefined;
}

// El tramo de tu parada: tu parada y la siguiente con punto de ese sentido (la anterior si es la última). Sin ubicación, el inicio.
function limitesTramo86(route_id: string, paradas: SentidoTrazo['paradas']): L.LatLngBounds | null {
  const orden = miParada86(route_id, claveSentido())?.orden ?? 1;
  const con = paradas.filter((x): x is typeof x & { lat: number; lon: number } => x.lat != null && x.lon != null);
  if (con.length < 2) return null;
  let i = con.findIndex((x) => x.orden >= orden);
  if (i < 0) i = con.length - 1;
  const a = con[i];
  const b = con[i + 1] ?? con[i - 1];
  return L.latLngBounds([
    [a.lat, a.lon],
    [b.lat, b.lon],
  ]);
}

// Renglón 4: rutas que conectan con cada parada: otra ruta con el mismo número de parada o con una parada a ≤ 20 m (MISMO_PUNTO_M).
const conexionesCache = new Map<string, Map<number, string[]>>();
function conexiones86(route_id: string, key: NombreSentidoDatos, d: SentidoTrazo): Map<number, string[]> {
  const k = `${route_id}|${key}`;
  const ya = conexionesCache.get(k);
  if (ya) return ya;
  const todas: { r: string; numero: string; lat: number | null; lon: number | null }[] = [];
  for (const r of trazos?.rutas ?? []) {
    if (r.route_id === route_id) continue;
    for (const s of ['IDA', 'REGRESO'] as const) for (const q of r.sentidos?.[s]?.paradas ?? []) todas.push({ r: r.route_id, numero: q.numero, lat: q.lat, lon: q.lon });
  }
  const pos = (id: string): number => rutas.findIndex((r) => r.route_id === id);
  const m = new Map<number, string[]>();
  for (const p of d.paradas) {
    const ids: string[] = [];
    for (const x of todas) {
      if (ids.includes(x.r)) continue;
      const mismo = !!p.numero && x.numero === p.numero;
      const cerca = p.lat != null && p.lon != null && x.lat != null && x.lon != null && metros86({ lat: p.lat, lon: p.lon }, { lat: x.lat, lon: x.lon }) <= MISMO_PUNTO_M;
      if (mismo || cerca) ids.push(x.r);
    }
    ids.sort((a, b) => pos(a) - pos(b)); // en el orden de routes.txt
    m.set(p.orden, ids);
  }
  conexionesCache.set(k, m);
  return m;
}

// Renglón 4: dentro de «Paradas (N)», la hora estimada del próximo camión en cada parada (solo con dato; las que ese camión ya pasó,
// sin hora), las rutas que conectan como insignias chicas y tu parada marcada. Se agrega a la lista de D-84 sin quitarle nada.
function anotarParadas86(): void {
  const ruta = estado.ruta;
  if (!ruta || !trazos) return;
  const key = claveSentido();
  const d = rutasUI.sentido(ruta.route_id, key);
  const ol = datosDetalle.querySelector<HTMLElement>('ol.linea-paradas');
  if (!d || !ol) return;
  const p = miParada86(ruta.route_id, key);
  const orden = p?.orden ?? 1;
  const ahora = ahoraSJR();
  const e = estimar({ config, route_id: ruta.route_id, sentido: key, paradasTotal: d.paradas.length, ordenMiParada: orden, ahora });
  const conHora = e.mostrable && e.proximo_min != null && e.porTramo_s != null;
  const con = conexiones86(ruta.route_id, key, d);
  ol.dataset.horas = conHora ? 'si' : 'no';
  ol.classList.add('linea86');
  for (const b of ol.querySelectorAll<HTMLButtonElement>('.parada-fila')) {
    const o = Number(b.dataset.orden);
    if (!b.dataset.base86) b.dataset.base86 = b.getAttribute('aria-label') ?? '';
    let txt = b.querySelector<HTMLElement>('.pf-txt');
    const nom = b.querySelector<HTMLElement>('.pf-nombre');
    if (!txt) {
      txt = texto('', 'pf-txt');
      if (nom) txt.append(nom);
      b.append(txt);
      const ids = con.get(o) ?? [];
      if (ids.length) {
        const c = texto('', 'lp-con');
        c.dataset.rutas = ids.join(' ');
        for (const id of ids) {
          const r = rutasPorId.get(id);
          const col = colores.get(id);
          const i = insignia86(r ? insignia(r) : id, 'c', col && { fondo: col.fondo, texto: col.texto });
          i.dataset.ruta = id;
          c.append(i);
        }
        txt.append(c);
      }
    }
    const li = b.closest('li');
    const esTuya = !!p && o === p.orden;
    li?.classList.toggle('tu-parada86', esTuya);
    txt.querySelector('.lp-tu')?.remove();
    if (esTuya) {
      const tu = texto(`tu parada · a pie ${minAPie(p!.metros)} min · ESTIMADO`, 'lp-tu');
      if (nom) nom.after(tu);
      else txt.prepend(tu);
    }
    b.querySelector('.lp-hora')?.remove();
    let extra = '';
    if (conHora) {
      const min = (e.proximo_min as number) + ((o - orden) * (e.porTramo_s as number)) / 60;
      if (min >= 0) {
        const hora = horaEn(ahora, min);
        const hEl = texto(`≈ ${hora}`, 'lp-hora');
        hEl.dataset.hora = hora;
        b.append(hEl);
        extra = `, próximo camión hacia las ${hora}, ESTIMADO`;
      }
    }
    const ids = con.get(o) ?? [];
    b.setAttribute('aria-label', `${b.dataset.base86}${esTuya ? ', tu parada' : ''}${extra}${ids.length ? `, conecta con ${ids.map((id) => (rutasPorId.get(id) ? insignia(rutasPorId.get(id)!) : id)).join(', ')}` : ''}`);
  }
}

// Renglón 5: cerrar y fijar solo con una ruta en el mapa; fijar dice si la ruta ya está fijada.
function pintarAcciones86(): void {
  const ruta = estado.ruta;
  btnCerrar86.hidden = !ruta;
  btnFijar86.hidden = !ruta;
  if (!ruta) return;
  const fijada = leerFijadas().includes(ruta.route_id);
  btnFijar86.setAttribute('aria-pressed', String(fijada));
  const etiqueta = fijada ? `Soltar la ruta ${insignia(ruta)} (ya no sale primero en Cerca de ti)` : `Fijar la ruta ${insignia(ruta)} (sale primero en Cerca de ti)`;
  btnFijar86.setAttribute('aria-label', etiqueta);
  btnFijar86.title = etiqueta;
}

// Cada 15 s (como el tablero de D-79) el detalle y la línea de paradas se recalculan con la hora.
window.setInterval(() => {
  if (!estado.ruta || !trazos) return;
  pintar86();
  anotarParadas86();
}, 15000);

// Cambiar de ruta o de sentido reemplaza TODO el detalle: no quedan restos.
// D-77 v0.9: con trazo se dibujan el trazo punteado y las paradas de ESE sentido; sin trazo (hoy las dos
// intermunicipales, sin ningún punto) siguen las zonas aproximadas de D-50.
let osmEstabaActiva = false;
function mostrarRuta(): void {
  const ruta = estado.ruta;
  const tramo = tramo86; // D-86 renglón 2: solo el cambio con el control de dos puntos o deslizando acerca el mapa al tramo
  tramo86 = false;
  const c86 = ruta ? colores.get(ruta.route_id) : undefined;
  app.style.setProperty('--c86', c86 ? tonoLogo(c86.fondo) : '#12262d'); // D-86 B2: el color de la ruta para el camión del mapa (revisión: tono más oscuro si no llega a 3:1)
  estUI.cerrarSinAviso();
  ultimaCaja = null;
  rutasUI.limpiar();
  bus.detener();
  ponerChip(ruta);
  chip.hidden = !chipVisible();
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
      const t86 = tramo ? limitesTramo86(ruta!.route_id, dib.paradas) : null;
      encuadrar([t86 ?? L.latLngBounds(dib.limites)]);
      bus.mostrar({ route_id: ruta!.route_id, sentido: claveSentido(), insignia: insignia(ruta!), trazo: dib.trazo, paradas: dib.paradas });
    }
  } else dibujarZonas();
  pintarBotonParadas();
  pintarAcciones86();
  if (!ruta) {
    document.querySelector('#det86')?.remove();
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
  pintar86(true);
  anotarParadas86();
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
function asegurarVisible(punto: L.LatLng, camion = false): void {
  if ((mapa as unknown as { _animatingZoom?: boolean })._animatingZoom) {
    mapa.once('zoomend', () => asegurarVisible(punto, camion));
    return;
  }
  mapa.invalidateSize();
  const m = document.querySelector<HTMLElement>('#mapa')!.getBoundingClientRect();
  const p = mapa.latLngToContainerPoint(punto);
  const arriba = barra.getBoundingClientRect().bottom - m.top + 24;
  const abajo = (fichaEl.hidden ? m.bottom : fichaEl.getBoundingClientRect().top) - m.top - 28;
  const izquierda = panelAbierto() ? hoja.getBoundingClientRect().right - m.left + 20 : 24;
  // D-80 H-12: acostado la ficha va a la izquierda y el camión (icono de 44 px) debe quedar a su lado, a la vista.
  // D-83 (2 dic 2026): lo mismo para una parada. Antes la parada usaba la regla del teléfono parado (la ficha abajo), tomaba
  // el borde de arriba de la ficha como límite de abajo y la empujaba bajo la barra (p2-i acostado 844 × 280).
  if (acostado.matches && !fichaEl.hidden) {
    const f = fichaEl.getBoundingClientRect();
    const libre = f.right - m.left + 16 + 22;
    const dxc = p.x < libre ? p.x - libre : p.x > m.width - 90 ? p.x - (m.width - 90) : 0;
    const dyc = p.y < arriba ? p.y - arriba : p.y > m.height - 70 ? p.y - (m.height - 70) : 0;
    if (dxc || dyc) mapa.panBy([dxc, dyc]);
    return;
  }
  // Revisión D-86 (p2-i a 320 px): la columna de botones (cerrar, fijar, ubicarme) baja más que el zoom y el círculo de v0.10; la
  // parada elegida queda a la izquierda de la columna, no debajo.
  const col = acciones86.getBoundingClientRect();
  const derecha = col.width && getComputedStyle(acciones86).visibility !== 'hidden' ? Math.min(m.width - 70, col.left - m.left - 22) : m.width - 70;
  const dx = p.x < izquierda ? p.x - izquierda : p.x > derecha ? p.x - derecha : 0;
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

// D-84 renglones 2 y 5: una parada del viaje de Calcula (o su etiqueta) abre la MISMA ficha de parada que en Rutas, sin elegir la
// ruta en Rutas (la consulta sigue en el mapa).
function abrirParadaDe(route_id: string, key: NombreSentidoDatos, orden: number, punto: { lat: number; lon: number }): void {
  const ruta = rutasPorId.get(route_id);
  const d = ruta && rutasUI.sentido(route_id, key);
  if (!ruta || !d) return;
  quitarPanelEnTelefono();
  chip.hidden = true;
  window.clearTimeout(encuadrePendiente);
  estUI.abrirParada(entradaFicha(ruta), key, d, orden);
  const ll = L.latLng(punto.lat, punto.lon);
  window.requestAnimationFrame(() => asegurarVisible(ll));
}

// D-84 renglón 1: lo que tapa el mapa, para encuadrar el viaje de Calcula en la parte que se ve. En computadora el menú flota a la
// izquierda (su ancho real: en Calcula se ensancha, renglón 8); en teléfono el menú se cierra para ver el mapa, así que no se descuenta
// y abajo va la barra «Ver indicaciones».
function rellenoCalcula(): { arriba: number; abajo: number; izq: number; der: number } {
  const m = document.querySelector<HTMLElement>('#mapa')!.getBoundingClientRect();
  const arriba = margenesFicha().arriba.y - 16;
  if (escritorio()) {
    const izq = panelAbierto() ? Math.max(0, hoja.getBoundingClientRect().right - m.left) : 0;
    return { arriba, abajo: 34, izq, der: 70 };
  }
  const alto = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--chip-alto')) || 60;
  return { arriba, abajo: 44 + alto + 8, izq: 0, der: 0 };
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

// D-80 O-05: un segundo toque muy rápido (≤ 60 ms) sobre lo que acaba de abrir el menú cae en el velo y lo cerraba. El velo no
// cierra el menú durante los primeros 120 ms (el segundo toque llega a los ≤ 60 ms): el resultado es el mismo que con un solo toque.
let panelAbiertoEn = 0;
function ponerPanel(abierto: boolean, enfocar = true): void {
  if (abierto && !panelAbierto()) panelAbiertoEn = performance.now();
  hoja.classList.toggle('cerrada', !abierto);
  app.classList.toggle('menu-abierto', abierto);
  // En computadora el mapa se recorre para quedar completo junto al menú.
  window.setTimeout(() => mapa.invalidateSize(), 320);
  hoja.toggleAttribute('inert', !abierto);
  velo.hidden = !abierto;
  chip.hidden = abierto || !(estado.ruta || viajeCalcula) || estUI.abierta();
  botonMenu.setAttribute('aria-expanded', String(abierto));
  // Computadora: el menú flota sobre el mapa (no lo recorre): se vuelve a encuadrar la ruta fuera de él.
  if (escritorio() && ultimaCaja && estado.ruta) encuadrar(ultimaCaja);
  if (abierto && enfocar) cerrarMenu.focus({ preventScroll: true });
}

hoja.toggleAttribute('inert', true);
botonMenu.addEventListener('click', () => ponerPanel(!panelAbierto()));
cerrarMenu.addEventListener('click', () => {
  ponerPanel(false);
  botonMenu.focus();
});
velo.addEventListener('click', () => {
  if (performance.now() - panelAbiertoEn < 120) return;
  ponerPanel(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && panelAbierto()) {
    ponerPanel(false);
    botonMenu.focus();
  } else if (e.key === 'Escape' && !bienvenida.hidden) {
    cerrarBienvenida(); // D-55: Esc también cierra la bienvenida
    botonMenu.focus({ preventScroll: true });
  } else if (e.key === 'Escape' && estUI.abierta()) {
    estUI.cerrar(); // D-80 H-15: Escape también cierra la ficha abierta
  }
  // D-80 H-15: con el menú o la bienvenida abiertos el foco se queda dentro (Tab y Mayús+Tab dan la vuelta).
  if (e.key === 'Tab') {
    const caja = !bienvenida.hidden ? bienvenida : panelAbierto() ? hoja : null;
    if (caja) atraparFoco(e, caja);
  }
});

const FOCALIZABLES = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
function atraparFoco(e: KeyboardEvent, caja: HTMLElement): void {
  const lista = [...caja.querySelectorAll<HTMLElement>(FOCALIZABLES)].filter((x) => x.getClientRects().length > 0 && getComputedStyle(x).visibility !== 'hidden');
  if (!lista.length) return;
  const primero = lista[0];
  const ultimo = lista[lista.length - 1];
  const activo = document.activeElement as HTMLElement | null;
  if (!activo || !caja.contains(activo) || activo === caja) {
    e.preventDefault();
    (e.shiftKey ? ultimo : primero).focus({ preventScroll: true });
  } else if (e.shiftKey && activo === primero) {
    e.preventDefault();
    ultimo.focus({ preventScroll: true });
  } else if (!e.shiftKey && activo === ultimo) {
    e.preventDefault();
    primero.focus({ preventScroll: true });
  }
}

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
// D-80 H-15: la bienvenida es modal: al abrir recibe el foco (ella misma, sin recuadro: la primera pantalla no cambia) y Tab no se sale de ella.
if (!bienvenida.hidden) bienvenida.focus({ preventScroll: true });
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
// --- (e) «¿A dónde quieres ir?» (D-53, 7) y «Calcula tu ruta» (D-72, v0.9 parte 5) ----------
// La búsqueda de destino, la parada sugerida, las indicaciones y el siguiente camión viven en calcula.ts (la maqueta
// aprobada de D-77); aquí solo se abre el menú en esa pestaña y se le presta lo que necesita.
const botonDestino = document.querySelector<HTMLButtonElement>('#boton-destino')!;
let calcula: Calcula | null = null;

botonDestino.innerHTML = `${ICONO_LUPA}<span>¿A dónde quieres ir?</span>`;
botonDestino.addEventListener('click', () => {
  ponerModo('calcula');
  ponerPanel(true, false);
  window.requestAnimationFrame(() => document.querySelector<HTMLInputElement>('#calc-destino')?.focus({ preventScroll: true }));
});

// El punto «Tú» en el mapa: uno solo, lo pone el círculo «mi ubicación» (D-61) y «Calcula tu ruta». La ubicación se usa
// aquí y no se envía a ningún lado: no hay ninguna petición de red con ella (regla 7).
let marcadorYo: L.Marker | null = null;
function ponerYo(yo: Punto, opciones?: { centrar?: boolean }): void {
  estado.yo = yo;
  if (marcadorYo && capaUbicacion.hasLayer(marcadorYo)) {
    marcadorYo.setLatLng([yo.lat, yo.lon]);
  } else {
    marcadorYo = L.marker([yo.lat, yo.lon], { icon: L.divIcon({ className: 'punto-yo', html: '<div class="yo"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }), title: 'Tú', alt: 'Tu ubicación', keyboard: false }).addTo(capaUbicacion);
  }
  calcula?.usarYo();
  cercana?.ponerYo(yo, opciones);
  // D-86: con la ubicación nueva, el detalle abierto dice tu parada y «a pie».
  if (estado.ruta) {
    pintar86();
    anotarParadas86();
  }
}

// Una lectura del GPS del teléfono (solo cuando la persona la pide).
function leerUbicacion(maxEdadMs = 60000): Promise<Punto> {
  return new Promise((ok, mal) => {
    if (!('geolocation' in navigator)) {
      mal(new Error('sin geolocalización'));
      return;
    }
    navigator.geolocation.getCurrentPosition((pos) => ok({ lat: pos.coords.latitude, lon: pos.coords.longitude }), mal, { enableHighAccuracy: true, timeout: 15000, maximumAge: maxEdadMs });
  });
}

// Para «Ver en el mapa» de Calcula: ir a una ruta, un sentido y una parada.
function irARuta(route_id: string, sentido: string, orden: number): void {
  if (!rutasPorId.has(route_id)) return;
  const vuelta = sentido === 'REGRESO' || sentido === 'vuelta';
  estado.ruta = null;
  elegirRuta(route_id, vuelta ? 'vuelta' : 'ida');
  ponerModo('rutas');
  if (orden) abrirParada(orden);
  else ponerPanel(true, false);
}

// --- Círculo «mi ubicación» (D-61, maqueta aprobada por Miguel, 21 nov 2026) -------
// Con el teléfono parado el zoom sube arriba a la derecha, abajo del botón de
// paradas, y debajo va este círculo (D-62 lo lleva también a acostado y a
// computadora). Usa la ubicación como «Buscar mi parada más cercana» (D-57):
// se queda en el teléfono, sin ninguna petición de red (regla 7).
const acostado = window.matchMedia(ACOSTADO);
const botonUbicame = document.createElement('button');
botonUbicame.type = 'button';
botonUbicame.id = 'ubicame';
botonUbicame.className = 'ubicame';
botonUbicame.title = 'Mi ubicación';
botonUbicame.setAttribute('aria-label', 'Mostrar mi ubicación en el mapa');
botonUbicame.innerHTML = ICONO_MI_UBICACION;
// D-86 renglón 5: columna de botones redondos a la derecha: cerrar (lo mismo que el × de D-84), fijar (PROPUESTA) y ubicarme (este
// mismo círculo «mi ubicación», no uno nuevo). Cerrar y fijar solo con una ruta en el mapa.
function botonAccion86(accion: string, svg: string, etiqueta: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn-accion';
  b.dataset.accion = accion;
  b.setAttribute('aria-label', etiqueta);
  b.title = etiqueta;
  b.innerHTML = svg;
  b.hidden = true;
  return b;
}
const acciones86 = document.createElement('div');
acciones86.className = 'acciones86';
acciones86.id = 'acciones';
const btnCerrar86 = botonAccion86('cerrar', ICONO_CERRAR86, 'Quitar la ruta del mapa');
btnCerrar86.addEventListener('click', () => elegirRuta(null));
const btnFijar86 = botonAccion86('fijar', ICONO_FIJAR, 'Fijar la ruta');
btnFijar86.addEventListener('click', () => {
  if (!estado.ruta) return;
  alternarFijada(estado.ruta.route_id);
  pintarAcciones86();
  cercana?.repintar();
});
botonUbicame.classList.add('btn-accion');
botonUbicame.dataset.accion = 'ubicarme';
acciones86.append(btnCerrar86, btnFijar86, botonUbicame);
L.DomEvent.disableClickPropagation(acciones86);
const ControlUbicame = L.Control.extend({ onAdd: () => acciones86 });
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

// Lo que hace el círculo «mi ubicación» y también la pastilla «Activa tu ubicación» de D-79 (la misma acción, no otra).
function ubicarmeEnMapa(): void {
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
    // D-80 H-14: tocar «mi ubicación» pide una lectura nueva (no la guardada hasta 60 s); la cápsula y el tablero se recalculan en ponerYo.
    // Sigue siendo una lectura por toque: no hay seguimiento continuo.
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
  );
}
botonUbicame.addEventListener('click', ubicarmeEnMapa);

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
// D-80 H-12: al girar el teléfono con la ficha del camión abierta, el mapa se recorre para que el camión quede libre (no bajo la ficha).
acostado.addEventListener('change', () => {
  window.setTimeout(() => {
    const s = estUI.sesion();
    if (!s || s.modo !== 'bus' || !s.info) return;
    mapa.invalidateSize();
    asegurarVisible(L.latLng(s.info.ll[0], s.info.ll[1]), true);
  }, 350);
});

// --- D-79 (aprobada por Miguel, 27 nov 2026): «Tu parada más cercana» ----------------------------------------------------
// Sin ubicación: la pastilla «Activa tu ubicación» bajo el buscador (hace lo mismo que el círculo). Con ella: la cápsula y su
// tablero. NUNCA se pide el permiso al abrir: solo si ya está concedido (la API de permisos lo dice sin diálogo) se lee la
// posición al arrancar; en cualquier otro caso se espera a que la persona toque la pastilla o el círculo.
cercana = montarCercana({
  mapa,
  app,
  config,
  trazos: () => trazos,
  menu: (id) => {
    const r = rutasPorId.get(id);
    return r ? { insignia: insignia(r), nombre: r.nombre } : undefined;
  },
  colorRuta: (id) => {
    const c = colores.get(id);
    return c ? { fondo: c.fondo, texto: c.texto } : undefined;
  },
  irARuta,
  escritorio,
  acostado,
  ficha: fichaEl,
  hayRuta: () => !!estado.ruta,
  // Al abrir o plegar el tablero, la ruta elegida se vuelve a encuadrar fuera de él.
  alCambiar: () => {
    if (ultimaCaja && estado.ruta) encuadrar(ultimaCaja);
  },
  cerrarPanel: () => ponerPanel(false, false),
  pedir: ubicarmeEnMapa,
  ahora: ahoraSJR,
  // D-86: la fila de «Cerca de ti» abre el detalle de la ruta en ese sentido (renglón 3).
  abrirDetalle: (route_id, key) => {
    if (!rutasPorId.has(route_id)) return;
    estado.ruta = null;
    elegirRuta(route_id, key === 'REGRESO' ? 'vuelta' : 'ida');
    ponerModo('rutas');
    ponerPanel(true, false);
  },
  ocultarHoja: () => !!estado.ruta || !!viajeCalcula || panelAbierto() || estUI.abierta() || !bienvenida.hidden,
});
// D-80 R-03: por el espacio real, no por un alto fijo. Si el aviso de la ruta («Ver detalle») se encimaría con el zoom, «mi ubicación» o el
// tablero, el aviso se aparta; si los controles se encimarían con el tablero abierto, se apartan los controles (vuelven al plegar).
const choca = (a: DOMRect, b: DOMRect): boolean => a.width > 0 && b.width > 0 && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
function acomodarEncimados(): void {
  app.classList.remove('chip-aparta', 'controles-aparte');
  const caja = document.querySelector<HTMLElement>('#cercana .cn-caja');
  const zoom = document.querySelector<HTMLElement>('.leaflet-control-zoom');
  const rc = caja && !caja.hidden && getComputedStyle(raizCercana()).visibility !== 'hidden' ? caja.getBoundingClientRect() : null;
  const ctl = [zoom, acciones86].filter((e): e is HTMLElement => !!e).map((e) => e.getBoundingClientRect());
  if (rc && ctl.some((r) => choca(r, rc))) app.classList.add('controles-aparte');
  // D-86 A1: la hoja «Cerca de ti» subida tampoco se encima con el zoom ni con la columna de botones.
  cercana?.acomodarHoja();
  const h86 = document.querySelector<HTMLElement>('#cerca.hoja-cerca');
  if (h86 && !h86.hidden && ctl.some((r) => choca(r, h86.getBoundingClientRect()))) app.classList.add('controles-aparte');
  if (!chip.hidden && getComputedStyle(chip).display !== 'none') {
    const rch = chip.getBoundingClientRect();
    const otros = app.classList.contains('controles-aparte') ? [] : ctl;
    if (rc) otros.push(rc);
    if (otros.some((r) => choca(r, rch))) app.classList.add('chip-aparta');
  }
}
const raizCercana = (): HTMLElement => document.querySelector<HTMLElement>('#cercana')!;
window.setInterval(acomodarEncimados, 250);
window.addEventListener('resize', acomodarEncimados);
// Revisión D-86 (d62 t2): al girar, se vuelve a medir después de mover los controles; si no, la hoja de A1 «chocaba» con la columna
// en su lugar anterior y «mi ubicación» se escondía hasta la siguiente revisión (250 ms).
acostado.addEventListener('change', acomodarEncimados);

if ('permissions' in navigator) {
  navigator.permissions
    .query({ name: 'geolocation' })
    .then((permiso) => {
      if (permiso.state !== 'granted') return;
      return leerUbicacion().then((yo) => ponerYo(yo, { centrar: true }));
    })
    .catch(() => undefined);
}

// D-81: la parada más cercana al destino (Calcula, sin ruta directa): cierra el menú en el teléfono, centra el mapa y abre su ficha.
// Carreras (lección 16): si hay un acercamiento animado en curso se espera a que termine; y cuando el menú acaba de cerrarse (el mapa
// se vuelve a medir a los 320 ms) se revisa una vez que la ficha siga a la vista.
let turnoVerEnMapa = 0;
function verEnMapa(p: Punto, titulo: string, lineas: string[]): void {
  const turno = ++turnoVerEnMapa;
  quitarPanelEnTelefono();
  const ficha = fichaConMargenes(260);
  ficha.options.autoPan = false;
  ficha.setContent(() => cajaFicha(titulo, lineas, (_, linea) => linea.includes('POR VERIFICAR')));
  const r = (e: Element) => e.getBoundingClientRect();
  const lienzo = document.querySelector<HTMLElement>('#mapa')!;
  const colocar = (): void => {
    if (turno !== turnoVerEnMapa) return;
    if ((mapa as unknown as { _animatingZoom?: boolean })._animatingZoom) {
      mapa.once('zoomend', colocar);
      return;
    }
    mapa.stop();
    mapa.invalidateSize({ animate: false, pan: false });
    mapa.setView([p.lat, p.lon], Math.max(17, mapa.getZoom()), { animate: false });
    ficha.setLatLng([p.lat, p.lon]).openOn(mapa);
    // La ficha no queda bajo el menú abierto, la barra, el zoom, «mi ubicación» ni el tablero de D-79: el mapa se recorre lo justo.
    const c = r(ficha.getElement()!);
    const m = r(lienzo);
    const izq = (panelAbierto() ? Math.max(m.left, r(hoja).right) : m.left) + 8;
    const dx = Math.max(0, izq - c.left);
    let tope = m.top + margenesFicha().arriba.y - 8;
    for (const e of document.querySelectorAll('.leaflet-control-zoom, #ubicame, #cercana .cn-caja, #cercana button')) {
      const k = r(e);
      if (k.height && k.right > c.left + dx && k.left < c.right + dx && k.bottom + 8 > tope && k.top < c.bottom) tope = k.bottom + 8;
    }
    const dy = Math.max(0, Math.min(tope - c.top, m.bottom - 60 - c.bottom));
    if (dx || dy) mapa.panBy([-dx, -dy], { animate: false });
  };
  colocar();
  window.setTimeout(() => {
    if (turno !== turnoVerEnMapa || !ficha.isOpen()) return;
    const c = r(ficha.getElement()!);
    const m = r(lienzo);
    if (c.top < m.top || c.bottom > m.bottom || c.left < m.left || c.right > m.right) colocar();
  }, 420);
}

// --- Arranque ------------------------------------------------------------------
cargarDatos()
  .then((datos) => {
    rutas = datos.rutas;
    rutasPorId = new Map(rutas.map((r) => [r.route_id, r]));
    // D-56 fase 2: los lugares de OSM (archivo ya guardado). Si no se pueden leer, Calcula sigue con los de inicio y fin de ruta.
    const lugaresOSM = cargarLugares()
      .then((osm) => osm.lugares)
      .catch((error: unknown) => {
        console.error(error);
        return [];
      });
    // D-77 v0.9: trazos y configuración del estimador (archivos ya construidos). Al llegar, si ya hay
    // una ruta elegida se vuelve a pintar con ellos, y se monta «Calcula tu ruta» (parte 5).
    Promise.all([cargarTrazos(), cargarEstimador(), lugaresOSM])
      .then(([t, c, osm]) => {
        trazos = t;
        Object.assign(config, c);
        if (estado.ruta) mostrarRuta();
        pintarBotonParadas();
        cercana?.refrescar();
        calcula = montarCalcula(document.querySelector<HTMLElement>('#calcula-contenedor')!, {
          mapa,
          rutas: t.rutas,
          etiqueta: t.etiqueta,
          config,
          zonas: catalogo(rutas).map((z) => ({ lugar: z.lugar, lat: z.lat, lon: z.lon })),
          lugares: osm,
          colorRuta: (id) => colores.get(id),
          // D-84: lo que Calcula pide al resto de la app (renglones 1 a 4).
          quitarRutaDeRutas: () => {
            if (estado.ruta) elegirRuta(null);
          },
          hayRutaEnRutas: () => !!estado.ruta,
          alParadaViaje: (route_id, sentido, orden, punto) => abrirParadaDe(route_id, sentido, orden, punto),
          verViaje: () => {
            if (!escritorio()) ponerPanel(false, false);
          },
          alViaje: (v) => {
            viajeCalcula = v;
            if (!estado.ruta) ponerChip(null);
            chip.hidden = !chipVisible();
          },
          relleno: rellenoCalcula,
          ubicar: async () => {
            const yo = await leerUbicacion();
            ponerYo(yo);
            return yo;
          },
          yo: () => estado.yo,
          ahora: ahoraSJR,
          verEnMapa,
        });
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
// Maqueta D-86: sin service worker (como D-81, D-83 y D-84).
