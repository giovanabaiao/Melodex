const fs = require("fs");
const path = require("path");


/* Ruta del archivo JSON que contiene las canciones */
const rutaJson = path.join(__dirname, "data", "items.json");

/* Función que lee el archivo JSON y devuelve las canciones */
function leerCanciones() {
    const contenido = fs.readFileSync(rutaJson, "utf8");
    const canciones = JSON.parse(contenido);

    return canciones;
}

/* Función principal que conecta con MongoDB y carga el catálogo */
async function ejecutarSeed() {
    let conexion;

    try {
        const conectarMongoDB = require("../backend/src/config/database");
        const Item = require("../backend/src/models/Item");

        conexion = await conectarMongoDB();

        await Item.init();
        const canciones = leerCanciones();
        console.log("Canciones leídas: " + canciones.length);

        await insertarCanciones(Item, canciones);

    } catch (error) {
        console.error("Error al ejecutar el seed: " + error.message);
        process.exitCode = 1;

    } finally {
        if (conexion) {
            await conexion.close();
        }
    }
}

/* Insertamos las canciones del JSON que todavía no existen en MongoDB */
async function insertarCanciones(Item, canciones) {
    let insertadas = 0;
    let existentes = 0;

    for (const cancion of canciones) {
        /* Buscamos si ya existe una canción con el mismo apiId */
        const cancionExistente = await Item.findOne({
            apiId: cancion.apiId
        });

        if (cancionExistente) {
            existentes++;
        } else {
            /* Insertamos la canción si todavía no existe */
            await Item.create(cancion);
            insertadas++;
        }
    }

    console.log("Canciones insertadas: " + insertadas);
    console.log("Canciones que ya existían: " + existentes);
}



ejecutarSeed();