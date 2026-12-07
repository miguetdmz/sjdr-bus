// Utilidad geográfica única (Haversine): reemplaza las 5 fórmulas duplicadas en web/src/.
// Lógica pura sin DOM, compatible con Node y navegador.
export interface Punto {
  lat: number;
  lon: number;
}

const RAD = Math.PI / 180;
const RADIO_TIERRA_M = 6371000;

export function distanciaMetros(a: Punto, b: Punto): number {
  const dLat = (b.lat - a.lat) * RAD;
  const dLon = (b.lon - a.lon) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * RADIO_TIERRA_M * Math.asin(Math.sqrt(h));
}

export function distanciaTuplas(a: [number, number], b: [number, number]): number {
  return distanciaMetros({ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] });
}
