const fs = require("fs").promises;
const path = require("path");
const Item = require("../models/Item");

const directorioImagenes = path.join(
    __dirname, "..", "..", "public", "images"
);

async function eliminarImagenSinReferencias(rutaImagen) {

    if (!rutaImagen || rutaImagen === "/images/sin-portada.svg") {
        return;
    }

    const coincidencia = /^\/images\/([a-zA-Z0-9][a-zA-Z0-9._-]*\.(jpg|jpeg|png|webp|gif|avif))$/i.exec(rutaImagen);

    if (!coincidencia) {
        return;
    }

    const imagenEnUso = await Item.exists({
        imagen: rutaImagen
    });

    if (imagenEnUso) {
        return;
    }

    const rutaArchivo = path.join(
        directorioImagenes,
        coincidencia[1]
    );

    try {
        await fs.unlink(rutaArchivo);
    } catch (error) {

        if (error.code !== "ENOENT") {
            throw error;
        }
    }
}

module.exports = eliminarImagenSinReferencias;