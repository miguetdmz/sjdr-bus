// D-84 · v0.10 · validación con el defecto puesto (lecciones 15 y 17) de los casos nuevos de las respuestas de Miguel (P1, P3, P5, P9,
// P10, P15 de pruebas-navegador/d84-pasos.mjs). Para cada uno: pone el defecto (regresa SOLO esa respuesta a como estaba en la
// maqueta), compila y, SOLO si la compilación sale con código 0, corre ese caso en los 3 equipos (iPhone WebKit, computadora y 320).
// Debe fallar. Después restaura el archivo (y lo comprueba con su huella) y, al final, recompila la app buena.
// Uso (desde la raíz): node docs/evidencia/d84-v010/validar-defectos.mjs [P1,P3,...]   (sin argumento: todos)
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const DEFECTOS = [
  { clave: 'P1', archivo: 'web/src/calcula.ts', de: "const de = elegida ?? (plan.tipo === 'directa' ? plan.recomendada ?? null : null);", a: 'const de = elegida;', que: 'sin ruta elegida, «Tu parada» vuelve a ser la esquina agrupada (maqueta)' },
  { clave: 'P3', archivo: 'web/src/calcula.ts', de: "{ titulo: plan.destino.nombre, sub: 'destino', color: '#a8432a'", a: "{ titulo: 'Destino', color: '#a8432a'", que: 'la etiqueta vuelve a decir solo «Destino» (maqueta)' },
  { clave: 'P5', archivo: 'web/src/calcula.ts', de: '<span class="calc-hacia" data-r="hacia">hacia ${esc(hacia)}</span>', a: '<!--${esc(hacia)}-->', que: 'sin «hacia …» junto a Ida/Vuelta (maqueta)' },
  { clave: 'P9', archivo: 'web/src/main.ts', de: 'const ZOOM_NUMEROS = 16;', a: 'const ZOOM_NUMEROS = 15;', que: 'números desde zoom 15 (maqueta)' },
  { clave: 'P10', archivo: 'web/src/main.ts', de: 'if (!ruta && viajeCalcula && s.entrada.route_id', a: 'if (!ruta && viajeCalcula && escritorio() && s.entrada.route_id', que: 'la ficha abierta desde Calcula sin «Ver indicaciones» (maqueta)' },
  { clave: 'P15', archivo: 'web/src/main.ts', de: 'const falta = /^Sin autobús ESTIMADO: dato por capturar/.test(texto);', a: 'const falta = /^NUNCA/.test(texto);', que: 'el fondo del detalle con «Sin autobús ESTIMADO: dato por capturar (…)» de una línea (maqueta)' },
];
const pedidos = (process.argv[2] || '').split(',').filter(Boolean);
const huella = (t) => createHash('sha256').update(t).digest('hex').slice(0, 12);
const correr = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

const filas = [];
for (const d of DEFECTOS) {
  if (pedidos.length && !pedidos.includes(d.clave)) continue;
  const bueno = readFileSync(d.archivo, 'utf8');
  const n = bueno.split(d.de).length - 1;
  if (n !== 1) throw new Error(`${d.clave}: el texto a cambiar aparece ${n} veces en ${d.archivo}`);
  try {
    writeFileSync(d.archivo, bueno.replace(d.de, d.a));
    const b = correr('npm', ['run', 'build']);
    if (b.status !== 0) {
      filas.push(`${d.clave} · ${d.que} · compilación FALLÓ (código ${b.status}): la corrida no cuenta`);
      console.log(filas.at(-1));
      continue;
    }
    const idx = huella(readFileSync('web/dist/index.html'));
    const t = correr('npx', ['playwright', 'test', '--trace', 'off', 'pruebas-navegador/d84.spec.mjs', 'pruebas-navegador/d84-iphone.spec.mjs', '-g', `${d.clave} \\(respuesta`]);
    const sal = `${t.stdout}\n${t.stderr}`;
    const pasan = Number((/(\d+) passed/.exec(sal) || [0, 0])[1]);
    const fallan = Number((/(\d+) failed/.exec(sal) || [0, 0])[1]);
    const motivos = [...sal.matchAll(/^\s+Error: (.+)$/gm)].map((m) => m[1].slice(0, 160));
    filas.push(`${d.clave} · ${d.que} · compilación OK (código 0, index.html ${idx}) · con el defecto: fallan ${fallan} de ${pasan + fallan}${motivos.length ? ` · motivo: ${[...new Set(motivos)].slice(0, 3).join(' / ')}` : ''}`);
    console.log(filas.at(-1));
  } finally {
    writeFileSync(d.archivo, bueno);
    if (huella(readFileSync(d.archivo)) !== huella(bueno)) throw new Error(`${d.archivo} no quedó restaurado`);
  }
}
const fin = correr('npm', ['run', 'build']);
console.log(`\nApp buena recompilada: código ${fin.status} (index.html ${huella(readFileSync('web/dist/index.html'))})`);
console.log(`\nResumen\n${filas.join('\n')}`);
