const User = require('../models/User');
const bcrypt = require('bcryptjs');

// Mostramos los datos del usuario autenticado
async function mostrarPerfil(req, res, next) {
    const usuario = await User.findById(req.session.userId);

    if (!usuario) {
        return req.session.destroy((error) => {
            if (error) return next(error);
            res.clearCookie('melodex.sid');
            return res.redirect('/login');
        });
    }

    res.render('perfil', {
        usuario,
        mensaje: req.query.actualizado === '1'
            ? 'Perfil actualizado correctamente'
            : '',
        error: ''
    });
}

// Actualizamos los datos personales del usuario
async function actualizarPerfil(req, res) {
    const {
        nombre, apellido, email,
        passwordActual, passwordNueva
    } = req.body ?? {};

    const usuario = await User.findById(
        req.session.userId
    ).select('+passwordHash');

    if (!usuario) {
        const error = new Error('Usuario no encontrado');
        error.status = 401;
        throw error;
    }

    // Validamos los datos personales
    if (
        typeof nombre !== 'string' || !nombre.trim() ||
        nombre.trim().length > 100 ||
        typeof apellido !== 'string' || !apellido.trim() ||
        apellido.trim().length > 100 ||
        typeof email !== 'string' ||
        email.trim().length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof passwordNueva !== 'string'
    ) {
        return res.status(400).render('perfil', {
            usuario,
            mensaje: '',
            error: 'Los datos introducidos no son válidos'
        });
    }

    const nuevoEmail = email.trim().toLowerCase();

    // Pedimos la contraseña actual para cambios sensibles
    if (passwordNueva || nuevoEmail !== usuario.email) {
        if (
            typeof passwordActual !== 'string' ||
            Buffer.byteLength(passwordActual, 'utf8') > 72 ||
            !(await bcrypt.compare(
                passwordActual, usuario.passwordHash
            ))
        ) {
            return res.status(400).render('perfil', {
                usuario,
                mensaje: '',
                error: 'La contraseña actual no es correcta'
            });
        }
    }

    // Solo modificamos la contraseña si se solicita
    if (passwordNueva) {
        if (
            passwordNueva.length < 12 ||
            Buffer.byteLength(passwordNueva, 'utf8') > 72
        ) {
            return res.status(400).render('perfil', {
                usuario,
                mensaje: '',
                error: 'La nueva contraseña debe tener al menos 12 caracteres y no superar los 72 bytes'
            });
        }

        usuario.passwordHash = await bcrypt.hash(
            passwordNueva, 12
        );
    }

    usuario.nombre = nombre.trim();
    usuario.apellido = apellido.trim();
    usuario.email = nuevoEmail;

    try {
        await usuario.save();
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).render('perfil', {
                usuario,
                mensaje: '',
                error: 'El correo electrónico ya está registrado'
            });
        }

        throw error;
    }

    return res.redirect('/perfil?actualizado=1');
}

module.exports = {
    mostrarPerfil,
    actualizarPerfil
};