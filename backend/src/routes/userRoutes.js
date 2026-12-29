const express = require('express');

const {
  obtenerUsuarios,
  obtenerUsuarioPorId,
  crearUsuario,
  editarUsuario,
  eliminarUsuario
} = require('../controllers/userController');

const {
  validateUserId,
  validateUsersQuery,
  validateCrearUser,
  validateEditarUser
} = require('../validators/userValidators');

const router = express.Router();

router.get(
  '/',
  validateUsersQuery,
  obtenerUsuarios
);

router.get(
  '/:id',
  validateUserId,
  obtenerUsuarioPorId
);

router.post(
  '/',
  validateCrearUser,
  crearUsuario
);

router.put(
  '/:id',
  validateEditarUser,
  editarUsuario
);

router.delete(
  '/:id',
  validateUserId,
  eliminarUsuario
);

module.exports = router;
