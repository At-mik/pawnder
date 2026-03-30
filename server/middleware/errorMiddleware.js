const notFoundHandler = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
};

const errorHandler = (error, req, res, next) => {
  const statusCode = error.statusCode || 500;
  const isProduction = process.env.NODE_ENV === 'production';
  const message =
    isProduction && statusCode >= 500
      ? 'Internal server error'
      : error.message || 'Internal server error';

  console.error(error);

  res.status(statusCode).json({
    message,
    ...(!isProduction && { stack: error.stack }),
  });
};

export { notFoundHandler, errorHandler };
