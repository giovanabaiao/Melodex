import { adaptarItem, solicitarColeccion } from "./api.js";
import { Item } from "./item.js";

// Consulta y modifica la colección del usuario mediante la API.
export class ColeccionStorage {
    static async obtenerComoItems() {
        const entradas = await solicitarColeccion();

        return entradas
            .filter(entrada => entrada.item)
            .map(entrada => {
                const item = new Item(adaptarItem(entrada.item));

                // Identificador de la entrada, distinto del ID de la canción.
                item.coleccionId = entrada._id;
                item.valoracion = entrada.valoracion;
                item.comentario = entrada.comentario ?? "";
                item.fechaGuardado = entrada.fechaGuardado ?? null;

                return item;
            });
    }

    static actualizar(coleccionId, cambios) {
        return solicitarColeccion(`/${encodeURIComponent(coleccionId)}`, {
            method: "PATCH",
            datos: cambios
        });
    }

    static eliminar(coleccionId) {
        return solicitarColeccion(`/${encodeURIComponent(coleccionId)}`, {
            method: "DELETE"
        });
    }

    static vaciar() {
        return solicitarColeccion("", { method: "DELETE" });
    }
}