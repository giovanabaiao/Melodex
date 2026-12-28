const express = require('express');
const crypto = require('node:crypto');

const {
    registrar,
    login,
    logout
} = require('../controllers/authController');

const {
    mostrarPerfil,
    actualizarPerfil
} = require('../controllers/perfilController');

const router = express.Router();

// Diferenciamos las páginas EJS de las respuestas JSON
function modoVista(req, res, next) {
    res.locals.vistaAuth = true;
    next();
}

// Comprobamos la sesión antes de acceder al perfil
function requireAuthVista(req, res, next) {
    if (!req.session?.userId) {
        return res.redirect('/login');
    }

    next();
}

// Generamos un token de protección para los formularios
function prepararFormulario(req, res, next) {
    if (!req.session.csrfToken) {
        req.session.csrfToken =
            crypto.randomBytes(32).toString('hex');
    }

    res.locals.csrfToken = req.session.csrfToken;
    res.set('Cache-Control', 'no-store');
    next();
}

// Comprobamos el token enviado por el formulario
function validarFormulario(req, res, next) {
    const token = req.body?._csrf;

    if (
        typeof token !== 'string' ||
        !req.session.csrfToken ||
        token !== req.session.csrfToken
    ) {
        return res.status(403).send(
            'Formulario no válido. Recarga la página.'
        );
    }

    next();
}

// Mostramos los errores de acceso en las plantillas
function errorVista(vista) {
    return (error, req, res, next) => {
        if (![400, 401, 409].includes(error.status)) {
            return next(error);
        }

        res.status(error.status).render(vista, {
            error: error.message,
            mensaje: ''
        });
    };
}

// Registro
router.get('/register', prepararFormulario, (req, res) => {
    res.render('register', {
        error: '',
        mensaje: ''
    });
});

router.post('/register',
    prepararFormulario,
    validarFormulario,
    modoVista,
    registrar,
    errorVista('register')
);

// Inicio de sesión
router.get('/login', prepararFormulario, (req, res) => {
    res.render('login', {
        error: '',
        mensaje: req.query.registrado === '1'
            ? 'Registro completado. Inicia sesión.'
            : ''
    });
});

router.post('/login',
    prepararFormulario,
    validarFormulario,
    modoVista,
    login,
    errorVista('login')
);

// Cierre de sesión
router.post('/logout',
    requireAuthVista,
    validarFormulario,
    modoVista,
    logout
);

// Perfil
router.get('/perfil',
    requireAuthVista,
    prepararFormulario,
    mostrarPerfil
);

router.post('/perfil',
    requireAuthVista,
    prepararFormulario,
    validarFormulario,
    actualizarPerfil
);

module.exports = router;