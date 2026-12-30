/** @jest-environment node */

const request = require('supertest');
const { obtenerApp } = require('./setup-api');

test('GET /api/coleccion devuelve 401 sin sesión', async () => {
    const respuesta = await request(obtenerApp())
        .get('/api/coleccion')
        .expect(401);

    expect(respuesta.body.status).toBe('error');
});