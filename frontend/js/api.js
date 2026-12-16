const API_ITEMS_URL = '/api/items';

// Adapta el formato normalizado del servidor al formato que espera Item.
function adaptarItem(datos) {
  const imagen = datos.imagen || '/images/sin-portada.svg';

  return {
    id: datos.apiId || datos._id,
    mongoId: datos._id,
    apiId: datos.apiId,
    title: datos.title,
    user: {
      name: datos.nombreArtista
    },
    artwork: {
      '150x150': imagen,
      '480x480': imagen,
      '1000x1000': imagen
    },
    genre: datos.genre,
    mood: datos.mood,
    duration: datos.duration,
    release_date: datos.releaseDate,
    description: datos.description
  };
}

// Lee una respuesta de la API propia y gestiona los errores HTTP.
async function obtenerRespuesta(url) {
  const respuesta = await fetch(url);
  const contenido = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(
      contenido.message || `Error de la API: ${respuesta.status}`
    );
  }

  return contenido;
}

export async function buscarEnApi(termino, tipo = 'texto') {
  const terminoLimpio = termino.trim();

  if (terminoLimpio === '') {
    return [];
  }

  if (tipo === 'id') {
    const contenido = await obtenerRespuesta(
      `${API_ITEMS_URL}/${encodeURIComponent(terminoLimpio)}`
    );

    return contenido.data
      ? [adaptarItem(contenido.data)]
      : [];
  }

  const parametros = new URLSearchParams({
    q: terminoLimpio
  });

  const contenido = await obtenerRespuesta(
    `${API_ITEMS_URL}?${parametros.toString()}`
  );

  const items = Array.isArray(contenido.data)
    ? contenido.data
    : [];

  return items.map(adaptarItem);
}

export async function obtenerCancionAleatoria() {
  const contenido = await obtenerRespuesta(API_ITEMS_URL);

  const items = Array.isArray(contenido.data)
    ? contenido.data
    : [];

  if (items.length === 0) {
    return null;
  }

  const indice = Math.floor(Math.random() * items.length);

  return adaptarItem(items[indice]);
}