// Ayudas compartidas del Plan de Control E2E (Playwright).
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

const ESTILO_PRUEBA = JSON.stringify({
  version: 8,
  sources: {},
  layers: [{ id: 'fondo', type: 'background', paint: { 'background-color': '#f2f3f0' } }],
});

export async function bloquearTeselas(page) {
  await page.route('https://tiles.openfreemap.org/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: ESTILO_PRUEBA }),
  );
  await page.route('https://tile.openstreetmap.org/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: PNG_1X1 }),
  );
}

// Fija la hora de la app a `hh:mm` del 27 nov 2026 en México (UTC-6, sin horario de verano).
export function fijarHora(page, hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const ms = Date.UTC(2026, 10, 27, h + 6, m, 0);
  return page.addInitScript((inicioMs) => {
    const Real = Date;
    const desfase = inicioMs - Real.now();
    class RelojFijo extends Real {
      constructor(...a) {
        if (a.length) super(...a);
        else super(Real.now() + desfase);
      }
      static now() {
        return Real.now() + desfase;
      }
    }
    window.Date = RelojFijo;
  }, ms);
}

// Captura errores de consola/excepciones no atrapadas y peticiones externas prohibidas.
export function vigilarSalud(page) {
  const errores = [];
  const externas = [];
  page.on('pageerror', (err) => errores.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errores.push(msg.text());
  });
  page.on('request', (req) => {
    const url = req.url();
    if (
      !url.startsWith('http://localhost:') &&
      !url.startsWith('data:') &&
      !url.startsWith('blob:') &&
      !url.startsWith('https://tiles.openfreemap.org/') &&
      !url.startsWith('https://tile.openstreetmap.org/')
    ) {
      externas.push(url);
    }
  });
  return { errores, externas };
}

export async function abrirMenu(page) {
  const clase = (await page.locator('#hoja').getAttribute('class')) ?? '';
  if (clase.includes('cerrada')) await page.locator('#boton-menu').click();
}

export async function elegirRuta(page, id) {
  await abrirMenu(page);
  await page.locator('#pestana-rutas').click();
  if (await page.locator('#ruta-elegida').isVisible()) await page.locator('#cambiar-ruta').click();
  await page.locator(`#tarjetas .tarjeta-ruta[data-ruta="${id}"]`).click();
}
