const Item = require('../models/Item');
const { success } = require('../utils/response');
const guardarImagenItem = require('../services/guardarImagenItem');
const eliminarImagenSinReferencias = require('../services/itemImageCleanup');
const UserItem = require('../models/UserItem');
const crypto = require('crypto');

const camposTexto = [
  'title',
  'nombreArtista',
  'genre',
  'mood',
  'description'
];

// Evita que caracteres especiales alteren la expresión regular.
function escaparRegExp(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function construirFiltro(q, campo) {
  if (!q) {
    return {};
  }

  const expresion = new RegExp(escaparRegExp(q), 'i');

  if (campo) {
    return {
      [campo]: expresion
    };
  }

  return {
    $or: camposTexto.map((nombreCampo) => ({
      [nombreCampo]: expresion
    }))
  };
}

async function obtenerItems(req, res, next) {
  try {
    const {
      q,
      campo,
      orden,
      dir,
      page,
      limit
    } = req.query;

    const filtro = construirFiltro(q, campo);

    const usaPaginacion =
      page !== undefined || limit !== undefined;

    const paginaActual = Number(page) || 1;
    const limiteActual = Number(limit) || 20;

    let consulta = Item
        .find(filtro)
        .select('-__v')
        .lean();

    if (orden) {
      consulta = consulta.sort({
        [orden]: dir === 'desc' ? -1 : 1,
        _id: 1
      });
    } else if (usaPaginacion) {
      // Mantiene un orden estable entre páginas.
      consulta = consulta.sort({ _id: 1 });
    }

    if (!usaPaginacion) {
      const items = await consulta;

      return success(
        res,
        items,
        'Items obtenidos correctamente'
      );
    }

    const salto = (paginaActual - 1) * limiteActual;

    consulta = consulta
      .skip(salto)
      .limit(limiteActual);

    const [items, total] = await Promise.all([
      consulta,
      Item.countDocuments(filtro)
    ]);

    return success(
      res,
      items,
      'Items obtenidos correctamente',
      200,
      {
        page: paginaActual,
        limit: limiteActual,
        total,
        totalPages: Math.ceil(total / limiteActual)
      }
    );
  } catch (error) {
    next(error);
  }
}

async function obtenerItemPorId(req, res, next) {
  try {
    const item = await Item
      .findById(req.params.id)
      .select('-__v')
      .lean();

    if (!item) {
      const error = new Error('Item no encontrado');
      error.status = 404;
      throw error;
    }

    return success(
      res,
      item,
      'Item obtenido correctamente'
    );
  } catch (error) {
    next(error);
  }
}

/* Reemplazamos los datos editables y la imagen de una canción */
async function reemplazarItem(req, res, next) {

  let imagenNueva;
  let actualizacionGuardada = false;

  try {

    /* Comprobamos que la canción existe antes de guardar una imagen */
    const itemAnterior = await Item.findById(req.params.id)
      .select('imagen')
      .lean();

    if (!itemAnterior) {
      const error = new Error('Item no encontrado');
      error.status = 404;
      throw error;
    }

    const datos = {
      title: req.body.title,
      nombreArtista: req.body.nombreArtista,
      duration: req.body.duration,
      genre: req.body.genre ?? null,
      mood: req.body.mood ?? null,
      releaseDate: req.body.releaseDate ?? null,
      description: req.body.description ?? null
    };

    /* Guardamos la nueva imagen obligatoria */
    imagenNueva = await guardarImagenItem(req.file);
    datos.imagen = imagenNueva;

    /* Evitamos sustituir una imagen modificada por otra petición */
    const filtro = {
      _id: req.params.id,
      imagen: itemAnterior.imagen
    };

    /* Actualizamos el documento en MongoDB */
    const item = await Item.findOneAndUpdate(
      filtro,
      { $set: datos },
      {
        returnDocument: 'after',
        runValidators: true
      }
    ).select('-__v').lean();

    if (!item) {
      const existe = await Item.exists({ _id: req.params.id });

      const error = new Error(existe
        ? 'El item ha sido modificado por otra petición'
        : 'Item no encontrado');

      error.status = existe ? 409 : 404;
      throw error;
    }

    actualizacionGuardada = true;

    /* Eliminamos la imagen anterior después de actualizar MongoDB */
    let mensaje = 'Item reemplazado correctamente';

    if (imagenNueva) {
      try {
        await eliminarImagenSinReferencias(itemAnterior.imagen);
      } catch (error) {
        console.error('Error al eliminar la imagen anterior:', error);
        mensaje += ', pero no se pudo eliminar la imagen anterior';
      }
    }

    return success(res, item, mensaje);

  } catch (error) {

    /* Si falla la actualización, eliminamos la imagen nueva si no se usa */
    if (imagenNueva && !actualizacionGuardada) {
      try {
        await eliminarImagenSinReferencias(imagenNueva);
      } catch (errorImagen) {
        console.error('Error al limpiar la imagen nueva:', errorImagen);
      }
    }

    next(error);
  }
}


async function actualizarItem(req, res, next) {
  try {
    const item = await Item.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      {
        returnDocument: 'after',
        runValidators: true
      }
    ).select('-__v').lean();

    if (!item) {
      const error = new Error('Item no encontrado');
      error.status = 404;
      throw error;
    }

    return success(
      res,
      item,
      'Item actualizado correctamente'
    );

  } catch (error) {
    next(error);
  }
}


/* Eliminamos una canción, sus referencias y su imagen */
async function eliminarItem(req, res, next) {
  try {

    /* Eliminamos primero la canción del catálogo */
    const eliminado = await Item.findByIdAndDelete(req.params.id);

    if (!eliminado) {

      /* Limpiamos posibles referencias pendientes de una eliminación anterior */
      await UserItem.deleteMany({
        item: req.params.id
      });

      const error = new Error('Item no encontrado');
      error.status = 404;
      throw error;
    }

    /* Eliminamos las referencias tras confirmar el borrado de la canción */
    await UserItem.deleteMany({
      item: eliminado._id
    });

    /* Eliminamos la imagen si ninguna otra canción la utiliza */
    let mensaje = 'Item eliminado correctamente';

    try {
      await eliminarImagenSinReferencias(eliminado.imagen);
    } catch (error) {
      console.error('Error al eliminar la imagen:', error);
      mensaje += ', pero no se pudo eliminar la imagen';
    }

    return success(res, null, mensaje);

  } catch (error) {
    next(error);
  }
}

async function crearItem(req, res, next) {

  let imagenNueva;

  try {
    imagenNueva = await guardarImagenItem(req.file);

    const item = await Item.create({
      apiId: crypto.randomUUID(),
      title: req.body.title,
      nombreArtista: req.body.nombreArtista,
      imagen: imagenNueva,
      duration: req.body.duration,
      genre: req.body.genre ?? null,
      mood: req.body.mood ?? null,
      releaseDate: req.body.releaseDate ?? null,
      description: req.body.description ?? null
    });

    const creado = await Item
      .findById(item._id)
      .select('-__v')
      .lean();

    return success(
      res,
      creado,
      'Item creado correctamente',
      201
    );
  } catch (error) {
    if (imagenNueva) {
      try {
        await eliminarImagenSinReferencias(imagenNueva);
      } catch (errorImagen) {
        console.error('Error al limpiar la imagen nueva:', errorImagen);
      }
    }

    next(error);
  }
}

module.exports = {
  crearItem,
  obtenerItems,
  obtenerItemPorId,
  reemplazarItem,
  actualizarItem,
  eliminarItem
};
