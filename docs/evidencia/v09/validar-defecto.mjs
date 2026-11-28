#!/usr/bin/env node
// Validación con el defecto puesto (lecciones 15 y 17): cambia UN texto de un archivo, compila (si la
// compilación no sale con código 0 la corrida NO cuenta), corre la prueba indicada, cuenta fallas y
// SIEMPRE restaura el archivo y vuelve a compilar.
// Uso: node docs/evidencia/v09/validar-defecto.mjs '<json>'   con {nombre, archivo, de, a | cambios:[[de, a], …], spec, filtro?}
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../../../', import.meta.url));
const { nombre, archivo, de, a, cambios, spec, filtro } = JSON.parse(process.argv[2]);
const lista = cambios ?? [[de, a]]; // uno o varios cambios [texto, reemplazo]
const ruta = raiz + archivo;
const original = readFileSync(ruta, 'utf8');
for (const [x] of lista) if (!original.includes(x)) { console.error(`El texto del defecto no está en ${archivo}: ${x.slice(0, 60)}`); process.exit(2); }
const correr = (cmd, args) => spawnSync(cmd, args, { cwd: raiz, encoding: 'utf8', maxBuffer: 1e8 });
let resultado;
try {
  writeFileSync(ruta, lista.reduce((txt, [x, y]) => txt.split(x).join(y), original));
  const c = correr('npm', ['run', 'build']);
  if (c.status !== 0) {
    resultado = `${nombre}: la compilación NO salió con código 0 (${c.status}); la corrida no cuenta`;
  } else {
    // Pruebas de node (scripts/pruebas/*.test.mjs) o de navegador (Playwright).
    const deNode = /\.test\.mjs$/.test(spec);
    const args = deNode ? ['--test', spec] : ['playwright', 'test', '--trace', 'off', spec];
    if (filtro) args.push(deNode ? '--test-name-pattern' : '-g', filtro);
    const p = correr(deNode ? 'node' : 'npx', args);
    const sal = p.stdout + p.stderr;
    const f = (deNode ? /ℹ fail (\d+)/ : /(\d+) failed/).exec(sal)?.[1] ?? '0';
    const ok = (deNode ? /ℹ pass (\d+)/ : /(\d+) passed/).exec(sal)?.[1] ?? '0';
    const nombres = deNode ? [...sal.matchAll(/^✖ (.+?) \(/gm)].map((m) => m[1].slice(0, 90)) : [...sal.matchAll(/✘\s+\d+ (.+?) \(/g)].map((m) => m[1].slice(0, 90));
    resultado = `${nombre}: compilación OK (código 0); antes del arreglo fallaban ${f} de ${Number(f) + Number(ok)} en ${spec}${filtro ? ` (-g ${filtro})` : ''}\n    ${nombres.join('\n    ')}`;
  }
} finally {
  writeFileSync(ruta, original);
  const c = correr('npm', ['run', 'build']);
  if (c.status !== 0) console.error('ATENCIÓN: la compilación con el archivo restaurado NO salió con código 0');
}
console.log(resultado);
appendFileSync(raiz + 'docs/evidencia/v09/validacion-salida.txt', resultado + '\n');
