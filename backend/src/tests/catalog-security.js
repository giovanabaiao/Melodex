const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const BASE_URL = 'http://127.0.0.1:3000';

let correctos = 0;
let fallidos = 0;

const itemsPrueba = [];

// Imagen PNG pequeña para las pruebas
const imagenPNG = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf2sAAAAASUVORK5CYII=',
    'base64'
);

// Realizamos una petición HTTP a la aplicación local
async function peticion(ruta, metodo, cookie, datos) {
    const headers = {};

    if (cookie) {
        headers.Cookie = cookie;
    }

    let body;

    if (datos instanceof FormData) {
        body = datos;
    } else if (datos !== undefined) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(datos);
    }

    const respuesta = await fetch(BASE_URL + ruta, {
        method: metodo,
        headers,
        body,
        redirect: 'manual'
    });

    const texto = await respuesta.text();

    let json = null;

    try {
        json = JSON.parse(texto);
    } catch {
        // Algunas respuestas no contienen JSON
    }

    return {
        status: respuesta.status,
        json,
        cookie: respuesta.headers
            .get('set-cookie')?.split(';')[0]
    };
}

// Comprobamos el código HTTP y el formato común
function comprobarError(respuesta, codigo) {
    assert.equal(respuesta.status, codigo);
    assert.equal(respuesta.json?.status, 'error');
    assert.equal(typeof respuesta.json?.message, 'string');

    assert.ok(!('stack' in respuesta.json));

    // No se deben revelar rutas internas del servidor
    assert.ok(
        !/\/app\/|node_modules|[A-Za-z]:[\\/]/i
            .test(JSON.stringify(respuesta.json))
    );
}

// Iniciamos sesión y obtenemos la cookie
async function iniciarSesion(email, password) {
    const respuesta = await peticion(
        '/api/auth/login',
        'POST',
        null,
        { email, password }
    );

    assert.equal(respuesta.status, 200);
    assert.ok(respuesta.cookie);

    return respuesta.cookie;
}

// Preparamos los datos de una canción de prueba
function formularioImagen(
    contenido,
    tipo,
    nombre,
    duracion = '120'
) {
    const formulario = new FormData();

    formulario.append('title', 'Canción de prueba #61');
    formulario.append('nombreArtista', 'Pruebas Melodex');
    formulario.append('duration', duracion);

    formulario.append(
        'imagen',
        new Blob([contenido], { type: tipo }),
        nombre
    );

    return formulario;
}

// Guardamos los identificadores para limpiar las pruebas
async function crearItem(cookie, formulario) {
    const respuesta = await peticion(
        '/api/items', 'POST', cookie, formulario
    );

    if (respuesta.status === 201 && respuesta.json?.data?._id) {
        itemsPrueba.push(respuesta.json.data._id);
    }

    return respuesta;
}

// Ejecutamos cada comprobación por separado
async function prueba(nombre, funcion) {
    try {
        await funcion();
        correctos++;
        console.log('OK: ' + nombre);
    } catch (error) {
        fallidos++;
        console.log('FALLO: ' + nombre);
        console.log(error.message);
    }
}

async function ejecutarPruebas() {
    let admin;
    let usuarioId;

    try {
        // Acceso con el administrador inicial
        admin = await iniciarSesion(
            process.env.ADMIN_EMAIL,
            process.env.ADMIN_PASSWORD
        );

        // Creamos un usuario normal exclusivo para las pruebas
        const email = `prueba-${crypto.randomUUID()}@example.com`;
        const password = crypto.randomBytes(18).toString('hex');

        const registro = await peticion(
            '/api/auth/register',
            'POST',
            null,
            {
                nombre: 'Usuario',
                apellido: 'Prueba',
                email,
                password
            }
        );

        assert.equal(registro.status, 201);
        usuarioId = registro.json.data.id;

        const usuario = await iniciarSesion(email, password);
        const idInexistente = crypto.randomBytes(12).toString('hex');

        // 1. Comprobamos todas las operaciones administrativas
        for (const metodo of ['POST', 'PUT', 'PATCH', 'DELETE']) {
            const ruta = metodo === 'POST'
                ? '/api/items'
                : '/api/items/' + idInexistente;

            await prueba(`${metodo} sin sesión devuelve 401`, async () => {
                const r = await peticion(ruta, metodo, null);
                comprobarError(r, 401);
            });

            await prueba(`${metodo} como usuario normal devuelve 403`, async () => {
                const r = await peticion(ruta, metodo, usuario);
                comprobarError(r, 403);
            });
        }

        // 2. Item inexistente
        await prueba('Item inexistente devuelve 404', async () => {
            const r = await peticion(
                '/api/items/' + idInexistente,
                'GET', admin
            );
            comprobarError(r, 404);
        });

        // 3. Datos incorrectos
        await prueba('Duración negativa devuelve 400', async () => {
            const r = await crearItem(admin, formularioImagen(
                imagenPNG, 'image/png', 'portada.png', '-10'
            ));
            comprobarError(r, 400);
        });

        // 4. Tipo de imagen incorrecto
        await prueba('Archivo de texto devuelve 400', async () => {
            const r = await crearItem(admin, formularioImagen(
                'contenido de prueba', 'text/plain', 'archivo.txt'
            ));
            comprobarError(r, 400);
        });

        // 5. Imagen falsa con tipo MIME permitido
        await prueba('Imagen falsa devuelve 400', async () => {
            const r = await crearItem(admin, formularioImagen(
                'esto no es una imagen', 'image/png', 'falsa.png'
            ));
            comprobarError(r, 400);
        });

        // 6. Imagen superior a 5 MB
        await prueba('Imagen demasiado grande devuelve 400', async () => {
            const grande = Buffer.alloc(5 * 1024 * 1024 + 1);
            imagenPNG.copy(grande);

            const r = await crearItem(admin, formularioImagen(
                grande, 'image/png', 'grande.png'
            ));
            comprobarError(r, 400);
        });

        // 7. Nombre de archivo inseguro
        await prueba('Nombre inseguro devuelve 400', async () => {
            const r = await crearItem(admin, formularioImagen(
                imagenPNG, 'image/png', '../inseguro.png'
            ));
            comprobarError(r, 400);
        });

        // 8. Comprobamos una operación permitida al administrador
        await prueba('Administrador puede crear un item válido', async () => {
            const r = await crearItem(admin, formularioImagen(
                imagenPNG, 'image/png', 'portada.png'
            ));

            assert.equal(r.status, 201);

            // Solo se devuelve una ruta pública con un UUID
            assert.match(
                r.json.data.imagen,
                /^\/images\/[a-f0-9-]{36}\.png$/i
            );

            // La portada debe ser accesible sin iniciar sesión
            const imagen = await fetch(
                BASE_URL + r.json.data.imagen
            );

            assert.equal(imagen.status, 200);
            await imagen.arrayBuffer();
        });

    } finally {
        // Eliminamos únicamente los datos creados en las pruebas
        if (admin) {
            for (const id of itemsPrueba) {
                await prueba('Limpieza de item de prueba', async () => {
                    const r = await peticion(
                        '/api/items/' + id,
                        'DELETE', admin
                    );
                    assert.equal(r.status, 200);
                });
            }

            if (usuarioId) {
                await prueba('Limpieza de usuario de prueba', async () => {
                    const r = await peticion(
                        '/api/users/' + usuarioId,
                        'DELETE', admin
                    );
                    assert.equal(r.status, 200);
                });
            }
        }
    }

    console.log('\nRESUMEN DE PRUEBAS');
    console.log('Correctas: ' + correctos);
    console.log('Fallidas: ' + fallidos);

    process.exitCode = fallidos > 0 ? 1 : 0;
}

ejecutarPruebas().catch(error => {
    console.error('Error al ejecutar las pruebas:', error.message);
    process.exitCode = 1;
});