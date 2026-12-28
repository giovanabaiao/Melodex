const express = require('express');
const path = require('path');
const itemRoutes = require('./routes/itemRoutes');
const authRoutes = require('./routes/authRoutes');

const session = require('./config/session');
const requireAuth = require('./middleware/requireAuth');

const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const { success } = require('./utils/response');

const app = express();

// Registramos todas las peticiones
app.use(requestLogger);

// Leemos el body
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Las imágenes siguen siendo públicas
app.use('/images', express.static(
    path.join(__dirname, '..', 'public', 'images')
));

// Configuramos las sesiones
app.use(session);

// Rutas necesarias para acceder a la aplicación
app.use('/api/auth', authRoutes);

// Protegemos las demás rutas de la API
app.use('/api', requireAuth);

app.get('/api/health', (req, res) => {
    success(
        res,
        { uptime: process.uptime() },
        'El servidor funciona'
    );
});

app.use('/api/items', itemRoutes);

// Comprobamos la sesión antes de servir el frontend
app.use(requireAuth, express.static(
    path.join(__dirname, '..', '..', 'frontend')
));

// Manejadores de errores
app.use(notFound);
app.use(errorHandler);

module.exports = app;