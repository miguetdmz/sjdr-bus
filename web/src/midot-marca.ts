// Insignia interactiva «MIDOT Lab» en matriz de puntitos finos estilo Apple 80s:
// - Muestrea la tipografía local Fraunces 900 en puntitos circulares nítidos (Retina DPR).
// - Al pasar el cursor (hover), los puntitos se descomponen con dispersión orgánica;
//   al quitar el cursor, se vuelven a unir suavemente formando «MIDOT Lab».
// - En pantallas táctiles, al tocar hace un ciclo breve de descomposición y recomposición.
// - Respeta prefers-reduced-motion: reduce y solo usa requestAnimationFrame mientras anima.

interface Punto {
  ox: number;
  oy: number;
  dx: number;
  dy: number;
  x: number;
  y: number;
  sx: number;
  sy: number;
  fase: number;
}

const TEXTO_MARCA = 'MIDOT Lab';
const TINTA = '#151412';
const REDUCIDO = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

function pseudoRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function muestrearPuntos(w: number, h: number, fontPx: number): Punto[] {
  const off = document.createElement('canvas');
  const escala = 2;
  off.width = Math.max(1, Math.round(w * escala));
  off.height = Math.max(1, Math.round(h * escala));
  const ctx = off.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  ctx.scale(escala, escala);
  ctx.fillStyle = TINTA;
  ctx.font = `900 ${fontPx}px 'Fraunces', Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(TEXTO_MARCA, w / 2, h / 2 + 0.5);

  const img = ctx.getImageData(0, 0, off.width, off.height).data;
  const paso = w >= 92 ? 1.55 : 1.45;
  const pts: Punto[] = [];
  let idx = 0;

  for (let y = 1; y < h - 1; y += paso) {
    for (let x = 2; x < w - 2; x += paso) {
      const px = Math.min(off.width - 1, Math.round(x * escala));
      const py = Math.min(off.height - 1, Math.round(y * escala));
      const alpha = img[(py * off.width + px) * 4 + 3];
      if (alpha > 85) {
        idx += 1;
        const ang = pseudoRand(idx * 1.31) * Math.PI * 2;
        const rad = 3.5 + pseudoRand(idx * 2.77) * 7.5;
        pts.push({
          ox: x,
          oy: y,
          dx: Math.cos(ang) * rad,
          dy: Math.sin(ang) * (rad * 0.58),
          x,
          y,
          sx: x,
          sy: y,
          fase: pseudoRand(idx * 4.19) * Math.PI * 2,
        });
      }
    }
  }
  return pts;
}

function montarInsignia(badge: HTMLElement): void {
  if (badge.dataset.midotMontada === '1') return;
  badge.dataset.midotMontada = '1';

  const canvas = document.createElement('canvas');
  canvas.className = 'midot-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  badge.append(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 96;
  let h = 20;
  let dpr = 2;
  let pts: Punto[] = [];
  let raf = 0;
  let modo: 'reposo' | 'dispersando' | 'disperso' | 'uniendo' = 'reposo';
  let tInicio = 0;
  let timerToque: number | undefined;

  const radioPunto = () => (w >= 92 ? 0.62 : 0.58);

  function dibujar(): void {
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = TINTA;
    const r = radioPunto();
    ctx.beginPath();
    for (const p of pts) {
      ctx.moveTo(p.x + r, p.y);
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  function construir(): void {
    const esChica = window.innerWidth < 768 && !badge.closest('.modal-acerca');
    w = esChica ? 86 : 98;
    h = esChica ? 18 : 20;
    const fontPx = esChica ? 13.5 : 15;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    pts = muestrearPuntos(w, h, fontPx);
    if (modo === 'reposo') dibujar();
  }

  function animar(ahora: number): void {
    if (modo === 'dispersando') {
      const t = Math.min(1, (ahora - tInicio) / 360);
      const ease = 1 - (1 - t) ** 3;
      for (const p of pts) {
        const tx = Math.max(1.5, Math.min(w - 1.5, p.ox + p.dx));
        const ty = Math.max(1.5, Math.min(h - 1.5, p.oy + p.dy));
        p.x = p.sx + (tx - p.sx) * ease;
        p.y = p.sy + (ty - p.sy) * ease;
      }
      dibujar();
      if (t < 1) {
        raf = window.requestAnimationFrame(animar);
      } else {
        modo = 'disperso';
        tInicio = ahora;
        raf = window.requestAnimationFrame(animar);
      }
      return;
    }

    if (modo === 'disperso') {
      const seg = (ahora - tInicio) / 1000;
      for (const p of pts) {
        const bx = Math.max(1.5, Math.min(w - 1.5, p.ox + p.dx));
        const by = Math.max(1.5, Math.min(h - 1.5, p.oy + p.dy));
        p.x = bx + Math.sin(seg * 3.1 + p.fase) * 0.7;
        p.y = by + Math.cos(seg * 2.7 + p.fase) * 0.55;
      }
      dibujar();
      raf = window.requestAnimationFrame(animar);
      return;
    }

    if (modo === 'uniendo') {
      const t = Math.min(1, (ahora - tInicio) / 480);
      const ease = 1 - (1 - t) ** 3;
      for (const p of pts) {
        p.x = p.sx + (p.ox - p.sx) * ease;
        p.y = p.sy + (p.oy - p.sy) * ease;
      }
      dibujar();
      if (t < 1) {
        raf = window.requestAnimationFrame(animar);
      } else {
        modo = 'reposo';
        raf = 0;
      }
    }
  }

  function descomponer(): void {
    if (REDUCIDO() || !pts.length) return;
    window.clearTimeout(timerToque);
    window.cancelAnimationFrame(raf);
    for (const p of pts) {
      p.sx = p.x;
      p.sy = p.y;
    }
    modo = 'dispersando';
    tInicio = performance.now();
    raf = window.requestAnimationFrame(animar);
  }

  function recomponer(): void {
    if (REDUCIDO() || !pts.length || modo === 'reposo') return;
    window.clearTimeout(timerToque);
    window.cancelAnimationFrame(raf);
    for (const p of pts) {
      p.sx = p.x;
      p.sy = p.y;
    }
    modo = 'uniendo';
    tInicio = performance.now();
    raf = window.requestAnimationFrame(animar);
  }

  badge.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') descomponer();
  });
  badge.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') recomponer();
  });
  badge.addEventListener('click', () => {
    descomponer();
    timerToque = window.setTimeout(recomponer, 680);
  });

  const iniciar = () => {
    construir();
    dibujar();
  };

  if (document.fonts?.load) {
    document.fonts.load("900 20px 'Fraunces'").then(iniciar, iniciar);
  } else {
    iniciar();
  }

  window.addEventListener('resize', construir, { passive: true });
}

export function montarMarcasMidot(): void {
  document.querySelectorAll<HTMLElement>('.midot-badge').forEach(montarInsignia);
}
