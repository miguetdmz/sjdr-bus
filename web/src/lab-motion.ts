// Técnicas seleccionadas del Laboratorio 05 de Muse aplicadas a SJDR Bus:
// - Easing físico (easeOutExpo), solo transform/opacity en GPU (0 CLS).
// - Contadores animados rápidos (~420 ms) con tabular-nums.
// - Micro-decode / scramble (~260 ms) al cambiar de sentido (1 momento firma).
// - Spotlight (--mx/--my) y botón magnético (±6 px) SOLO en puntero fino (desktop),
//   para que nunca desalineen controles en pantallas táctiles.
// - Respeto estricto a `prefers-reduced-motion: reduce`.

const prefiereReducido = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const esPunteroFino = (): boolean => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const CHARS_DECODE = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ0123456789';

// Contador animado easeOutExpo (duración corta pensada para consulta rápida en la calle).
export function animarContador(nodo: HTMLElement, desde: number, hasta: number, prefijo = '', sufijo = ''): void {
  const textoFinal = `${prefijo}${Math.round(hasta)}${sufijo}`;
  if (prefiereReducido() || desde === hasta) {
    nodo.textContent = textoFinal;
    return;
  }
  const inicio = performance.now();
  const duracion = 420;
  const paso = (ahora: number): void => {
    const p = Math.min(1, (ahora - inicio) / duracion);
    const ease = p === 1 ? 1 : 1 - 2 ** (-10 * p);
    const actual = Math.round(desde + (hasta - desde) * ease);
    nodo.textContent = `${prefijo}${actual}${sufijo}`;
    if (p < 1) window.requestAnimationFrame(paso);
    else nodo.textContent = textoFinal;
  };
  window.requestAnimationFrame(paso);
}

// Micro-decode ultrarrápido (~260 ms) al cambiar de sentido (Ida ↔ Vuelta).
export function animarDecode(nodo: HTMLElement, textoFinal: string): void {
  if (prefiereReducido()) {
    nodo.textContent = textoFinal;
    return;
  }
  let cuadro = 0;
  const total = 12;
  const paso = (): void => {
    cuadro++;
    const fijados = Math.floor((cuadro / total) * textoFinal.length);
    nodo.textContent = textoFinal
      .split('')
      .map((c, i) => (c === ' ' || c === '→' || i < fijados ? c : CHARS_DECODE[Math.floor(Math.random() * CHARS_DECODE.length)]))
      .join('');
    if (cuadro < total) window.requestAnimationFrame(paso);
    else nodo.textContent = textoFinal;
  };
  window.requestAnimationFrame(paso);
}

// Spotlight radial que sigue al cursor vía variables CSS (--mx / --my).
export function activarSpotlight(nodo: HTMLElement): void {
  if (!esPunteroFino() || nodo.dataset.labSpotlight === '1') return;
  nodo.dataset.labSpotlight = '1';
  nodo.classList.add('lab-spotlight');
  nodo.addEventListener('pointermove', (e) => {
    if (prefiereReducido()) return;
    const r = nodo.getBoundingClientRect();
    nodo.style.setProperty('--mx', `${Math.round(e.clientX - r.left)}px`);
    nodo.style.setProperty('--my', `${Math.round(e.clientY - r.top)}px`);
  });
}

// Botón magnético sutil (±6 px) exclusivamente en puntero fino (nunca en táctil).
export function activarMagnetico(nodo: HTMLElement, maxPx = 6): void {
  if (!esPunteroFino() || nodo.dataset.labMag === '1') return;
  nodo.dataset.labMag = '1';
  nodo.classList.add('lab-mag');
  nodo.addEventListener('pointermove', (e) => {
    if (prefiereReducido()) return;
    const r = nodo.getBoundingClientRect();
    const dx = Math.max(-maxPx, Math.min(maxPx, (e.clientX - (r.left + r.width / 2)) * 0.14));
    const dy = Math.max(-maxPx, Math.min(maxPx, (e.clientY - (r.top + r.height / 2)) * 0.18));
    nodo.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  });
  nodo.addEventListener('pointerleave', () => {
    nodo.style.transform = '';
  });
}

// Microinteracción física (< 240 ms, sin rebote excesivo) para confirmaciones (p. ej. Fijar).
export function pulsarConfirmacion(nodo: HTMLElement): void {
  if (prefiereReducido()) return;
  nodo.classList.remove('lab-pop');
  void nodo.offsetWidth;
  nodo.classList.add('lab-pop');
}
