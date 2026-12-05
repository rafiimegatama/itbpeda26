import { PrismaClient } from "@prisma/client";

/**
 * Prisma client singleton — avoids exhausting DB connections during dev
 * hot-reload. Services (lib/services/*) import from here.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
