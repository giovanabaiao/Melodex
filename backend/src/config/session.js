const session = require('express-session');
const MongoStore = require('connect-mongo').default;
const config = require('./index');

const store = MongoStore.create({
    mongoUrl: config.mongodbUri,
    collectionName: 'sessions'
});

// Configuración de las sesiones almacenadas en MongoDB
module.exports = session({
    name: 'melodex.sid',
    secret: config.sessionSecret,
    store,

    resave: false,
    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        secure: 'auto',
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000
    }
});

module.exports.store = store;