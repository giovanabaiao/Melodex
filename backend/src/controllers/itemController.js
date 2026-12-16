const Item = require('../models/Item');
const { success } = require('../utils/response');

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

module.exports = {
  obtenerItems,
  obtenerItemPorId
};