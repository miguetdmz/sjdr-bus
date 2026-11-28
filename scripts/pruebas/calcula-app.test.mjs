// D-77 v0.9 parte 5: la lógica de «Calcula tu ruta» de la app (web/src/calcula-plan.ts) da LOS MISMOS planes que la de la
// maqueta aprobada (docs/maquetas/integral/modulos/calcula.js) con los datos reales (trazos.json y los lugares de rutas.json).
// Además revisa la regla (lección 11, no el conteo del día): cada opción lleva SU sentido y SU orden (regla 10), solo se baja
// DESPUÉS de subir, y «sin ruta directa» no inventa un transbordo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { planear, agruparParadas, distancia, mTxt, minTxt, bonito, nivelDe, armarCatalogo, buscarLugar, norm, RADIO_SALIDA_M } from '../../web/src/calcula-plan.ts';

const raiz = new URL('../../', import.meta.url);
const leer = (r) => JSON.parse(readFileSync(new URL(`web/public/datos/${r}`, raiz), 'utf8'));
const trazos = leer('trazos.json');
const rutasApp = leer('rutas.json').rutas;
const lugaresOSM = leer('lugares.json').lugares;
const rutas = trazos.rutas;

const ventana = {};
vm.runInNewContext(readFileSync(new URL('docs/maquetas/integral/modulos/calcula.js', raiz), 'utf8'), { window: ventana, Map, Set, Math, Array, Object, String, Number, Intl });
const maq = ventana.SJDR_CALCULA;

const zonas = [];
for (const r of rutasApp) for (const z of [r.extremos.origen, r.extremos.destino]) if (!z.faltante && z.lat != null && !zonas.some((x) => x.lugar === z.lugar)) zonas.push({ lugar: z.lugar, lat: z.lat, lon: z.lon });

// Resumen comparable (sin referencias circulares).
const op = (o) => ({ r: o.ruta.route_id, s: o.sentido, sub: o.subida.orden, d: o.directa, baj: o.bajada?.orden ?? null, cd: o.caminaD ?? null, n: o.nParadas ?? null });
const resumen = (p) => JSON.parse(JSON.stringify({
  tipo: p.tipo, directaMetros: p.directaMetros, rutasConPunto: p.rutasConPunto, sentidosConPunto: p.sentidosConPunto,
  parada: p.parada && [p.parada.nombre, p.parada.lat, p.parada.lon], caminaA: p.caminaA ?? null, opciones: p.opciones?.map(op) ?? null,
  rec: p.recomendada ? op(p.recomendada) : null, cerca: p.paradaCerca && [p.paradaCerca.nombre, p.paradaCerca.lat, p.paradaCerca.lon],
  pasan: p.pasanAqui ?? null, sinPunto: p.sinPunto ?? null, cercaDest: p.paradaCercaDestino && [p.paradaCercaDestino.nombre], caminaD: p.caminaD ?? null, motivo: p.motivo ?? null,
}));

const puntos = [...zonas.map((z) => ({ nombre: z.lugar, lat: z.lat, lon: z.lon })), ...lugaresOSM.filter((_, i) => i % 9 === 0).map((l) => ({ nombre: l.nombre, lat: l.lat, lon: l.lon }))];

test('calcula: la app y la maqueta dan el mismo plan para todas las parejas de zonas y una muestra de lugares', () => {
  const gApp = agruparParadas(rutas);
  const gMaq = maq.agruparParadas(rutas);
  assert.equal(gApp.length, gMaq.length, 'mismas paradas agrupadas');
  const origenes = puntos.slice(0, 40);
  let casos = 0;
  const tipos = new Set();
  for (const o of origenes) {
    for (const d of puntos) {
      if (o === d) continue;
      const a = planear({ rutas, origen: o, destino: d, grupos: gApp });
      const m = maq.planear({ rutas: trazos, origen: o, destino: d, grupos: gMaq });
      assert.deepEqual(resumen(a), resumen(m), `${o.nombre} → ${d.nombre}`);
      tipos.add(a.tipo);
      casos++;
    }
  }
  assert.ok(casos > 1500, `casos: ${casos}`);
  assert.ok(tipos.has('directa') && tipos.has('sin-directa'), `tipos vistos: ${[...tipos]}`);
});

test('calcula: textos y funciones chicas iguales a la maqueta', () => {
  for (const m of [0, 9, 14, 15, 95, 400, 999, 1000, 1499, 12345]) {
    assert.equal(mTxt(m), maq.mTxt(m));
    assert.equal(minTxt(m), maq.minTxt(m));
  }
  for (const t of ['AV. RÍO MOCTEZUMA-GRAL. VÍCTOR HERNÁNDEZ', 'centro de la ciudad', 'LABRADORITA-GALEANA']) assert.equal(bonito(t), maq.bonito(t));
  assert.equal(norm('Hospital GENERAL Ñandú'), maq.norm('Hospital GENERAL Ñandú'));
  const a = { lat: 20.38529, lon: -99.96639 }, b = { lat: 20.38883, lon: -99.99639 };
  assert.equal(distancia(a, b), maq.distancia(a, b));
  const dir = planear({ rutas, origen: { nombre: 'a', ...a }, destino: { nombre: 'b', ...b } });
  assert.equal(nivelDe([{ ruta: dir.recomendada.ruta, sentido: dir.recomendada.sentido }]), maq.nivelDe([{ ruta: dir.recomendada.ruta, sentido: dir.recomendada.sentido }]));
});

test('calcula (regla): cada opción lleva SU sentido y SU orden; se baja después de subir; sin directa no se inventa un transbordo', () => {
  const grupos = agruparParadas(rutas);
  let directas = 0, sinDirectas = 0;
  for (const o of puntos.slice(0, 30)) {
    for (const d of puntos) {
      if (o === d) continue;
      const p = planear({ rutas, origen: o, destino: d, grupos });
      if (p.tipo === 'directa') {
        directas++;
        assert.ok(distancia(o, p.parada) <= RADIO_SALIDA_M, 'la parada sugerida está cerca de la salida');
        assert.ok(p.opciones.some((x) => x.directa), 'al menos una opción directa');
        for (const x of p.opciones.filter((y) => y.directa)) {
          const lista = x.ruta.sentidos[x.sentido].paradas; // la lista de ESE sentido (regla 10)
          assert.ok(lista.includes(x.subida) && lista.includes(x.bajada), `${x.ruta.insignia} ${x.sentido}: subida y bajada son de su propio sentido`);
          assert.ok(x.bajada.orden > x.subida.orden, 'se baja después de subir');
          assert.equal(x.nParadas, x.bajada.orden - x.subida.orden);
          assert.ok(x.caminaD <= 1000, 'bajada a ≤ 1 km del destino');
        }
        assert.equal(p.recomendada, p.opciones[0]);
        assert.ok(p.opciones[0].directa, 'la recomendada es directa');
      } else if (p.tipo === 'sin-directa') {
        sinDirectas++;
        assert.equal(p.opciones, undefined, 'sin directa no inventa opciones ni transbordo');
        assert.ok(p.pasanAqui.length > 0);
      }
    }
  }
  assert.ok(directas > 20 && sinDirectas > 20, `directas ${directas}, sin directa ${sinDirectas}`);
});

test('calcula: el catálogo pone primero las zonas y busca sin acentos ni mayúsculas; un lugar que no existe no devuelve nada', () => {
  const cat = armarCatalogo(zonas, lugaresOSM);
  assert.ok(cat.slice(0, zonas.length).every((l) => l.zona), 'las zonas van primero');
  const hosp = buscarLugar(cat, 'hospital');
  assert.ok(hosp.length > 0 && hosp.every((l) => norm(l.nombre).includes('hospital')));
  assert.deepEqual(buscarLugar(cat, 'HOSPITAL').map((l) => l.nombre), hosp.map((l) => l.nombre));
  assert.deepEqual(buscarLugar(cat, 'zzzz no existe 9999'), []);
  assert.deepEqual(buscarLugar(cat, '   '), []);
  assert.equal(new Set(cat.filter((l) => !l.zona).map((l) => `${norm(l.nombre)}|${l.lat}|${l.lon}`)).size, cat.filter((l) => !l.zona).length, 'ningún lugar repetido');
});
