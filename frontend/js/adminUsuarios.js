const filtros = document.getElementById('filtros-usuarios');
const lista = document.getElementById('lista-usuarios');
const estado = document.getElementById('estado-usuarios');

// Consulta la API con los filtros seleccionados en el formulario.
async function cargarUsuarios() {
    const parametros = new URLSearchParams();
    const q = document.getElementById('buscar-usuario').value.trim();
    const rol = document.getElementById('filtro-rol').value;

    if (q) parametros.set('q', q);
    if (rol) parametros.set('rol', rol);

    const consulta = parametros.toString();
    const url = consulta ? `/api/users?${consulta}` : '/api/users';

    lista.replaceChildren();
    estado.textContent = 'Cargando usuarios…';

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
            estado.textContent = contenido.message || 'No se pudo cargar el listado.';
            return;
        }

        for (const usuario of contenido.data) {
            const fila = document.createElement('li');
            const rolVisible = usuario.rol === 'admin' ? 'Administrador' : 'Usuario';
            fila.textContent =
                `${usuario.nombre} ${usuario.apellido} — ${usuario.email} (${rolVisible})`;
            for (const [accion, etiqueta] of [
                ['editar', 'Editar'],
                ['coleccion', 'Ver colección'],
                ['eliminar', 'Eliminar']
            ]) {
                const boton = document.createElement('button');
                boton.type = 'button';
                boton.dataset.accion = accion;
                boton.dataset.id = usuario._id;
                boton.textContent = etiqueta;
                fila.append(' ', boton);
            }
            lista.appendChild(fila);
        }

        estado.textContent = contenido.data.length
            ? `Usuarios encontrados: ${contenido.data.length}`
            : 'No se encontraron usuarios.';
    } catch (error) {
        estado.textContent = 'No se pudo cargar el listado de usuarios.';
        console.error(error);
    }
}

filtros.addEventListener('submit', (evento) => {
    evento.preventDefault();
    cargarUsuarios();
});

cargarUsuarios();

const formCrear = document.getElementById('form-crear-usuario');
const estadoCrear = document.getElementById('estado-crear-usuario');

formCrear.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const datos = Object.fromEntries(new FormData(formCrear));
    datos.nombre = datos.nombre.trim();
    datos.apellido = datos.apellido.trim();
    datos.email = datos.email.trim();

    if (!datos.nombre || !datos.apellido) {
        estadoCrear.textContent = 'El nombre y el apellido son obligatorios.';
        return;
    }

    if (new TextEncoder().encode(datos.password).length > 72) {
        estadoCrear.textContent = 'La contraseña no puede superar los 72 bytes.';
        return;
    }

    const boton = formCrear.querySelector('button[type="submit"]');
    boton.disabled = true;
    estadoCrear.textContent = 'Creando usuario…';

    try {
        const respuesta = await fetch('/api/users', {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos)
        });

        if (respuesta.status === 401) {
            window.location.assign('/login');
            return;
        }

        const contenido = await respuesta.json();

        if (!respuesta.ok) {
            estadoCrear.textContent =
                contenido.message || 'No se pudo crear el usuario.';
            return;
        }

        formCrear.reset();
        estadoCrear.textContent = 'Usuario creado correctamente.';
        await cargarUsuarios();
    } catch (error) {
        estadoCrear.textContent = 'No se pudo conectar con el servidor.';
        console.error(error);
    } finally {
        boton.disabled = false;
    }
});

const panelEditar = document.getElementById('panel-editar-usuario');
const formEditar = document.getElementById('form-editar-usuario');
const estadoEditar = document.getElementById('estado-editar-usuario');
const panelColeccion = document.getElementById('panel-coleccion-usuario');
const tituloColeccion = document.getElementById('titulo-coleccion-usuario');
const estadoColeccion = document.getElementById('estado-coleccion-usuario');
const listaColeccion = document.getElementById('lista-coleccion-usuario');

async function solicitarUsuario(id, method = 'GET', datos) {
    const headers = { Accept: 'application/json' };

    if (datos !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    const respuesta = await fetch(`/api/users/${encodeURIComponent(id)}`, {
        method,
        headers,
        body: datos === undefined ? undefined : JSON.stringify(datos)
    });

    if (respuesta.status === 401) {
        window.location.assign('/login');
        throw new Error('La sesión ha caducado.');
    }

    const contenido = await respuesta.json().catch(() => null);

    if (!respuesta.ok || !contenido) {
        throw new Error(contenido?.message || 'No se pudo completar la operación.');
    }

    return contenido.data;
}

let cargandoDetalle = false;

lista.addEventListener('click', async (evento) => {
    const boton = evento.target.closest('button[data-accion][data-id]');
    if (!boton || cargandoDetalle) return;

    if (boton.dataset.accion === 'eliminar' &&
        !confirm('¿Seguro que quieres eliminar a este usuario y su colección?')) {
        return;
    }

    cargandoDetalle = true;
    boton.disabled = true;
    panelEditar.hidden = true;
    panelColeccion.hidden = true;

    try {
        if (boton.dataset.accion === 'eliminar') {
            await solicitarUsuario(boton.dataset.id, 'DELETE');
            delete formEditar.dataset.id;
            await cargarUsuarios();
            estado.textContent = 'Usuario eliminado correctamente.';
            return;
        }

        const usuario = await solicitarUsuario(boton.dataset.id);

        if (boton.dataset.accion === 'editar') {
            formEditar.reset();
            formEditar.dataset.id = usuario._id;

            for (const campo of ['nombre', 'apellido', 'email', 'rol']) {
                formEditar.elements.namedItem(campo).value = usuario[campo];
            }

            estadoEditar.textContent = '';
            panelEditar.hidden = false;
        } else if (boton.dataset.accion === 'coleccion') {
            tituloColeccion.textContent = `Colección de ${usuario.nombre} ${usuario.apellido}`;
            listaColeccion.replaceChildren();

            const entradas = usuario.coleccion ?? [];
            estadoColeccion.textContent = entradas.length
                ? `${entradas.length} canciones guardadas.`
                : 'Este usuario todavía no tiene canciones guardadas.';

            for (const entrada of entradas) {
                const fila = document.createElement('li');
                const titulo = entrada.item?.title || 'Canción no disponible';
                const comentario = entrada.comentario ? ` — ${entrada.comentario}` : '';
                fila.textContent = `${titulo} — Valoración: ${entrada.valoracion}/5${comentario}`;
                listaColeccion.appendChild(fila);
            }

            panelColeccion.hidden = false;
        }
    } catch (error) {
        estado.textContent = error.message || 'No se pudieron cargar los datos del usuario.';
    } finally {
        boton.disabled = false;
        cargandoDetalle = false;
    }
});

formEditar.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const id = formEditar.dataset.id;
    if (!id) return;

    const datos = Object.fromEntries(new FormData(formEditar));
    datos.nombre = datos.nombre.trim();
    datos.apellido = datos.apellido.trim();
    datos.email = datos.email.trim();

    if (!datos.nombre || !datos.apellido) {
        estadoEditar.textContent = 'El nombre y el apellido son obligatorios.';
        return;
    }

    if (datos.password === '') {
        delete datos.password;
    } else if (new TextEncoder().encode(datos.password).length > 72) {
        estadoEditar.textContent = 'La contraseña no puede superar los 72 bytes.';
        return;
    }

    const boton = formEditar.querySelector('button[type="submit"]');
    boton.disabled = true;
    estadoEditar.textContent = 'Guardando cambios…';

    try {
        await solicitarUsuario(id, 'PUT', datos);
        formEditar.elements.namedItem('password').value = '';
        estadoEditar.textContent = 'Usuario actualizado correctamente.';
        await cargarUsuarios();
    } catch (error) {
        estadoEditar.textContent = error.message || 'No se pudieron guardar los cambios.';
    } finally {
        boton.disabled = false;
    }
});