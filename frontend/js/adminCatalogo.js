const formBuscar = document.getElementById('form-buscar-catalogo');
const buscar = document.getElementById('buscar-catalogo');
const estado = document.getElementById('estado-catalogo');
const lista = document.getElementById('lista-catalogo');

// Consulta el catálogo mediante la API de Melodex.
async function cargarCatalogo() {
    const parametros = new URLSearchParams();
    const termino = buscar.value.trim();

    if (termino) parametros.set('q', termino);

    const consulta = parametros.toString();
    const url = consulta ? `/api/items?${consulta}` : '/api/items';

    estado.textContent = 'Cargando catálogo…';
    lista.replaceChildren();

    try {
        const respuesta = await fetch(url, {
            headers: { Accept: 'application/json' }
        });

        if (respuesta.status === 401) {
            window.location.assign('/login');
            return;
        }

        const contenido = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(contenido.message || 'No se pudo cargar el catálogo.');
        }

        for (const item of contenido.data) {
            const fila = document.createElement('li');
            fila.dataset.id = item._id;
            fila.textContent = `${item.title} — ${item.nombreArtista}`;
            const botonEditar = document.createElement('button');
            botonEditar.type = 'button';
            botonEditar.dataset.accion = 'editar';
            botonEditar.textContent = 'Editar';
            fila.append(' ', botonEditar);
            fila.dataset.titulo = item.title;
            const botonEliminar = document.createElement('button');
            botonEliminar.type = 'button';
            botonEliminar.dataset.accion = 'eliminar';
            botonEliminar.textContent = 'Eliminar';
            fila.append(' ', botonEliminar);
            lista.appendChild(fila);
        }

        estado.textContent = contenido.data.length
            ? `Canciones encontradas: ${contenido.data.length}`
            : 'No se encontraron canciones.';
    } catch (error) {
        estado.textContent = error.message || 'No se pudo cargar el catálogo.';
    }
}

formBuscar.addEventListener('submit', (evento) => {
    evento.preventDefault();
    cargarCatalogo();
});

cargarCatalogo();

const formCrear = document.getElementById('form-crear-cancion');
const estadoCrear = document.getElementById('estado-crear-cancion');

formCrear.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const datos = new FormData(formCrear);
    const titulo = datos.get('title').trim();
    const artista = datos.get('nombreArtista').trim();
    const imagen = datos.get('imagen');

    if (!titulo || !artista) {
        estadoCrear.textContent = 'El título y el artista son obligatorios.';
        return;
    }

    if (!(imagen instanceof File) || !imagen.size ||
        !['image/jpeg', 'image/png', 'image/webp'].includes(imagen.type)) {
        estadoCrear.textContent = 'Selecciona una portada JPG, PNG o WebP.';
        return;
    }

    if (imagen.size > 5 * 1024 * 1024) {
        estadoCrear.textContent = 'La portada no puede superar los 5 MB.';
        return;
    }

    datos.set('title', titulo);
    datos.set('nombreArtista', artista);

    // Omitimos los campos opcionales vacíos.
    for (const campo of ['genre', 'mood', 'releaseDate', 'description']) {
        const valor = datos.get(campo).trim();
        if (valor) {
            datos.set(campo, valor);
        } else {
            datos.delete(campo);
        }
    }

    const boton = formCrear.querySelector('button[type="submit"]');
    boton.disabled = true;
    estadoCrear.textContent = 'Creando canción…';

    try {
        const respuesta = await fetch('/api/items', {
            method: 'POST',
            headers: { Accept: 'application/json' },
            body: datos
        });

        if (respuesta.status === 401) {
            window.location.assign('/login');
            return;
        }

        const contenido = await respuesta.json().catch(() => null);

        if (!respuesta.ok || !contenido?.data) {
            throw new Error(contenido?.message || 'No se pudo crear la canción.');
        }

        formCrear.reset();
        estadoCrear.textContent = 'Canción creada correctamente.';
        buscar.value = titulo;
        await cargarCatalogo();
    } catch (error) {
        estadoCrear.textContent = error.message || 'No se pudo crear la canción.';
    } finally {
        boton.disabled = false;
    }
});

const panelEditar = document.getElementById('panel-editar-cancion');
const formEditar = document.getElementById('form-editar-cancion');
const estadoEditar = document.getElementById('estado-editar-cancion');

const camposOpcionales = ['genre', 'mood', 'releaseDate', 'description'];
let cancionEnEdicion = null;
let procesandoEdicion = false;

function datosEditables(item) {
    return {
        title: item.title,
        nombreArtista: item.nombreArtista,
        duration: Number(item.duration),
        genre: item.genre || null,
        mood: item.mood || null,
        releaseDate: item.releaseDate ? item.releaseDate.slice(0, 10) : null,
        description: item.description || null
    };
}

async function solicitarCancion(id, method = 'GET', datos) {
    const headers = { Accept: 'application/json' };
    let body = datos;

    if (datos !== undefined && !(datos instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(datos);
    }

    const respuesta = await fetch(`/api/items/${encodeURIComponent(id)}`, {
        method, headers, body
    });

    if (respuesta.status === 401) {
        window.location.assign('/login');
        throw new Error('La sesión ha caducado.');
    }

    const contenido = await respuesta.json().catch(() => null);
    if (!respuesta.ok || !contenido) {
        throw new Error(contenido?.message || 'No se pudo completar la operación.');
    }

    return contenido;
}

lista.addEventListener('click', async (evento) => {
    const boton = evento.target.closest('button[data-accion]');
    if (!boton || procesandoEdicion) return;

    const fila = boton.closest('li[data-id]');
    if (!fila) return;

    const { id, titulo } = fila.dataset;
    const esEliminacion = boton.dataset.accion === 'eliminar';

    if (esEliminacion &&
        !confirm(`¿Eliminar «${titulo}» del catálogo y de las colecciones?`)) {
        return;
    }

    procesandoEdicion = true;
    boton.disabled = true;

    try {
        if (esEliminacion) {
            const resultado = await solicitarCancion(id, 'DELETE');

            if (cancionEnEdicion?._id === id) {
                cancionEnEdicion = null;
                formEditar.reset();
                panelEditar.hidden = true;
            }

            await cargarCatalogo();
            estado.textContent = resultado.message || 'Canción eliminada correctamente.';
            return;
        }

        const { data } = await solicitarCancion(id);
        cancionEnEdicion = data;
        formEditar.reset();

        for (const [campo, valor] of Object.entries(datosEditables(data))) {
            formEditar.elements.namedItem(campo).value = valor ?? '';
        }

        estadoEditar.textContent = '';
        panelEditar.hidden = false;
    } catch (error) {
        estado.textContent = error.message;
    } finally {
        boton.disabled = false;
        procesandoEdicion = false;
    }
});

formEditar.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (!cancionEnEdicion || procesandoEdicion) return;

    const formulario = new FormData(formEditar);
    const datos = {
        title: formulario.get('title').trim(),
        nombreArtista: formulario.get('nombreArtista').trim(),
        duration: Number(formulario.get('duration'))
    };

    for (const campo of camposOpcionales) {
        datos[campo] = formulario.get(campo).trim() || null;
    }

    if (!datos.title || !datos.nombreArtista) {
        estadoEditar.textContent = 'El título y el artista son obligatorios.';
        return;
    }

    const imagen = formulario.get('imagen');
    const cambiaPortada = imagen instanceof File && imagen.name !== '';

    if (cambiaPortada &&
        (!imagen.size || imagen.size > 5 * 1024 * 1024 ||
            !['image/jpeg', 'image/png', 'image/webp'].includes(imagen.type))) {
        estadoEditar.textContent = 'Selecciona una portada JPG, PNG o WebP de hasta 5 MB.';
        return;
    }

    let metodo;
    let cuerpo;

    if (cambiaPortada) {
        metodo = 'PUT';
        cuerpo = new FormData();
        for (const [campo, valor] of Object.entries(datos)) {
            if (valor !== null) cuerpo.append(campo, String(valor));
        }
        cuerpo.append('imagen', imagen);
    } else {
        metodo = 'PATCH';
        const anteriores = datosEditables(cancionEnEdicion);
        cuerpo = Object.fromEntries(
            Object.entries(datos).filter(([campo, valor]) => valor !== anteriores[campo])
        );

        if (Object.keys(cuerpo).length === 0) {
            estadoEditar.textContent = 'No has modificado nada.';
            return;
        }
    }

    const boton = formEditar.querySelector('button[type="submit"]');
    procesandoEdicion = true;
    boton.disabled = true;
    estadoEditar.textContent = 'Guardando cambios…';

    try {
        const resultado = await solicitarCancion(cancionEnEdicion._id, metodo, cuerpo);
        cancionEnEdicion = resultado.data;
        formEditar.elements.namedItem('imagen').value = '';
        estadoEditar.textContent = resultado.message || 'Cambios guardados correctamente.';
        buscar.value = cancionEnEdicion.title;
        await cargarCatalogo();
    } catch (error) {
        estadoEditar.textContent = error.message;
    } finally {
        boton.disabled = false;
        procesandoEdicion = false;
    }
});