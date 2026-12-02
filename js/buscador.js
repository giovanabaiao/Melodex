import { buscarEnApi, obtenerCancionAleatoria } from './api.js';
import { Item, escapeHTML } from './item.js';
import { inicializarGuardado } from './guardarItem.js';

const SIN_DATO = '__sin_dato__';

function mostrarMensaje(contenedor, mensaje) 
{
  const parrafo = document.createElement('p');
  parrafo.textContent = mensaje;
  contenedor.replaceChildren(parrafo);
}

function obtenerAnio(item) 
{
  const fecha = new Date(item.releaseDate);
  return item.releaseDate && !isNaN(fecha)
    ? String(fecha.getFullYear())
    : SIN_DATO;
}

export function inicializarBuscador() 
{
  const formulario = document.getElementById('form-buscador');
  const input = document.getElementById('input-busqueda');
  const estado = document.getElementById('estado-busqueda');
  const contenedorResultados = document.getElementById(
    'resultados-busqueda'
  );
  const detalleItem = document.getElementById('detalle-item');
  const botonBuscar = formulario.querySelector(
    'button[type="submit"]'
  );
  const botonSorprendeme = document.getElementById('btn-sorprendeme');

  const panelFiltros = document.getElementById('filtros-busqueda');
  const filtroGenero = document.getElementById('filtro-busq-genero');
  const filtroMood = document.getElementById('filtro-busq-mood');
  const filtroAnio = document.getElementById('filtro-busq-anio');
  const orden = document.getElementById('orden-busqueda');
  const botonLimpiar = document.getElementById('btn-limpiar-filtros');

  let itemsEncontrados = [];
  let itemSeleccionado = null;

  // ---------- Filtros generados a partir de la respuesta ----------

  function rellenarSelect(select, items, obtenerValor, etiquetaSin, ordenarComoNumero) 
  {
    const conteo = new Map();

    items.forEach((item) => 
    {
      const valor = obtenerValor(item) ?? SIN_DATO;
      conteo.set(valor, (conteo.get(valor) ?? 0) + 1);
    });

    const valores = [...conteo.keys()]
      .filter((valor) => valor !== SIN_DATO)
      .sort((a, b) =>
        ordenarComoNumero
          ? Number(b) - Number(a)
          : a.localeCompare(b, 'es')
      );

    if (conteo.has(SIN_DATO)) 
    {
      valores.push(SIN_DATO);
    }

    select.innerHTML =
      '<option value="">Todos</option>' +
      valores
        .map((valor) => {
          const etiqueta = valor === SIN_DATO ? etiquetaSin : valor;
          return `<option value="${escapeHTML(valor)}">` +
            `${escapeHTML(etiqueta)} (${conteo.get(valor)})</option>`;
        })
        .join('');

    select.value = '';
  }

  function construirFiltros(items) 
  {
    rellenarSelect(filtroGenero, items, (i) => i.genre, 'Sin género');
    rellenarSelect(filtroMood, items, (i) => i.mood, 'Sin mood');
    rellenarSelect(filtroAnio, items, obtenerAnio, 'Sin fecha', true);
    orden.value = 'relevancia';
    panelFiltros.hidden = false;
  }

  function ocultarFiltros() 
  {
    panelFiltros.hidden = true;
  }

  function coincide(valorItem, valorFiltro) 
  {
    return valorFiltro === '' || (valorItem ?? SIN_DATO) === valorFiltro;
  }

  function filtrar(items) 
  {
    return items.filter((item) =>
      coincide(item.genre, filtroGenero.value) &&
      coincide(item.mood, filtroMood.value) &&
      coincide(obtenerAnio(item), filtroAnio.value)
    );
  }

  function ordenar(items) 
  {
    const [campo, sentido] = orden.value.split('-');

    if (campo === 'relevancia') {
      return items;
    }

    const factor = sentido === 'asc' ? 1 : -1;

    return [...items].sort((a, b) => 
    {
      if (campo === 'titulo') {
        return a.title.localeCompare(b.title, 'es') * factor;
      }

      if (campo === 'duracion') {
        return (a.duration - b.duration) * factor;
      }

      return (
        (new Date(a.releaseDate).getTime() || 0) -
        (new Date(b.releaseDate).getTime() || 0)
      ) * factor;
    });
  }

  function marcarSeleccionado() 
  {
    if (!itemSeleccionado) return;

    const tarjeta = contenedorResultados.querySelector(
      `[data-id="${CSS.escape(String(itemSeleccionado.id))}"]`
    );

    if (tarjeta) {
      tarjeta.classList.add('seleccionado');
    }
  }

  function seleccionarItem(item) 
  {
    itemSeleccionado = item;

    contenedorResultados
      .querySelectorAll('.item-card')
      .forEach((tarjeta) => tarjeta.classList.remove('seleccionado'));

    marcarSeleccionado();

    detalleItem.innerHTML = item.toDetalleHTML();

    inicializarGuardado(item);
  }

  function reiniciarDetalle() 
  {
    itemSeleccionado = null;
    mostrarMensaje(
      detalleItem,
      'Selecciona un resultado para ver sus propiedades.'
    );
  }

  function actualizarResultados() 
  {
    const visibles = ordenar(filtrar(itemsEncontrados));

    if (visibles.length === 0) 
      {
      mostrarMensaje(
        contenedorResultados,
        'Ningún resultado coincide con los filtros.'
      );
      estado.textContent =
        `0 de ${itemsEncontrados.length} resultados.`;
    } else {
      contenedorResultados.innerHTML = visibles
        .map((item) => item.toHTML())
        .join('');

      estado.textContent =
        visibles.length === itemsEncontrados.length
          ? `Se encontraron ${itemsEncontrados.length} resultados.`
          : `Mostrando ${visibles.length} de ${itemsEncontrados.length} resultados.`;
    }

    if (itemSeleccionado && !visibles.includes(itemSeleccionado)) 
      {
      reiniciarDetalle();
    } else {
      marcarSeleccionado();
    }
  }

  panelFiltros.addEventListener('change', actualizarResultados);

  botonLimpiar.addEventListener('click', function () 
  {
    filtroGenero.value = '';
    filtroMood.value = '';
    filtroAnio.value = '';
    orden.value = 'relevancia';
    actualizarResultados();
  });


  formulario.addEventListener('submit', async function (evento) {
    evento.preventDefault();

    const termino = input.value.trim();

    // Impide búsquedas vacías.
    if (termino === '') {
      estado.textContent = 'Escribe un término de búsqueda.';
      return;
    }

    // Informa al usuario mientras esperamos la respuesta.
    estado.textContent = 'Buscando...';
    botonBuscar.disabled = true;
    botonSorprendeme.disabled = true;

    // Borra los resultados y la selección anteriores.
    itemsEncontrados = [];
    contenedorResultados.replaceChildren();
    ocultarFiltros();
    reiniciarDetalle();

    try {
      const resultados = await buscarEnApi(termino, 'texto');

      if (resultados.length === 0) {
        estado.textContent = '';

        mostrarMensaje(
          contenedorResultados,
          'No se encontraron resultados.'
        );

        return;
      }

      itemsEncontrados = resultados.map(
        (datos) => new Item(datos)
      );

      // Las opciones de los filtros salen de los resultados recibidos.
      construirFiltros(itemsEncontrados);
      actualizarResultados();
    } catch (error) {
      estado.textContent = '';

      mostrarMensaje(
        contenedorResultados,
        'No se pudo realizar la búsqueda.'
      );

      console.error(error);
    } finally {
      botonBuscar.disabled = false;
      botonSorprendeme.disabled = false;
    }
  });

  // ---------- Sorpréndeme: canción aleatoria de Audius ----------

  botonSorprendeme.addEventListener('click', async function () 
  {
    estado.textContent = 'Buscando una canción al azar...';
    botonBuscar.disabled = true;
    botonSorprendeme.disabled = true;

    itemsEncontrados = [];
    contenedorResultados.replaceChildren();
    ocultarFiltros();
    reiniciarDetalle();

    try {
      const datos = await obtenerCancionAleatoria();

      if (!datos) {
        estado.textContent = '';
        mostrarMensaje(
          contenedorResultados,
          'No se pudo obtener una canción aleatoria.'
        );
        return;
      }

      const item = new Item(datos);
      itemsEncontrados = [item];

      contenedorResultados.innerHTML = item.toHTML();
      estado.textContent = 'Canción aleatoria de Audius.';

      seleccionarItem(item);
    } catch (error) {
      estado.textContent = '';

      mostrarMensaje(
        contenedorResultados,
        'No se pudo obtener una canción aleatoria.'
      );

      console.error(error);
    } finally {
      botonBuscar.disabled = false;
      botonSorprendeme.disabled = false;
    }
  });

  contenedorResultados.addEventListener('click', function (evento) {
    const tarjeta = evento.target.closest('.item-card');

    if (!tarjeta || !contenedorResultados.contains(tarjeta)) {
      return;
    }

    const elegido = itemsEncontrados.find(
      (item) => String(item.id) === tarjeta.dataset.id
    );

    if (elegido) {
      seleccionarItem(elegido);
    }
  });
}
