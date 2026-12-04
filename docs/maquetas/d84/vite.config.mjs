// Maqueta D-84 (D-54): la app v0.9 REAL compilada con los cambios de esta carpeta; web/ no se toca.
// Cómo funciona (para quien agregue la parte B):
//   - Todo archivo que exista en src/ de esta carpeta SUSTITUYE al del mismo nombre de web/src/ (también cuando lo importa
//     un archivo de web/src/). Lo que no está aquí se toma de web/src/ tal cual. Archivos nuevos (sin par en web/src/) también
//     van en src/.
//   - Para sustituir otro archivo: copiarlo de web/src/ a src/ y anotar su huella en base.json (misma forma que los demás).
//     Si un archivo de web/src/ con copia aquí cambia después, la compilación se niega: la copia quedaría vieja.
//   - d84.css se carga después de web/src/estilos.css (lo importa src/main.ts): sus reglas ganan con la misma especificidad.
//   - No instala el service worker (como las maquetas D-81 y D-83).
// Uso: SALIDA=web/dist npx vite build -c docs/maquetas/d84/vite.config.mjs   (después, «npm run build» deja la app real)
// Tipos: npx tsc --noEmit -p docs/maquetas/d84
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const aqui = fileURLToPath(new URL('./', import.meta.url));
const web = fileURLToPath(new URL('../../../web/', import.meta.url));
const propios = aqui + 'src/';

// Guarda: cada copia sale de una versión conocida de web/src/.
const { base } = JSON.parse(readFileSync(aqui + 'base.json', 'utf8'));
for (const [archivo, huella] of Object.entries(base)) {
  const real = createHash('sha256').update(readFileSync(web + 'src/' + archivo)).digest('hex');
  if (real !== huella) throw new Error(`web/src/${archivo} cambió desde que se copió a la maqueta D-84: revisar ${propios}${archivo}`);
}

const maqueta = {
  name: 'maqueta-d84',
  enforce: 'pre',
  resolveId(id, quien) {
    if (!quien || !id.startsWith('./')) return null;
    if (!(quien.startsWith(web + 'src/') || quien.startsWith(propios) || quien.endsWith('index.html'))) return null;
    if (id === './d84.css') return aqui + 'd84.css';
    const nombre = id.slice(2).replace(/^src\//, '');
    const ts = nombre.endsWith('.ts') || nombre.endsWith('.css') ? nombre : nombre + '.ts';
    if (existsSync(propios + ts)) return propios + ts;
    // Lo demás, de web/src/ (desde un archivo de esta carpeta las rutas relativas apuntan allá).
    if (quien.startsWith(propios)) return this.resolve(web + 'src/' + nombre, web + 'src/main.ts', { skipSelf: true });
    return null;
  },
};

export default defineConfig({
  root: web,
  base: './',
  plugins: [maqueta],
  build: { outDir: process.env.SALIDA ? resolve(process.cwd(), process.env.SALIDA) : aqui + 'dist', emptyOutDir: true },
});
