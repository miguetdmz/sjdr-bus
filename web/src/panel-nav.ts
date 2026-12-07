// Navegación unificada: cajón lateral en computadora y Bottom Sheet (media / alta) en móvil,
// pestañas Rutas / Calcula, filtro instantáneo de rutas, favoritas/recientes y foco accesible.
import type { Ruta } from './datos';
import { ICONO_CALCULA, ICONO_CERRAR, ICONO_MENU, ICONO_RUTAS } from './iconos';
import { tarjetaPartida, vigiaLetra } from './tarjeta-ruta';
import { CLAVE_RECIENTES, agregarReciente, insignia, leerRecientes, type ColorTarjeta } from './tarjetas';
import { leerFijadas } from './transit-ui';

const FOCALIZABLES =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

const normTexto = (t: string): string =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function nombreAccesible(ruta: Ruta): string {
  return `${insignia(ruta)}: ${ruta.nombre}${ruta.tipo === 'intermunicipal' ? ' · Intermunicipal' : ''}`;
}

export interface PanelNavOpciones {
  app: HTMLElement;
  hoja: HTMLElement;
  escritorio: () => boolean;
  alCambiarPanel: (abierto: boolean) => void;
  hayFichaAbierta: () => boolean;
  cerrarFicha: () => void;
  alElegirRuta: (id: string) => void;
  alCerrarDetalleEnMapa: () => void;
}

export function montarPanelNav(op: PanelNavOpciones) {
  const { app, hoja } = op;
  const botonMenu = document.querySelector<HTMLButtonElement>('#boton-menu')!;
  const cerrarMenu = document.querySelector<HTMLButtonElement>('#cerrar-menu')!;
  const cerrarDetalle = document.querySelector<HTMLButtonElement>('#cerrar-detalle')!;
  const manija = document.querySelector<HTMLButtonElement>('#hoja-manija')!;
  const velo = document.querySelector<HTMLElement>('#velo')!;
  const modoRutas = document.querySelector<HTMLElement>('#modo-rutas')!;
  const modoCalcula = document.querySelector<HTMLElement>('#modo-calcula')!;
  const pestanaRutas = document.querySelector<HTMLButtonElement>('#pestana-rutas')!;
  const pestanaCalcula = document.querySelector<HTMLButtonElement>('#pestana-calcula')!;
  const contTarjetas = document.querySelector<HTMLElement>('#tarjetas')!;
  const seccionRecientes = document.querySelector<HTMLElement>('#recientes')!;
  const listaRecientes = document.querySelector<HTMLElement>('#lista-recientes')!;
  const filtroInput = document.querySelector<HTMLInputElement>('#filtro-rutas')!;
  const filtroLimpiar = document.querySelector<HTMLButtonElement>('#filtro-limpiar')!;
  const filtroVacio = document.querySelector<HTMLElement>('#filtro-vacio')!;

  botonMenu.innerHTML = ICONO_MENU;
  cerrarMenu.innerHTML = ICONO_CERRAR;
  cerrarDetalle.innerHTML = ICONO_CERRAR;
  pestanaRutas.insertAdjacentHTML('afterbegin', ICONO_RUTAS);
  pestanaCalcula.insertAdjacentHTML('afterbegin', ICONO_CALCULA);

  const panelAbierto = (): boolean => !hoja.classList.contains('cerrada');
  let panelAbiertoEn = 0;
  let modoDetalleHoja = false;

  function actualizarVelo(): void {
    // En móvil viendo una ruta (Bottom Sheet a media altura), el mapa queda libre e interactivo arriba sin velo.
    const ocultarVelo = !panelAbierto() || (modoDetalleHoja && !op.escritorio() && hoja.dataset.altura !== 'alta');
    velo.hidden = ocultarVelo;
  }

  function ponerAlturaHoja(altura: 'media' | 'alta'): void {
    hoja.dataset.altura = altura;
    actualizarVelo();
    op.alCambiarPanel(panelAbierto());
  }

  function ponerModoDetalle(activo: boolean): void {
    modoDetalleHoja = activo;
    hoja.classList.toggle('modo-hoja-detalle', activo);
    hoja.dataset.altura = activo ? 'media' : 'alta';
    actualizarVelo();
  }

  function ponerPanel(abierto: boolean, enfocar = true): void {
    if (abierto && !panelAbierto()) panelAbiertoEn = performance.now();
    hoja.classList.toggle('cerrada', !abierto);
    app.classList.toggle('menu-abierto', abierto);
    hoja.toggleAttribute('inert', !abierto);
    botonMenu.setAttribute('aria-expanded', String(abierto));
    actualizarVelo();
    op.alCambiarPanel(abierto);
    if (abierto && enfocar) {
      const destinoFoco = modoDetalleHoja && !op.escritorio() && !modoRutas.hidden ? cerrarDetalle : cerrarMenu;
      destinoFoco.focus({ preventScroll: true });
    }
  }

  function ponerModo(modo: 'rutas' | 'calcula'): void {
    const calcula = modo === 'calcula';
    modoRutas.hidden = calcula;
    modoCalcula.hidden = !calcula;
    pestanaRutas.classList.toggle('activo', !calcula);
    pestanaCalcula.classList.toggle('activo', calcula);
    pestanaRutas.setAttribute('aria-pressed', String(!calcula));
    pestanaCalcula.setAttribute('aria-pressed', String(calcula));
    if (calcula) {
      hoja.classList.remove('modo-hoja-detalle');
      hoja.dataset.altura = 'alta';
    } else if (modoDetalleHoja) {
      hoja.classList.add('modo-hoja-detalle');
      hoja.dataset.altura = 'media';
    }
    actualizarVelo();
  }

  // Manija táctil para expandir/contraer el Bottom Sheet en móvil.
  let y0 = 0;
  let arrastro = false;
  manija.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    y0 = e.clientY;
    arrastro = false;
  });
  manija.addEventListener('pointerup', (e) => {
    const dy = e.clientY - y0;
    if (Math.abs(dy) >= 28) {
      arrastro = true;
      if (dy < 0) ponerAlturaHoja('alta');
      else if (hoja.dataset.altura === 'alta') ponerAlturaHoja('media');
      else ponerPanel(false, false);
    }
  });
  manija.addEventListener('click', () => {
    if (arrastro) {
      arrastro = false;
      return;
    }
    ponerAlturaHoja(hoja.dataset.altura === 'alta' ? 'media' : 'alta');
  });

  function atraparFoco(e: KeyboardEvent, caja: HTMLElement): void {
    const lista = [...caja.querySelectorAll<HTMLElement>(FOCALIZABLES)].filter(
      (x) => x.getClientRects().length > 0 && getComputedStyle(x).visibility !== 'hidden',
    );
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

  hoja.toggleAttribute('inert', true);
  botonMenu.addEventListener('click', () => ponerPanel(!panelAbierto()));
  cerrarMenu.addEventListener('click', () => {
    if (modoDetalleHoja && !modoRutas.hidden) op.alCerrarDetalleEnMapa();
    ponerPanel(false);
    botonMenu.focus();
  });
  cerrarDetalle.addEventListener('click', () => {
    op.alCerrarDetalleEnMapa();
    ponerPanel(false);
    botonMenu.focus();
  });
  velo.addEventListener('click', () => {
    if (performance.now() - panelAbiertoEn < 120) return;
    ponerPanel(false);
  });
  pestanaRutas.addEventListener('click', () => ponerModo('rutas'));
  pestanaCalcula.addEventListener('click', () => ponerModo('calcula'));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panelAbierto()) {
      ponerPanel(false);
      botonMenu.focus();
    } else if (e.key === 'Escape' && op.hayFichaAbierta()) {
      op.cerrarFicha();
    }
    if (e.key === 'Tab' && panelAbierto() && !velo.hidden) {
      atraparFoco(e, hoja);
    }
  });

  // Tarjetas de rutas, filtro instantáneo y frecuentes (fijadas + recientes).
  let todasLasRutas: Ruta[] = [];
  let rutasPorId = new Map<string, Ruta>();
  let colores = new Map<string, ColorTarjeta>();

  function crearTarjeta(ruta: Ruta): HTMLButtonElement {
    const t = tarjetaPartida({
      route_id: ruta.route_id,
      insignia: insignia(ruta),
      nombre: ruta.nombre,
      etiqueta: nombreAccesible(ruta),
      color: colores.get(ruta.route_id)!,
    });
    t.addEventListener('click', () => op.alElegirRuta(ruta.route_id));
    return t;
  }

  function pintarTarjetasFiltradas(): void {
    const q = normTexto(filtroInput.value);
    filtroLimpiar.hidden = !q;
    const filtradas = q
      ? todasLasRutas.filter((r) => normTexto(`${insignia(r)} ${r.numero} ${r.nombre}`).includes(q))
      : todasLasRutas;
    contTarjetas.querySelectorAll('.tarjeta-nombre').forEach((n) => vigiaLetra.unobserve(n));
    contTarjetas.replaceChildren(...filtradas.map((r) => crearTarjeta(r)));
    filtroVacio.hidden = filtradas.length > 0;
    seccionRecientes.hidden = !!q || listaRecientes.childElementCount === 0;
  }

  filtroInput.addEventListener('input', pintarTarjetasFiltradas);
  filtroLimpiar.addEventListener('click', () => {
    filtroInput.value = '';
    pintarTarjetasFiltradas();
    filtroInput.focus();
  });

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
      // Navegación privada sin almacenamiento.
    }
  }

  function pintarRecientes(): void {
    const fijadas = leerFijadas().filter((id) => rutasPorId.has(id));
    const recientes = recientesGuardadas();
    const combinadas = [...new Set([...fijadas, ...recientes])].slice(0, 6);
    listaRecientes.querySelectorAll('.tarjeta-nombre').forEach((n) => vigiaLetra.unobserve(n));
    listaRecientes.replaceChildren(...combinadas.map((id) => crearTarjeta(rutasPorId.get(id)!)));
    seccionRecientes.hidden = combinadas.length === 0 || !!normTexto(filtroInput.value);
  }

  function registrarReciente(id: string): void {
    guardarRecientes(agregarReciente(recientesGuardadas(), id));
  }

  function cargarCatalogo(rutas: Ruta[], mapaIds: Map<string, Ruta>, mapaColores: Map<string, ColorTarjeta>): void {
    todasLasRutas = rutas;
    rutasPorId = mapaIds;
    colores = mapaColores;
    pintarRecientes();
    pintarTarjetasFiltradas();
  }

  document.querySelector<HTMLButtonElement>('#borrar-recientes')!.addEventListener('click', () => {
    guardarRecientes([]);
    pintarRecientes();
  });

  return {
    panelAbierto,
    ponerPanel,
    ponerModo,
    ponerModoDetalle,
    ponerAlturaHoja,
    cargarCatalogo,
    pintarRecientes,
    registrarReciente,
  };
}
