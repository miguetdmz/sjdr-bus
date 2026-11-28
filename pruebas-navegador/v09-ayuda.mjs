// Ayudas de las pruebas de v0.9 (D-77). Los trazos de las rutas salen de datos/trazos.json; las zonas
// aproximadas de D-50 se dibujan solo cuando un sentido NO tiene trazo (hoy las dos intermunicipales).
// Las pruebas viejas de zonas siguen revisando ese camino con «conZonas»: sirve los mismos datos de
// verdad, pero con todos los sentidos «sin trazo».
export async function conZonas(page) {
  await page.route('**/datos/trazos.json', async (route) => {
    const respuesta = await route.fetch();
    const datos = await respuesta.json();
    for (const r of datos.rutas) {
      for (const s of Object.values(r.sentidos)) Object.assign(s, { estado: 'sin trazo', trazo: null, trazo_origen: null, largo_m: null });
    }
    await route.fulfill({ response: respuesta, json: datos });
  });
  await page.reload();
  await page.waitForLoadState('networkidle');
}
