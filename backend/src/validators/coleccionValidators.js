const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');

const camposOrden = ['fechaGuardado', 'valoracion', 'title'];

const validateColeccionId = [
  param('id')
    .isMongoId()
    .withMessage('El ID proporcionado no es válido'),
  validate
];

const validateColeccionQuery = [
  query('q')
    .optional()
    .isString()
    .withMessage('q debe ser un texto')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('q debe tener entre 1 y 200 caracteres'),

  query('genre')
    .optional()
    .isString()
    .withMessage('genre debe ser un texto')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('genre debe tener entre 1 y 100 caracteres'),

  query('valoracionMin')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('valoracionMin debe ser un entero entre 1 y 5')
    .toInt(),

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

  validate
];

const validateGuardarItem = [
  body('item')
    .isMongoId()
    .withMessage('item debe ser un ID válido'),

  body('valoracion')
    .isInt({ min: 1, max: 5 })
    .withMessage('valoracion debe ser un entero entre 1 y 5')
    .toInt(),

  body('comentario')
    .optional()
    .isString()
    .withMessage('comentario debe ser un texto')
    .trim()
    .isLength({ max: 1000 })
    .withMessage('comentario no puede superar los 1000 caracteres'),

  validate
];

const validateEditarItem = [
  param('id')
    .isMongoId()
    .withMessage('El ID proporcionado no es válido'),

  body('valoracion')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('valoracion debe ser un entero entre 1 y 5')
    .toInt(),

  body('comentario')
    .optional()
    .isString()
    .withMessage('comentario debe ser un texto')
    .trim()
    .isLength({ max: 1000 })
    .withMessage('comentario no puede superar los 1000 caracteres'),

  body()
    .custom((datos = {}) =>
      datos.valoracion !== undefined || datos.comentario !== undefined
    )
    .withMessage('Debes enviar valoracion o comentario'),

  validate
];

module.exports = {
  validateColeccionId,
  validateColeccionQuery,
  validateGuardarItem,
  validateEditarItem
};
