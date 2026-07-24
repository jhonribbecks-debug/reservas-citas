function sendResponse(res, { data, error, statusCode = 200 }) {
  if (error) {
    const status = error.statusCode || statusCode;
    return res.status(status).json({
      ok: false,
      error: {
        code: error.code || 'ERROR',
        message: error.message || 'Error interno del servidor',
        ...(error.details ? { details: error.details } : {})
      }
    });
  }
  return res.status(statusCode).json({
    ok: true,
    data
  });
}

module.exports = { sendResponse };
