const express = require('express');
const requireAuth = require('../middleware/requireAuth');

const {
    registrar,
    login,
    logout
} = require('../controllers/authController');

const router = express.Router();

// Rutas públicas necesarias para acceder
router.post('/register', registrar);
router.post('/login', login);

// Ruta protegida
router.post('/logout', requireAuth, logout);

module.exports = router;