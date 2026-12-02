const API_BASE_URL = 'https://api.audius.co/v1';

export async function obtenerCancionAleatoria() 
{
  const TAMANO_BLOQUE = 50;
  const OFFSET_MAXIMO = 200;

  async function pedir(offset) 
  {
    const url =
      `${API_BASE_URL}/tracks/trending?time=allTime` +
      `&limit=${TAMANO_BLOQUE}&offset=${offset}`;

    const respuesta = await fetch(url);

    if (!respuesta.ok) 
    {
      throw new Error(`Error de la API: ${respuesta.status}`);
    }

    const datos = await respuesta.json();
    return Array.isArray(datos.data) ? datos.data : [];
  }

  let canciones = await pedir( Math.floor(Math.random() * OFFSET_MAXIMO) );

  if (canciones.length === 0) 
  {
    canciones = await pedir(0);
  }

  if (canciones.length === 0) 
  {
    return null;
  }

  return canciones[Math.floor(Math.random() * canciones.length)];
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
