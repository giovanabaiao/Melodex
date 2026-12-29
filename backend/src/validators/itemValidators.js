const { body, param, query } = require('express-validator');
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


/* Reglas de validación de los campos editables del catálogo */
function reglasActualizarItem(parcial) {

  /* En PATCH los campos obligatorios solo se validan si se envían */
  const campo = (nombre) => parcial
    ? body(nombre).optional()
    : body(nombre);

  return [
    campo('title')
      .isString()
      .withMessage('title debe ser un texto')
      .bail()
      .trim()
      .isLength({ min: 1, max: 200 })
      .withMessage('title debe tener entre 1 y 200 caracteres'),

    campo('nombreArtista')
      .isString()
      .withMessage('nombreArtista debe ser un texto')
      .bail()
      .trim()
      .isLength({ min: 1, max: 200 })
      .withMessage('nombreArtista debe tener entre 1 y 200 caracteres'),

    campo('duration')
      .custom((valor) => {
        return (
          typeof valor === 'number' ||
          (typeof valor === 'string' && valor.trim() !== '')
        ) && Number.isFinite(Number(valor)) && Number(valor) >= 0;
      })
      .withMessage('duration debe ser un número mayor o igual que 0')
      .bail()
      .customSanitizer(valor => Number(valor)),

    body('genre')
      .optional({ values: 'null' })
      .isString()
      .bail()
      .trim()
      .isLength({ max: 100 })
      .withMessage('genre no puede superar los 100 caracteres'),

    body('mood')
      .optional({ values: 'null' })
      .isString()
      .bail()
      .trim()
      .isLength({ max: 100 })
      .withMessage('mood no puede superar los 100 caracteres'),

    body('releaseDate')
      .optional({ values: 'null' })
      .isISO8601({ strict: true })
      .withMessage('releaseDate debe ser una fecha válida'),

    body('description')
      .optional({ values: 'null' })
      .isString()
      .bail()
      .trim()
      .isLength({ max: 5000 })
      .withMessage('description no puede superar los 5000 caracteres')
  ];
}

/* Campos que se pueden modificar desde el catálogo */
const camposEditables = [
  'title',
  'nombreArtista',
  'duration',
  'genre',
  'mood',
  'releaseDate',
  'description'
];


function validarCamposActualizacion(req, res, next) {
  const datos = req.body;

  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    const error = new Error('Los datos enviados no son válidos');
    error.status = 400;
    return next(error);
  }

  const campos = Object.keys(datos);

  if (campos.some(campo => !camposEditables.includes(campo))) {
    const error = new Error('Se han enviado campos no permitidos');
    error.status = 400;
    return next(error);
  }

  if (req.method === 'PATCH' && campos.length === 0) {
    const error = new Error('Debe enviarse al menos un campo para modificar');
    error.status = 400;
    return next(error);
  }

  next();
}


function validarImagenObligatoria(req, res, next) {
  if (!req.file) {
    const error = new Error('La imagen es obligatoria en PUT');
    error.status = 400;
    return next(error);
  }

  next();
}

const validatePutItem = [
  validarImagenObligatoria,
  validarCamposActualizacion,
  ...reglasActualizarItem(false),
  validate
];

function validarImagenCreacion(req, res, next) {
  if (!req.file) {
    const error = new Error('La imagen es obligatoria');
    error.status = 400;
    return next(error);
  }

  next();
}

const validatePostItem = [
  validarImagenCreacion,
  validarCamposActualizacion,
  ...reglasActualizarItem(false),
  validate
];

const validatePatchItem = [
  validarCamposActualizacion,
  ...reglasActualizarItem(true),
  validate
];


module.exports = {
  validateItemId,
  validateItemsQuery,
  validatePutItem,
  validatePatchItem,
  validatePostItem
};
