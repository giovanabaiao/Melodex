const fs = require("fs");

const rutaJson = "/seed-data/items.json";

/* Leemos las canciones del archivo JSON */
const contenido = fs.readFileSync(rutaJson, "utf8");
const canciones = JSON.parse(contenido);

print("Canciones leídas: " + canciones.length);

/* Seleccionamos la base de datos y la colección del catálogo */
const baseDatos = db.getSiblingDB("melodex");
const items = baseDatos.getCollection("items");

/* Creamos un índice único para evitar canciones duplicadas */
items.createIndex({ apiId: 1 }, { unique: true });


let insertadas = 0;
let existentes = 0;

/* Recorremos las canciones evitando insertar duplicados */
for (const cancion of canciones) {
    const cancionExistente = items.findOne({
        apiId: cancion.apiId
    });

    if (cancionExistente) {
        existentes++;
    } else {
        if (cancion.releaseDate !== null && cancion.releaseDate !== undefined) {
            cancion.releaseDate = new Date(cancion.releaseDate);
        }
        cancion.__v = 0;

        /* Insertamos la canción en MongoDB */
        items.insertOne(cancion);
        insertadas++;
    }
}
/* Mostramos el resultado de la carga del catálogo */
print("Canciones insertadas: " + insertadas);
print("Canciones que ya existían: " + existentes);