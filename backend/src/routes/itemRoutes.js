const express = require('express');

const {
  obtenerItems,
  obtenerItemPorId
} = require('../controllers/itemController');

const {
  validateItemId,
  validateItemsQuery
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

module.exports = router;