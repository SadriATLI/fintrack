const { UnauthorizedError } = require('../errors');

function assertTenant(tenantId) {
  if (!tenantId) {
    throw new UnauthorizedError('Tenant kimliği bulunamadı');
  }
}

function createTenantRepository(prisma, tenantId) {
  assertTenant(tenantId);

  return {
    tenantId,
    async getUserById(userId) {
      return prisma.kullanici.findFirst({
        where: {
          id: userId,
          tenantId,
        },
      });
    },
    async getUserByEmail(email) {
      return prisma.kullanici.findFirst({
        where: {
          email,
          tenantId,
        },
      });
    },
    async createUser(data) {
      return prisma.kullanici.create({
        data: {
          ...data,
          tenantId,
        },
      });
    },
    async incrementRefreshTokenVersion(userId) {
      const result = await prisma.kullanici.updateMany({
        where: {
          id: userId,
          tenantId,
        },
        data: {
          refreshTokenVersion: {
            increment: 1,
          },
        },
      });

      if (result.count !== 1) {
        throw new UnauthorizedError();
      }

      return prisma.kullanici.findFirst({
        where: {
          id: userId,
          tenantId,
        },
      });
    },
    async updatePassword(userId, sifreHash) {
      const result = await prisma.kullanici.updateMany({
        where: {
          id: userId,
          tenantId,
        },
        data: {
          sifreHash,
        },
      });

      if (result.count !== 1) {
        throw new UnauthorizedError();
      }
    },
    async deleteUser(userId) {
      const result = await prisma.kullanici.deleteMany({
        where: {
          id: userId,
          tenantId,
        },
      });

      if (result.count !== 1) {
        throw new UnauthorizedError();
      }
    },
  };
}

module.exports = {
  createTenantRepository,
};
