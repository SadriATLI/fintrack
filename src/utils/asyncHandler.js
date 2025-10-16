function asyncHandler(handler) {
  return function handlerWrapper(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
