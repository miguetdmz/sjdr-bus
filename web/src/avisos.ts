// v0.21 (D-97 · Pieza 1): Avisos y desvíos comunitarios en vivo con caducidad automática.
// Si no hay avisos vigentes para la fecha actual de SJR, no ocupa espacio en pantalla.
import { ICONO_ALERTA } from './iconos';

export interface AvisoComunitario {
  id: string;
  rutas: string[]; // ['*'] para aviso general o ['U-001', 'U-002']
  titulo: string;
  mensaje: string;
  desde?: string; // YYYY-MM-DD (hora SJR)
  vence: string; // YYYY-MM-DD (hora SJR, inclusive)
  nivel?: 'aviso' | 'desvio';
}

export function fechaISO(ahora: Date): string {
  const y = ahora.getFullYear();
  const m = String(ahora.getMonth() + 1).padStart(2, '0');
  const d = String(ahora.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function avisosVigentes(lista: readonly AvisoComunitario[], ahora: Date, routeId?: string): AvisoComunitario[] {
  const hoy = fechaISO(ahora);
  return lista.filter((a) => {
    if (!a || !a.vence || !a.mensaje) return false;
    if (a.desde && hoy < a.desde) return false;
    if (hoy > a.vence) return false;
    if (!Array.isArray(a.rutas) || !a.rutas.length) return false;
    if (a.rutas.includes('*')) return true;
    return !!routeId && a.rutas.includes(routeId);
  });
}

export async function cargarAvisos(): Promise<AvisoComunitario[]> {
  const override = (window as unknown as { __SJDR_AVISOS__?: AvisoComunitario[] }).__SJDR_AVISOS__;
  if (Array.isArray(override)) return override;
  try {
    const r = await fetch('./datos/avisos.json', { cache: 'no-cache' });
    if (!r.ok) return [];
    const json = (await r.json()) as { avisos?: AvisoComunitario[] };
    return Array.isArray(json.avisos) ? json.avisos : [];
  } catch {
    return [];
  }
}

export function crearBannerAvisos(avisos: readonly AvisoComunitario[]): HTMLElement | null {
  if (!avisos.length) return null;
  const cont = document.createElement('div');
  cont.className = 'avisos-ruta';
  cont.setAttribute('role', 'status');
  cont.setAttribute('aria-live', 'polite');

  for (const a of avisos) {
    const caja = document.createElement('div');
    caja.className = `aviso-vivo ${a.nivel === 'desvio' ? 'aviso-desvio' : 'aviso-general'}`;
    caja.dataset.avisoId = a.id;

    const ico = document.createElement('span');
    ico.className = 'aviso-vivo-ico';
    ico.innerHTML = ICONO_ALERTA;

    const cuerpo = document.createElement('div');
    cuerpo.className = 'aviso-vivo-cuerpo';

    const cab = document.createElement('div');
    cab.className = 'aviso-vivo-cab';
    const etq = document.createElement('span');
    etq.className = 'aviso-vivo-etq';
    etq.textContent = a.titulo || (a.nivel === 'desvio' ? 'Desvío temporal' : 'Aviso en vivo');
    cab.append(etq);

    const msg = document.createElement('p');
    msg.className = 'aviso-vivo-msg';
    msg.textContent = a.mensaje;

    cuerpo.append(cab, msg);
    caja.append(ico, cuerpo);
    cont.append(caja);
  }
  return cont;
}
