const { param, query } = require('express-validator');
const validate = require('../middleware/validate');

const camposBusqueda = [
  'title',
  'nombreArtista',
  'genre',
  'mood',
  'description'
];

const camposOrden = [
  'apiId',
  'title',
  'nombreArtista',
  'genre',
  'mood',
  'duration',
  'releaseDate'
];

const validateItemId = [
  param('id')
    .isMongoId()
    .withMessage('El ID proporcionado no es válido'),
  validate
];

const validateItemsQuery = [
  query('q')
    .optional()
    .isString()
    .withMessage('q debe ser un texto')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('q debe tener entre 1 y 200 caracteres'),

  query('campo')
    .optional()
    .isIn(camposBusqueda)
    .withMessage(
      `campo debe ser uno de estos valores: ${camposBusqueda.join(', ')}`
    ),

  query('orden')
    .optional()
    .isIn(camposOrden)
    .withMessage(
      `orden debe ser uno de estos valores: ${camposOrden.join(', ')}`
    ),

  query('dir')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('dir debe ser asc o desc'),

  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page debe ser un entero mayor que 0')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit debe ser un entero entre 1 y 100')
    .toInt(),

  validate
];

module.exports = {
  validateItemId,
  validateItemsQuery
};