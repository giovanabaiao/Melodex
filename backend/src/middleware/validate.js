const { validationResult } = require('express-validator');

// Se coloca DESPUES de las reglas de express-validator --> revisa si alguna regla falló y, en ese caso, genera un error 400.
function validate(req, res, next) {
  const resultado = validationResult(req);

  // Si no hay errores-> la petición continúa normalmente
  if (resultado.isEmpty()) {
    return next();
  }

  // Erores ->construimos un error 400 con la lista de campos incorrectos
  const error = new Error('Los datos enviados no son válidos');
  error.status = 400;
  error.errors = resultado.array().map((e) => ({
    campo: e.path,
    mensaje: e.msg,
  }));

  // Lo recoge errorHandler y responde con el formato uniforme
  next(error);
}

module.exports = validate;