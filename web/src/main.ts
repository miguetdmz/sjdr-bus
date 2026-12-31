// SJDR Bus · Orquestador principal de la aplicación (v0.13 · Look & Feel MIDOT Lab).
import 'leaflet/dist/leaflet.css';
import './fuentes.css';
import './estilos.css';
import L from 'leaflet';
import { iniciarAnalitica, registrarEvento } from './analitica';
import { avisosVigentes, cargarAvisos, crearBannerAvisos, type AvisoComunitario } from './avisos';
import { montarAutobus } from './autobus';
import { montarCalcula, type Calcula } from './calcula';
import { minAPie, montarCercana, type Cercana } from './cercana';
import { cargarEstimador, type Config } from './config';
import { cargarDatos, cargarLugares, catalogoZonas, type NombreSentido, type Ruta } from './datos';
import { el } from './dom';
import { alertaUltimoCamion, esFueraDeHorario, esLlegando, horarioDeMotivo, insumos, posicionesBuses, TEXTO_LLEGANDO } from './estimador';
import { contenidoBotonReportar, montarFeedback } from './feedback';
import { montarFicha } from './ficha-est';
import type { Punto } from './geo';
import { ahoraSJR } from './hora';
import { ICONO_LUPA, ICONO_RELOJ, camioncito } from './iconos';
import { activarMagnetico, activarSpotlight, animarContador, animarDecode, pulsarConfirmacion } from './lab-motion';
import { crearMapaBase, escritorio, leerUbicacion } from './mapa-base';
import { montarMarcasMidot } from './midot-marca';
import { contenidoBotonIniciarViaje, montarModoViaje, type ControlModoViaje } from './modo-viaje';
import { montarPanelNav } from './panel-nav';
import { montarRutas } from './rutas-mapa';
import { ponerColor } from './tarjeta-ruta';
import { colorTarjeta, insignia, type ColorTarjeta } from './tarjetas';
import { montarTema, temaInicial } from './tema';
import {
  ICONO_FIJAR,
  ICONO_INFO,
  alternarFijada,
  deslizable,
  destinoDe,
  entrar,
  esFijada,
  insigniaRuta,
  otroSentido,
  paradaMasCercanaDeSentido,
  proximasSalidas,
  puntosSentido,
} from './transit-ui';
import { cargarTrazos, type DatosTrazos, type NombreSentidoDatos } from './trazos';
import { zonasRuta } from './zonas';

const SVG_PIE =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="4.5" r="1.8"/><path d="M12 8.5 9 12l3 3-1 6M12 8.5l3 3 3 1M9 12l-3 2"/></svg>';
const SVG_UBIC =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>';
const SVG_COMPARTIR =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 8 5-5 5 5"/><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>';

// --- Referencias de elementos raíz -------------------------------------------
const app = document.querySelector<HTMLElement>('.app')!;
const barra = document.querySelector<HTMLElement>('#barra')!;
const hoja = document.querySelector<HTMLElement>('#hoja')!;
const chip = document.querySelector<HTMLElement>('#chip-ruta')!;
const fichaEl = document.querySelector<HTMLElement>('#ficha-est')!;
const avisoUbicacion = document.querySelector<HTMLElement>('#aviso-ubicacion')!;
const avisoOffline = document.querySelector<HTMLElement>('#aviso-offline')!;
const botonTema = document.querySelector<HTMLButtonElement>('#boton-tema')!;
const botonDestino = document.querySelector<HTMLButtonElement>('#boton-destino')!;
const selectorVisual = document.querySelector<HTMLElement>('#selector-visual')!;
const rutaElegida = document.querySelector<HTMLElement>('#ruta-elegida')!;
const detalleTransit = document.querySelector<HTMLElement>('#detalle-transit')!;
const datosDetalle = document.querySelector<HTMLElement>('#detalle-datos')!;
const segmento = document.querySelector<HTMLElement>('#segmento')!;
const subIda = document.querySelector<HTMLElement>('#sub-ida')!;
const subVuelta = document.querySelector<HTMLElement>('#sub-vuelta')!;
const cuerpoHoja = hoja.querySelector<HTMLElement>('.hoja-cuerpo')!;
const botonFijar = document.querySelector<HTMLButtonElement>('#fijar-ruta')!;
const botonCompartir = document.querySelector<HTMLButtonElement>('#compartir-ruta')!;
const botonAcerca = document.querySelector<HTMLButtonElement>('#boton-acerca')!;
const modalAcerca = document.querySelector<HTMLElement>('#modal-acerca')!;
const cerrarAcerca = document.querySelector<HTMLButtonElement>('#cerrar-acerca')!;
const botonReportarRuta = document.querySelector<HTMLButtonElement>('#reportar-ruta')!;
const botonReportarAcerca = document.querySelector<HTMLButtonElement>('#boton-reportar-acerca')!;
const modalReportar = document.querySelector<HTMLElement>('#modal-reportar')!;
const reportarCuerpo = document.querySelector<HTMLElement>('#reportar-cuerpo')!;
const avisoRuta = document.querySelector<HTMLElement>('#aviso-ruta')!;
const botonIniciarViaje = document.querySelector<HTMLButtonElement>('#iniciar-viaje')!;
const modoViajeEl = document.querySelector<HTMLElement>('#modo-viaje')!;

botonDestino.innerHTML = `${ICONO_LUPA}<span>¿A dónde quieres ir?</span>`;
botonCompartir.innerHTML = `${SVG_COMPARTIR}<span>Compartir</span>`;
botonIniciarViaje.innerHTML = contenidoBotonIniciarViaje();
botonReportarRuta.innerHTML = contenidoBotonReportar('Horario, parada o desvío · anónimo');
botonReportarAcerca.innerHTML = contenidoBotonReportar('Horario, parada o sugerencia · anónimo');
const feedback = montarFeedback(modalReportar, reportarCuerpo);
activarSpotlight(botonDestino);
activarMagnetico(botonDestino, 5);
activarMagnetico(botonFijar, 5);
activarMagnetico(botonCompartir, 4);
activarMagnetico(botonTema, 4);
montarMarcasMidot();

// --- Estado compartido -------------------------------------------------------
const estado: { ruta: Ruta | null; sentido: NombreSentido; yo: Punto | null } = { ruta: null, sentido: 'ida', yo: null };
let rutas: Ruta[] = [];
let rutasPorId = new Map<string, Ruta>();
const colores = new Map<string, ColorTarjeta>();
let trazos: DatosTrazos | null = null;
const config: Config = {};
let avisos: AvisoComunitario[] = [];
let viajeCalcula: { route_id: string; sentido: 'IDA' | 'REGRESO'; insignia: string; nombre: string } | null = null;
let cercana: Cercana | null = null;
let calcula: Calcula | null = null;
let modoViaje: ControlModoViaje | null = null;

// 6 · Los datos pueden tardar o fallar: la lista, el detalle, «Cerca de ti» y Calcula lo dicen igual y con el mismo botón.
let carga: 'cargando' | 'falla' | 'lista' = 'cargando';
const CARGA_ID = 'reintentar-carga';
function estadoCarga(que: string): HTMLElement | null {
  if (carga === 'lista') return null;
  const caja = el('div', `estado-carga ${carga}`);
  caja.setAttribute('role', carga === 'falla' ? 'alert' : 'status');
  if (carga === 'cargando') {
    caja.append(el('b', undefined, `Cargando ${que}…`));
    return caja;
  }
  caja.append(el('b', undefined, `No se pudieron cargar las ${que}`), el('p', undefined, 'Revisa tu internet y vuelve a intentar.'));
  const b = el('button', 'btn-reintentar', 'Reintentar');
  b.type = 'button';
  b.dataset.acc = CARGA_ID;
  caja.append(b);
  return caja;
}

let primeraCerca: { route_id: string; sentido: NombreSentidoDatos } | null = null;

const claveSentido = (): NombreSentidoDatos => (estado.sentido === 'ida' ? 'IDA' : 'REGRESO');
const entradaFicha = (r: Ruta) => ({ route_id: r.route_id, insignia: insignia(r), nombre: r.nombre });

// --- Módulos base: navegación y mapa -----------------------------------------
const nav = montarPanelNav({
  app,
  hoja,
  escritorio,
  alCambiarPanel: (abierto) => {
    window.setTimeout(() => mapaBase.mapa.invalidateSize(), 320);
    chip.hidden = !chipVisible();
    cercana?.pintar();
    if (abierto && estado.ruta) mapaBase.reencuadrar();
    window.requestAnimationFrame(mapaBase.acomodarEncimados);
  },
  hayFichaAbierta: () => estUI.abierta(),
  cerrarFicha: () => estUI.cerrar(),
  alElegirRuta: (id) => elegirRuta(id),
  alCerrarDetalleEnMapa: () => elegirRuta(null),
});

const quitarPanelEnTelefono = (): void => {
  if (nav.panelAbierto() && !escritorio()) nav.ponerPanel(false, false);
};

const mapaBase = crearMapaBase({
  app,
  barra,
  hoja,
  chip,
  fichaEl,
  avisoUbicacion,
  temaInicial: temaInicial(),
  panelAbierto: nav.panelAbierto,
  cerrarPanelEnTelefono: quitarPanelEnTelefono,
  ocupacionCercana: () => cercana?.ocupa() ?? null,
  alUbicar: (yo) => {
    cercana?.ponerReferencia(null);
    calcula?.volverAGps();
    ponerYo(yo);
  },
});
const { mapa } = mapaBase;

// --- Rutas, ficha de parada y autobús estimado -------------------------------
const rutasUI = montarRutas({ mapa, config, trazos: () => trazos, alParada: (orden) => abrirParada(orden) });
const rutaConTrazo = (): boolean => !!estado.ruta && rutasUI.sentido(estado.ruta.route_id, claveSentido())?.estado === 'con trazo';

const bus = montarAutobus({
  mapa,
  config,
  ahora: ahoraSJR,
  alToque: (info) => {
    const ruta = estado.ruta;
    if (!ruta && primeraCerca) {
      irARuta(primeraCerca.route_id, primeraCerca.sentido, 0);
      return;
    }
    const d = ruta && rutasUI.sentido(info.route_id, info.sentido);
    if (!ruta || !d) return;
    quitarPanelEnTelefono();
    chip.hidden = true;
    estUI.abrirBus(entradaFicha(ruta), claveSentido(), d, info);
    window.requestAnimationFrame(() => mapaBase.asegurarVisible(L.latLng(info.ll[0], info.ll[1])));
  },
});

const estUI = montarFicha({
  cont: fichaEl,
  config,
  ahora: ahoraSJR,
  colorRuta: (id) => colores.get(id),
  alCerrar: () => {
    rutasUI.resaltar(null);
    chip.hidden = !chipVisible();
    cercana?.pintar();
    window.requestAnimationFrame(mapaBase.acomodarEncimados);
  },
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
          nav.ponerModo('calcula');
          nav.ponerPanel(true);
        },
      };
    }
    if (!ruta || s.entrada.route_id !== ruta.route_id) return null;
    return {
      texto: 'Ver ruta',
      etiqueta: `Ver detalle de la ruta ${insignia(ruta)}`,
      ir: () => {
        estUI.cerrar();
        nav.ponerModo('rutas');
        nav.ponerPanel(true, false);
      },
    };
  },
});

const chipVisible = (): boolean =>
  !!(estado.ruta || viajeCalcula) && !nav.panelAbierto() && !estUI.abierta() && !modoViaje?.activo();

modoViaje = montarModoViaje({
  contenedor: modoViajeEl,
  mapa,
  yo: () => estado.yo,
  alCambiar: (activo) => {
    if (activo) {
      estUI.cerrarSinAviso();
      nav.ponerPanel(false, false);
    }
    chip.hidden = !chipVisible();
    cercana?.pintar();
    if (estado.ruta) mapaBase.reencuadrar();
    window.requestAnimationFrame(mapaBase.acomodarEncimados);
  },
});

botonIniciarViaje.addEventListener('click', () => {
  const ruta = estado.ruta;
  if (!ruta) return;
  const d = rutasUI.sentido(ruta.route_id, claveSentido());
  if (!d || d.paradas.length < 2) return;
  registrarEvento('modo_viaje_inicio', { ruta: insignia(ruta) });
  modoViaje?.iniciar({
    route_id: ruta.route_id,
    insignia: insignia(ruta),
    color: colores.get(ruta.route_id),
    sentidoEtiqueta: estado.sentido === 'ida' ? 'Ida' : 'Vuelta',
    paradas: d.paradas,
  });
});

// --- Botón de Modo Claro / Oscuro (Pizarra Teal) -----------------------------
montarTema(botonTema, (tema) => {
  mapaBase.ponerTema(tema);
  pulsarConfirmacion(botonTema);
  if (estado.ruta) mostrarRuta();
  else cercana?.redibujarPrimera();
});

// --- Controles de detalle: volver, fijar y cambiar sentido -------------------
document.querySelector<HTMLButtonElement>('#cambiar-ruta')!.addEventListener('click', () => elegirRuta(null));

function pintarBotonFijar(): void {
  const ruta = estado.ruta;
  if (!ruta) return;
  const fija = esFijada(ruta.route_id);
  botonFijar.setAttribute('aria-pressed', String(fija));
  botonFijar.innerHTML = `${ICONO_FIJAR}<span>${fija ? 'Fijada' : 'Fijar'}</span>`;
  botonFijar.setAttribute('aria-label', fija ? `Quitar ${insignia(ruta)} de fijadas` : `Fijar ${insignia(ruta)} como favorita`);
}

botonFijar.addEventListener('click', () => {
  if (!estado.ruta) return;
  alternarFijada(estado.ruta.route_id);
  pintarBotonFijar();
  pulsarConfirmacion(botonFijar);
  nav.pintarRecientes();
  cercana?.pintar();
});

// --- Enlace compartible (?ruta=U-001&sentido=ida) y botón Compartir ----------
const urlDeRuta = (ruta: Ruta, sentido: NombreSentido): string => {
  const u = new URL(window.location.href);
  u.searchParams.set('ruta', ruta.route_id);
  u.searchParams.set('sentido', sentido);
  return u.toString();
};

let urlLista = false;
function sincronizarUrlRuta(ruta: Ruta | null, sentido: NombreSentido): void {
  if (!urlLista) return;
  try {
    const u = new URL(window.location.href);
    if (ruta) {
      u.searchParams.set('ruta', ruta.route_id);
      u.searchParams.set('sentido', sentido);
    } else {
      u.searchParams.delete('ruta');
      u.searchParams.delete('sentido');
    }
    window.history.replaceState(null, '', u.pathname + u.search + u.hash);
  } catch {
    // En entornos sin History API mutable, no interrumpir.
  }
}

let timerCompartir: number | undefined;
function avisarCopiado(): void {
  window.clearTimeout(timerCompartir);
  botonCompartir.classList.add('copiado');
  botonCompartir.innerHTML = '<span>✓ Copiado</span>';
  pulsarConfirmacion(botonCompartir);
  timerCompartir = window.setTimeout(() => {
    botonCompartir.classList.remove('copiado');
    botonCompartir.innerHTML = `${SVG_COMPARTIR}<span>Compartir</span>`;
  }, 1800);
}

botonCompartir.addEventListener('click', async () => {
  const ruta = estado.ruta;
  if (!ruta) return;
  const url = urlDeRuta(ruta, estado.sentido);
  const titulo = `SJDR Bus · ${insignia(ruta)} (${ruta.nombre})`;
  const texto = `Mira la ruta ${insignia(ruta)} (${estado.sentido === 'ida' ? 'Ida' : 'Vuelta'}) en SJDR Bus:`;
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: titulo, text: texto, url });
      return;
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
    }
  }
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(url);
  } catch {
    // Fallback silencioso si el navegador restringe el portapapeles en HTTP local.
  }
  avisarCopiado();
});

// --- Modal «Acerca de SJDR Bus» ----------------------------------------------
function abrirAcerca(): void {
  modalAcerca.hidden = false;
  cerrarAcerca.focus();
}
function cerrarModalAcerca(): void {
  if (modalAcerca.hidden) return;
  modalAcerca.hidden = true;
  botonAcerca.focus();
}
botonAcerca.addEventListener('click', abrirAcerca);
cerrarAcerca.addEventListener('click', cerrarModalAcerca);
modalAcerca.addEventListener('click', (e) => {
  if (e.target === modalAcerca) cerrarModalAcerca();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modalAcerca.hidden) cerrarModalAcerca();
});

botonReportarRuta.addEventListener('click', () => {
  const etiqueta = estado.ruta
    ? `${insignia(estado.ruta)} · ${estado.sentido === 'ida' ? 'Ida' : 'Vuelta'}`
    : 'General';
  feedback.abrir(etiqueta, botonReportarRuta);
});
botonReportarAcerca.addEventListener('click', () => {
  cerrarModalAcerca();
  feedback.abrir('General', botonAcerca);
});

// --- Aviso discreto cuando el teléfono se queda sin señal (PWA offline) ------
const actualizarRed = (): void => {
  avisoOffline.hidden = navigator.onLine !== false;
};
actualizarRed();
window.addEventListener('online', actualizarRed);
window.addEventListener('offline', actualizarRed);

function leerMinutoActual(): number | undefined {
  const txt = detalleTransit.querySelector<HTMLElement>('.prox86-1 .prox86-min')?.textContent ?? '';
  const m = txt.match(/\d+/);
  return m ? Number(m[0]) : undefined;
}

function cambiarSentido(nuevo: NombreSentido, acercarParada = false): void {
  if (!estado.ruta) return;
  const minPrevio = leerMinutoActual();
  estado.sentido = nuevo;
  segmento.querySelector<HTMLInputElement>(`input[value="${nuevo}"]`)!.checked = true;
  mostrarRuta(acercarParada, { animarSentido: true, minPrevio });
}

segmento.addEventListener('change', () => {
  const marcado = segmento.querySelector<HTMLInputElement>('input[name="sentido"]:checked');
  cambiarSentido(marcado?.value === 'vuelta' ? 'vuelta' : 'ida', true);
});

// Tarjeta principal estilo Transit (D-86): insignia B2, → destino, 2 puntos + swipe y próximas 3 salidas.
function pintarTarjetaTransit(ruta: Ruta, opciones?: { animarSentido?: boolean; minPrevio?: number }): void {
  detalleTransit.replaceChildren();
  const key = claveSentido();
  const otro = otroSentido(key);
  const otroNombreSentido: NombreSentido = otro === 'IDA' ? 'ida' : 'vuelta';
  const d = rutasUI.sentido(ruta.route_id, key);
  const tieneOtro = !!rutasUI.sentido(ruta.route_id, otro);

  const cab = el('div', 'det86-cab');
  const lado = el('div', 'det86-lado');
  lado.append(insigniaRuta(insignia(ruta), 'g', colores.get(ruta.route_id)));
  if (tieneOtro) {
    lado.append(
      puntosSentido(key, destinoDe(ruta.nombre, otro), () => {
        cambiarSentido(otroNombreSentido, true);
        entrar(detalleTransit, -1);
      }),
    );
  }

  const txt = el('div', 'det86-txt');
  const textoDestino = `→ ${destinoDe(ruta.nombre, key)}`;
  const destEl = el('h2', 'det86-destino', textoDestino);
  if (opciones?.animarSentido) animarDecode(destEl, textoDestino);
  txt.append(destEl);

  const cercanaParada = d ? paradaMasCercanaDeSentido(d.paradas, estado.yo) : null;
  if (cercanaParada) {
    txt.append(el('span', 'det86-parada', cercanaParada.parada.nombre));
    const pie = el('span', 'det86-pie');
    pie.innerHTML = `${SVG_PIE}<span>a pie ${minAPie(cercanaParada.metros)} min</span>`;
    txt.append(pie);
  } else if (!estado.yo) {
    const btnUbic = el('button', 'det86-ubic');
    btnUbic.type = 'button';
    btnUbic.innerHTML = `${SVG_UBIC}<span>Ver mi parada cercana</span>`;
    btnUbic.addEventListener('click', () => mapaBase.ubicarmeEnMapa());
    txt.append(btnUbic);
  } else if (d?.paradas.length) {
    txt.append(el('span', 'det86-parada', `Desde ${d.paradas[0].nombre}`));
  }

  cab.append(lado, txt);
  detalleTransit.append(cab);

  // v0.21 (D-97 · Pieza 1): Avisos y desvíos comunitarios vigentes (0 px si no hay avisos activos).
  avisoRuta.replaceChildren();
  const bannerAvisos = crearBannerAvisos(avisosVigentes(avisos, ahoraSJR(), ruta.route_id));
  if (bannerAvisos) avisoRuta.append(bannerAvisos);

  // v0.21 (D-97 · Pieza 2): Alerta de último camión cuando falta <= 60 min para el cierre.
  const ultimo = alertaUltimoCamion(config, ruta.route_id, key, ahoraSJR());
  if (ultimo) {
    const ult = el('div', 'ultimo-camion-badge');
    ult.setAttribute('role', 'status');
    ult.innerHTML = `${ICONO_RELOJ.replace('width="18" height="18"', 'width="15" height="15"')}<span>Último camión · ~${ultimo.horaCierre}</span>`;
    detalleTransit.append(ult);
  }

  // v0.21 (D-97 · Pieza 4): botón Modo Viaje paso a paso si hay al menos 2 paradas.
  botonIniciarViaje.hidden = !(d && d.paradas.length >= 2);

  // Tarjetas horizontales de próximas salidas (hasta 3).
  const proxWrap = el('div', 'proximos86');
  const nParadas = d?.paradas.length ?? 0;
  const ordenBase = cercanaParada ? cercanaParada.parada.orden : 1;
  const { base, salidas } = nParadas
    ? proximasSalidas(config, ruta.route_id, key, nParadas, ordenBase, ahoraSJR(), 3)
    : { base: null, salidas: [] };

  if (salidas.length) {
    salidas.forEach((sal, idx) => {
      const card = el('div', idx === 0 ? 'prox86 prox86-1' : 'prox86');
      if (idx === 0) activarSpotlight(card);
      card.append(el('span', 'prox86-rotulo', idx === 0 ? 'Próximo' : idx === 1 ? 'Siguiente' : 'Después'));
      const llega = esLlegando(sal.min);
      const minEl = el('strong', 'prox86-min', llega ? TEXTO_LLEGANDO : `≈ ${Math.round(sal.min)} min`);
      if (idx === 0 && !llega) animarContador(minEl, opciones?.minPrevio ?? 0, sal.min, '≈ ', ' min');
      card.append(minEl);
      card.append(el('span', 'prox86-hora', sal.hora));
      if (!cercanaParada && idx === 0) card.append(el('span', 'prox86-desde', 'desde el inicio'));
      const chips = el('span', 'chips86');
      chips.append(el('span', 'px-chip px-estimado', 'ESTIMADO'));
      if (sal.tipo === 'EJEMPLO') chips.append(el('span', 'px-chip px-ejemplo', 'EJEMPLO'));
      card.append(chips);
      proxWrap.append(card);
    });
  } else {
    const sin = el('div', 'prox86 prox86-sin');
    const titulo = esFueraDeHorario(base) ? 'Fuera de horario' : 'Sin horarios aún';
    const sub = esFueraDeHorario(base)
      ? `Servicio estimado ${horarioDeMotivo(base) ?? ''}`.trim()
      : 'Aún estamos midiendo tiempos de esta ruta en campo.';
    sin.append(el('b', 'prox86-titular', titulo), el('span', 'prox86-desde', sub));
    proxWrap.append(sin);
  }
  detalleTransit.append(proxWrap);
}

// Swipe horizontal sobre la tarjeta del detalle para cambiar Ida/Vuelta.
deslizable(detalleTransit, () => {
  const ruta = estado.ruta;
  if (!ruta) return;
  const otro = otroSentido(claveSentido());
  if (!rutasUI.sentido(ruta.route_id, otro)) return;
  cambiarSentido(otro === 'IDA' ? 'ida' : 'vuelta', true);
  return detalleTransit;
});

// --- Chip inferior compacto (cuando el usuario cierra la hoja) ---------------
function crearChipBase(route_id: string, ins: string, titulo: string, subtexto: string, btnId: string, btnTxt: string, alVer: () => void): void {
  const placa = el('span', 'placa');
  const color = colores.get(route_id);
  if (color) ponerColor(placa, color);
  placa.innerHTML = camioncito(ins);
  const nombre = el('span', 'nombre-chip', titulo);
  nombre.append(el('small', undefined, subtexto));
  const ver = el('button', 'ver', btnTxt);
  ver.type = 'button';
  ver.id = btnId;
  ver.setAttribute('aria-controls', 'hoja');
  ver.addEventListener('click', alVer);
  chip.append(placa, nombre, ver);
}

function ponerChip(ruta: Ruta | null): void {
  chip.replaceChildren();
  delete chip.dataset.modo;
  if (!ruta) {
    if (viajeCalcula) {
      chip.dataset.modo = 'calcula';
      crearChipBase(
        viajeCalcula.route_id,
        viajeCalcula.insignia,
        viajeCalcula.nombre,
        `Calcula tu ruta · ${viajeCalcula.sentido === 'IDA' ? 'Ida' : 'Vuelta'} · ESTIMADO`,
        'ver-indicaciones',
        'Ver indicaciones',
        () => {
          nav.ponerModo('calcula');
          nav.ponerPanel(true);
        },
      );
    }
    return;
  }
  crearChipBase(
    ruta.route_id,
    insignia(ruta),
    ruta.nombre,
    `${estado.sentido === 'ida' ? 'Ida' : 'Vuelta'} · ESTIMADO`,
    'ver-detalle',
    'Ver ruta',
    () => {
      nav.ponerModo('rutas');
      nav.ponerPanel(true, false);
    },
  );
}

// --- Bloque de estado del autobús (sin jerga técnica en primera línea) -------
let estadoBus: HTMLElement | null = null;

function textoEstadoBus(): string {
  const ruta = estado.ruta;
  if (!ruta) return '';
  const d = rutasUI.sentido(ruta.route_id, claveSentido());
  if (!d || d.estado !== 'con trazo') return '';
  const ahora = ahoraSJR();
  const ins = insumos(config, ruta.route_id, claveSentido());
  if (ins.falta?.length) return '';
  const n = posicionesBuses({ config, route_id: ruta.route_id, sentido: claveSentido(), ahora }).length;
  if (n === 0) return 'Sin autobuses estimados en ruta en este momento.';
  const hhmm = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
  return `${n === 1 ? '1 autobús estimado' : `${n} autobuses estimados`} en ruta (${hhmm}).`;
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
  estadoBus = el('div', 'bus-estado');
  estadoBus.id = 'bus-estado';
  estadoBus.append(el('span'));
  if (d && d.estado === 'con trazo') {
    const b = el('button', 'btn-info-discreto');
    b.type = 'button';
    b.id = 'detalle-mueve';
    b.innerHTML = `${ICONO_INFO}<span>Fórmula</span>`;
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

window.setInterval(pintarEstadoBus, 5000);
window.setInterval(() => estUI.actualizarBus(bus.infos()), 500);

// --- Selección y pintado de ruta ---------------------------------------------
function mostrarRuta(acercarParada = false, animar?: { animarSentido?: boolean; minPrevio?: number }): void {
  const ruta = estado.ruta;
  if (!ruta) modoViaje?.detener();
  estUI.cerrarSinAviso();
  mapaBase.limpiarCaja();
  rutasUI.limpiar();
  bus.detener();
  nav.ponerModoDetalle(!!ruta);
  ponerChip(ruta);
  chip.hidden = !chipVisible();
  selectorVisual.hidden = !!ruta;
  rutaElegida.hidden = !ruta;
  sincronizarUrlRuta(ruta, estado.sentido);

  if (rutaConTrazo()) {
    mapaBase.capaZonas.clearLayers();
    const dib = rutasUI.dibujar(ruta!.route_id, claveSentido(), colores.get(ruta!.route_id)?.fondo);
    if (dib) {
      const cercanaParada = acercarParada ? paradaMasCercanaDeSentido(dib.paradas, estado.yo) : null;
      if (cercanaParada && cercanaParada.parada.lat != null && cercanaParada.parada.lon != null) {
        const sig = dib.paradas.find((p) => p.orden > cercanaParada.parada.orden && p.lat != null && p.lon != null);
        const pts: [number, number][] = [[cercanaParada.parada.lat, cercanaParada.parada.lon]];
        if (sig?.lat != null && sig.lon != null) pts.push([sig.lat, sig.lon]);
        mapaBase.encuadrar([L.latLngBounds(pts)]);
      } else {
        mapaBase.encuadrar([L.latLngBounds(dib.limites)]);
      }
      bus.mostrar({
        route_id: ruta!.route_id,
        sentido: claveSentido(),
        insignia: insignia(ruta!),
        color: colores.get(ruta!.route_id)?.fondo,
        trazo: dib.trazo,
        paradas: dib.paradas,
      });
    }
  } else {
    mapaBase.dibujarZonas(ruta, estado.sentido);
  }

  cercana?.pintar();
  window.requestAnimationFrame(mapaBase.acomodarEncimados);

  if (!ruta) {
    avisoRuta.replaceChildren();
    botonIniciarViaje.hidden = true;
    detalleTransit.replaceChildren();
    datosDetalle.replaceChildren();
    nav.pintarRecientes();
    return;
  }

  pintarBotonFijar();
  const { origen, destino } = ruta.extremos;
  subIda.textContent = `${origen.lugar} → ${destino.lugar}`;
  subVuelta.textContent = `${destino.lugar} → ${origen.lugar}`;

  if (!trazos) {
    detalleTransit.replaceChildren(...[estadoCarga('paradas')].filter((x): x is HTMLElement => !!x));
    datosDetalle.replaceChildren();
    return;
  }

  pintarTarjetaTransit(ruta, animar);
  rutasUI.pintarDetalle(
    datosDetalle,
    { route_id: ruta.route_id, tipo: ruta.tipo, nombre: ruta.nombre, insignia: insignia(ruta) },
    claveSentido(),
    {
      ahora: ahoraSJR,
      yo: estado.yo,
      colorRuta: (id) => colores.get(id),
    },
  );
  datosDetalle.append(bloqueBus());
  pintarEstadoBus();

  if (!rutaConTrazo()) {
    const pie = datosDetalle.querySelector<HTMLElement>('.info-tecnica');
    for (const f of zonasRuta(ruta, estado.sentido).faltantes) {
      pie?.append(el('p', 'detalle-aviso', f.replace(' · FALTANTE', ': ubicación pendiente de levantar en campo.')));
    }
  }
}

function elegirRuta(id: string | null, sentido?: NombreSentido): void {
  const anterior = estado.ruta;
  if (id) calcula?.quitarDelMapa();
  estado.ruta = id ? rutasPorId.get(id) ?? null : null;
  if (estado.ruta && estado.ruta !== anterior) {
    estado.sentido = 'ida';
    nav.registrarReciente(estado.ruta.route_id);
    registrarEvento('ruta_vista', { ruta: insignia(estado.ruta) });
  }
  if (estado.ruta && sentido) estado.sentido = sentido;
  if (estado.ruta) segmento.querySelector<HTMLInputElement>(`input[value="${estado.sentido}"]`)!.checked = true;
  if (id) rutasUI.plegarLista();
  mostrarRuta();
  if (estado.ruta && estado.ruta !== anterior) {
    nav.ponerModo('rutas');
    nav.ponerPanel(true, false);
    cuerpoHoja.scrollTop = 0;
    const rutaScroll = document.querySelector<HTMLElement>('#ruta-scroll');
    if (rutaScroll) rutaScroll.scrollTop = 0;
  }
}

function abrirParada(orden: number): void {
  const ruta = estado.ruta;
  if (!ruta && primeraCerca) {
    irARuta(primeraCerca.route_id, primeraCerca.sentido, orden);
    return;
  }
  const d = ruta && rutasUI.sentido(ruta.route_id, claveSentido());
  if (!ruta || !d) return;
  quitarPanelEnTelefono();
  chip.hidden = true;
  mapaBase.cancelarEncuadre();
  estUI.abrirParada(entradaFicha(ruta), claveSentido(), d, orden);
  rutasUI.resaltar(orden);
  cercana?.pintar();
  const punto = rutasUI.puntoParada(orden);
  window.requestAnimationFrame(() => {
    if (punto) mapaBase.asegurarVisible(punto);
  });
}

function abrirParadaDe(route_id: string, key: NombreSentidoDatos, orden: number, punto: Punto): void {
  const ruta = rutasPorId.get(route_id);
  const d = ruta && rutasUI.sentido(route_id, key);
  if (!ruta || !d) return;
  quitarPanelEnTelefono();
  chip.hidden = true;
  mapaBase.cancelarEncuadre();
  estUI.abrirParada(entradaFicha(ruta), key, d, orden);
  cercana?.pintar();
  window.requestAnimationFrame(() => mapaBase.asegurarVisible(L.latLng(punto.lat, punto.lon)));
}

function abrirDestino(): void {
  nav.ponerModo('calcula');
  nav.ponerPanel(true, false);
  window.requestAnimationFrame(() => document.querySelector<HTMLInputElement>('#calc-destino')?.focus({ preventScroll: true }));
}
botonDestino.addEventListener('click', abrirDestino);

function irARuta(route_id: string, sentido: string, orden: number): void {
  if (!rutasPorId.has(route_id)) return;
  const vuelta = sentido === 'REGRESO' || sentido === 'vuelta';
  estado.ruta = null;
  elegirRuta(route_id, vuelta ? 'vuelta' : 'ida');
  nav.ponerModo('rutas');
  if (orden) abrirParada(orden);
  else nav.ponerPanel(true, false);
}

function ponerYo(yo: Punto, opciones?: { centrar?: boolean }): void {
  estado.yo = yo;
  mapaBase.ponerMarcadorYo(yo);
  calcula?.usarYo();
  cercana?.ponerYo(yo, opciones);
  modoViaje?.actualizarUbicacion(yo);
  if (estado.ruta && !modoViaje?.activo()) mostrarRuta();
  window.requestAnimationFrame(mapaBase.acomodarEncimados);
}

mapaBase.acostado.addEventListener('change', () => {
  window.setTimeout(() => {
    if (estado.ruta) mapaBase.reencuadrar(); // D-94: al girar, la ruta vuelve a quedar completa a la vista
    const s = estUI.sesion();
    if (!s || s.modo !== 'bus' || !s.info) return;
    mapa.invalidateSize();
    mapaBase.asegurarVisible(L.latLng(s.info.ll[0], s.info.ll[1]));
  }, 350);
});

// --- Parada más cercana (Bottom Sheet A1) y permiso de ubicación -------------
// D-94: con el teléfono acostado y sin ruta elegida, el mapa muestra la primera ruta de «Cerca de ti», con tu punto y su camión ESTIMADO.
function mostrarPrimera(primera: { route_id: string; sentido: NombreSentidoDatos } | null): void {
  const habia = !!primeraCerca;
  primeraCerca = primera;
  if (estado.ruta) return; // la ruta elegida ya dibujó lo suyo
  if (habia || primera) {
    rutasUI.limpiar();
    bus.detener();
    mapaBase.limpiarCaja();
    mapaBase.cancelarEncuadre();
  }
  const ruta = primera && rutasPorId.get(primera.route_id);
  if (!primera || !ruta) return;
  const color = colores.get(ruta.route_id)?.fondo;
  const dib = rutasUI.dibujar(ruta.route_id, primera.sentido, color);
  if (!dib?.limites.length) return;
  const caja = L.latLngBounds(dib.limites);
  if (estado.yo) caja.extend([estado.yo.lat, estado.yo.lon]);
  mapaBase.encuadrar([caja]);
  bus.mostrar({ route_id: ruta.route_id, sentido: primera.sentido, insignia: insignia(ruta), color, trazo: dib.trazo, paradas: dib.paradas });
}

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
  acostado: mapaBase.acostado,
  ficha: fichaEl,
  hayRuta: () => !!estado.ruta || !!viajeCalcula || nav.panelAbierto() || !!modoViaje?.activo(),
  alPrimera: mostrarPrimera,
  alCambiar: () => {
    if (estado.ruta) mapaBase.reencuadrar();
    window.requestAnimationFrame(mapaBase.acomodarEncimados);
  },
  cerrarPanel: () => nav.ponerPanel(false, false),
  alVolverAGps: () => {
    calcula?.volverAGps();
    cercana?.ponerReferencia(null);
    if (estado.yo) mapa.setView([estado.yo.lat, estado.yo.lon], Math.max(mapa.getZoom(), 15));
  },
  pedir: mapaBase.ubicarmeEnMapa,
  ahora: ahoraSJR,
  carga: () => (trazos ? null : estadoCarga('paradas')),
});

if ('permissions' in navigator) {
  navigator.permissions
    .query({ name: 'geolocation' })
    .then((permiso) => {
      if (permiso.state !== 'granted') return;
      return leerUbicacion().then((yo) => ponerYo(yo, { centrar: true }));
    })
    .catch(() => undefined);
}

// --- Arranque de datos estáticos y Service Worker ----------------------------
const estadoRutas = document.querySelector<HTMLElement>('#estado-rutas')!;
const contCalcula = document.querySelector<HTMLElement>('#calcula-contenedor')!;

function pintarCarga(): void {
  const poner = (cont: HTMLElement, que: string) => cont.replaceChildren(...[estadoCarga(que)].filter((x): x is HTMLElement => !!x));
  if (rutas.length) estadoRutas.replaceChildren();
  else poner(estadoRutas, 'rutas');
  if (!calcula) poner(contCalcula, 'rutas');
  if (estado.ruta && !trazos) mostrarRuta();
  cercana?.pintar();
}

async function cargarTodo(): Promise<void> {
  carga = 'cargando';
  pintarCarga();
  try {
    if (!rutas.length) {
      rutas = (await cargarDatos()).rutas;
      rutasPorId = new Map(rutas.map((r) => [r.route_id, r]));
      rutas.forEach((r, i) => colores.set(r.route_id, colorTarjeta(rutas, i)));
      nav.cargarCatalogo(rutas, rutasPorId, colores);
      pintarCarga();
    }
    const lugaresOSM = cargarLugares()
      .then((osm) => osm.lugares)
      .catch((error: unknown) => {
        console.error(error);
        return [];
      });
    const [t, c, osm, av] = await Promise.all([cargarTrazos(), cargarEstimador(), lugaresOSM, cargarAvisos()]);
    trazos = t;
    Object.assign(config, c);
    avisos = av;
    carga = 'lista';
    const qs = new URLSearchParams(window.location.search);
    const rutaParam = qs.get('ruta')?.trim();
    const rutaInicial =
      rutaParam && (rutasPorId.get(rutaParam) ?? rutas.find((r) => r.route_id.toUpperCase() === rutaParam.toUpperCase()));
    const sentidoParam = qs.get('sentido')?.trim().toLowerCase();
    const sentidoInicial: NombreSentido | undefined = sentidoParam === 'vuelta' ? 'vuelta' : sentidoParam === 'ida' ? 'ida' : undefined;
    urlLista = true;
    if (rutaInicial && !estado.ruta) elegirRuta(rutaInicial.route_id, sentidoInicial);
    else if (estado.ruta) mostrarRuta();
    cercana?.refrescar();
    calcula = montarCalcula(contCalcula, {
      mapa,
      rutas: t.rutas,
      etiqueta: t.etiqueta,
      config,
      zonas: catalogoZonas(rutas).map((z) => ({ lugar: z.lugar, lat: z.lat, lon: z.lon })),
      lugares: osm,
      colorRuta: (id) => colores.get(id),
      quitarRutaDeRutas: () => {
        if (estado.ruta) elegirRuta(null);
      },
      hayRutaEnRutas: () => !!estado.ruta,
      alParadaViaje: (route_id, sentido, orden, punto) => abrirParadaDe(route_id, sentido, orden, punto),
      verViaje: () => {
        if (!escritorio()) nav.ponerPanel(false, false);
      },
      alViaje: (v) => {
        viajeCalcula = v;
        if (!estado.ruta) ponerChip(null);
        chip.hidden = !chipVisible();
        cercana?.pintar();
        window.requestAnimationFrame(mapaBase.acomodarEncimados);
      },
      alOrigen: (origen) => {
        cercana?.ponerReferencia(origen);
      },
      relleno: mapaBase.rellenoCalcula,
      ubicar: async () => {
        const yo = await leerUbicacion();
        ponerYo(yo);
        return yo;
      },
      yo: () => estado.yo,
      ahora: ahoraSJR,
      verEnMapa: mapaBase.verEnMapa,
      alReportarLugar: (texto, origen) => {
        feedback.abrir('Buscador', origen, {
          categoriaId: 'otro',
          detalle: 'Sugerencia',
          nota: texto ? `Agregar lugar: ${texto}` : '',
        });
      },
    });
  } catch (error) {
    console.error(error);
    carga = 'falla';
    pintarCarga();
  }
}
document.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest(`[data-acc="${CARGA_ID}"]`)) void cargarTodo();
});
// Al volver la señal se intenta solo.
window.addEventListener('online', () => {
  if (carga === 'falla') void cargarTodo();
});
iniciarAnalitica();
void cargarTodo();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error: unknown) => console.error(error));
  });
}
