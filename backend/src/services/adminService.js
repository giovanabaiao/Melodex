const bcrypt = require('bcryptjs');
const User = require('../models/User');
const config = require('../config');

// Creamos el administrador inicial si todavía no existe
async function crearAdminInicial() {

    await User.init();

    const administrador = await User.findOne({
        rol: 'admin'
    });

    // Si ya existe un administrador, no creamos otro
    if (administrador) {
        return;
    }

    const email = config.adminEmail.trim().toLowerCase();
    const password = config.adminPassword;

    // Validamos la contraseña igual que en el registro
    if (
        password.length < 12 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        throw new Error('ADMIN_PASSWORD no cumple los requisitos');
    }

    // Evitamos utilizar el correo de un usuario existente
    const usuarioExistente = await User.findOne({ email });

    if (usuarioExistente) {
        throw new Error('ADMIN_EMAIL ya pertenece a otro usuario');
    }

    // Generamos el hash de la contraseña
    const passwordHash = await bcrypt.hash(password, 12);

    // Guardamos el administrador en MongoDB
    await User.create({
        nombre: 'Administrador',
        apellido: 'Melodex',
        email,
        passwordHash,
        rol: 'admin'
    });

    console.log('Administrador inicial creado correctamente');
}

module.exports = crearAdminInicial;