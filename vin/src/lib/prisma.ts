import { PrismaClient } from "@prisma/client";

// Satu instance saja selama development (hot reload membuat modul dimuat ulang).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
