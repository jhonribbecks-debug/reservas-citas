function errorHandler(err, req, res, next) {
  console.error(err);

  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const message = err.message || 'Error interno del servidor';

  res.status(statusCode).json({
    ok: false,
    error: {
      code,
      message,
      ...(err.details ? { details: err.details } : {})
    }
  });
}

module.exports = { errorHandler };
