export function errorHandler(error, _request, response, _next) {
  const statusCode = error.code === 11000
    ? 409
    : error.name === 'ValidationError' || error.name === 'CastError'
      ? 400
      : error.statusCode || error.status || 500;

  if (statusCode >= 500) {
    console.error(error);
  }

  response.status(statusCode).json({
    success: false,
    message: statusCode >= 500
      ? 'Internal server error.'
      : error.code === 11000
        ? 'A record with that unique value already exists.'
        : error.message,
  });
}
