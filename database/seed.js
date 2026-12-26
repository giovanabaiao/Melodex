const fs = require("fs");
const path = require("path");

/* Rutas de los archivos JSON */
const rutaJson = path.join(__dirname, "data", "items.json");
const rutaUsuarios = path.join(__dirname, "data", "users.json");

/* Función que lee un archivo JSON y devuelve su contenido */
function leerJson(ruta) {
    const contenido = fs.readFileSync(ruta, "utf8");
    return JSON.parse(contenido);
}

/* Función principal que conecta con MongoDB y ejecuta el seed */
async function ejecutarSeed() {
    let conexion;

    try {
        const conectarMongoDB = require("../backend/src/config/database");
        const Item = require("../backend/src/models/Item");

        /* Comprobamos si también hay que cargar los usuarios */
        const cargarUsuarios = process.argv.includes("--users");
        let contrasena;

        if (cargarUsuarios) {
            contrasena = process.env.SEED_USER_PASSWORD;

            /* Validamos la contraseña de los usuarios de ejemplo */
            if (!contrasena || contrasena.trim() === "" ||
                contrasena.length < 12 ||
                Buffer.byteLength(contrasena, "utf8") > 72) {
                throw new Error("SEED_USER_PASSWORD debe tener al menos 12 caracteres y como máximo 72 bytes");
            }
        }

        conexion = await conectarMongoDB();

        await Item.init();

        const canciones = leerJson(rutaJson);
        console.log("Canciones leídas: " + canciones.length);

        await insertarCanciones(Item, canciones);

        /* Cargamos los usuarios y sus colecciones si se ha solicitado */
        if (cargarUsuarios) {
            const insertarUsuarios = require("../backend/src/services/seedUsers");
            const usuarios = leerJson(rutaUsuarios);

            console.log("Usuarios leídos: " + usuarios.length);

            await insertarUsuarios(usuarios, contrasena);
        }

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
            await Item.create(cancion);
            insertadas++;
        }
    }

    console.log("Canciones insertadas: " + insertadas);
    console.log("Canciones que ya existían: " + existentes);
}

ejecutarSeed();