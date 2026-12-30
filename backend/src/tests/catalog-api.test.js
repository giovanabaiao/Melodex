/** @jest-environment node */

const request = require('supertest');
const bcrypt = require('bcryptjs');
const fs = require('node:fs/promises');
const path = require('node:path');
const { obtenerApp } = require('./setup-api');

jest.setTimeout(30_000);

const mockImagenesPrueba = new Set();

jest.mock('../services/guardarImagenItem', () => {
    const guardarImagenReal = jest.requireActual(
        '../services/guardarImagenItem'
    );

    return async (file) => {
        const imagen = await guardarImagenReal(file);
        mockImagenesPrueba.add(imagen);
        return imagen;
    };
});

const directorioImagenes = path.resolve(
    __dirname, '..', '..', 'public', 'images'
);

const imagenPNG = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf2sAAAAASUVORK5CYII=',
    'base64'
);

const password = 'Password-Catalogo-Prueba!';

const datosCancion = {
    title: 'Canción de prueba',
    nombreArtista: 'Artista de prueba',
    duration: 180,
    genre: 'Pop',
    mood: 'Happy',
    description: 'Descripción original'
};

let User;
let Item;
let UserItem;

let admin;
let usuario;
let administrador;
let usuarioNormal;
let passwordHash;

/* Cargamos los modelos */
beforeAll(async () => {
    User = require('../models/User');
    Item = require('../models/Item');
    UserItem = require('../models/UserItem');

    passwordHash = await bcrypt.hash(password, 4);
});

/* Creamos usuarios independientes para cada prueba */
beforeEach(async () => {

    administrador = await User.create({
        nombre: 'Administrador',
        apellido: 'Prueba',
        email: 'admin-catalogo@example.com',
        passwordHash,
        rol: 'admin'
    });

    usuarioNormal = await User.create({
        nombre: 'Usuario',
        apellido: 'Prueba',
        email: 'usuario-catalogo@example.com',
        passwordHash,
        rol: 'user'
    });

    admin = request.agent(obtenerApp());
    usuario = request.agent(obtenerApp());

    await admin.post('/api/auth/login')
        .send({ email: administrador.email, password })
        .expect(200);

    await usuario.post('/api/auth/login')
        .send({ email: usuarioNormal.email, password })
        .expect(200);
});

/* Eliminamos únicamente las imágenes generadas por nuestras pruebas */
afterEach(async () => {
    for (const imagen of mockImagenesPrueba) {
        await fs.unlink(rutaImagen(imagen)).catch(error => {
            if (error.code !== 'ENOENT') {
                throw error;
            }
        });
    }

    mockImagenesPrueba.clear();
});

/* Obtenemos la ruta local de una imagen generada por el servidor */
function rutaImagen(imagen) {
    if (!/^\/images\/[a-f0-9-]{36}\.(jpg|png|webp)$/i.test(imagen)) {
        throw new Error('Ruta de imagen de prueba no válida');
    }

    return path.join(directorioImagenes, path.basename(imagen));
}

/* Preparamos una petición con los datos y la portada */
function formulario(peticion, datos, incluirImagen = true) {
    for (const [campo, valor] of Object.entries(datos)) {
        peticion.field(campo, String(valor));
    }

    if (incluirImagen) {
        peticion.attach('imagen', imagenPNG, {
            filename: 'portada.png',
            contentType: 'image/png'
        });
    }

    return peticion;
}

/* Creamos una canción mediante la API */
async function crearCancion(cambios = {}) {
    const respuesta = await formulario(
        admin.post('/api/items'),
        { ...datosCancion, ...cambios }
    ).expect(201);

    return respuesta.body.data;
}

describe('API administrativa del catálogo', () => {


    /* CREACIÓN */

    test('POST crea una canción con portada', async () => {
        const item = await crearCancion();

        expect(item).toMatchObject(datosCancion);
        expect(item.apiId).toBeTruthy();
        expect(item.imagen).toMatch(
            /^\/images\/[a-f0-9-]{36}\.png$/i
        );

        const guardado = await Item.findById(item._id);

        expect(guardado.title).toBe(datosCancion.title);

        expect(await fs.readFile(rutaImagen(item.imagen)))
            .toEqual(imagenPNG);

        /* La portada debe ser accesible públicamente */
        await request(obtenerApp())
            .get(item.imagen)
            .expect(200);
    });


    /* VALIDACIONES */

    test('POST rechaza una canción con duración negativa', async () => {
        const respuesta = await formulario(
            admin.post('/api/items'),
            { ...datosCancion, duration: -10 }
        ).expect(400);

        expect(respuesta.body.status).toBe('error');
        expect(await Item.countDocuments()).toBe(0);
    });

    test('POST rechaza una canción sin título', async () => {
        const respuesta = await formulario(
            admin.post('/api/items'),
            { ...datosCancion, title: '' }
        ).expect(400);

        expect(respuesta.body.status).toBe('error');
        expect(await Item.countDocuments()).toBe(0);
    });

    test('POST rechaza una canción sin portada', async () => {
        await formulario(
            admin.post('/api/items'),
            datosCancion,
            false
        ).expect(400);

        expect(await Item.countDocuments()).toBe(0);
    });


    /* MODIFICACIÓN COMPLETA */

    test('PUT reemplaza los datos y elimina la portada anterior', async () => {
        const original = await crearCancion();

        const respuesta = await formulario(
            admin.put('/api/items/' + original._id),
            {
                title: 'Título nuevo',
                nombreArtista: 'Artista nuevo',
                duration: 240
            }
        ).expect(200);

        const actualizado = respuesta.body.data;

        expect(actualizado).toMatchObject({
            title: 'Título nuevo',
            nombreArtista: 'Artista nuevo',
            duration: 240,
            genre: null,
            mood: null,
            description: null,
            releaseDate: null,
            apiId: original.apiId
        });

        expect(actualizado.imagen).not.toBe(original.imagen);

        await expect(fs.access(rutaImagen(original.imagen)))
            .rejects.toMatchObject({ code: 'ENOENT' });

        expect(await fs.readFile(rutaImagen(actualizado.imagen)))
            .toEqual(imagenPNG);

        const guardado = await Item.findById(original._id);

        expect(guardado.title).toBe('Título nuevo');
        expect(guardado.imagen).toBe(actualizado.imagen);
    });

    test('PUT rechaza una modificación sin portada', async () => {
        const original = await crearCancion();

        await formulario(
            admin.put('/api/items/' + original._id),
            datosCancion,
            false
        ).expect(400);

        const guardado = await Item.findById(original._id);

        expect(guardado.imagen).toBe(original.imagen);
    });


    /* MODIFICACIÓN PARCIAL */

    test('PATCH modifica solo los campos enviados y conserva la portada', async () => {
        const original = await crearCancion();

        const respuesta = await admin
            .patch('/api/items/' + original._id)
            .send({ title: 'Título modificado' })
            .expect(200);

        expect(respuesta.body.data).toMatchObject({
            ...datosCancion,
            title: 'Título modificado',
            imagen: original.imagen,
            apiId: original.apiId
        });

        const guardado = await Item.findById(original._id);

        expect(guardado.title).toBe('Título modificado');
        expect(guardado.genre).toBe(original.genre);
        expect(guardado.imagen).toBe(original.imagen);

        await expect(fs.access(rutaImagen(original.imagen)))
            .resolves.toBeUndefined();
    });

    test('PATCH rechaza la modificación de la portada', async () => {
        const original = await crearCancion();

        await admin.patch('/api/items/' + original._id)
            .send({ imagen: '/images/otra.png' })
            .expect(400);

        const guardado = await Item.findById(original._id);

        expect(guardado.imagen).toBe(original.imagen);
    });


    /* ELIMINACIÓN EN CASCADA */

    test('DELETE elimina la canción, sus referencias y su portada', async () => {
        const eliminar = await crearCancion();

        const conservar = await crearCancion({
            title: 'Canción que debe conservarse'
        });

        await UserItem.create([
            {
                user: administrador._id,
                item: eliminar._id,
                valoracion: 5
            },
            {
                user: usuarioNormal._id,
                item: eliminar._id,
                valoracion: 4
            },
            {
                user: usuarioNormal._id,
                item: conservar._id,
                valoracion: 3
            }
        ]);

        await admin.delete('/api/items/' + eliminar._id)
            .expect(200);

        expect(await Item.findById(eliminar._id)).toBeNull();

        expect(await UserItem.countDocuments({
            item: eliminar._id
        })).toBe(0);

        await expect(fs.access(rutaImagen(eliminar.imagen)))
            .rejects.toMatchObject({ code: 'ENOENT' });

        expect(await Item.findById(conservar._id)).not.toBeNull();

        expect(await UserItem.countDocuments({
            item: conservar._id
        })).toBe(1);

        /* La canción eliminada desaparece del buscador */
        const busqueda = await usuario.get('/api/items')
            .query({
                q: eliminar.title,
                campo: 'title'
            })
            .expect(200);

        expect(busqueda.body.data).toHaveLength(0);

        /* La colección conserva únicamente la otra canción */
        const coleccion = await usuario
            .get('/api/coleccion')
            .expect(200);

        expect(coleccion.body.data).toHaveLength(1);
        expect(coleccion.body.data[0].item._id).toBe(conservar._id);
    });

    /* PERMISOS */

    test.each(['post', 'put', 'patch', 'delete'])(
        '%s rechaza las operaciones sin sesión y de usuarios normales',
        async (metodo) => {

            const original = await crearCancion();

            const ruta = metodo === 'post'
                ? '/api/items'
                : '/api/items/' + original._id;

            function prepararPeticion(agente) {
                const peticion = agente[metodo](ruta);

                if (metodo === 'post' || metodo === 'put') {
                    return formulario(peticion, datosCancion);
                }

                if (metodo === 'patch') {
                    return peticion.send({ title: 'No autorizado' });
                }

                return peticion;
            }

            await prepararPeticion(request(obtenerApp()))
                .expect(401);

            await prepararPeticion(usuario)
                .expect(403);

            const guardado = await Item.findById(original._id);

            expect(guardado.title).toBe(original.title);
            expect(guardado.imagen).toBe(original.imagen);
            expect(await Item.countDocuments()).toBe(1);
        }
    );
});