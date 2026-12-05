//Registra el metodo, ruta, codigo de estado y la duración de cada petición
function requestLogger(req, res, next) {
  //momento en el que llega la petición
  const inicio = Date.now();

  // 'finish' se dispara cuando la respuesta ya se ha enviado al cliente
  res.on('finish', () => {
    const duracion = Date.now() - inicio;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duracion}ms`);
  });

  // Pasa la petición al siguiente middleware
  next();
}

module.exports = requestLogger;