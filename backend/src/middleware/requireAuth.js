const User = require('../models/User');

function errorNoAutenticado() {
    const error = new Error('Usuario no autenticado');
    error.status = 401;
    return error;
}

async function requireAuth(req, res, next) {
    const userId = req.session?.userId;

    if (!userId) {
        return next(errorNoAutenticado());
    }

    // Una sesión no es válida si la cuenta ya no existe.
    const usuario = await User.exists({ _id: userId });

    if (usuario) {
        return next();
    }

    req.session.destroy((error) => {
        if (error) return next(error);

        res.clearCookie('melodex.sid');
        return next(errorNoAutenticado());
    });
}

module.exports = requireAuth;