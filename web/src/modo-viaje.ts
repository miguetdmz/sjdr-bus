// v0.21 (D-97 · Pieza 4): Modo Viaje paso a paso (copiloto 100 % local en el teléfono).
// Muestra parada actual, progreso y alerta visual ámbar MIDOT cuando falta 1 parada para bajar.
// Si el usuario tiene GPS activo, avanza automáticamente dentro del navegador sin enviar datos a ningún servidor.
import L from 'leaflet';
import { distanciaMetros, type Punto } from './geo';
import { ICONO_BRUJULA, ICONO_CAMPANA, ICONO_CHECK } from './iconos';
import type { ColorTarjeta } from './tarjetas';
import type { ParadaTrazo } from './trazos';

export type FaseViaje = 'en-camino' | 'siguiente' | 'llegaste';

export interface ProgresoViaje {
  faltan: number;
  fase: FaseViaje;
  porcentaje: number;
}

export function estadoProgresoViaje(indiceActual: number, indiceDestino: number): ProgresoViaje {
  const destino = Math.max(1, indiceDestino);
  const actual = Math.max(0, Math.min(indiceActual, destino));
  const faltan = Math.max(0, destino - actual);
  const fase: FaseViaje = faltan === 0 ? 'llegaste' : faltan === 1 ? 'siguiente' : 'en-camino';
  const porcentaje = Math.round((actual / destino) * 100);
  return { faltan, fase, porcentaje };
}

export function paradaMasCercanaIndice(
  paradas: readonly ParadaTrazo[],
  yo: Punto | null,
  desdeIndice = 0,
  radioAutoM = 180,
): number | null {
  if (!yo || !paradas.length) return null;
  let mejorIdx: number | null = null;
  let mejorM = Number.POSITIVE_INFINITY;
  for (let i = Math.max(0, desdeIndice); i < paradas.length; i++) {
    const p = paradas[i];
    if (p.lat == null || p.lon == null) continue;
    const m = distanciaMetros(yo, { lat: p.lat, lon: p.lon });
    if (m <= radioAutoM && m < mejorM) {
      mejorM = m;
      mejorIdx = i;
    }
  }
  return mejorIdx;
}

export interface InicioViaje {
  route_id: string;
  insignia: string;
  color?: ColorTarjeta;
  sentidoEtiqueta: string;
  paradas: ParadaTrazo[];
  indiceInicio?: number;
  indiceDestino?: number;
}

export interface MontajeModoViaje {
  contenedor: HTMLElement;
  mapa: L.Map;
  yo: () => Punto | null;
  alCambiar: (activo: boolean) => void;
}

export interface ControlModoViaje {
  iniciar: (datos: InicioViaje) => void;
  detener: () => void;
  activo: () => boolean;
  actualizarUbicacion: (yo: Punto) => void;
}

export function montarModoViaje(op: MontajeModoViaje): ControlModoViaje {
  const { contenedor, mapa } = op;
  const capa = L.layerGroup().addTo(mapa);

  let viaje: {
    route_id: string;
    insignia: string;
    color?: ColorTarjeta;
    sentidoEtiqueta: string;
    paradas: ParadaTrazo[];
    actual: number;
    destino: number;
  } | null = null;

  let watchId: number | null = null;

  function detenerGps(): void {
    if (watchId != null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchId);
    }
    watchId = null;
  }

  function pintarMarcador(): void {
    capa.clearLayers();
    if (!viaje) return;
    const p = viaje.paradas[viaje.actual];
    if (!p || p.lat == null || p.lon == null) return;
    L.circleMarker([p.lat, p.lon], {
      radius: 11,
      color: '#151412',
      weight: 2.5,
      fillColor: '#e2b100',
      fillOpacity: 1,
      interactive: false,
    }).addTo(capa);
  }

  function iniciarGpsLocal(): void {
    detenerGps();
    if (!('geolocation' in navigator) || !('permissions' in navigator)) return;
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((perm) => {
        if (perm.state !== 'granted' || !viaje) return;
        watchId = navigator.geolocation.watchPosition(
          (pos) => {
            actualizarUbicacion({ lat: pos.coords.latitude, lon: pos.coords.longitude });
          },
          () => undefined,
          { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
        );
      })
      .catch(() => undefined);
  }

  function detener(): void {
    const estaba = !!viaje;
    viaje = null;
    detenerGps();
    capa.clearLayers();
    contenedor.hidden = true;
    contenedor.replaceChildren();
    if (estaba) op.alCambiar(false);
  }

  function actualizarUbicacion(yo: Punto): void {
    if (!viaje) return;
    const idx = paradaMasCercanaIndice(viaje.paradas, yo, viaje.actual, 180);
    if (idx != null && idx > viaje.actual && idx <= viaje.destino) {
      viaje.actual = idx;
      renderizar();
    }
  }

  function renderizar(): void {
    if (!viaje) return;
    const v = viaje;
    const { faltan, fase, porcentaje } = estadoProgresoViaje(v.actual, v.destino);
    const paradaActual = v.paradas[v.actual];
    const paradaDestino = v.paradas[v.destino];
    const paradaSig = v.paradas[Math.min(v.actual + 1, v.destino)];

    pintarMarcador();
    contenedor.replaceChildren();

    const franjas = document.createElement('div');
    franjas.className = 'midot-franjas';
    franjas.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 5; i++) franjas.append(document.createElement('i'));

    const cuerpo = document.createElement('div');
    cuerpo.className = 'mv-cuerpo';

    // 1. Cabecera: insignia + etiqueta + Terminar (>= 44 px)
    const cab = document.createElement('div');
    cab.className = 'mv-cab';

    const cabIzq = document.createElement('div');
    cabIzq.className = 'mv-cab-izq';

    const ins = document.createElement('span');
    ins.className = 'mv-insignia';
    ins.textContent = v.insignia;
    if (v.color) {
      ins.style.background = v.color.fondo;
      ins.style.color = v.color.texto;
    }

    const etq = document.createElement('span');
    etq.className = 'mv-etq';
    etq.textContent = `Modo Viaje · ${v.sentidoEtiqueta}`;

    cabIzq.append(ins, etq);

    const btnTerminar = document.createElement('button');
    btnTerminar.type = 'button';
    btnTerminar.id = 'mv-terminar';
    btnTerminar.className = 'mv-btn-sec';
    btnTerminar.textContent = 'Terminar';
    btnTerminar.addEventListener('click', detener);

    cab.append(cabIzq, btnTerminar);

    // 2. Tarjeta de estado (en-camino | siguiente | llegaste)
    const estadoBox = document.createElement('div');
    estadoBox.className = `mv-estado mv-fase-${fase}`;
    estadoBox.setAttribute('role', 'status');
    estadoBox.setAttribute('aria-live', 'polite');

    if (fase === 'llegaste') {
      const ico = document.createElement('span');
      ico.className = 'mv-ico-alerta';
      ico.innerHTML = ICONO_CHECK;
      const txt = document.createElement('div');
      txt.className = 'mv-alerta-txt';
      const tit = document.createElement('strong');
      tit.className = 'mv-parada-actual';
      tit.textContent = 'Llegaste a tu destino';
      const sub = document.createElement('span');
      sub.className = 'mv-sub';
      sub.textContent = paradaDestino.nombre;
      txt.append(tit, sub);
      estadoBox.append(ico, txt);
    } else if (fase === 'siguiente') {
      const ico = document.createElement('span');
      ico.className = 'mv-ico-alerta';
      ico.innerHTML = ICONO_CAMPANA;
      const txt = document.createElement('div');
      txt.className = 'mv-alerta-txt';
      const tit = document.createElement('strong');
      tit.className = 'mv-parada-actual';
      tit.textContent = 'Prepárate · Bajas en la siguiente';
      const sub = document.createElement('span');
      sub.className = 'mv-sub';
      sub.textContent = `Próxima: ${paradaSig.nombre}`;
      txt.append(tit, sub);
      estadoBox.append(ico, txt);
    } else {
      const filaTop = document.createElement('div');
      filaTop.className = 'mv-fila-top';
      const lbl = document.createElement('span');
      lbl.className = 'mv-etq-chica';
      lbl.textContent = 'Estás cerca de';
      const contFaltan = document.createElement('strong');
      contFaltan.className = 'mv-faltan';
      contFaltan.textContent = `Faltan ${faltan} paradas`;
      filaTop.append(lbl, contFaltan);

      const actualEl = document.createElement('strong');
      actualEl.className = 'mv-parada-actual';
      actualEl.textContent = paradaActual.nombre;

      const bajaEl = document.createElement('span');
      bajaEl.className = 'mv-baja';
      bajaEl.textContent = `Baja en: ${paradaDestino.nombre}`;

      estadoBox.append(filaTop, actualEl, bajaEl);
    }

    // 3. Progreso + nota de privacidad local
    const progWrap = document.createElement('div');
    progWrap.className = 'mv-progreso-wrap';
    const barra = document.createElement('div');
    barra.className = 'mv-barra';
    const relleno = document.createElement('div');
    relleno.className = 'mv-barra-relleno';
    relleno.style.width = `${porcentaje}%`;
    barra.append(relleno);

    const meta = document.createElement('div');
    meta.className = 'mv-meta';
    const pasoTxt = document.createElement('span');
    pasoTxt.textContent = `Parada ${v.actual + 1} de ${v.destino + 1}`;
    const privTxt = document.createElement('span');
    privTxt.textContent = 'GPS solo en tu teléfono';
    meta.append(pasoTxt, privTxt);
    progWrap.append(barra, meta);

    // 4. Botones de control manual (>= 44 px)
    const acciones = document.createElement('div');
    acciones.className = 'mv-acciones';

    const btnAnt = document.createElement('button');
    btnAnt.type = 'button';
    btnAnt.id = 'mv-anterior';
    btnAnt.className = 'mv-btn-sec';
    btnAnt.textContent = '← Anterior';
    btnAnt.disabled = v.actual <= 0;
    btnAnt.addEventListener('click', () => {
      if (!viaje || viaje.actual <= 0) return;
      viaje.actual -= 1;
      renderizar();
    });

    const btnSig = document.createElement('button');
    btnSig.type = 'button';
    btnSig.id = 'mv-siguiente';
    btnSig.className = 'mv-btn-pri';
    btnSig.textContent = fase === 'llegaste' ? 'Reiniciar viaje' : 'Siguiente parada →';
    btnSig.addEventListener('click', () => {
      if (!viaje) return;
      viaje.actual = viaje.actual >= viaje.destino ? 0 : viaje.actual + 1;
      renderizar();
    });

    acciones.append(btnAnt, btnSig);
    cuerpo.append(cab, estadoBox, progWrap, acciones);
    contenedor.append(franjas, cuerpo);
  }

  function iniciar(datos: InicioViaje): void {
    if (datos.paradas.length < 2) return;
    const destino = Math.min(datos.paradas.length - 1, Math.max(1, datos.indiceDestino ?? datos.paradas.length - 1));
    let inicio = Math.max(0, Math.min(datos.indiceInicio ?? 0, destino - 1));
    const yoActual = op.yo();
    if (datos.indiceInicio == null && yoActual) {
      const cercana = paradaMasCercanaIndice(datos.paradas, yoActual, 0, 1200);
      if (cercana != null && cercana < destino) inicio = cercana;
    }
    viaje = {
      route_id: datos.route_id,
      insignia: datos.insignia,
      color: datos.color,
      sentidoEtiqueta: datos.sentidoEtiqueta,
      paradas: datos.paradas,
      actual: inicio,
      destino,
    };
    contenedor.hidden = false;
    renderizar();
    iniciarGpsLocal();
    op.alCambiar(true);
  }

  return {
    iniciar,
    detener,
    activo: () => !!viaje,
    actualizarUbicacion,
  };
}

export function contenidoBotonIniciarViaje(): string {
  return `${ICONO_BRUJULA}<span>Iniciar viaje paso a paso</span>`;
}
