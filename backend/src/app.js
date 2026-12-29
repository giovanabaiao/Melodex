const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const itemRoutes = require('./routes/itemRoutes');
const authRoutes = require('./routes/authRoutes');
const coleccionRoutes = require('./routes/coleccionRoutes');
const userRoutes = require('./routes/userRoutes');

const session = require('./config/session');
const requireAuth = require('./middleware/requireAuth');
const requireAdmin = require('./middleware/requireAdmin');

const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const { success } = require('./utils/response');
const authViewRoutes = require('./routes/authViewRoutes');
const app = express();

// Configuramos el motor de plantillas EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));

// Registramos todas las peticiones
app.use(requestLogger);

// Leemos el body
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Las imágenes siguen siendo públicas
app.use('/images', express.static(
    path.join(__dirname, '..', 'public', 'images')
));

// Comprobación interna para Docker, sin abrir la API al público.
app.get('/internal/health', async (req, res) => {
    const direccion = req.socket.remoteAddress;

    if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(direccion)) {
        return res.sendStatus(404);
    }

    if (mongoose.connection.readyState !== 1) {
        return res.sendStatus(503);
    }

    try {
        await mongoose.connection.db.command({ ping: 1 });
        return res.sendStatus(200);
    } catch {
        return res.sendStatus(503);
    }
});

// Hoja de estilos pública para las páginas de acceso
app.get('/auth.css', (req, res) => {
    res.sendFile(path.join(
        __dirname, '..', 'public', 'auth.css'
    ));
});

// Configuramos las sesiones
app.use(session);

// Rutas de autenticación con vistas EJS
app.use(authViewRoutes);

// Si el navegador pide la página sin sesión, lo enviamos al formulario.
app.get('/', (req, res, next) => {
    if (!req.session?.userId && req.accepts(['json', 'html']) === 'html') {
        return res.redirect('/login');
    }

    return next();
});

// Rutas necesarias para acceder a la aplicación
app.use('/api/auth', authRoutes);

// Protegemos las demás rutas de la API
app.use('/api', requireAuth);

// Protegemos las rutas administrativas
app.use('/admin', requireAdmin);

// Renderiza el panel; las operaciones se realizan mediante la API REST.
app.get('/admin', (req, res) => {
    res.render('admin');
});

// Renderiza el panel de gestión del catálogo.
app.get('/admin/catalogo', (req, res) => {
    res.render('adminCatalogo');
});

app.use('/api/admin', requireAdmin);

app.get('/api/health', (req, res) => {
    success(
        res,
        { uptime: process.uptime() },
        'El servidor funciona'
    );
});

app.use('/api/items', itemRoutes);
app.use('/api/coleccion', coleccionRoutes);
app.use('/api/users', requireAdmin, userRoutes);

// Comprobamos la sesión antes de servir el frontend
app.use(requireAuth, express.static(
    path.join(__dirname, '..', '..', 'frontend')
));

// Manejadores de errores
app.use(notFound);
app.use(errorHandler);

module.exports = app;
