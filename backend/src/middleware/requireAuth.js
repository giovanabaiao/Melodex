function requireAuth(req, res, next) {

    // Comprobamos si existe un usuario autenticado
    if (!req.session || !req.session.userId) {
        const error = new Error('Usuario no autenticado');
        error.status = 401;

        return next(error);
    }

    // El usuario tiene una sesión válida
    next();
}

module.exports = requireAuth;