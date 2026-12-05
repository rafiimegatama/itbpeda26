import { prisma } from "@/lib/db";

/**
 * Placeholder current-user resolver. Until authentication is implemented
 * (Phase 6), the app operates as a single seeded operator. This exists so the
 * audit trail always records a real actor. It is NOT a security boundary.
 */
export async function getCurrentUser() {
  const user = await prisma.user.findUnique({ where: { email: "operator@local" } });
  if (!user) {
    throw new Error("Operator user not seeded. Run `npm run db:seed`.");
  }
  return user;
}
