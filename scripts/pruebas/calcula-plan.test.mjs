// Pilar 3 del Plan de Control: lógica pura de «Calcula tu ruta» (web/src/calcula-plan.ts).
// 100 % independiente de docs/maquetas/: valida reglas del pasajero sobre los datos reales.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { armarDatosApp, armarLugaresApp } from '../datos-app.mjs';
import { armarTrazosApp } from '../trazos-app.mjs';
import {
  CAMINAR_MEJOR_M,
  RADIO_DESTINO_M,
  RADIO_SALIDA_M,
  agruparParadas,
  armarCatalogo,
  buscarLugar,
  distancia,
  norm,
  planear,
} from '../../web/src/calcula-plan.ts';

const rutas = armarTrazosApp().rutas;
const grupos = agruparParadas(rutas);
const rutasApp = armarDatosApp().rutas;
const lugaresOSM = armarLugaresApp().lugares;

const zonas = [];
for (const r of rutasApp) {
  for (const z of [r.extremos.origen, r.extremos.destino]) {
    if (!z.faltante && z.lat != null && !zonas.some((x) => x.lugar === z.lugar)) {
      zonas.push({ lugar: z.lugar, lat: z.lat, lon: z.lon });
    }
  }
}
const zona = (nombre) => {
  const z = zonas.find((x) => norm(x.lugar) === norm(nombre));
  assert.ok(z, `falta la zona ${nombre}`);
  return { nombre: z.lugar, lat: z.lat, lon: z.lon };
};

test('calcula-plan: Granjas Banthí → Centro da ruta directa válida con bajada después de subida', () => {
  const p = planear({ rutas, origen: zona('Granjas Banthí'), destino: zona('Centro'), grupos });
  assert.equal(p.tipo, 'directa');
  assert.ok(p.parada && distancia(p.origen, p.parada) <= RADIO_SALIDA_M);
  assert.ok(p.recomendada && p.recomendada.directa);
  for (const op of p.opciones.filter((x) => x.directa)) {
    const lista = op.ruta.sentidos[op.sentido].paradas;
    assert.ok(lista.includes(op.subida) && lista.includes(op.bajada));
    assert.ok(op.bajada.orden > op.subida.orden, 'siempre se baja después de subir');
    assert.equal(op.nParadas, op.bajada.orden - op.subida.orden);
    assert.ok(op.caminaD <= RADIO_DESTINO_M);
  }
});

test('calcula-plan: si el destino está a ≤ 400 m recomienda caminar', () => {
  const centro = zona('Centro');
  const cerca = { nombre: 'A dos cuadras', lat: centro.lat + 0.001, lon: centro.lon };
  assert.ok(distancia(centro, cerca) <= CAMINAR_MEJOR_M);
  const p = planear({ rutas, origen: centro, destino: cerca, grupos });
  assert.equal(p.tipo, 'caminar');
});

test('calcula-plan: sin ruta directa nunca inventa un transbordo y respeta paradas sin punto (H-06)', () => {
  const muestra = zonas.slice(0, 20).map((z) => ({ nombre: z.lugar, lat: z.lat, lon: z.lon }));
  let directas = 0;
  let sinDirectas = 0;
  for (const o of muestra) {
    for (const d of muestra) {
      if (o.nombre === d.nombre) continue;
      const p = planear({ rutas, origen: o, destino: d, grupos });
      if (p.tipo === 'directa') {
        directas++;
        for (const op of p.opciones.filter((x) => !x.directa)) {
          const paradas = op.ruta.sentidos[op.sentido].paradas;
          const sinPuntoEsperado = paradas.filter((x) => x.orden > op.subida.orden && x.lat == null).length;
          assert.equal(op.sinPuntoDespues, sinPuntoEsperado);
          assert.equal(op.finalSinPunto, paradas[paradas.length - 1].lat == null);
        }
      } else if (p.tipo === 'sin-directa') {
        sinDirectas++;
        assert.equal(p.opciones, undefined, 'sin ruta directa no inventa opciones');
      }
    }
  }
  assert.ok(directas > 10 && sinDirectas > 5, `muestra insuficiente: directas=${directas}, sinDirectas=${sinDirectas}`);
});

test('calcula-plan: el catálogo busca sin acentos ni mayúsculas y no inventa lugares inexistentes', () => {
  const cat = armarCatalogo(zonas, lugaresOSM);
  assert.ok(cat.slice(0, zonas.length).every((l) => l.zona), 'las zonas van primero');
  const h1 = buscarLugar(cat, 'hospital');
  const h2 = buscarLugar(cat, 'HOSPITAL');
  assert.ok(h1.length > 0);
  assert.deepEqual(
    h1.map((x) => x.nombre),
    h2.map((x) => x.nombre),
  );
  assert.deepEqual(buscarLugar(cat, 'lugar que no existe 9999'), []);
  assert.deepEqual(buscarLugar(cat, '   '), []);
});

test('calcula-plan (v0.21): alias cotidianos (UAQ, terminal, seguro, itsjr, ut) hallan lugares reales sin inventar puntos', () => {
  const cat = armarCatalogo(zonas, lugaresOSM);
  const uaq = buscarLugar(cat, 'UAQ');
  assert.ok(uaq.length > 0 && /Universidad Autónoma de Querétaro/i.test(uaq[0].nombre));
  const term = buscarLugar(cat, 'terminal');
  assert.ok(term.some((x) => /Central Camionera/i.test(x.nombre)));
  const seguro = buscarLugar(cat, 'seguro');
  assert.ok(seguro.some((x) => /IMSS/i.test(x.nombre)));
  const itsjr = buscarLugar(cat, 'itsjr');
  assert.ok(itsjr.some((x) => /Instituto Tecnologico/i.test(x.nombre)));
  const ut = buscarLugar(cat, 'ut');
  assert.ok(ut.some((x) => /UTSJR/i.test(x.nombre)));
});

test('calcula-plan (v0.22): desambiguación por zona y alias cotidianos (Soriana Oriente, Aurrera Central, HEB, IMSS 7, COBAQ 10)', () => {
  const cat = armarCatalogo(zonas, lugaresOSM);
  const sorOriente = buscarLugar(cat, 'Soriana Oriente');
  assert.ok(sorOriente.length > 0 && /Soriana Súper/i.test(sorOriente[0].nombre) && sorOriente[0].sector === 'Zona Oriente');
  const sorCentro = buscarLugar(cat, 'Soriana Centro');
  assert.ok(sorCentro.some((x) => /^Soriana/i.test(x.nombre) && x.sector === 'Centro'));
  const aurCentral = buscarLugar(cat, 'Aurrera Central');
  assert.ok(aurCentral.some((x) => /Bodega Aurrera/i.test(x.nombre) && x.sector === 'Paseo Central'));
  const elekOriente = buscarLugar(cat, 'Elektra Oriente');
  assert.ok(elekOriente.some((x) => /Elektra/i.test(x.nombre) && x.sector === 'Zona Oriente'));
  const cineOriente = buscarLugar(cat, 'Cine Oriente');
  assert.ok(cineOriente.some((x) => /Cinebox/i.test(x.nombre)));
  const imss7 = buscarLugar(cat, 'IMSS 7');
  assert.ok(imss7.some((x) => /No\.7/i.test(x.nombre)));
  const comer = buscarLugar(cat, 'Comercial Mexicana');
  assert.ok(comer.some((x) => /La Comer/i.test(x.nombre)));
  const cobaq10 = buscarLugar(cat, 'COBAQ 10');
  assert.ok(cobaq10.some((x) => /#10/i.test(x.nombre)));
  const farma = buscarLugar(cat, 'Farmacia Guadalajara');
  assert.ok(farma.some((x) => /Farmacias Guadalajara/i.test(x.nombre)));
});
