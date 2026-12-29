const express = require('express');
const requireAdmin = require('../middleware/requireAdmin');
const uploadItemImage = require('../middleware/uploadItemImage');

const {
  obtenerItems,
  obtenerItemPorId,
  reemplazarItem,
  actualizarItem
} = require('../controllers/itemController');

const {
  validateItemId,
  validateItemsQuery,
  validatePutItem,
  validatePatchItem
} = require('../validators/itemValidators');

const router = express.Router();

router.get(
  '/',
  validateItemsQuery,
  obtenerItems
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

module.exports = router;