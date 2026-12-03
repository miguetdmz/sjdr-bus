// Maqueta D-83 (D-54): la app v0.9 REAL (con el arreglo de p2-i) más «acomodar si no cabe», sin tocar web/. Agrega dos archivos
// de esta carpeta al compilar: d83.css y acomodo.ts. No instala el service worker.
// Uso: SALIDA=web/dist npx vite build -c docs/maquetas/d83/vite.config.mjs   (después, «npm run build» deja la app como está)
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const aqui = fileURLToPath(new URL('./', import.meta.url));
const web = fileURLToPath(new URL('../../../web/', import.meta.url));
const maqueta = {
  name: 'maqueta-d83',
  enforce: 'pre',
  transform(codigo, id) {
    if (!id.endsWith('web/src/main.ts')) return null;
    return `import '${aqui}d83.css';\nimport '${aqui}acomodo.ts';\n` + codigo;
  },
};
export default defineConfig({ root: web, base: './', plugins: [maqueta], build: { outDir: process.env.SALIDA ? resolve(process.cwd(), process.env.SALIDA) : aqui + 'dist', emptyOutDir: true } });
