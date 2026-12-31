// Mapa base de Leaflet con teselas vectoriales OpenFreeMap (Positron/Dark) vía MapLibre GL,
// controles (zoom y ubicación), capas de zonas y respaldo automático a OSM raster si no hay WebGL.
import L from 'leaflet';
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import { setWorkerUrl } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { NombreSentido, Ruta } from './datos';
import type { Punto } from './geo';
import { ICONO_MI_UBICACION } from './iconos';
import type { Tema } from './tema';
import { zonasRuta } from './zonas';

setWorkerUrl(new URL(maplibreWorkerUrl, window.location.href).href);

const VISTA_CIUDAD: L.LatLngTuple = [20.389, -99.975];
const ZOOM_NUMEROS = 16;
const PANEL_ANCHO = 416;
const ESTILOS_VECTORIALES: Record<Tema, string> = {
  claro: 'https://tiles.openfreemap.org/styles/positron',
  oscuro: 'https://tiles.openfreemap.org/styles/dark',
};

// 16 · El estilo oscuro de OpenFreeMap trae las calles y las colonias casi negras. Se aclaran aquí, sobre el mismo mapa gratuito.
type Pintura = Parameters<ReturnType<L.MaplibreGL['getMaplibreMap']>['setPaintProperty']>[1];
const TINTA_OSCURA: [RegExp, Pintura, string][] = [
  [/^background$/, 'background-color', '#141310'],
  [/^(landuse_park|landcover_wood)$/, 'fill-color', '#1d2119'],
  [/^water$/, 'fill-color', '#1b2a30'],
  [/^waterway$/, 'line-color', '#1f3138'],
  [/^highway_(path|minor)$/, 'line-color', '#35322b'],
  [/^highway_major_(inner|subtle)$/, 'line-color', '#47433a'],
  [/^highway_motorway_(inner|subtle)$/, 'line-color', '#544f44'],
  [/^highway_(major|motorway)_casing$/, 'line-color', '#26241f'],
  [/^highway_name_/, 'text-color', '#b8b3a5'],
  [/^highway_name_/, 'text-halo-color', '#141310'],
  [/^place_/, 'text-color', '#cfcabb'],
  [/^place_/, 'text-halo-color', '#141310'],
];
function aclararOscuro(gl: ReturnType<L.MaplibreGL['getMaplibreMap']>): void {
  for (const { id } of gl.getStyle().layers) {
    for (const [cual, propiedad, valor] of TINTA_OSCURA) if (cual.test(id)) gl.setPaintProperty(id, propiedad, valor);
  }
}

function soportaWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export const ACOSTADO = '(max-height: 500px) and (orientation: landscape)';
export const escritorio = (): boolean => window.matchMedia('(min-width: 768px) and (min-height: 501px)').matches;

export interface MapaBaseOpciones {
  app: HTMLElement;
  barra: HTMLElement;
  hoja: HTMLElement;
  chip: HTMLElement;
  fichaEl: HTMLElement;
  avisoUbicacion: HTMLElement;
  temaInicial: Tema;
  panelAbierto: () => boolean;
  cerrarPanelEnTelefono: () => void;
  ocupacionCercana: () => { abierto: boolean; abajo: number; derecha: number } | null;
  alUbicar: (yo: Punto) => void;
}

export function cajaFicha(titulo: string, lineas: string[], marcada: (i: number, linea: string) => boolean, clase = ''): HTMLElement {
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

export function leerUbicacion(maxEdadMs = 60000): Promise<Punto> {
  return new Promise((ok, mal) => {
    if (!('geolocation' in navigator)) {
      mal(new Error('sin geolocalización'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => ok({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      mal,
      { enableHighAccuracy: true, timeout: 15000, maximumAge: maxEdadMs },
    );
  });
}

const choca = (a: DOMRect, b: DOMRect): boolean =>
  a.width > 0 && b.width > 0 && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;

export function crearMapaBase(op: MapaBaseOpciones) {
  const { app, barra, hoja, chip, fichaEl, avisoUbicacion } = op;
  const acostado = window.matchMedia(ACOSTADO);
  const lienzo = document.querySelector<HTMLElement>('#mapa')!;

  // Safari iOS ignora user-scalable=no; frena el pellizco de la página sin afectar a Leaflet.
  for (const ev of ['gesturestart', 'gesturechange']) {
    document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  }

  const mapa = L.map('mapa', { zoomControl: false, attributionControl: false, minZoom: 2 }).setView(VISTA_CIUDAD, escritorio() ? 14 : 13);
  const controlZoom = L.control.zoom({ position: 'bottomright', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(mapa);

  let capaVectorial: L.MaplibreGL | null = null;
  let respaldoActivo = false;
  let temaMapa: Tema = op.temaInicial;

  function activarRespaldoOSM(): void {
    if (respaldoActivo) return;
    respaldoActivo = true;
    document.documentElement.dataset.mapa = 'osm'; // 26 · el crédito dice solo lo que se está viendo
    if (capaVectorial) {
      try {
        mapa.removeLayer(capaVectorial);
      } catch {
        // Ignorar si ya fue removida.
      }
      capaVectorial = null;
    }
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      className: 'mapa-osm-respaldo',
    }).addTo(mapa);
  }

  if (soportaWebGL()) {
    try {
      capaVectorial = maplibreGL({
        style: ESTILOS_VECTORIALES[temaMapa],
        interactive: false,
        attributionControl: false,
        // @ts-expect-error updateInterval es opción propia de @maplibre/maplibre-gl-leaflet (60 fps al arrastrar)
        updateInterval: 16,
      }).addTo(mapa);
      const gl = capaVectorial.getMaplibreMap();
      let estiloListo = false;
      gl.once('load', () => {
        estiloListo = true;
      });
      gl.on('style.load', () => {
        if (temaMapa === 'oscuro') aclararOscuro(gl);
      });
      gl.on('error', () => {
        if (!estiloListo) activarRespaldoOSM();
      });
    } catch {
      activarRespaldoOSM();
    }
  } else {
    activarRespaldoOSM();
  }

  function ponerTema(tema: Tema): void {
    if (tema === temaMapa) return;
    temaMapa = tema;
    if (capaVectorial) {
      try {
        capaVectorial.getMaplibreMap()?.setStyle(ESTILOS_VECTORIALES[tema], { diff: false });
      } catch {
        activarRespaldoOSM();
      }
    }
  }

  const claseZoom = () => lienzo.classList.toggle('zoom-lejos', mapa.getZoom() < ZOOM_NUMEROS);
  mapa.on('zoomend', claseZoom);
  claseZoom();

  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--chip-alto', `${Math.max(chip.hidden ? 0 : chip.offsetHeight, 60)}px`);
  }).observe(chip);

  // D-93: el alto real del pie es el piso donde se apoya todo lo de abajo (--piso, en estilos.css).
  const pie = document.querySelector<HTMLElement>('#pie')!;
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--pie-alto', `${pie.offsetHeight}px`);
    acomodarAviso();
  }).observe(pie, { box: 'border-box' });

  // Paneles propios para zonas aproximadas y sus etiquetas.
  mapa.createPane('zonas');
  mapa.getPane('zonas')!.style.zIndex = '390';
  mapa.createPane('etiquetas-zona');
  mapa.getPane('etiquetas-zona')!.style.zIndex = '650';

  const capaZonas = L.layerGroup().addTo(mapa);
  const capaUbicacion = L.layerGroup().addTo(mapa);

  function altoHojaMovil(): number {
    if (escritorio() || !op.panelAbierto() || !hoja.classList.contains('modo-hoja-detalle')) return 0;
    return hoja.getBoundingClientRect().height;
  }

  function margenesFicha(): { arriba: L.Point; abajo: L.Point } {
    const m = lienzo.getBoundingClientRect();
    const b = barra.getBoundingClientRect();
    const arriba = b.bottom > m.top ? b.bottom - m.top : 0;
    const izquierda = escritorio() && op.panelAbierto() ? Math.max(0, hoja.getBoundingClientRect().right - m.left) : 0;
    const oc = op.ocupacionCercana();
    const mv = document.querySelector<HTMLElement>('#modo-viaje');
    const mvVisible = !!mv && !mv.hidden && mv.offsetHeight > 0;
    const abajoBase = !fichaEl.hidden
      ? m.bottom - fichaEl.getBoundingClientRect().top
      : mvVisible && !escritorio()
        ? m.bottom - mv.getBoundingClientRect().top
        : altoHojaMovil() || (oc && !escritorio() ? oc.abajo + 28 : chip.hidden ? 40 : m.bottom - chip.getBoundingClientRect().top);
    return { arriba: L.point(izquierda + 16, arriba + 16), abajo: L.point(16, abajoBase + 16) };
  }

  function fichaConMargenes(ancho: number): L.Popup {
    const ficha = L.popup({ maxWidth: ancho });
    Object.defineProperty(ficha.options, 'autoPanPaddingTopLeft', { get: () => margenesFicha().arriba });
    Object.defineProperty(ficha.options, 'autoPanPaddingBottomRight', { get: () => margenesFicha().abajo });
    return ficha;
  }

  // D-93: lo que ocupan zoom y «mi ubicación» con el teléfono acostado (--columna, en estilos.css).
  const COLUMNA_CONTROLES = 124;
  // D-94: con el teléfono acostado, la información va a la izquierda (menú, ficha, Modo Viaje o «Cerca de ti»); hasta aquí llega (px).
  function tapaIzquierda(): number {
    const m = lienzo.getBoundingClientRect();
    if (op.panelAbierto() && window.innerWidth >= 768) return hoja.offsetLeft + hoja.offsetWidth;
    const lados = [
      fichaEl,
      document.querySelector<HTMLElement>('#modo-viaje'),
      document.querySelector<HTMLElement>('#hoja-cerca'),
      op.panelAbierto() ? hoja : null,
    ].filter((e): e is HTMLElement => !!e?.offsetHeight);
    return Math.max(0, ...lados.map((e) => e.getBoundingClientRect().right - m.left));
  }

  let encuadrePendiente: number | undefined;
  let ultimaCaja: L.LatLngBounds[] | null = null;

  function cancelarEncuadre(): void {
    window.clearTimeout(encuadrePendiente);
  }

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
      if (acostado.matches) {
        // D-94: la ruta completa va en el mapa libre, a la derecha de lo que haya a la izquierda y antes del zoom.
        const base = lienzo.getBoundingClientRect();
        const abajoPie = base.bottom - pie.getBoundingClientRect().top + 14;
        const arriba = barra.getBoundingClientRect().bottom - base.top + 34; // 34 px: la cabeza del pin sube sobre su punto
        const der = window.innerWidth >= 768 ? COLUMNA_CONTROLES + 10 : 90;
        const opciones = [[L.point(Math.max(24, tapaIzquierda() + 28), arriba), L.point(der, abajoPie)]];
        // Con la barra de ruta a la vista, la ruta va a su derecha o arriba de ella: donde quede más grande.
        if (!chip.hidden) {
          const c = chip.getBoundingClientRect();
          opciones[0][0].x = c.right - base.left + 28;
          opciones.push([L.point(24, arriba), L.point(der, base.bottom - c.top + 8)]);
        }
        // Pasos de un cuarto de zoom: en un mapa tan bajo, el paso entero dejaba la ruta a la mitad de su tamaño.
        const paso = mapa.options.zoomSnap;
        mapa.options.zoomSnap = 0.25;
        const zoomDe = (o: L.Point[]) => mapa.getBoundsZoom(todo, false, o[0].add(o[1]));
        const mejor = opciones.reduce((a, b) => (zoomDe(b) > zoomDe(a) ? b : a));
        mapa.fitBounds(todo, { paddingTopLeft: mejor[0], paddingBottomRight: mejor[1], maxZoom: 16 });
        mapa.options.zoomSnap = paso;
        return;
      }
      const abajo = Math.min(m.abajo.y + 12, Math.round(lienzo.clientHeight * 0.62));
      mapa.fitBounds(todo, {
        paddingTopLeft: L.point(36 + (escritorio() && op.panelAbierto() ? PANEL_ANCHO : 0), m.arriba.y + 20),
        paddingBottomRight: L.point(36, Math.max(abajo, 90)),
        maxZoom: 16,
      });
    };
    window.clearTimeout(encuadrePendiente);
    encuadrePendiente = window.setTimeout(aplicar, 330);
  }

  function reencuadrar(): void {
    if (ultimaCaja) encuadrar(ultimaCaja);
  }

  function limpiarCaja(): void {
    ultimaCaja = null;
  }

  function dibujarZona(clase: string, etiqueta: string, centro: Punto, radio: number, ficha: L.Popup): L.LatLngBounds {
    const circulo = L.circle([centro.lat, centro.lon], {
      pane: 'zonas',
      radius: radio,
      className: `zona ${clase}`,
      weight: 2,
      dashArray: '6 6',
      fillOpacity: 0.14,
    });
    circulo.bindPopup(ficha).addTo(capaZonas);
    const ancho = Math.round(etiqueta.length * 7.6 + 26);
    L.marker([centro.lat, centro.lon], {
      pane: 'etiquetas-zona',
      icon: L.divIcon({ className: `punto-zona ${clase}`, html: '<span></span>', iconSize: [ancho, 26], iconAnchor: [ancho / 2, 13] }),
      title: etiqueta,
      alt: etiqueta,
      keyboard: true,
    })
      .bindPopup(ficha)
      .on('add', (e) => {
        const span = (e.target as L.Marker).getElement()?.querySelector('span');
        if (span) span.textContent = etiqueta;
      })
      .addTo(capaZonas);
    return circulo.getBounds();
  }

  function dibujarZonas(ruta: Ruta | null, sentido: NombreSentido): void {
    capaZonas.clearLayers();
    if (!ruta) return;
    const limites: L.LatLngBounds[] = [];
    for (const z of zonasRuta(ruta, sentido).zonas) {
      const clase = z.papel === 'Inicio' ? 'zona-inicio' : 'zona-fin';
      const ficha = fichaConMargenes(280);
      ficha.setContent(() => cajaFicha(z.titulo, z.lineas, (i) => i === 0, 'ficha-zona'));
      limites.push(dibujarZona(clase, `${z.papel}: ${z.lugar}`, z, z.radio_m, ficha));
    }
    encuadrar(limites);
  }

  function asegurarVisible(punto: L.LatLng): void {
    if ((mapa as unknown as { _animatingZoom?: boolean })._animatingZoom) {
      mapa.once('zoomend', () => asegurarVisible(punto));
      return;
    }
    mapa.invalidateSize();
    const m = lienzo.getBoundingClientRect();
    const p = mapa.latLngToContainerPoint(punto);
    const arriba = barra.getBoundingClientRect().bottom - m.top + 24;
    const abajo = (fichaEl.hidden ? m.bottom : fichaEl.getBoundingClientRect().top) - m.top - 28;
    const izquierda = op.panelAbierto() ? hoja.getBoundingClientRect().right - m.left + 20 : 24;
    if (acostado.matches && !fichaEl.hidden && ultimaCaja) {
      reencuadrar();
      return;
    }
    if (acostado.matches && !fichaEl.hidden) {
      const f = fichaEl.getBoundingClientRect();
      const libre = f.right - m.left + 38;
      const dxc = p.x < libre ? p.x - libre : p.x > m.width - 90 ? p.x - (m.width - 90) : 0;
      const dyc = p.y < arriba ? p.y - arriba : p.y > m.height - 70 ? p.y - (m.height - 70) : 0;
      if (dxc || dyc) mapa.panBy([dxc, dyc]);
      return;
    }
    const dx = p.x < izquierda ? p.x - izquierda : p.x > m.width - 70 ? p.x - (m.width - 70) : 0;
    const dy = p.y < arriba ? p.y - arriba : p.y > abajo ? p.y - abajo : 0;
    if (dx || dy) mapa.panBy([dx, dy]);
  }

  function rellenoCalcula(): { arriba: number; abajo: number; izq: number; der: number } {
    const m = lienzo.getBoundingClientRect();
    const arriba = margenesFicha().arriba.y - 16;
    if (escritorio()) {
      const izq = op.panelAbierto() ? Math.max(0, hoja.getBoundingClientRect().right - m.left) : 0;
      return { arriba, abajo: 34, izq, der: 70 };
    }
    if (acostado.matches && tapaIzquierda()) return { arriba, abajo: m.bottom - pie.getBoundingClientRect().top, izq: tapaIzquierda(), der: COLUMNA_CONTROLES - 36 };
    const alto = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--chip-alto')) || 60;
    return { arriba, abajo: 44 + alto + 8, izq: 0, der: 0 };
  }

  // Botón «mi ubicación» y avisos de GPS.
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

  // D-93: el aviso va arriba de lo que haya abajo (pie, tarjeta, barra de ruta, ficha), centrado en el mapa libre.
  function acomodarAviso(): void {
    if (avisoUbicacion.hidden) return;
    const m = lienzo.getBoundingClientRect();
    const alLado = op.panelAbierto() && escritorio();
    const izq = alLado ? hoja.offsetLeft + hoja.offsetWidth : 0;
    // Alto en reposo (sin contar la animación de entrada de la barra de ruta ni de la ficha).
    const cima = (e: HTMLElement): number => (e.offsetParent === app ? m.top + e.offsetTop : e.getBoundingClientRect().top);
    const estorbos = [
      ...document.querySelectorAll<HTMLElement>(
        '#cercana-pedir, #hoja-cerca, #chip-ruta, #ficha-est, #modo-viaje, #hoja.modo-hoja-detalle:not(.cerrada), .leaflet-control-zoom, #ubicame',
      ),
    ]
      .filter((e) => e.offsetHeight && getComputedStyle(e).visibility !== 'hidden' && !(alLado && e === hoja))
      .map((e) => ({
        izq: e.getBoundingClientRect().left,
        der: e.getBoundingClientRect().right,
        top: cima(e),
        fin: cima(e) + e.offsetHeight,
      }));
    const techo = barra.getBoundingClientRect().bottom + 8;
    const ponerEntre = (): boolean => {
      avisoUbicacion.style.maxWidth = `${m.width - izq - 24}px`;
      avisoUbicacion.style.left = `${izq + (m.width - izq) / 2}px`;
      const a = avisoUbicacion.getBoundingClientRect();
      const abajo = estorbos.filter((r) => r.der > a.left - 8 && r.izq < a.right + 8 && r.fin > m.top + m.height / 2);
      const piso = Math.min(pie.getBoundingClientRect().top, ...abajo.map((r) => r.top)) - 10;
      avisoUbicacion.style.bottom = `${m.bottom - piso}px`;
      const cabe = piso - a.height >= techo;
      const libre = estorbos.every((r) => r.der <= a.left - 8 || r.izq >= a.right + 8 || r.fin <= piso - a.height || r.top >= piso);
      return cabe && libre;
    };
    avisoUbicacion.classList.remove('arriba');
    // D-94: acostado va siempre dentro del buscador, para no tapar la ruta.
    if (!acostado.matches && ponerEntre()) return;
    // Sin lugar abajo (ficha con la explicación abierta): bajo la barra, como «Sin conexión».
    avisoUbicacion.removeAttribute('style');
    avisoUbicacion.classList.add('arriba');
    if (izq) {
      avisoUbicacion.style.left = `${izq + 10}px`;
      avisoUbicacion.style.maxWidth = `${m.width - izq - 76}px`;
    }
  }
  new MutationObserver((cambios) => {
    if (cambios.some((c) => c.target !== avisoUbicacion)) window.requestAnimationFrame(acomodarAviso);
  }).observe(app, { attributes: true, subtree: true, attributeFilter: ['hidden', 'class', 'data-abierta', 'data-altura'] });

  let avisoUbicacionFin: number | undefined;
  function avisarEnMapa(textoAviso: string): void {
    avisoUbicacion.textContent = textoAviso;
    avisoUbicacion.hidden = false;
    acomodarAviso();
    window.clearTimeout(avisoUbicacionFin);
    avisoUbicacionFin = window.setTimeout(() => {
      avisoUbicacion.hidden = true;
    }, 6000);
  }

  function ubicarmeEnMapa(): void {
    if (!('geolocation' in navigator)) {
      avisarEnMapa('Este navegador no da tu ubicación; la app sigue igual');
      return;
    }
    botonUbicame.disabled = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const yo = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        op.alUbicar(yo);
        avisoUbicacion.hidden = true;
        if (acostado.matches && ultimaCaja && document.querySelector('#hoja-cerca:not([hidden])')) {
          reencuadrar(); // D-94: acostado, «Cerca de ti» muestra la ruta completa y tu punto, sin acercarse a uno solo
        } else {
          cancelarEncuadre();
          mapa.setView([yo.lat, yo.lon], Math.max(mapa.getZoom(), 16));
        }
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
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }
  botonUbicame.addEventListener('click', ubicarmeEnMapa);

  let marcadorYo: L.Marker | null = null;
  function ponerMarcadorYo(yo: Punto): void {
    if (marcadorYo && capaUbicacion.hasLayer(marcadorYo)) {
      marcadorYo.setLatLng([yo.lat, yo.lon]);
    } else {
      marcadorYo = L.marker([yo.lat, yo.lon], {
        icon: L.divIcon({ className: 'punto-yo', html: '<div class="yo"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }),
        title: 'Tú',
        alt: 'Tu ubicación',
        keyboard: false,
      }).addTo(capaUbicacion);
    }
  }

  // Reemplaza el antiguo setInterval(..., 250): solo corre cuando cambia tamaño, orientación o UI.
  function acomodarEncimados(): void {
    app.classList.remove('chip-aparta', 'controles-aparte');
    const raizCercana = document.querySelector<HTMLElement>('#cercana');
    const caja = raizCercana?.querySelector<HTMLElement>('.cn-caja') ?? null;
    const zoom = document.querySelector<HTMLElement>('.leaflet-control-zoom');
    const rc = caja && !caja.hidden && raizCercana && getComputedStyle(raizCercana).visibility !== 'hidden' ? caja.getBoundingClientRect() : null;
    const ctl = [zoom, botonUbicame].filter((e): e is HTMLElement => !!e).map((e) => e.getBoundingClientRect());
    if (rc && ctl.some((r) => choca(r, rc))) app.classList.add('controles-aparte');
    if (!chip.hidden && getComputedStyle(chip).display !== 'none') {
      const rch = chip.getBoundingClientRect();
      const otros = app.classList.contains('controles-aparte') ? [] : ctl;
      if (rc) otros.push(rc);
      if (otros.some((r) => choca(r, rch))) app.classList.add('chip-aparta');
    }
  }

  function acomodarControles(): void {
    const lugar = acostado.matches ? 'bottomright' : 'topright';
    controlUbicame.remove();
    controlZoom.setPosition(lugar);
    controlUbicame.setPosition(lugar);
    controlUbicame.addTo(mapa);
    window.requestAnimationFrame(acomodarEncimados);
  }
  acomodarControles();
  acostado.addEventListener('change', acomodarControles);
  window.addEventListener('resize', acomodarEncimados);
  window.addEventListener('resize', acomodarAviso);

  let turnoVerEnMapa = 0;
  function verEnMapa(p: Punto, titulo: string, lineas: string[]): void {
    const turno = ++turnoVerEnMapa;
    op.cerrarPanelEnTelefono();
    const ficha = fichaConMargenes(260);
    ficha.options.autoPan = false;
    ficha.setContent(() => cajaFicha(titulo, lineas, (_, linea) => linea.includes('POR VERIFICAR')));
    const r = (e: Element) => e.getBoundingClientRect();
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
      const c = r(ficha.getElement()!);
      const m = r(lienzo);
      const izq = (op.panelAbierto() ? Math.max(m.left, r(hoja).right) : m.left) + 8;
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

  return {
    mapa,
    acostado,
    capaZonas,
    dibujarZonas,
    encuadrar,
    reencuadrar,
    limpiarCaja,
    cancelarEncuadre,
    asegurarVisible,
    rellenoCalcula,
    ponerMarcadorYo,
    ubicarmeEnMapa,
    verEnMapa,
    acomodarEncimados,
    ponerTema,
  };
}
