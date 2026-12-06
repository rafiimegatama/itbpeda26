"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { setSessionCookie, clearSessionCookie } from "@/lib/auth/session-cookie";

export async function loginAction(username: string, password: string): Promise<{ ok: boolean; error?: string }> {
  const u = (username ?? "").trim();
  const user = u ? await prisma.user.findUnique({ where: { username: u } }) : null;
  // Same generic message whether the user is unknown, inactive, or the password
  // is wrong — don't leak which usernames exist.
  if (!user || !user.isActive || !verifyPassword(password ?? "", user.passwordHash)) {
    return { ok: false, error: "Invalid username or password." };
  }
  await setSessionCookie(user.id);
  return { ok: true };
}

export async function logoutAction(): Promise<void> {
  clearSessionCookie();
  redirect("/login");
}
