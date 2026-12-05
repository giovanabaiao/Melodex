// Si ninguna ruta anterior ha respondido, llegamos aqui
function notFound(req, res, next) {
  const error = new Error(`Ruta no encontrada: ${req.method} ${req.originalUrl}`);
  error.status = 404;   // marcamos el error como 404
  next(error);          // lo enviamos al manejador de errores
}

module.exports = notFound;