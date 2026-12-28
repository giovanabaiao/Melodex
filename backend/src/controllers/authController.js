const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { success } = require('../utils/response');

// Registra un nuevo usuario
async function registrar(req, res) {
    const { nombre, apellido, email, password } = req.body ?? {};

    if (
        typeof nombre !== 'string' || !nombre.trim() ||
        typeof apellido !== 'string' || !apellido.trim() ||
        typeof email !== 'string' ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof password !== 'string' ||
        password.length < 12 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        const error = new Error('Datos de registro no válidos');
        error.status = 400;
        throw error;
    }

    // Generamos el hash de la contraseña
    const passwordHash = await bcrypt.hash(password, 12);

    let usuario;

    try {
        usuario = await User.create({
            nombre,
            apellido,
            email: email.trim().toLowerCase(),
            passwordHash,
            rol: 'user'
        });
    } catch (error) {
        if (error.code === 11000) {
            error.status = 409;
            error.message = 'El correo electrónico ya está registrado';
        } else if (error.name === 'ValidationError') {
            error.status = 400;
            error.message = 'Datos de registro no válidos';
        }
        throw error;
    }
    if (res.locals.vistaAuth) {
    return res.redirect('/login?registrado=1');
    }
    return success(res, {
        id: usuario._id,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        email: usuario.email,
        rol: usuario.rol
    }, 'Usuario registrado correctamente', 201);
}

// Inicia la sesión de un usuario
async function login(req, res, next) {
    const { email, password } = req.body ?? {};

    if (
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        const error = new Error('Datos de acceso no válidos');
        error.status = 400;
        return next(error);
    }

    // Buscamos el usuario incluyendo el hash
    const usuario = await User.findOne({
        email: email.trim().toLowerCase()
    }).select('+passwordHash');

    // Comprobamos la contraseña
    if (!usuario || !(await bcrypt.compare(
        password, usuario.passwordHash
    ))) {
        const error = new Error('Credenciales incorrectas');
        error.status = 401;
        return next(error);
    }

    // Regeneramos la sesión después de iniciar sesión
    req.session.regenerate((error) => {
        if (error) return next(error);

        req.session.userId = usuario._id.toString();

        // Guardamos la sesión antes de responder
        req.session.save((error) => {
            if (error) return next(error);
            if (res.locals.vistaAuth) {
                return res.redirect('/');
            }
            return success(
                res, null,
                'Sesión iniciada correctamente'
            );
        });
    });
}

// Cierra la sesión del usuario
function logout(req, res, next) {
    req.session.destroy((error) => {
        if (error) return next(error);

        res.clearCookie('melodex.sid');
        
        if (res.locals.vistaAuth) {
            return res.redirect('/login');
        }

        return success(
            res, null,
            'Sesión cerrada correctamente'
        );
    });
}

module.exports = { registrar, login, logout };