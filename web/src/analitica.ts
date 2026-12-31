// v0.22 (D-98): Analítica ligera 100 % anónima y sin cookies vía Vercel Web Analytics ($0).
// - Cero dependencias externas npm y cero dominios de terceros (script same-origin /_vercel/insights/script.js).
// - Solo se activa en producción sobre *.vercel.app (nunca en localhost ni pruebas).
// - Respeta Do Not Track (DNT = 1) y nunca envía ubicación, correos ni datos personales.

type VaFn = (comando: 'event', datos: { name: string; data?: Record<string, string | number | boolean> }) => void;

interface VentanaConVa extends Window {
  va?: VaFn;
  vaq?: unknown[];
}

function puedeMedir(): boolean {
  if (!import.meta.env.PROD) return false;
  const host = window.location.hostname;
  if (!host.endsWith('.vercel.app') && host !== 'sjdrbus-sjr.vercel.app') return false;
  if (navigator.doNotTrack === '1') return false;
  return true;
}

export function iniciarAnalitica(): void {
  if (!puedeMedir()) return;
  const w = window as VentanaConVa;
  if (document.querySelector('script[data-sjdr-va]')) return;
  if (!w.va) {
    w.vaq = w.vaq || [];
    w.va = ((...args: unknown[]) => {
      w.vaq?.push(args);
    }) as unknown as VaFn;
  }
  const s = document.createElement('script');
  s.defer = true;
  s.src = '/_vercel/insights/script.js';
  s.dataset.sjdrVa = '1';
  document.head.append(s);
}

export function registrarEvento(nombre: string, datos?: Record<string, string | number | boolean>): void {
  if (!puedeMedir()) return;
  const w = window as VentanaConVa;
  try {
    w.va?.('event', datos ? { name: nombre, data: datos } : { name: nombre });
  } catch {
    // Nunca interrumpe la experiencia del usuario.
  }
}
