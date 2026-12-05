// Formato uniforme de respuestas correctas: { status: 'success', message, data }
function success(res, data = null, message = 'OK', statusCode = 200) {
  return res.status(statusCode).json({
    status: 'success',
    message,
    data,
  });
}

module.exports = { success };