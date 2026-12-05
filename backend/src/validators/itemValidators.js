const { param } = require('express-validator');
const validate = require('../middleware/validate');

// Reglas para validar el id de la ruta
const validateItemId = [
  // El parámetro id debe ser un ObjectId válido de MongoDB
  param('id').isMongoId().withMessage('El ID proporcionado no es válido'),
  // Después de las reglas, validate decide si pasa o devuelve 400
  validate,
];

module.exports = { validateItemId };