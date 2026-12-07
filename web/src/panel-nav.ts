// Navegación del panel lateral, pestañas, foco accesible, bienvenida y lista/recientes de rutas.
import type { Ruta } from './datos';
import { ICONO_CALCULA, ICONO_CERRAR, ICONO_MENU, ICONO_RUTAS } from './iconos';
import { tarjetaPartida, vigiaLetra } from './tarjeta-ruta';
import { AVISO_COLORES, CLAVE_BIENVENIDA, CLAVE_RECIENTES, agregarReciente, insignia, leerRecientes, type ColorTarjeta } from './tarjetas';

const FOCALIZABLES =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

export function nombreAccesible(ruta: Ruta): string {
  return `${insignia(ruta)}: ${ruta.nombre}${ruta.tipo === 'intermunicipal' ? ' · Intermunicipal' : ''}`;
}

export interface PanelNavOpciones {
  app: HTMLElement;
  hoja: HTMLElement;
  alCambiarPanel: (abierto: boolean) => void;
  hayFichaAbierta: () => boolean;
  cerrarFicha: () => void;
  alElegirRuta: (id: string) => void;
  alAbrirDestino: () => void;
}

export function montarPanelNav(op: PanelNavOpciones) {
  const { app, hoja } = op;
  const botonMenu = document.querySelector<HTMLButtonElement>('#boton-menu')!;
  const cerrarMenu = document.querySelector<HTMLButtonElement>('#cerrar-menu')!;
  const velo = document.querySelector<HTMLElement>('#velo')!;
  const modoRutas = document.querySelector<HTMLElement>('#modo-rutas')!;
  const modoCalcula = document.querySelector<HTMLElement>('#modo-calcula')!;
  const pestanaRutas = document.querySelector<HTMLButtonElement>('#pestana-rutas')!;
  const pestanaCalcula = document.querySelector<HTMLButtonElement>('#pestana-calcula')!;
  const bienvenida = document.querySelector<HTMLElement>('#bienvenida')!;
  const contTarjetas = document.querySelector<HTMLElement>('#tarjetas')!;
  const seccionRecientes = document.querySelector<HTMLElement>('#recientes')!;
  const listaRecientes = document.querySelector<HTMLElement>('#lista-recientes')!;

  botonMenu.innerHTML = ICONO_MENU;
  cerrarMenu.innerHTML = ICONO_CERRAR;
  pestanaRutas.insertAdjacentHTML('afterbegin', ICONO_RUTAS);
  pestanaCalcula.insertAdjacentHTML('afterbegin', ICONO_CALCULA);
  document.querySelector<HTMLElement>('#aviso-colores')!.textContent = AVISO_COLORES;

  const panelAbierto = (): boolean => !hoja.classList.contains('cerrada');
  let panelAbiertoEn = 0;

  function ponerPanel(abierto: boolean, enfocar = true): void {
    if (abierto && !panelAbierto()) panelAbiertoEn = performance.now();
    hoja.classList.toggle('cerrada', !abierto);
    app.classList.toggle('menu-abierto', abierto);
    hoja.toggleAttribute('inert', !abierto);
    velo.hidden = !abierto;
    botonMenu.setAttribute('aria-expanded', String(abierto));
    op.alCambiarPanel(abierto);
    if (abierto && enfocar) cerrarMenu.focus({ preventScroll: true });
  }

  function ponerModo(modo: 'rutas' | 'calcula'): void {
    const calcula = modo === 'calcula';
    modoRutas.hidden = calcula;
    modoCalcula.hidden = !calcula;
    pestanaRutas.classList.toggle('activo', !calcula);
    pestanaCalcula.classList.toggle('activo', calcula);
    pestanaRutas.setAttribute('aria-pressed', String(!calcula));
    pestanaCalcula.setAttribute('aria-pressed', String(calcula));
  }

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

  // Bienvenida de primera vez (se reemplazará en Paso 3).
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
      // Navegación privada sin almacenamiento.
    }
  }

  bienvenida.hidden = bienvenidaVista();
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
    op.alAbrirDestino();
  });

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
  pestanaRutas.addEventListener('click', () => ponerModo('rutas'));
  pestanaCalcula.addEventListener('click', () => ponerModo('calcula'));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panelAbierto()) {
      ponerPanel(false);
      botonMenu.focus();
    } else if (e.key === 'Escape' && !bienvenida.hidden) {
      cerrarBienvenida();
      botonMenu.focus({ preventScroll: true });
    } else if (e.key === 'Escape' && op.hayFichaAbierta()) {
      op.cerrarFicha();
    }
    if (e.key === 'Tab') {
      const caja = !bienvenida.hidden ? bienvenida : panelAbierto() ? hoja : null;
      if (caja) atraparFoco(e, caja);
    }
  });

  // Tarjetas de rutas y recientes en localStorage.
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
    const lista = recientesGuardadas();
    seccionRecientes.hidden = lista.length === 0;
    listaRecientes.querySelectorAll('.tarjeta-nombre').forEach((n) => vigiaLetra.unobserve(n));
    listaRecientes.replaceChildren(...lista.map((id) => crearTarjeta(rutasPorId.get(id)!)));
  }

  function registrarReciente(id: string): void {
    guardarRecientes(agregarReciente(recientesGuardadas(), id));
  }

  function cargarCatalogo(rutas: Ruta[], mapaIds: Map<string, Ruta>, mapaColores: Map<string, ColorTarjeta>): void {
    rutasPorId = mapaIds;
    colores = mapaColores;
    contTarjetas.replaceChildren(...rutas.map((r) => crearTarjeta(r)));
    pintarRecientes();
  }

  document.querySelector<HTMLButtonElement>('#borrar-recientes')!.addEventListener('click', () => {
    guardarRecientes([]);
    pintarRecientes();
  });

  return {
    panelAbierto,
    ponerPanel,
    ponerModo,
    cargarCatalogo,
    pintarRecientes,
    registrarReciente,
  };
}
