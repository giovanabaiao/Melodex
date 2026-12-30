const request = require('supertest');
const bcrypt = require('bcryptjs');
const { obtenerApp } = require('./setup-api');

jest.setTimeout(30_000);

const password = 'Password-Coleccion-Prueba!';

let User;
let Item;
let UserItem;

let agente;
let usuario;
let otroUsuario;
let cancion;
let otraCancion;
let passwordHash;

beforeAll(async () => {
    User = require('../models/User');
    Item = require('../models/Item');
    UserItem = require('../models/UserItem');

    passwordHash = await bcrypt.hash(password, 4);
});

beforeEach(async () => {
    usuario = await User.create({
        nombre: 'Usuario',
        apellido: 'Coleccion',
        email: 'usuario-coleccion@example.com',
        passwordHash
    });

    otroUsuario = await User.create({
        nombre: 'Otro',
        apellido: 'Usuario',
        email: 'otro-coleccion@example.com',
        passwordHash
    });

    [cancion, otraCancion] = await Item.create([
        {
            apiId: 'coleccion-prueba-1',
            title: 'Canción uno',
            nombreArtista: 'Artista uno',
            imagen: '/images/sin-portada.svg',
            duration: 180
        },
        {
            apiId: 'coleccion-prueba-2',
            title: 'Canción dos',
            nombreArtista: 'Artista dos',
            imagen: '/images/sin-portada.svg',
            duration: 200
        }
    ]);

    agente = request.agent(obtenerApp());

    await agente.post('/api/auth/login')
        .send({ email: usuario.email, password })
        .expect(200);
});

describe('API de la colección', () => {

    test('POST guarda un item en la colección del usuario', async () => {
        const respuesta = await agente
            .post('/api/coleccion')
            .send({
                item: cancion._id.toString(),
                valoracion: 4,
                comentario: 'Me gusta'
            })
            .expect(201);

        expect(respuesta.body.status).toBe('success');
        expect(respuesta.body.data).toMatchObject({
            valoracion: 4,
            comentario: 'Me gusta',
            item: {
                _id: cancion._id.toString(),
                title: cancion.title
            }
        });

        const guardados = await UserItem.find({ user: usuario._id });

        expect(guardados).toHaveLength(1);
        expect(guardados[0].item.toString()).toBe(cancion._id.toString());
    });

    test('POST impide guardar un item duplicado con 409', async () => {
        const datos = {
            item: cancion._id.toString(),
            valoracion: 5
        };

        await agente.post('/api/coleccion').send(datos).expect(201);

        const respuesta = await agente
            .post('/api/coleccion')
            .send(datos)
            .expect(409);

        expect(respuesta.body.status).toBe('error');
        expect(await UserItem.countDocuments({ user: usuario._id })).toBe(1);
    });

    test('GET lista solo la colección del usuario de la sesión', async () => {
        await UserItem.create([
            { user: usuario._id, item: cancion._id, valoracion: 3 },
            { user: usuario._id, item: otraCancion._id, valoracion: 5 },
            { user: otroUsuario._id, item: cancion._id, valoracion: 1 }
        ]);

        const respuesta = await agente
            .get('/api/coleccion')
            .expect(200);

        expect(respuesta.body.data).toHaveLength(2);

        const titulos = respuesta.body.data.map((elemento) => elemento.item.title);

        expect(titulos).toEqual(
            expect.arrayContaining([cancion.title, otraCancion.title])
        );
        expect(respuesta.body.data.map((elemento) => elemento.valoracion))
            .not.toContain(1);
    });

    test('GET combina la búsqueda, el género y la valoración mínima', async () => {
        await Item.updateMany(
            { _id: { $in: [cancion._id, otraCancion._id] } },
            { $set: { genre: 'Pop' } }
        );

        await UserItem.create([
            { user: usuario._id, item: cancion._id, valoracion: 3 },
            { user: usuario._id, item: otraCancion._id, valoracion: 5 }
        ]);

        const filtros = { q: 'canción', genre: 'Pop', valoracionMin: 4 };

        const respuesta = await agente
            .get('/api/coleccion')
            .query(filtros)
            .expect(200);

        expect(respuesta.body.data.map((elemento) => elemento.item._id))
            .toEqual([otraCancion._id.toString()]);

        for (const cambios of [{ q: 'sin coincidencias' }, { genre: 'Jazz' }]) {
            const sinCoincidencias = await agente
                .get('/api/coleccion')
                .query({ ...filtros, ...cambios })
                .expect(200);

            expect(sinCoincidencias.body.data).toEqual([]);
        }
    });

    test('GET ordena la colección por valoración en ambos sentidos', async () => {
        await UserItem.create([
            { user: usuario._id, item: cancion._id, valoracion: 3 },
            { user: usuario._id, item: otraCancion._id, valoracion: 5 }
        ]);

        for (const [dir, esperado] of [['asc', [3, 5]], ['desc', [5, 3]]]) {
            const respuesta = await agente
                .get('/api/coleccion')
                .query({ orden: 'valoracion', dir })
                .expect(200);

            expect(respuesta.body.data.map((elemento) => elemento.valoracion))
                .toEqual(esperado);
        }
    });

    test('GET rechaza un campo de ordenación no permitido', async () => {
        const respuesta = await agente
            .get('/api/coleccion')
            .query({ orden: 'desconocido' })
            .expect(400);

        expect(respuesta.body.status).toBe('error');
    });

    test('PATCH edita la valoración y el comentario', async () => {
        const elemento = await UserItem.create({
            user: usuario._id,
            item: cancion._id,
            valoracion: 2,
            comentario: 'Original'
        });

        const respuesta = await agente
            .patch('/api/coleccion/' + elemento._id)
            .send({ valoracion: 5, comentario: 'Editado' })
            .expect(200);

        expect(respuesta.body.data).toMatchObject({
            valoracion: 5,
            comentario: 'Editado'
        });

        const guardado = await UserItem.findById(elemento._id);

        expect(guardado.valoracion).toBe(5);
        expect(guardado.comentario).toBe('Editado');
    });

    test('Impide editar o eliminar elementos de otro usuario', async () => {
        const ajeno = await UserItem.create({
            user: otroUsuario._id,
            item: cancion._id,
            valoracion: 3,
            comentario: 'Ajeno'
        });

        await agente
            .patch('/api/coleccion/' + ajeno._id)
            .send({ valoracion: 1 })
            .expect(404);

        await agente
            .delete('/api/coleccion/' + ajeno._id)
            .expect(404);

        const guardado = await UserItem.findById(ajeno._id);

        expect(guardado).not.toBeNull();
        expect(guardado.valoracion).toBe(3);
        expect(guardado.comentario).toBe('Ajeno');
    });

    test('DELETE elimina un item de la colección', async () => {
        const elemento = await UserItem.create({
            user: usuario._id,
            item: cancion._id,
            valoracion: 4
        });

        await agente
            .delete('/api/coleccion/' + elemento._id)
            .expect(200);

        expect(await UserItem.findById(elemento._id)).toBeNull();

        await agente
            .delete('/api/coleccion/' + elemento._id)
            .expect(404);
    });

    test('DELETE vacía solo la colección del usuario de la sesión', async () => {
        await UserItem.create([
            { user: usuario._id, item: cancion._id, valoracion: 3 },
            { user: usuario._id, item: otraCancion._id, valoracion: 5 },
            { user: otroUsuario._id, item: cancion._id, valoracion: 4 }
        ]);

        const respuesta = await agente
            .delete('/api/coleccion')
            .expect(200);

        expect(respuesta.body.data).toEqual({ eliminados: 2 });
        expect(await UserItem.countDocuments({ user: usuario._id })).toBe(0);
        expect(await UserItem.countDocuments({ user: otroUsuario._id })).toBe(1);
    });
});