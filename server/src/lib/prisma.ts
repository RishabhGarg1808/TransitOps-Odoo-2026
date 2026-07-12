import { PrismaClient } from '@prisma/client';

// NOTE: We are connecting to the remote Neon PostgreSQL database.
// Do not re-initialize or redirect to local database instances to prevent schema drift.
const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: ['query', 'info', 'warn', 'error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
