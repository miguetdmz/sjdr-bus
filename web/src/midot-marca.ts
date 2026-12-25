// Insignia interactiva «MIDOT Lab» en matriz de puntitos finos estilo Apple 80s:
// - Muestrea Fraunces 900 en alta resolución (4x) con refuerzo sutil de curvas finas
//   y espaciado equilibrado entre letras para preservar 100 % la forma de M·I·D·O·T·L·a·b.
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

function dibujarTextoEspaciado(
  ctx: CanvasRenderingContext2D,
  texto: string,
  centroX: number,
  centroY: number,
  tracking: number,
): void {
  const letras = [...texto];
  const anchos = letras.map((ch) => ctx.measureText(ch).width);
  const total = anchos.reduce((a, b) => a + b, 0) + tracking * Math.max(0, letras.length - 1);
  let x = centroX - total / 2;
  for (let i = 0; i < letras.length; i++) {
    const ch = letras[i];
    ctx.fillText(ch, x, centroY);
    // Refuerzo mínimo en curvas finas de Fraunces (arcos de O, D, a, b y barras de T, L)
    ctx.strokeText(ch, x, centroY);
    x += anchos[i] + tracking;
  }
}

function muestrearPuntos(w: number, h: number, fontPx: number, paso: number): Punto[] {
  const escala = 4;
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(w * escala));
  off.height = Math.max(1, Math.round(h * escala));
  const ctx = off.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  ctx.scale(escala, escala);
  ctx.fillStyle = TINTA;
  ctx.strokeStyle = TINTA;
  ctx.lineWidth = fontPx * 0.032;
  ctx.lineJoin = 'round';
  ctx.font = `900 ${fontPx}px 'Fraunces', Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const tracking = fontPx * 0.055;
  dibujarTextoEspaciado(ctx, TEXTO_MARCA, w / 2, h / 2 + 0.6, tracking);

  const img = ctx.getImageData(0, 0, off.width, off.height).data;
  const pts: Punto[] = [];
  let idx = 0;

  // Muestreo con promediado local 2×2 sobre el lienzo 4×: conserva cada arco de la O, D, T, L, a, b.
  for (let y = 1.2; y < h - 1.2; y += paso) {
    for (let x = 2; x < w - 2; x += paso) {
      const cx = Math.round(x * escala);
      const cy = Math.round(y * escala);
      let suma = 0;
      let n = 0;
      for (let oy = -1; oy <= 1; oy++) {
        const py = cy + oy;
        if (py < 0 || py >= off.height) continue;
        for (let ox = -1; ox <= 1; ox++) {
          const px = cx + ox;
          if (px < 0 || px >= off.width) continue;
          suma += img[(py * off.width + px) * 4 + 3];
          n += 1;
        }
      }
      if (n > 0 && suma / n > 95) {
        idx += 1;
        const ang = pseudoRand(idx * 1.31) * Math.PI * 2;
        const rad = 3.2 + pseudoRand(idx * 2.77) * 7.2;
        pts.push({
          ox: x,
          oy: y,
          dx: Math.cos(ang) * rad,
          dy: Math.sin(ang) * (rad * 0.56),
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
  if (badge.dataset.midotIniciada === '1') return;
  badge.dataset.midotIniciada = '1';

  const medidas = () => {
    const esChica = window.innerWidth < 768 && !badge.closest('.modal-acerca');
    return {
      w: esChica ? 98 : 114,
      h: esChica ? 19 : 22,
      fontPx: esChica ? 13.8 : 16,
      paso: esChica ? 0.95 : 1.05,
      radio: esChica ? 0.39 : 0.43,
    };
  };

  let { w, h, radio } = medidas();
  let dpr = Math.min(window.devicePixelRatio || 1, 3);
  let pts: Punto[] = [];
  let raf = 0;
  let modo: 'reposo' | 'dispersando' | 'disperso' | 'uniendo' = 'reposo';
  let tInicio = 0;
  let timerToque: number | undefined;

  const canvas = document.createElement('canvas');
  canvas.className = 'midot-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.hidden = true;
  badge.append(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  function dibujar(): void {
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = TINTA;
    ctx.beginPath();
    for (const p of pts) {
      ctx.moveTo(p.x + radio, p.y);
      ctx.arc(p.x, p.y, radio, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  function construir(): void {
    const m = medidas();
    w = m.w;
    h = m.h;
    radio = m.radio;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    pts = muestrearPuntos(w, h, m.fontPx, m.paso);
    if (pts.length) {
      canvas.hidden = false;
      badge.dataset.midotMontada = '1';
    }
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
        p.x = bx + Math.sin(seg * 3.1 + p.fase) * 0.65;
        p.y = by + Math.cos(seg * 2.7 + p.fase) * 0.5;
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
