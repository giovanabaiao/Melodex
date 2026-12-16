// Formato uniforme de respuestas correctas: { status: 'success', message, data }
function success(
  res,
  data = null,
  message = 'OK',
  statusCode = 200,
  meta = null
) {
  const respuesta = {
    status: 'success',
    message,
    data
  };

  if (meta !== null) {
    respuesta.meta = meta;
  }

  return res.status(statusCode).json(respuesta);
}

module.exports = { success };