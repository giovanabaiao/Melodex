const bcrypt = require('bcryptjs');
const User = require('../models/User');
const UserItem = require('../models/UserItem');
const { success } = require('../utils/response');

function escaparRegExp(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function crearError(mensaje, status) {
  const error = new Error(mensaje);
  error.status = status;
  return error;
}

// Impide eliminar o cambiar el rol del único administrador.
async function comprobarQueQuedaOtroAdmin(usuario) {
  if (usuario.rol !== 'admin') return;

  const otroAdmin = await User.exists({
    rol: 'admin',
    _id: { $ne: usuario._id }
  });

  if (!otroAdmin) {
    throw crearError('Debe quedar al menos un administrador', 409);
  }
}

function errorEmailDuplicado(error) {
  if (error.code === 11000) {
    return crearError('El correo electrónico ya está registrado', 409);
  }

  return error;
}

async function obtenerUsuarios(req, res, next) {
  try {
    const { q, rol } = req.query;
    const filtro = {};

    if (q) {
      const expresion = new RegExp(escaparRegExp(q), 'i');
      filtro.$or = [
        { nombre: expresion },
        { apellido: expresion },
        { email: expresion }
      ];
    }

    if (rol) {
      filtro.rol = rol;
    }

    const usuarios = await User
      .find(filtro)
      .select('-__v')
      .sort({ apellido: 1, nombre: 1, _id: 1 })
      .lean();

    return success(
      res,
      usuarios,
      'Usuarios obtenidos correctamente'
    );
  } catch (error) {
    next(error);
  }
}

async function obtenerUsuarioPorId(req, res, next) {
  try {
    const usuario = await User
      .findById(req.params.id)
      .select('-__v')
      .lean();

    if (!usuario) {
      throw crearError('Usuario no encontrado', 404);
    }

    const coleccion = await UserItem
      .find({ user: usuario._id })
      .select('-__v -user')
      .populate('item', '-__v')
      .sort({ fechaGuardado: -1, _id: 1 })
      .lean();

    return success(
      res,
      { ...usuario, coleccion },
      'Usuario obtenido correctamente'
    );
  } catch (error) {
    next(error);
  }
}

async function crearUsuario(req, res, next) {
  try {
    const { nombre, apellido, email, password, rol } = req.body;

    const passwordHash = await bcrypt.hash(password, 12);

    const usuario = await User.create({
      nombre,
      apellido,
      email,
      passwordHash,
      rol: rol || 'user'
    });

    const creado = await User
      .findById(usuario._id)
      .select('-__v')
      .lean();

    return success(
      res,
      creado,
      'Usuario creado correctamente',
      201
    );
  } catch (error) {
    next(errorEmailDuplicado(error));
  }
}

async function editarUsuario(req, res, next) {
  try {
    const { nombre, apellido, email, password, rol } = req.body;

    if (rol === 'user') {
      const usuario = await User.findById(req.params.id).select('rol');

      if (!usuario) {
        throw crearError('Usuario no encontrado', 404);
      }

      await comprobarQueQuedaOtroAdmin(usuario);
    }

    const cambios = { nombre, apellido, email, rol };

    if (password !== undefined) {
      cambios.passwordHash = await bcrypt.hash(password, 12);
    }

    const editado = await User
      .findByIdAndUpdate(
        req.params.id,
        cambios,
        { returnDocument: 'after', runValidators: true }
      )
      .select('-__v')
      .lean();

    if (!editado) {
      throw crearError('Usuario no encontrado', 404);
    }

    return success(
      res,
      editado,
      'Usuario actualizado correctamente'
    );
  } catch (error) {
    next(errorEmailDuplicado(error));
  }
}

async function eliminarUsuario(req, res, next) {
  try {
    const usuario = await User.findById(req.params.id).select('rol');

    if (!usuario) {
      throw crearError('Usuario no encontrado', 404);
    }

    await comprobarQueQuedaOtroAdmin(usuario);

    if (usuario._id.toString() === req.session.userId.toString()) {
      throw crearError('No puedes eliminar tu propia cuenta de administrador', 409);
    }

    await UserItem.deleteMany({ user: usuario._id });

    await User.deleteOne({ _id: usuario._id });

    return success(res, null, 'Usuario eliminado correctamente');

  } catch (error) {
    next(error);
  }
}

module.exports = {
  obtenerUsuarios,
  obtenerUsuarioPorId,
  crearUsuario,
  editarUsuario,
  eliminarUsuario
};
