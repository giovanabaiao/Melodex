// Manejador centralizado de errores con los 4 parametros necesarios, para que Express sepa que es un manejador de errores
function errorHandler(err, req, res, next) {
  // Si la respuesta ya empezó a enviarse, delegamos el error a Express.
  if (res.headersSent) {
    return next(err);
  }

  // Caso especial--> el cliente envió un JSON mal formado
  if (err.type === 'entity.parse.failed') {
    err.status = 400;
    err.message = 'El JSON enviado no es válido';
  }

  // Si el error no trae código--> es un fallo interno: 500
  const statusCode = err.status || err.statusCode || 500;
  const esErrorInterno = statusCode >= 500;

  // Los fallos internos se muestran solo en la consola del servidor
  if (esErrorInterno) {
    console.error(err);
  }

  // Formato uniforme de error
  const respuesta = {
    status: 'error',
    // En errores 500 no revelamos el mensaje real
    message: esErrorInterno ? 'Error interno del servidor' : err.message,
  };

  // Si el error trae una lista de errores de validación, se incluye
  if (err.errors) {
    respuesta.errors = err.errors;
  }

  return res.status(statusCode).json(respuesta);
}

module.exports = errorHandler;
