const prisma = require('../prisma');
const { createTenantRepository } = require('../repositories/tenantRepository');
const { UnauthorizedError } = require('../errors');

function tenantContextMiddleware(req, res, next) {
  if (!req.auth || !req.auth.tenantId) {
    return next(new UnauthorizedError());
  }

  req.context = req.context || {};
  req.context.tenantId = req.auth.tenantId;
  req.context.kullaniciId = req.auth.userId;
  req.context.repositories = req.context.repositories || {};
  req.context.repositories.users = createTenantRepository(prisma, req.auth.tenantId);

  return next();
}

module.exports = tenantContextMiddleware;
