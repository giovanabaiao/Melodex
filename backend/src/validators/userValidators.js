const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');

const roles = ['user', 'admin'];

const reglaPassword = (campo) => campo
  .isString()
  .withMessage('password debe ser un texto')
  .isLength({ min: 12 })
  .withMessage('password debe tener al menos 12 caracteres')
  .custom((valor) => Buffer.byteLength(valor, 'utf8') <= 72)
  .withMessage('password no puede superar los 72 bytes');

const reglasDatos = [
  body('nombre')
    .isString()
    .withMessage('nombre debe ser un texto')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('nombre debe tener entre 1 y 100 caracteres'),

  body('apellido')
    .isString()
    .withMessage('apellido debe ser un texto')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('apellido debe tener entre 1 y 100 caracteres'),

  body('email')
    .isString()
    .withMessage('email debe ser un texto')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('email no es válido')
    .isLength({ max: 254 })
    .withMessage('email no puede superar los 254 caracteres')
];

const validateUserId = [
  param('id')
    .isMongoId()
    .withMessage('El ID proporcionado no es válido'),
  validate
];

const validateUsersQuery = [
  query('q')
    .optional()
    .isString()
    .withMessage('q debe ser un texto')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('q debe tener entre 1 y 200 caracteres'),

  query('rol')
    .optional()
    .isIn(roles)
    .withMessage(`rol debe ser uno de estos valores: ${roles.join(', ')}`),

  validate
];

const validateCrearUser = [
  ...reglasDatos,

  reglaPassword(body('password')),

  body('rol')
    .optional()
    .isIn(roles)
    .withMessage(`rol debe ser uno de estos valores: ${roles.join(', ')}`),

  validate
];

const validateEditarUser = [
  param('id')
    .isMongoId()
    .withMessage('El ID proporcionado no es válido'),

  ...reglasDatos,

  reglaPassword(body('password').optional()),

  body('rol')
    .isIn(roles)
    .withMessage(`rol debe ser uno de estos valores: ${roles.join(', ')}`),

  validate
];

module.exports = {
  validateUserId,
  validateUsersQuery,
  validateCrearUser,
  validateEditarUser
};
