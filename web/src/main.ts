// SJDR Bus · Orquestador principal de la aplicación.
// Conecta el mapa base, navegación, rutas, ficha de estimados, autobuses, parada cercana y planeador.
import 'leaflet/dist/leaflet.css';
import './estilos.css';
import L from 'leaflet';
import { montarAutobus } from './autobus';
import { montarCalcula, type Calcula } from './calcula';
import { montarCercana, type Cercana } from './cercana';
import { cargarEstimador, type Config } from './config';
import { cargarDatos, cargarLugares, catalogoZonas, type NombreSentido, type Ruta } from './datos';
import { el } from './dom';
import { insumos, posicionesBuses } from './estimador';
import { montarFicha } from './ficha-est';
import type { Punto } from './geo';
import { ahoraSJR } from './hora';
import { ICONO_LUPA, ICONO_QUITAR, camioncito, iconoBus } from './iconos';
import { crearMapaBase, escritorio, leerUbicacion } from './mapa-base';
import { montarPanelNav, nombreAccesible } from './panel-nav';
import { cargarParadas, type Parada } from './paradas';
import { montarRutas } from './rutas-mapa';
import { ponerColor } from './tarjeta-ruta';
import { colorTarjeta, insignia, type ColorTarjeta } from './tarjetas';
import { cargarTrazos, type DatosTrazos, type NombreSentidoDatos } from './trazos';
import { zonasRuta } from './zonas';

// --- Referencias de elementos raíz -------------------------------------------
const app = document.querySelector<HTMLElement>('.app')!;
const barra = document.querySelector<HTMLElement>('#barra')!;
const hoja = document.querySelector<HTMLElement>('#hoja')!;
const chip = document.querySelector<HTMLElement>('#chip-ruta')!;
const fichaEl = document.querySelector<HTMLElement>('#ficha-est')!;
const avisoUbicacion = document.querySelector<HTMLElement>('#aviso-ubicacion')!;
const avisoParadas = document.querySelector<HTMLElement>('#aviso-paradas')!;
const botonParadas = document.querySelector<HTMLButtonElement>('#boton-paradas')!;
const botonDestino = document.querySelector<HTMLButtonElement>('#boton-destino')!;
const selectorVisual = document.querySelector<HTMLElement>('#selector-visual')!;
const rutaElegida = document.querySelector<HTMLElement>('#ruta-elegida')!;
const encabezado = document.querySelector<HTMLElement>('#encabezado-ruta')!;
const datosDetalle = document.querySelector<HTMLElement>('#detalle-datos')!;
const segmento = document.querySelector<HTMLElement>('#segmento')!;
const subIda = document.querySelector<HTMLElement>('#sub-ida')!;
const subVuelta = document.querySelector<HTMLElement>('#sub-vuelta')!;
const cabFija = document.querySelector<HTMLElement>('#cab-ruta')!;
const filaTituloRuta = cabFija.querySelector<HTMLElement>('.fila-titulo')!;
const cuerpoHoja = hoja.querySelector<HTMLElement>('.hoja-cuerpo')!;
const quitarRutaBtn = document.querySelector<HTMLButtonElement>('#quitar-ruta')!;

quitarRutaBtn.innerHTML = ICONO_QUITAR.replace('width="16" height="16"', 'width="20" height="20"');
botonDestino.innerHTML = `${ICONO_LUPA}<span>¿A dónde quieres ir?</span>`;

// --- Estado compartido -------------------------------------------------------
const estado: { ruta: Ruta | null; sentido: NombreSentido; yo: Punto | null } = { ruta: null, sentido: 'ida', yo: null };
let rutas: Ruta[] = [];
let rutasPorId = new Map<string, Ruta>();
const colores = new Map<string, ColorTarjeta>();
let trazos: DatosTrazos | null = null;
const config: Config = {};
let paradas: Parada[] = [];
let viajeCalcula: { route_id: string; sentido: 'IDA' | 'REGRESO'; insignia: string; nombre: string } | null = null;
let cercana: Cercana | null = null;
let calcula: Calcula | null = null;

const claveSentido = (): NombreSentidoDatos => (estado.sentido === 'ida' ? 'IDA' : 'REGRESO');
const entradaFicha = (r: Ruta) => ({ route_id: r.route_id, insignia: insignia(r), nombre: r.nombre });

// --- Módulos base: navegación y mapa -----------------------------------------
const nav = montarPanelNav({
  app,
  hoja,
  alCambiarPanel: (abierto) => {
    window.setTimeout(() => mapaBase.mapa.invalidateSize(), 320);
    chip.hidden = !chipVisible();
    if (abierto && escritorio() && estado.ruta) mapaBase.reencuadrar();
    window.requestAnimationFrame(mapaBase.acomodarEncimados);
  },
  hayFichaAbierta: () => estUI.abierta(),
  cerrarFicha: () => estUI.cerrar(),
  alElegirRuta: (id) => elegirRuta(id),
  alAbrirDestino: () => abrirDestino(),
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
  panelAbierto: nav.panelAbierto,
  cerrarPanelEnTelefono: quitarPanelEnTelefono,
  ocupacionCercana: () => cercana?.ocupa() ?? null,
  alUbicar: (yo) => ponerYo(yo),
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
    const d = ruta && rutasUI.sentido(info.route_id, info.sentido);
    if (!ruta || !d) return;
    quitarPanelEnTelefono();
    chip.hidden = true;
    estUI.abrirBus(entradaFicha(ruta), claveSentido(), d, info);
    const punto = L.latLng(info.ll[0], info.ll[1]);
    window.requestAnimationFrame(() => mapaBase.asegurarVisible(punto));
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
      texto: 'Ver detalle',
      etiqueta: `Ver detalle de la ruta ${insignia(ruta)}`,
      ir: () => {
        estUI.cerrar();
        nav.ponerModo('rutas');
        nav.ponerPanel(true);
      },
    };
  },
});

const chipVisible = (): boolean => !!(estado.ruta || viajeCalcula) && !nav.panelAbierto() && !estUI.abierta();

// --- Botón de paradas OSM / de ruta ------------------------------------------
function pintarBotonParadas(): void {
  const deRuta = rutaConTrazo();
  const activo = deRuta ? rutasUI.paradasVisibles() : mapa.hasLayer(mapaBase.capaParadas);
  botonParadas.setAttribute('aria-pressed', String(activo));
  botonParadas.innerHTML = iconoBus(escritorio() ? '#f0a032' : activo ? '#0d7a72' : '#fff');
  avisoParadas.hidden = deRuta || !activo;
  avisoParadas.textContent = !deRuta && activo ? `${paradas.length} paradas de OpenStreetMap · por verificar en campo` : '';
}

botonParadas.addEventListener('click', () => {
  if (rutaConTrazo()) rutasUI.alternarParadas();
  else if (mapa.hasLayer(mapaBase.capaParadas)) mapaBase.capaParadas.remove();
  else mapaBase.capaParadas.addTo(mapa);
  pintarBotonParadas();
});
pintarBotonParadas();

cargarParadas()
  .then((d) => {
    paradas = d.paradas;
    mapaBase.dibujarParadas(paradas);
    pintarBotonParadas();
  })
  .catch((error: unknown) => console.error(error));

// --- Cabecera fija, sentido y chip inferior ----------------------------------
const altoFijo = (): number => (getComputedStyle(cabFija).display === 'contents' ? filaTituloRuta.offsetHeight : cabFija.offsetHeight);
const vigiaCab = new ResizeObserver(() => cuerpoHoja.style.setProperty('--cab84', `${altoFijo()}px`));
vigiaCab.observe(cabFija);
vigiaCab.observe(filaTituloRuta);

document.querySelector<HTMLButtonElement>('#cambiar-ruta')!.addEventListener('click', () => elegirRuta(null));
quitarRutaBtn.addEventListener('click', () => elegirRuta(null));
document.querySelector<HTMLButtonElement>('#ver-mapa')!.addEventListener('click', () => nav.ponerPanel(false, false));

segmento.addEventListener('change', () => {
  const marcado = segmento.querySelector<HTMLInputElement>('input[name="sentido"]:checked');
  estado.sentido = marcado?.value === 'vuelta' ? 'vuelta' : 'ida';
  mostrarRuta();
});

function ponerEncabezado(ruta: Ruta): void {
  const color = colores.get(ruta.route_id);
  if (color) ponerColor(encabezado, color);
  encabezado.innerHTML = camioncito(insignia(ruta));
  encabezado.append(el('span', 'enc-nombre', ruta.nombre));
  encabezado.setAttribute('aria-label', nombreAccesible(ruta));
}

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
    `${estado.sentido === 'ida' ? 'Ida' : 'Vuelta'} · ${rutaConTrazo() ? 'ESTIMADO' : 'zonas aproximadas (estimado)'}`,
    'ver-detalle',
    'Ver detalle',
    () => {
      nav.ponerModo('rutas');
      nav.ponerPanel(true);
    },
  );
}

// --- Bloque de estado del autobús estimado -----------------------------------
let estadoBus: HTMLElement | null = null;

function textoEstadoBus(): string {
  const ruta = estado.ruta;
  if (!ruta) return '';
  const d = rutasUI.sentido(ruta.route_id, claveSentido());
  if (!d || d.estado !== 'con trazo') return '';
  const ahora = ahoraSJR();
  const n = posicionesBuses({ config, route_id: ruta.route_id, sentido: claveSentido(), ahora }).length;
  const ins = insumos(config, ruta.route_id, claveSentido());
  if (ins.falta && ins.falta.length) return `Dato por capturar: ${ins.falta.join(', ')}`;
  if (n === 0) return 'Ningún autobús ESTIMADO en este momento (fuera del horario o entre salidas).';
  const hhmm = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
  return `${n === 1 ? '1 autobús ESTIMADO' : `${n} autobuses ESTIMADOS`} en este sentido a las ${hhmm}${ins.tipo === 'EJEMPLO' ? ' (con valores EJEMPLO)' : ''}.`;
}

function pintarEstadoBus(): void {
  if (!estadoBus) return;
  const texto = textoEstadoBus();
  estadoBus.hidden = !texto;
  const span = estadoBus.querySelector('span')!;
  const falta = /^Dato por capturar: /.test(texto);
  const clave = `${falta ? 'falta' : 'texto'}|${texto}`;
  if (span.dataset.pintado === clave) return;
  span.dataset.pintado = clave;
  estadoBus.classList.toggle('bus-falta84', falta);
  if (!falta) {
    span.textContent = texto;
    return;
  }
  span.replaceChildren(el('b', 'bus-titular84', 'Sin tiempo estimado todavía'), el('small', 'bus-detalle84', texto));
}

function bloqueBus(): HTMLElement {
  const d = estado.ruta && rutasUI.sentido(estado.ruta.route_id, claveSentido());
  estadoBus = el('div', 'bus-estado');
  estadoBus.id = 'bus-estado';
  estadoBus.append(el('span'));
  if (d && d.estado === 'con trazo') {
    const b = el('button', 'enlace', '¿Qué lo mueve?');
    b.type = 'button';
    b.id = 'detalle-mueve';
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
window.setInterval(() => estUI.actualizarBus(bus.infos()), 500);

// --- Selección y pintado de ruta ---------------------------------------------
let osmEstabaActiva = false;

function mostrarRuta(): void {
  const ruta = estado.ruta;
  estUI.cerrarSinAviso();
  mapaBase.limpiarCaja();
  rutasUI.limpiar();
  bus.detener();
  ponerChip(ruta);
  chip.hidden = !chipVisible();
  selectorVisual.hidden = !!ruta;
  rutaElegida.hidden = !ruta;

  if (rutaConTrazo() && mapa.hasLayer(mapaBase.capaParadas)) {
    osmEstabaActiva = true;
    mapaBase.capaParadas.remove();
  } else if (!rutaConTrazo() && osmEstabaActiva) {
    osmEstabaActiva = false;
    mapaBase.capaParadas.addTo(mapa);
  }

  if (rutaConTrazo()) {
    mapaBase.capaZonas.clearLayers();
    const dib = rutasUI.dibujar(ruta!.route_id, claveSentido());
    if (dib) {
      mapaBase.encuadrar([L.latLngBounds(dib.limites)]);
      bus.mostrar({ route_id: ruta!.route_id, sentido: claveSentido(), insignia: insignia(ruta!), trazo: dib.trazo, paradas: dib.paradas });
    }
  } else {
    mapaBase.dibujarZonas(ruta, estado.sentido);
  }
  pintarBotonParadas();
  window.requestAnimationFrame(mapaBase.acomodarEncimados);

  if (!ruta) {
    encabezado.replaceChildren();
    datosDetalle.replaceChildren();
    nav.pintarRecientes();
    return;
  }

  ponerEncabezado(ruta);
  const { origen, destino } = ruta.extremos;
  subIda.textContent = `${origen.lugar} → ${destino.lugar}`;
  subVuelta.textContent = `${destino.lugar} → ${origen.lugar}`;

  if (!trazos) {
    datosDetalle.replaceChildren();
    return;
  }
  rutasUI.pintarDetalle(datosDetalle, { route_id: ruta.route_id, tipo: ruta.tipo, nombre: ruta.nombre, insignia: insignia(ruta) }, claveSentido());
  datosDetalle.append(bloqueBus());
  pintarEstadoBus();

  if (!rutaConTrazo()) {
    const pie = datosDetalle.querySelector<HTMLElement>('.detalle-pie');
    for (const f of zonasRuta(ruta, estado.sentido).faltantes) {
      pie?.append(el('p', 'detalle-aviso', f.replace(' · FALTANTE', ': sin punto todavía (FALTANTE).')));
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
  }
  if (estado.ruta && sentido) estado.sentido = sentido;
  if (estado.ruta) segmento.querySelector<HTMLInputElement>(`input[value="${estado.sentido}"]`)!.checked = true;
  if (id) rutasUI.plegarLista();
  mostrarRuta();
  if (estado.ruta && estado.ruta !== anterior) {
    nav.ponerModo('rutas');
    nav.ponerPanel(true, false);
    cuerpoHoja.scrollTop = 0;
    encabezado.tabIndex = -1;
    encabezado.focus({ preventScroll: true });
  }
}

function abrirParada(orden: number): void {
  const ruta = estado.ruta;
  const d = ruta && rutasUI.sentido(ruta.route_id, claveSentido());
  if (!ruta || !d) return;
  quitarPanelEnTelefono();
  chip.hidden = true;
  mapaBase.cancelarEncuadre();
  estUI.abrirParada(entradaFicha(ruta), claveSentido(), d, orden);
  rutasUI.resaltar(orden);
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
  window.requestAnimationFrame(mapaBase.acomodarEncimados);
}

mapaBase.acostado.addEventListener('change', () => {
  window.setTimeout(() => {
    const s = estUI.sesion();
    if (!s || s.modo !== 'bus' || !s.info) return;
    mapa.invalidateSize();
    mapaBase.asegurarVisible(L.latLng(s.info.ll[0], s.info.ll[1]));
  }, 350);
});

// --- Parada más cercana y permiso de ubicación ya concedido ------------------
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
  hayRuta: () => !!estado.ruta,
  alCambiar: () => {
    if (estado.ruta) mapaBase.reencuadrar();
    window.requestAnimationFrame(mapaBase.acomodarEncimados);
  },
  cerrarPanel: () => nav.ponerPanel(false, false),
  pedir: mapaBase.ubicarmeEnMapa,
  ahora: ahoraSJR,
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
cargarDatos()
  .then((datos) => {
    rutas = datos.rutas;
    rutasPorId = new Map(rutas.map((r) => [r.route_id, r]));
    rutas.forEach((r, i) => colores.set(r.route_id, colorTarjeta(rutas, i)));
    nav.cargarCatalogo(rutas, rutasPorId, colores);

    const lugaresOSM = cargarLugares()
      .then((osm) => osm.lugares)
      .catch((error: unknown) => {
        console.error(error);
        return [];
      });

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
            window.requestAnimationFrame(mapaBase.acomodarEncimados);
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
        });
      })
      .catch((error: unknown) => console.error(error));
  })
  .catch((error: unknown) => {
    console.error(error);
    document.querySelector<HTMLElement>('#hoja-titulo')!.textContent = 'No se pudieron cargar las rutas';
  });

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error: unknown) => console.error(error));
  });
}
