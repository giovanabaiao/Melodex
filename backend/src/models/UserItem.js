const mongoose = require("mongoose");

/* Esquema que relaciona un usuario con las canciones de su colección */
const userItemSchema = new mongoose.Schema({

    /* Referencia al usuario propietario de la colección */
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    /* Referencia a la canción del catálogo */
    item: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Item",
        required: true
    },

    /* Valoración de la canción */
    valoracion: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
        validate: {
            validator: Number.isInteger,
            message: "La valoración debe ser un número entero"
        }
    },

    /* Comentario opcional del usuario sobre la canción */
    comentario: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: ""
    },

    /* Fecha en la que el usuario guarda la canción */
    fechaGuardado: {
        type: Date,
        required: true,
        default: Date.now
    }
});

/* Índice único compuesto para impedir que un usuario guarde dos veces la misma canción */
userItemSchema.index({ user: 1, item: 1 }, { unique: true });

/* Creamos el modelo UserItem a partir del esquema y lo exportamos */
const UserItem = mongoose.model("UserItem", userItemSchema);
module.exports = UserItem;