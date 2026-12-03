// Pasos del recorrido (los mismos en iPhone y en computadora).
export const pasos = [
  { que: 'Abrir la app', haz: async (u) => {
    await u.p.goto('https://sjdrbus-sjr.vercel.app', { waitUntil: 'networkidle' });
    await u.espera(2000);
    await u.foto('01', 'abrir-app');
  } },
  { que: 'Tocar «Elegir ruta» de la ayuda', haz: async (u) => {
    await u.tocar(u.p.getByRole('button', { name: 'Elegir ruta' }));
    await u.quieta();
    await u.foto('02', 'lista-de-rutas');
  } },
  { que: 'Bajar en la lista hasta la R24 y tocarla', haz: async (u) => {
    const r24 = u.p.getByRole('button', { name: 'R24: Praderas del Sol – Centro' });
    await r24.scrollIntoViewIfNeeded(); // equivale a deslizar la lista con el dedo o la rueda
    await u.espera(600);
    await u.foto('03', 'lista-en-R24');
    await u.tocar(r24);
    await u.quieta();
    await u.foto('04', 'R24-recien-elegida');
  } },
  { que: 'Ver el mapa de la R24 ida (en iPhone hay que cerrar el menú)', haz: async (u) => {
    if (u.modo === 'iphone') await u.tocar(u.p.getByRole('button', { name: 'Cerrar el menú' }));
    await u.quieta();
    await u.foto('05', 'R24-ida-mapa');
  } },
  { que: 'Alejar el mapa dos veces', haz: async (u) => {
    const menos = u.p.getByRole('button', { name: 'Alejar' });
    await u.tocar(menos); await u.espera(900); await u.tocar(menos);
    await u.quieta();
    await u.foto('06', 'R24-ida-alejado');
  } },
  { que: 'Acercar el mapa cuatro veces', haz: async (u) => {
    const mas = u.p.getByRole('button', { name: 'Acercar' });
    for (let i = 0; i < 4; i++) { await u.tocar(mas); await u.espera(900); }
    await u.quieta();
    await u.foto('07', 'R24-ida-acercado');
  } },
  { que: 'Tocar una parada numerada en el mapa (la que se ve en la captura 07)', haz: async (u) => {
    if (u.modo === 'iphone') await u.tocarXY(229, 351); else await u.tocarXY(904, 470);
    await u.quieta();
    await u.foto('08', 'R24-tocar-parada-en-mapa');
    await u.leer(u.p.getByRole('main'));
  } },
  { que: 'Ver la vuelta de la R24 (en iPhone, primero «Ver detalle»)', haz: async (u) => {
    if (u.modo === 'iphone') {
      const det = u.p.getByRole('button', { name: 'Ver detalle' });
      if (await det.isVisible()) await u.tocar(det); else await u.tocar(u.p.getByRole('button', { name: 'Menú de rutas' }));
      await u.espera(800);
    }
    await u.foto('09', 'R24-detalle-antes-de-vuelta');
    // El botón «Vuelta» se toca donde se ve en la captura 09 (su texto accesible está oculto a la vista).
    if (u.modo === 'iphone') await u.tocarXY(241, 277); else await u.tocarXY(300, 300);
    await u.quieta();
    await u.foto('10', 'R24-vuelta-panel');
  } },
  { que: 'Bajar en el panel hasta el final de las paradas', haz: async (u) => {
    await u.p.getByRole('button', { name: '¿Qué lo mueve?' }).scrollIntoViewIfNeeded();
    await u.espera(800);
    await u.foto('11', 'R24-vuelta-panel-al-fondo');
    await u.tocar(u.p.getByRole('button', { name: '¿Qué lo mueve?' }));
    await u.espera(1000);
    await u.foto('12', 'R24-que-lo-mueve');
  } },
  { que: 'Cambiar de ruta desde el fondo del panel', haz: async (u) => {
    // Cerrar la tarjeta de «¿Qué lo mueve?» y volver al panel tal como quedó.
    await u.tocar(u.p.getByRole('button', { name: 'Cerrar' }).last()).catch(() => {});
    await u.espera(600);
    if (u.modo === 'iphone') { await u.tocar(u.p.getByRole('button', { name: 'Menú de rutas' })); await u.espera(800); }
    await u.foto('13', 'R24-buscar-cambiar-ruta');
    const cambiar = u.p.getByRole('button', { name: /Cambiar de ruta/ });
    await cambiar.scrollIntoViewIfNeeded(); // subir con el dedo o la rueda hasta arriba del panel
    await u.espera(600);
    await u.tocar(cambiar);
    await u.espera(1000);
    await u.foto('14', 'cambiar-ruta-tarjetas');
    await u.tocar(u.p.getByRole('button', { name: 'R1: Pedregoso – Centro' }));
    await u.quieta();
    await u.foto('15', 'R1-recien-elegida');
    if (u.modo === 'iphone') { await u.tocar(u.p.getByRole('button', { name: 'Cerrar el menú' })); await u.quieta(); await u.foto('16', 'R1-ida-mapa'); }
  } },
  { que: 'Ir a «Calcula tu ruta»', haz: async (u) => {
    if (u.modo === 'iphone') { await u.tocar(u.p.getByRole('button', { name: 'Menú de rutas' })); await u.espera(800); }
    await u.tocar(u.p.getByRole('button', { name: 'Calcula tu ruta' }));
    await u.quieta();
    await u.foto('17', 'calcula-inicio');
  } },
  { que: 'Elegir la sugerencia «Pedregoso → Centro»', haz: async (u) => {
    await u.tocar(u.p.getByRole('button', { name: /Pedregoso → Centro/ }));
    await u.quieta();
    await u.foto('18', 'calcula-pedregoso-centro');
  } },
  { que: 'Tocar «Tu parada» para ver qué rutas pasan', haz: async (u) => {
    await u.tocar(u.p.getByRole('button', { name: /^Tu parada/ }));
    await u.espera(1200);
    await u.foto('19', 'calcula-rutas-de-la-parada');
  } },
  { que: 'Elegir la R1 de la lista y ver indicaciones', haz: async (u) => {
    await u.tocar(u.p.getByRole('button', { name: /^R1 Pedregoso – Centro/ }));
    await u.quieta();
    await u.foto('20', 'calcula-R1-elegida');
    await u.p.getByRole('heading', { name: 'Indicaciones' }).scrollIntoViewIfNeeded();
    await u.espera(700);
    await u.foto('21', 'calcula-R1-indicaciones');
    if (u.modo === 'iphone') { await u.tocar(u.p.getByRole('button', { name: 'Cerrar el menú' })); await u.quieta(); }
    await u.foto('22', 'calcula-R1-mapa');
  } },
  { que: 'Borrar la consulta', haz: async (u) => {
    if (u.modo === 'iphone') { await u.tocar(u.p.getByRole('button', { name: 'Menú de rutas' })); await u.espera(800); }
    const borrar = u.p.getByRole('button', { name: 'Borrar destino' });
    await borrar.scrollIntoViewIfNeeded();
    await u.espera(500);
    await u.foto('23', 'calcula-antes-de-borrar');
    await u.tocar(borrar);
    await u.quieta();
    await u.foto('24', 'calcula-consulta-borrada');
  } },
  { que: 'Escribir «Galerías» en el destino', haz: async (u) => {
    const caja = u.p.getByRole('textbox', { name: 'Destino' });
    await u.tocar(caja);
    await caja.pressSequentially('Galerías', { delay: 120 });
    await u.espera(1500);
    await u.foto('25', 'calcula-escribir-galerias');
  } },
  { que: 'Elegir «Galerías San Juan del Río» (plaza comercial)', haz: async (u) => {
    await u.tocar(u.p.getByRole('button', { name: /^Galerías San Juan del Río Plaza comercial/ }));
    await u.quieta();
    await u.foto('26', 'calcula-galerias-resultado');
    await u.tocar(u.p.getByRole('button', { name: /^Tu parada/ }));
    await u.espera(1200);
    await u.foto('27', 'calcula-galerias-rutas');
  } },
  { que: 'Elegir la R2 recomendada', haz: async (u) => {
    await u.tocar(u.p.getByRole('button', { name: /^R2 / }));
    await u.quieta();
    await u.foto('28', 'calcula-galerias-R2-elegida');
  } },
  { que: 'Buscar en el mapa el recorrido de la R2 y dónde bajarse', haz: async (u) => {
    const ver = u.p.getByRole('button', { name: 'Ver en el mapa' });
    await ver.scrollIntoViewIfNeeded();
    await u.espera(500);
    await u.foto('29', 'calcula-R2-antes-de-ver-en-mapa');
    await u.tocar(ver);
    await u.quieta();
    await u.foto('30', 'calcula-R2-ver-en-el-mapa');
    const menos = u.p.getByRole('button', { name: 'Alejar' });
    await u.tocar(menos); await u.espera(900);
    await u.quieta();
    await u.foto('31', 'calcula-R2-mapa-alejado-1');
    await u.tocar(menos); await u.espera(900);
    await u.quieta();
    await u.foto('32', 'calcula-R2-mapa-alejado-2');
  } },
  { que: 'Volver a Rutas y elegir la R1 (ya con la ubicación de ejemplo puesta)', haz: async (u) => {
    await u.tocar(u.p.getByRole('button', { name: 'Cerrar' }).last()).catch(() => {});
    await u.espera(500);
    if (u.modo === 'iphone') { await u.tocar(u.p.getByRole('button', { name: 'Menú de rutas' })); await u.espera(800); }
    await u.foto('33', 'despues-de-ver-en-mapa-panel');
    await u.tocar(u.p.getByRole('button', { name: 'Rutas', exact: true }));
    await u.espera(800);
    const cambiar = u.p.getByRole('button', { name: /Cambiar de ruta/ });
    await cambiar.scrollIntoViewIfNeeded();
    await u.tocar(cambiar);
    await u.espera(800);
    await u.foto('34', 'tarjetas-con-rutas-recientes');
    await u.tocar(u.p.getByRole('button', { name: 'R1: Pedregoso – Centro' }).first()); // la primera que se ve (recientes)
    await u.quieta();
    if (u.modo === 'iphone') { await u.tocar(u.p.getByRole('button', { name: 'Cerrar el menú' })); await u.quieta(); }
    await u.foto('35', 'R1-ida-con-ubicacion-de-ejemplo');
    const mas = u.p.getByRole('button', { name: 'Acercar' });
    await u.tocar(mas); await u.espera(900); await u.tocar(mas);
    await u.quieta();
    await u.foto('36', 'R1-ida-acercado');
  } },
  { que: 'Tocar el botón del camión de arriba', sigue: true, haz: async (u) => {
    await u.tocar(u.p.getByRole('button', { name: 'Ver paradas de OpenStreetMap' }));
    await u.quieta();
    await u.foto('37', 'boton-camion');
  } },
];
