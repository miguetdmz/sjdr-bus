// HISTÓRICA: compila sobre v0.9 antes de D-81 (9f63fef); con D-81 ya en web/ se niega a compilar a propósito.
// Maqueta D-81 (D-54): la app v0.9 REAL con solo los cambios propuestos, sin tocar web/. Los dos archivos de esta carpeta
// sustituyen a los de web/src/ al compilar. No instala el service worker. Uso: npx vite build -c docs/maquetas/d81/vite.config.mjs
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
const aqui = fileURLToPath(new URL('./', import.meta.url));
const web = fileURLToPath(new URL('../../../web/', import.meta.url));
const PONER = "          ahora: () => new Date(),\n        });";
const maqueta = {
  name: 'maqueta-d81',
  enforce: 'pre',
  resolveId(id, quien) {
    if (/^\.\/calcula(-plan)?(\.ts)?$/.test(id)) return aqui + id.slice(2).replace(/\.ts$/, '') + '.ts';
    if (quien?.startsWith(aqui) && id.startsWith('./')) return this.resolve(web + 'src/' + id.slice(2));
  },
  transform(codigo, id) {
    if (!id.endsWith('web/src/main.ts')) return null;
    if (codigo.split(PONER).length !== 2) throw new Error('main.ts cambió: revisar la maqueta');
    return "import '" + aqui + "d81.css';\n" + codigo.replace(PONER, `          ahora: () => new Date(),
          verEnMapa: (p: Punto, titulo: string, lineas: string[]) => {
            quitarPanelEnTelefono();
            const ficha = fichaConMargenes(260);
            ficha.setContent(() => cajaFicha(titulo, lineas, (_, linea) => linea.includes('POR VERIFICAR')));
            ficha.options.autoPan = false;
            mapa.stop();
            mapa.setView([p.lat, p.lon], Math.max(17, mapa.getZoom()), { animate: false });
            ficha.setLatLng([p.lat, p.lon]).openOn(mapa);
            // La ficha no queda bajo el menú abierto, la barra, el zoom, «mi ubicación» ni el tablero de D-79: el mapa se recorre lo justo.
            const r = (e: Element) => e.getBoundingClientRect();
            const c = r(ficha.getElement()!);
            const m = r(document.querySelector('#mapa')!);
            const izq = (panelAbierto() ? Math.max(m.left, r(hoja).right) : m.left) + 8;
            const dx = Math.max(0, izq - c.left);
            let tope = m.top + margenesFicha().arriba.y - 8;
            for (const e of document.querySelectorAll('.leaflet-control-zoom, #ubicame, #cercana .cn-caja, #cercana button')) {
              const k = r(e);
              if (k.height && k.right > c.left + dx && k.left < c.right + dx && k.bottom + 8 > tope && k.top < c.bottom) tope = k.bottom + 8;
            }
            const dy = Math.max(0, Math.min(tope - c.top, m.bottom - 60 - c.bottom));
            if (dx || dy) mapa.panBy([-dx, -dy], { animate: false });
          },
        });`);
  },
};
export default defineConfig({ root: web, base: './', plugins: [maqueta], build: { outDir: process.env.SALIDA, emptyOutDir: true } });
