const express = require('express');
const requireAdmin = require('../middleware/requireAdmin');
const uploadItemImage = require('../middleware/uploadItemImage');

const {
  crearItem,
  obtenerItems,
  obtenerItemPorId,
  reemplazarItem,
  actualizarItem,
  eliminarItem
} = require('../controllers/itemController');

const {
  validateItemId,
  validateItemsQuery,
  validatePutItem,
  validatePatchItem,
  validatePostItem
} = require('../validators/itemValidators');

const router = express.Router();

router.get(
  '/',
  validateItemsQuery,
  obtenerItems
);

router.post(
  '/',
  requireAdmin,
  uploadItemImage,
  validatePostItem,
  crearItem
);

router.get(
  '/:id',
  validateItemId,
  obtenerItemPorId
);

router.put(
  '/:id',
  requireAdmin,
  validateItemId,
  uploadItemImage,
  validatePutItem,
  reemplazarItem
);

router.patch(
  '/:id',
  requireAdmin,
  validateItemId,
  validatePatchItem,
  actualizarItem
);

router.delete(
  '/:id',
  requireAdmin,
  validateItemId,
  eliminarItem
);


module.exports = router;
