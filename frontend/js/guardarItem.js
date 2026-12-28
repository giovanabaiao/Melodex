import { solicitarColeccion } from "./api.js";

// Guarda una canción del catálogo en la colección del usuario.
export async function guardarItemSeleccionado(item, valoracion, comentario) {
    const nota = Number(valoracion);

    if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
        return "La valoración debe estar entre 1 y 5.";
    }

    if (!item?.mongoId) {
        return "No se pudo identificar la canción en el catálogo.";
    }

    try {
        await solicitarColeccion("", {
            method: "POST",
            datos: {
                item: item.mongoId,
                valoracion: nota,
                comentario
            }
        });

        return "Canción guardada correctamente.";
    } catch (error) {
        if (error.status === 409) {
            return "Esta canción ya está guardada en tu colección.";
        }

        return error.message || "No se pudo guardar la canción.";
    }
}

// Evita otro envío mientras se está guardando la canción.
export function inicializarGuardado(itemSeleccionado) {
    const boton = document.getElementById("btn-guardar");
    if (!boton) return;

    boton.addEventListener("click", async () => {
        const valoracion = document.getElementById("detalle-valoracion").value;
        const comentario = document.getElementById("detalle-comentario").value;

        boton.disabled = true;

        try {
            const mensaje = await guardarItemSeleccionado(
                itemSeleccionado, valoracion, comentario
            );
            alert(mensaje);
        } finally {
            boton.disabled = false;
        }
    });
}