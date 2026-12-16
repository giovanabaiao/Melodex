const express = require('express');
const path = require('path');
const itemRoutes = require('./routes/itemRoutes');

// Importamos los middlewares y la utilidad creados en los pasos anteriores
const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const { success } = require('./utils/response');

const app = express();

//El logger va PRIMERO --> para medir todas las peticiones
app.use(requestLogger);

//Leemos el body (JSON y formularios)
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

//Archivos estáticos (imágenes y frontend)
app.use('/images', express.static(path.join(__dirname, '..', 'public', 'images')));
app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));

//Rutas de la API
app.get('/api/health', (req, res) => {
  success(res, { uptime: process.uptime() }, 'El servidor funciona');
});

app.use('/api/items', itemRoutes);

// AL FINAL y en este orden: primero 404 y después el manejador de errores.
app.use(notFound);
app.use(errorHandler);

module.exports = app;