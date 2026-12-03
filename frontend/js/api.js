const API_BASE_URL = 'https://api.audius.co/v1';

export async function obtenerCancionAleatoria() {
  const url =
    `${API_BASE_URL}/tracks/trending` +
    '?time=allTime&limit=100';

  const respuesta = await fetch(url);

  if (!respuesta.ok) {
    throw new Error(
      `Error de la API: ${respuesta.status}`
    );
  }

  const datos = await respuesta.json();

  const canciones = Array.isArray(datos.data)
    ? datos.data
    : [];

  if (canciones.length === 0) {
    return null;
  }

  const indiceAleatorio = Math.floor(
    Math.random() * canciones.length
  );

  return canciones[indiceAleatorio];
}

export async function buscarEnApi(termino, tipo) {
  const terminoLimpio = termino.trim();

  if (terminoLimpio === "") {
    return [];
  }

  const terminoCodificado = encodeURIComponent(terminoLimpio);

  let url;

  if (tipo === "id") {
    url = `${API_BASE_URL}/tracks/${terminoCodificado}`;
  } else {
    url = `${API_BASE_URL}/tracks/search?query=${terminoCodificado}`;
  }

  const respuesta = await fetch(url);

  if (!respuesta.ok) {
    throw new Error(`Error de la API: ${respuesta.status}`);
  }

  const datos = await respuesta.json();

  if (tipo === "id") {
    return datos.data ? [datos.data] : [];
  }

  return Array.isArray(datos.data) ? datos.data : [];

}
