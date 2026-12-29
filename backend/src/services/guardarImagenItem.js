const fs = require("fs").promises;
const path = require("path");
const crypto = require("crypto");

const directorioImagenes = path.join(
    __dirname, "..", "..", "public", "images"
);

async function guardarImagenItem(file) {

    const nombreArchivo = crypto.randomUUID() + "." + file.extension;

    const rutaArchivo = path.join(
        directorioImagenes,
        nombreArchivo
    );

    await fs.mkdir(directorioImagenes, { recursive: true });

    await fs.writeFile(rutaArchivo, file.buffer, {
        flag: "wx"
    });

    return "/images/" + nombreArchivo;
}

module.exports = guardarImagenItem;