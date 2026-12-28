const express = require('express');

const {
  obtenerColeccion,
  guardarItem,
  editarItem,
  eliminarItem,
  vaciarColeccion
} = require('../controllers/coleccionController');

const {
  validateColeccionId,
  validateColeccionQuery,
  validateGuardarItem,
  validateEditarItem
} = require('../validators/coleccionValidators');

const router = express.Router();

router.get(
  '/',
  validateColeccionQuery,
  obtenerColeccion
);

router.post(
  '/',
  validateGuardarItem,
  guardarItem
);

router.patch(
  '/:id',
  validateEditarItem,
  editarItem
);

router.delete(
  '/:id',
  validateColeccionId,
  eliminarItem
);

router.delete(
  '/',
  vaciarColeccion
);

module.exports = router;
