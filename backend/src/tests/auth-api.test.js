/** @jest-environment node */

const request = require('supertest');
const bcrypt = require('bcryptjs');
const { obtenerApp } = require('./setup-api');

jest.setTimeout(30_000);

let User;

const datosUsuario = {
    nombre: 'Usuario',
    apellido: 'Prueba',
    email: 'usuario-auth@example.com',
    password: 'Password-Prueba-123!'
};

// Cargamos el modelo después de configurar la base de datos de pruebas
beforeAll(() => {
    User = require('../models/User');
});

// Registramos un usuario mediante la API
async function registrarUsuario() {
    return request(obtenerApp())
        .post('/api/auth/register')
        .send(datosUsuario)
        .expect(201);
}

describe('API de autenticación', () => {

    // 1. Registro correcto
    test('Permite registrar un usuario con datos válidos', async () => {
        const respuesta = await registrarUsuario();

        expect(respuesta.body.status).toBe('success');

        expect(respuesta.body.data).toMatchObject({
            nombre: datosUsuario.nombre,
            apellido: datosUsuario.apellido,
            email: datosUsuario.email,
            rol: 'user'
        });

        // La respuesta no debe mostrar la contraseña ni su hash
        expect(respuesta.body.data).not.toHaveProperty('password');
        expect(respuesta.body.data).not.toHaveProperty('passwordHash');

        // Comprobamos que el usuario existe en la base de datos
        const usuario = await User.findOne({
            email: datosUsuario.email
        }).select('+passwordHash');

        expect(usuario).not.toBeNull();

        // Verificamos que la contraseña está almacenada mediante hash
        expect(usuario.passwordHash).not.toBe(datosUsuario.password);

        expect(await bcrypt.compare(
            datosUsuario.password,
            usuario.passwordHash
        )).toBe(true);
    });

    // 2. Registro inválido
    test.each([
        { nombre: '' },
        { apellido: '' },
        { email: 'correo-invalido' },
        { password: '123' }
    ])('Rechaza un registro con datos inválidos: %j', async (cambios) => {
        const respuesta = await request(obtenerApp())
            .post('/api/auth/register')
            .send({
                ...datosUsuario,
                ...cambios
            })
            .expect(400);

        expect(respuesta.body.status).toBe('error');

        // No se debe crear ningún usuario
        expect(await User.countDocuments()).toBe(0);
    });

    // 3. Login correcto
    test('Permite iniciar sesión con credenciales correctas', async () => {
        await registrarUsuario();

        const agente = request.agent(obtenerApp());

        const respuesta = await agente
            .post('/api/auth/login')
            .send({
                email: datosUsuario.email,
                password: datosUsuario.password
            })
            .expect(200);

        expect(respuesta.body.status).toBe('success');

        // Comprobamos que se genera la cookie de sesión
        expect(respuesta.headers['set-cookie']).toEqual(
            expect.arrayContaining([
                expect.stringMatching(/^melodex\.sid=/)
            ])
        );

        // El usuario autenticado puede acceder a una ruta protegida
        await agente
            .get('/api/coleccion')
            .expect(200);
    });

    // 4. Login incorrecto
    test('Rechaza el inicio de sesión con contraseña incorrecta', async () => {
        await registrarUsuario();

        const agente = request.agent(obtenerApp());

        const respuesta = await agente
            .post('/api/auth/login')
            .send({
                email: datosUsuario.email,
                password: 'Password-Incorrecta-123!'
            })
            .expect(401);

        expect(respuesta.body.status).toBe('error');

        // El usuario sigue sin estar autenticado
        await agente
            .get('/api/coleccion')
            .expect(401);
    });

    // 5. Ruta protegida sin sesión
    test('Devuelve 401 al acceder a una ruta protegida sin sesión', async () => {
        const respuesta = await request(obtenerApp())
            .get('/api/coleccion')
            .expect(401);

        expect(respuesta.body.status).toBe('error');
    });

    // 6. Ruta administrativa con usuario normal
    test('Devuelve 403 cuando un usuario normal accede a administración', async () => {
        await registrarUsuario();

        const agente = request.agent(obtenerApp());

        await agente
            .post('/api/auth/login')
            .send({
                email: datosUsuario.email,
                password: datosUsuario.password
            })
            .expect(200);

        const respuesta = await agente
            .get('/api/users')
            .expect(403);

        expect(respuesta.body.status).toBe('error');
    });

    // Prueba adicional: cierre de sesión
    test('Cierra la sesión e impide acceder a rutas protegidas', async () => {
        await registrarUsuario();

        const agente = request.agent(obtenerApp());

        await agente
            .post('/api/auth/login')
            .send({
                email: datosUsuario.email,
                password: datosUsuario.password
            })
            .expect(200);

        await agente
            .post('/api/auth/logout')
            .expect(200);

        await agente
            .get('/api/coleccion')
            .expect(401);
    });
});