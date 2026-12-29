const Item = require('../models/Item');
const UserItem = require('../models/UserItem');
const { success } = require('../utils/response');

const camposItem = '-__v';

function escaparRegExp(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function crearError(mensaje, status) {
  const error = new Error(mensaje);
  error.status = status;
  return error;
}

async function obtenerColeccion(req, res, next) {
  try {
    const { q, genre, valoracionMin, orden, dir } = req.query;

    const filtro = { user: req.session.userId };

    if (valoracionMin) {
      filtro.valoracion = { $gte: valoracionMin };
    }

    if (q || genre) {
      const filtroItem = {};

      if (q) {
        const expresion = new RegExp(escaparRegExp(q), 'i');
        filtroItem.$or = [
          { title: expresion },
          { nombreArtista: expresion }
        ];
      }

      if (genre) {
        filtroItem.genre = genre;
      }

      const items = await Item.find(filtroItem).select('_id').lean();
      filtro.item = { $in: items.map((item) => item._id) };
    }

    const sentido = dir === 'asc' ? 1 : -1;
    const campoOrden = orden || 'fechaGuardado';

    let consulta = UserItem
      .find(filtro)
      .select('-__v -user')
      .populate('item', camposItem)
      .lean();

    if (campoOrden !== 'title') {
      consulta = consulta.sort({ [campoOrden]: sentido, _id: 1 });
    }

    let coleccion = await consulta;

    if (campoOrden === 'title') {
      coleccion = coleccion.sort((a, b) =>
        (a.item?.title ?? '').localeCompare(b.item?.title ?? '', 'es') * sentido
      );
    }

    return success(
      res,
      coleccion,
      'Colección obtenida correctamente'
    );
  } catch (error) {
    next(error);
  }
}

async function guardarItem(req, res, next) {
  try {
    const { item, valoracion, comentario } = req.body;

    const existe = await Item.exists({ _id: item });

    if (!existe) {
      throw crearError('Item no encontrado', 404);
    }

    const nuevo = await UserItem.create({
      user: req.session.userId,
      item,
      valoracion,
      comentario
    });

    const guardado = await UserItem
      .findById(nuevo._id)
      .select('-__v -user')
      .populate('item', camposItem)
      .lean();

    /* Evitamos conservar referencias a canciones eliminadas durante el guardado */
    if (!guardado?.item) {
      await UserItem.deleteOne({ _id: nuevo._id });
      throw crearError('Item no encontrado', 404);
    }

    return success(
      res,
      guardado,
      'Item guardado en la colección',
      201
    );
  } catch (error) {
    if (error.code === 11000) {
      return next(crearError('El item ya está en tu colección', 409));
    }

    next(error);
  }
}

async function editarItem(req, res, next) {
  try {
    const cambios = {};

    if (req.body.valoracion !== undefined) {
      cambios.valoracion = req.body.valoracion;
    }

    if (req.body.comentario !== undefined) {
      cambios.comentario = req.body.comentario;
    }

    const editado = await UserItem
      .findOneAndUpdate(
        { _id: req.params.id, user: req.session.userId },
        cambios,
        { returnDocument: 'after', runValidators: true }
      )
      .select('-__v -user')
      .populate('item', camposItem)
      .lean();

    if (!editado) {
      throw crearError('Item no encontrado en tu colección', 404);
    }

    return success(
      res,
      editado,
      'Item actualizado correctamente'
    );
  } catch (error) {
    next(error);
  }
}

async function eliminarItem(req, res, next) {
  try {
    const eliminado = await UserItem.findOneAndDelete({
      _id: req.params.id,
      user: req.session.userId
    });

    if (!eliminado) {
      throw crearError('Item no encontrado en tu colección', 404);
    }

    return success(
      res,
      null,
      'Item eliminado de la colección'
    );
  } catch (error) {
    next(error);
  }
}

async function vaciarColeccion(req, res, next) {
  try {
    const resultado = await UserItem.deleteMany({
      user: req.session.userId
    });

    return success(
      res,
      { eliminados: resultado.deletedCount },
      'Colección vaciada correctamente'
    );
  } catch (error) {
    next(error);
  }
}

module.exports = {
  obtenerColeccion,
  guardarItem,
  editarItem,
  eliminarItem,
  vaciarColeccion
};
