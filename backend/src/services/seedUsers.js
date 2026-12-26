const bcrypt = require("bcryptjs");
const User = require("../models/User");
const UserItem = require("../models/UserItem");
const Item = require("../models/Item");

/* Insertamos los usuarios de ejemplo y sus colecciones */
async function insertarUsuarios(usuarios, contrasena) {

    await User.init();
    await UserItem.init();

    let usuariosInsertados = 0;
    let usuariosExistentes = 0;
    let cancionesInsertadas = 0;
    let cancionesExistentes = 0;

    for (const datosUsuario of usuarios) {

        /* Comprobamos si el usuario ya existe */
        let usuario = await User.findOne({
            email: datosUsuario.email
        });

        if (usuario) {
            usuariosExistentes++;
        } else {

            /* Generamos el hash antes de guardar la contraseña */
            const passwordHash = await bcrypt.hash(contrasena, 12);

            usuario = await User.create({
                nombre: datosUsuario.nombre,
                apellido: datosUsuario.apellido,
                email: datosUsuario.email,
                passwordHash: passwordHash,
                rol: "user"
            });

            usuariosInsertados++;
        }

        /* Recorremos las canciones de la colección del usuario */
        for (const datosCancion of datosUsuario.coleccion) {

            /* Obtenemos la canción del catálogo mediante su apiId */
            const cancion = await Item.findOne({
                apiId: datosCancion.apiId
            });

            if (!cancion) {
                throw new Error("Canción no encontrada: " + datosCancion.apiId);
            }

            /* Comprobamos si el usuario ya tiene guardada la canción */
            const cancionGuardada = await UserItem.findOne({
                user: usuario._id,
                item: cancion._id
            });

            if (cancionGuardada) {
                cancionesExistentes++;
            } else {

                /* Guardamos la relación entre el usuario y la canción */
                await UserItem.create({
                    user: usuario._id,
                    item: cancion._id,
                    valoracion: datosCancion.valoracion,
                    comentario: datosCancion.comentario
                });

                cancionesInsertadas++;
            }
        }
    }

    console.log("Usuarios insertados: " + usuariosInsertados);
    console.log("Usuarios que ya existían: " + usuariosExistentes);
    console.log("Canciones guardadas en colecciones: " + cancionesInsertadas);
    console.log("Canciones que ya estaban guardadas: " + cancionesExistentes);
}

/* Exportamos la función para utilizarla desde el seed */
module.exports = insertarUsuarios;