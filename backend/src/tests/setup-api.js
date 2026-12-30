const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server-core');

const nombreBD = 'melodex_test';
let mongo;
let store;
let app;

beforeAll(async () => {
    mongo = await MongoMemoryServer.create({
        instance: { ip: '127.0.0.1' }
    });

    // Configuramos el entorno antes de cargar cualquier módulo de la aplicación.
    Object.assign(process.env, {
        NODE_ENV: 'test',
        PORT: '3000',
        MONGODB_URI: mongo.getUri(nombreBD),
        SESSION_SECRET: 'secreto-local-exclusivo-para-jest',
        ADMIN_EMAIL: 'admin-jest@example.com',
        ADMIN_PASSWORD: 'Administrador-Prueba-Jest'
    });

    await require('../config/database')();
    store = require('../config/session').store;

    // Esperamos a que el almacén de sesiones termine de inicializarse.
    await new Promise((resolve, reject) => {
        store.length((error) => {
            if (error) return reject(error);
            resolve();
        });
    });

    app = require('../app');
}, 120_000);

afterEach(async () => {
    const { db } = mongoose.connection;
    if (!db) return;

    if (!mongo || db.databaseName !== nombreBD ||
        mongoose.connection.port !== mongo.instanceInfo?.port) {
        throw new Error('Limpieza bloqueada: la conexión no es la de pruebas');
    }

    // Borramos documentos sin eliminar las colecciones ni sus índices.
    for (const { name } of await db.listCollections({ type: 'collection' }).toArray()) {
        await db.collection(name).deleteMany({});
    }
});

afterAll(async () => {
    try {
        await store?.close();
    } finally {
        try {
            await mongoose.disconnect();
        } finally {
            await mongo?.stop();
        }
    }
});

module.exports = { obtenerApp: () => app };