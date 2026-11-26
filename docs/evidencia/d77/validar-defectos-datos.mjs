// D-77 (datos), lecciones 15 y 17: cada prueba nueva se corre con el defecto puesto y debe fallar.
// En cada corrida: (1) se pone el defecto, (2) se REGENERA lo que depende de él y la generación
// sale con código 0 (si no, la corrida no cuenta), (3) se comprueba que el defecto está dentro de
// lo que se prueba, (4) se corren las pruebas y al menos una debe fallar (y la esperada), (5) se
// restaura en ORDEN INVERSO. Al final se comparan las huellas sha256 de todo lo tocado.
// «Regenerar» = node scripts/trazos-osrm.mjs --sin-red (arma rutas-trazos.js desde secuencias.json
// y la caché, SIN red). El defecto del código de trazos-osrm.mjs se «compila» con node --check.
// Uso: node docs/evidencia/d77/validar-defectos-datos.mjs   (salida en validar-defectos-datos.txt)
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../../../', import.meta.url));
const f = (r) => `${raiz}${r}`;
const sha = (r) => createHash('sha256').update(readFileSync(f(r))).digest('hex');
const leerJson = (r) => JSON.parse(readFileSync(f(r), 'utf8'));
const SEC = 'datos/investigacion/secuencias.json';
const TRAZOS_JS = 'docs/maquetas/integral/datos/rutas-trazos.js';
const SCRIPT = 'scripts/trazos-osrm.mjs';
const CACHE_IDA = 'datos/cache/osrm/U-001-IDA.json';
const CACHE_REG = 'datos/cache/osrm/U-001-REGRESO.json';
const VIGILADOS = [SEC, TRAZOS_JS, SCRIPT, CACHE_IDA, CACHE_REG, 'scripts/secuencias.mjs', 'scripts/cruces.mjs',
  'datos/investigacion/cruces.json', 'datos/investigacion/paradas-cruce.json', 'datos/investigacion/lugares-dudosos.json'];
const huellas = Object.fromEntries(VIGILADOS.map((r) => [r, sha(r)]));

const lineas = [];
const dec = (t = '') => { lineas.push(t); console.log(t); };
const correr = (args) => spawnSync('node', args, { cwd: raiz, encoding: 'utf8', env: { ...process.env, TZ: 'UTC' } });
const ahora = () => spawnSync('date', [], { env: { ...process.env, TZ: 'America/Mexico_City' }, encoding: 'utf8' }).stdout.trim();

// Pruebas nuevas de datos (las dos). Devuelve conteos y los nombres que fallaron.
function pruebas() {
  const r = correr(['--test', 'scripts/pruebas/secuencias.test.mjs', 'scripts/pruebas/trazos.test.mjs']);
  const n = (k) => Number(r.stdout.match(new RegExp(`^ℹ ${k} (\\d+)`, 'm'))?.[1] ?? NaN);
  const caidas = [...new Set([...r.stdout.matchAll(/^\s*✖ ([^\n]+?) \(\d+(?:\.\d+)?ms\)$/gm)].map((m) => m[1].trim()))]
    .filter((x) => !/^(secuencias|trazos)\.test/.test(x));
  return { pass: n('pass'), fail: n('fail'), caidas, salida: r.stdout };
}
const regenerar = () => correr([SCRIPT, '--sin-red']).status;
const compilar = () => correr(['--check', SCRIPT]).status;

// ---------- los defectos ----------
// aplicar() cambia archivos y devuelve la lista de [ruta, contenido original] en el orden en que se tocó.
const tocar = (pasos, ruta, nuevo) => { pasos.push([ruta, readFileSync(f(ruta), 'utf8')]); writeFileSync(f(ruta), nuevo); };
const editarSec = (pasos, fn) => { const j = leerJson(SEC); fn(j); tocar(pasos, SEC, JSON.stringify(j, null, 1) + '\n'); };
const ruta001 = (j) => j.rutas.find((r) => r.route_id === 'U-001');
// lo que ve la maqueta: window.SJDR_RUTAS de rutas-trazos.js
const maqueta = () => JSON.parse(/window\.SJDR_RUTAS = (.*);\n$/s.exec(readFileSync(f(TRAZOS_JS), 'utf8'))[1]);
const m001 = () => maqueta().rutas.find((r) => r.route_id === 'U-001');

let latOriginal = null;
const DEFECTOS = [
  {
    id: 'a', texto: 'un sentido copiado del otro (la vuelta de U-001 con las paradas de la ida)', espera: 'ningún sentido es copia del otro',
    aplicar: (pasos) => editarSec(pasos, (j) => { ruta001(j).sentidos.REGRESO = structuredClone(ruta001(j).sentidos.IDA); }),
    // el defecto está en secuencias.json Y en lo que lee la maqueta
    presente: () => JSON.stringify(ruta001(leerJson(SEC)).sentidos.REGRESO.paradas) === JSON.stringify(ruta001(leerJson(SEC)).sentidos.IDA.paradas)
      && JSON.stringify(m001().sentidos.REGRESO.paradas) === JSON.stringify(m001().sentidos.IDA.paradas),
    regenerar,
  },
  {
    id: 'b', texto: 'una parada sin estado ni motivo (U-001 IDA, la parada 3)', espera: 'toda parada tiene uno de tres estados',
    aplicar: (pasos) => editarSec(pasos, (j) => { const p = ruta001(j).sentidos.IDA.paradas[2]; delete p.estado; delete p.motivo; }),
    presente: () => ruta001(leerJson(SEC)).sentidos.IDA.paradas[2].estado === undefined && m001().sentidos.IDA.paradas[2].estado === undefined,
    regenerar,
  },
  {
    id: 'c', texto: 'un salto de 5 km sin marca de dudoso (una parada de U-001 IDA movida 0.045° al norte)', espera: 'ningún salto de más de 3 km',
    aplicar: (pasos) => editarSec(pasos, (j) => {
      const d = ruta001(j).sentidos.IDA;
      const p = d.paradas.filter((x) => x.lat != null)[3];
      latOriginal = p.lat;
      p.lat = Number((p.lat + 0.045).toFixed(5)); delete p.dudosa; delete p.motivo_dudosa;
    }),
    presente: () => {
      const p = ruta001(leerJson(SEC)).sentidos.IDA.paradas.filter((x) => x.lat != null)[3];
      const q = m001().sentidos.IDA.paradas.filter((x) => x.lat != null)[3];
      return Math.abs(p.lat - latOriginal - 0.045) < 1e-9 && !p.dudosa && q.lat === p.lat && !q.dudosa; // 0.045° ≈ 5 km
    },
    regenerar,
  },
  {
    id: 'd', texto: 'una ruta quitada (U-005 sale de secuencias.json)', espera: '84 ruta-sentidos exactos',
    aplicar: (pasos) => editarSec(pasos, (j) => { j.rutas = j.rutas.filter((r) => r.route_id !== 'U-005'); }),
    presente: () => !leerJson(SEC).rutas.some((r) => r.route_id === 'U-005') && !maqueta().rutas.some((r) => r.route_id === 'U-005'),
    regenerar,
  },
  {
    id: 'e', texto: 'una consulta OSRM repetida con la caché existente (el programa ignora su caché)', espera: 'la caché no se repite',
    aplicar: (pasos) => {
      const t = readFileSync(f(SCRIPT), 'utf8');
      const de = "if (cacheVigente(leerCache(archivo), coords)) return { origen: 'cache', archivo };";
      if (!t.includes(de)) throw new Error('defecto e no aplicado: no encontré la línea de la caché en trazos-osrm.mjs');
      tocar(pasos, SCRIPT, t.replace(de, "if (false && cacheVigente(leerCache(archivo), coords)) return { origen: 'cache', archivo };"));
    },
    presente: () => /if \(false && cacheVigente\(leerCache\(archivo\), coords\)\)/.test(readFileSync(f(SCRIPT), 'utf8')),
    regenerar: compilar, // «compila»: node --check; el defecto vive en el código, no en los datos
  },
  {
    id: 'f', texto: 'el trazo de la vuelta es el de la ida (caché de U-001 REGRESO con la respuesta de la ida)', espera: 'ningún sentido tiene el trazo del otro',
    aplicar: (pasos) => {
      const ida = leerJson(CACHE_IDA), reg = leerJson(CACHE_REG);
      reg.tramos = ida.tramos;
      const { tramos, coordenadas, ...resto } = reg;
      tocar(pasos, CACHE_REG, `{\n${Object.entries(resto).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')},\n  "coordenadas": ${JSON.stringify(coordenadas)},\n  "tramos": [\n${tramos.map((x) => `    ${JSON.stringify(x)}`).join(',\n')}\n  ]\n}\n`);
    },
    presente: () => JSON.stringify(m001().sentidos.IDA.trazo) === JSON.stringify(m001().sentidos.REGRESO.trazo) && m001().sentidos.IDA.trazo !== null,
    regenerar,
  },
];

// ---------- el guion ----------
dec(`D-77 · validación con defectos (datos) · ${ahora()}`);
dec(`Cada corrida: defecto → regenerar (código 0) → defecto presente → pruebas (deben fallar) → restaurar en orden inverso.`);
dec('');

let invalidas = 0, sinFallar = 0, esperadaNoCayo = 0;
const resumen = [];

function corrida(id, texto, espera, aplicar, presente, regen) {
  dec(`── ${id}: ${texto}`);
  const pasos = [];
  let r;
  try {
    aplicar?.(pasos);
    // restaurar SIEMPRE en orden inverso, pase lo que pase
    const gen = regen();
    dec(`   generación: código ${gen}${gen === 0 ? ' (OK)' : ' (FALLÓ: la corrida no cuenta)'}`);
    if (gen !== 0) { invalidas++; resumen.push([id, 'INVÁLIDA (la generación falló)']); return; }
    const esta = presente ? presente() : true;
    dec(`   defecto presente en lo que se prueba: ${esta ? 'sí' : 'NO (la corrida no cuenta)'}`);
    if (!esta) { invalidas++; resumen.push([id, 'INVÁLIDA (defecto ausente)']); return; }
    r = pruebas();
    dec(`   pruebas: ${r.pass} pasan, ${r.fail} fallan`);
    for (const c of r.caidas) dec(`     ✖ ${c}`);
    if (espera) {
      if (r.fail === 0) { sinFallar++; resumen.push([id, 'NO FALLÓ NINGUNA PRUEBA (la prueba no mide el defecto)']); }
      else if (!r.caidas.some((c) => c.includes(espera))) { esperadaNoCayo++; resumen.push([id, `cayeron ${r.fail} pero NO la esperada «${espera}»`]); }
      else resumen.push([id, `OK: falla ${r.fail} (incluida «${espera}»)`]);
    } else {
      resumen.push([id, r.fail === 0 ? `OK: control, ${r.pass} pasan, 0 fallan` : `CONTROL EN ROJO: ${r.fail} fallan`]);
      if (r.fail !== 0) sinFallar++;
    }
  } catch (e) {
    dec(`   ERROR: ${e.message}`);
    invalidas++; resumen.push([id, `INVÁLIDA (${e.message})`]);
  } finally {
    for (const [ruta, original] of pasos.reverse()) writeFileSync(f(ruta), original);
    // y se regenera limpio para que lo derivado (rutas-trazos.js) vuelva a su estado
    if (pasos.length) { const g = regenerar(); dec(`   restaurado en orden inverso (${pasos.length} archivo(s)); regeneración limpia: código ${g}`); }
    dec('');
  }
}

corrida('0', 'control inicial: sin defecto', null, null, null, regenerar);
for (const d of DEFECTOS) corrida(d.id, d.texto, d.espera, d.aplicar, d.presente, d.regenerar);
corrida('0b', 'control final: sin defecto (todo restaurado)', null, null, null, regenerar);

dec('── huellas sha256 de lo tocado, antes y después');
let huellasIguales = true;
for (const r of VIGILADOS) {
  const d = sha(r);
  const ok = d === huellas[r];
  if (!ok) huellasIguales = false;
  dec(`   ${ok ? 'igual' : 'CAMBIÓ'}  ${huellas[r].slice(0, 12)}…  ${r}`);
}
dec('');
dec('── resumen');
for (const [id, v] of resumen) dec(`   ${id}: ${v}`);
const bien = invalidas === 0 && sinFallar === 0 && esperadaNoCayo === 0 && huellasIguales;
dec(`   defectos que hicieron fallar la prueba esperada: ${resumen.filter(([id, v]) => DEFECTOS.some((d) => d.id === id) && v.startsWith('OK')).length} de ${DEFECTOS.length}`);
dec(`   corridas inválidas: ${invalidas} · sin fallar: ${sinFallar} · esperada no cayó: ${esperadaNoCayo} · huellas iguales: ${huellasIguales ? 'sí' : 'NO'}`);
dec(bien ? 'RESULTADO: TODO EN ORDEN' : 'RESULTADO: HAY PROBLEMAS (ver arriba)');
writeFileSync(f('docs/evidencia/d77/validar-defectos-datos.txt'), lineas.join('\n') + '\n');
process.exit(bien ? 0 : 1);
