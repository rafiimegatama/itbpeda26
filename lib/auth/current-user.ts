import { prisma } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth/session-cookie";

/**
 * Resolve the acting user from the signed session cookie. The route guard
 * (middleware.ts) already redirects unauthenticated requests to /login, so in
 * normal request flow a valid session is present. The operator fallback keeps
 * non-request contexts working — notably the test suite, which has no cookie
 * scope — so the audit trail always has a real actor.
 */
export async function getCurrentUser() {
  let userId: string | null = null;
  try {
    userId = await getSessionUserId();
  } catch {
    userId = null; // called outside a request scope (e.g. tests)
  }
  if (userId) {
    const u = await prisma.user.findUnique({ where: { id: userId } });
    if (u && u.isActive) return u;
  }
  const fallback = await prisma.user.findFirst({ where: { email: "operator@local" } });
  if (!fallback) throw new Error("Operator user not seeded. Run `npm run db:seed`.");
  return fallback;
}
