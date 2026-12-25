// Controlador de Modo Claro / Modo Oscuro (Pizarra Teal) para SJDR Bus v0.12.
// - Respeta `prefers-color-scheme` del sistema si el usuario no eligió manualmente.
// - Guarda la preferencia en localStorage y actualiza `<meta name="theme-color">` para PWA Android/iOS.
export type Tema = 'claro' | 'oscuro';

const CLAVE_TEMA = 'sjdr-bus-tema';
const COLOR_CLARO = '#e4e1d6';
const COLOR_OSCURO = '#171613';

const ICONO_LUNA =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/></svg>';
const ICONO_SOL =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>';

function leerGuardado(): Tema | null {
  try {
    const v = localStorage.getItem(CLAVE_TEMA);
    return v === 'claro' || v === 'oscuro' ? v : null;
  } catch {
    return null;
  }
}

function guardar(tema: Tema): void {
  try {
    localStorage.setItem(CLAVE_TEMA, tema);
  } catch {
    // Navegación privada sin almacenamiento.
  }
}

export function temaInicial(): Tema {
  return leerGuardado() ?? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro');
}

export function temaActual(): Tema {
  return document.documentElement.dataset.tema === 'oscuro' ? 'oscuro' : 'claro';
}

export function esTemaOscuro(): boolean {
  return temaActual() === 'oscuro';
}

function aplicarEnDocumento(tema: Tema): void {
  document.documentElement.dataset.tema = tema;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = tema === 'oscuro' ? COLOR_OSCURO : COLOR_CLARO;
}

export function montarTema(boton: HTMLButtonElement, alCambiar?: (tema: Tema) => void) {
  const mediaOscuro = window.matchMedia('(prefers-color-scheme: dark)');

  function pintarBoton(tema: Tema): void {
    const oscuro = tema === 'oscuro';
    boton.innerHTML = oscuro ? ICONO_SOL : ICONO_LUNA;
    boton.setAttribute('aria-pressed', String(oscuro));
    boton.setAttribute('aria-label', oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    boton.title = oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  }

  function poner(tema: Tema, persistir: boolean): void {
    aplicarEnDocumento(tema);
    pintarBoton(tema);
    if (persistir) guardar(tema);
    alCambiar?.(tema);
  }

  const inicial: Tema = leerGuardado() ?? (mediaOscuro.matches ? 'oscuro' : 'claro');
  aplicarEnDocumento(inicial);
  pintarBoton(inicial);

  boton.addEventListener('click', () => {
    poner(esTemaOscuro() ? 'claro' : 'oscuro', true);
  });

  mediaOscuro.addEventListener('change', (e) => {
    if (leerGuardado()) return;
    poner(e.matches ? 'oscuro' : 'claro', false);
  });

  return {
    actual: temaActual,
    esOscuro: esTemaOscuro,
  };
}
