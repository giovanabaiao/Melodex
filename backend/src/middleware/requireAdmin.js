const User = require('../models/User');

// Comprobamos si el usuario tiene permisos de administrador
async function requireAdmin(req, res, next) {

    // Comprobamos si existe una sesión
    if (!req.session?.userId) {
        const error = new Error('Usuario no autenticado');
        error.status = 401;

        return next(error);
    }

    // Consultamos el rol actual del usuario en la base de datos
    const usuario = await User.findById(req.session.userId)
        .select('rol');

    if (!usuario) {
        const error = new Error('Usuario no autenticado');
        error.status = 401;

        return next(error);
    }

    // Denegamos el acceso a los usuarios normales
    if (usuario.rol !== 'admin') {
        const error = new Error('Acceso prohibido');
        error.status = 403;

        return next(error);
    }

    // Permitimos el acceso al administrador
    next();
}

module.exports = requireAdmin;