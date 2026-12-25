const mongoose = require("mongoose");

/* Esquema que define la estructura y las restricciones de los usuarios */
const userSchema = new mongoose.Schema({

    /* Nombre del usuario */
    nombre: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 100
    },

    /* Apellido del usuario */
    apellido: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 100
    },

    /* Correo electrónico único para evitar usuarios duplicados */
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
        maxlength: 254,
        match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },

    /* Hash de la contraseña del usuario */
    passwordHash: {
        type: String,
        required: true,
        select: false
    },

    /* Rol del usuario. Por defecto es un usuario normal */
    rol: {
        type: String,
        enum: ["user", "admin"],
        default: "user",
        required: true
    }
});

/* Creamos el modelo User a partir del esquema y lo exportamos */
const User = mongoose.model("User", userSchema);
module.exports = User;