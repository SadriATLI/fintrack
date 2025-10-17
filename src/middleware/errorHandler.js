const { AppError, ValidationError } = require('../errors');

function mapError(error) {
  if (error.name === 'ZodError') {
    return new ValidationError('Doğrulama hatası', error.errors);
  }

  if (error instanceof AppError) {
    return error;
  }

  return new AppError('Beklenmeyen bir hata oluştu');
}

function errorHandler(err, req, res, next) {
  const mapped = mapError(err);

  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.error(err);
  }

  const response = {
    message: mapped.message,
  };

  if (mapped.details) {
    response.details = mapped.details;
  }

  res.status(mapped.statusCode || 500).json(response);
}

module.exports = errorHandler;
