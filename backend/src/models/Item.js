const mongoose = require("mongoose");

/* Esquema que define la estructura y las restricciones de las canciones almacenadas en MongoDB */
const itemSchema = new mongoose.Schema({

    /* Identificador original de Audius. Es obligatorio y único para evitar canciones duplicadas */
    apiId: {
        type: String,
        required: true,
        unique: true,
        minlength: 1,
        maxlength: 100
    },

    /* Título de la canción */
    title: {
        type: String,
        required: true,
        minlength: 1,
        maxlength: 200
    },

    /* Nombre del artista de la canción */
    nombreArtista: {
        type: String,
        required: true,
        minlength: 1,
        maxlength: 200
    },

    /* Ruta de la imagen de la canción. Se guarda la ruta, no el archivo de imagen */
    imagen: {
        type: String,
        required: true,
        minlength: 1,
        maxlength: 500
    },

    /* Género de la canción */
    genre: {
        type: String,
        maxlength: 100,
        default: null
    },

    /* Estado de la canción */
    mood: {
        type: String,
        maxlength: 100,
        default: null
    },

    /* Duración de la canción en segundos. No puede tener un valor negativo */
    duration: {
        type: Number,
        required: true,
        min: 0
    },

    /* Fecha de lanzamiento de la canción */
    releaseDate: {
        type: Date,
        default: null
    },

    /* Descripción de la canción */
    description: {
        type: String,
        maxlength: 5000,
        default: null
    }
});


/* Creamos el modelo Item a partir del esquema y lo exportamos*/
const Item = mongoose.model("Item", itemSchema);
module.exports = Item;