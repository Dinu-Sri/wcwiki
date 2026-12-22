import { db } from "@/lib/db";

/**
 * Call after an identity provider has proved ownership of an email, before
 * linking it. If the local account was never verified, whoever created it may
 * not own the address, so its password, sessions and other logins are dropped.
 */
export async function secureVerifiedLink(input: {
  email: string;
  provider: string;
  providerAccountId: string;
}) {
  const { email, provider, providerAccountId } = input;
  const linked = await db.account.findUnique({
    where: { provider_providerAccountId: { provider, providerAccountId } },
    select: { userId: true },
  });
  if (linked) return;

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, emailVerified: true },
  });
  if (!user || user.emailVerified) return;

  const now = new Date();
  await db.$transaction([
    db.user.update({
      where: { id: user.id },
      data: { hashedPassword: null, emailVerified: now },
    }),
    db.account.deleteMany({ where: { userId: user.id } }),
    db.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: now },
    }),
  ]);
}

/** A website session that started before the email was verified is no longer trusted. */
export function isSessionStale(authAt: number, emailVerified: Date | null) {
  return emailVerified !== null && authAt < emailVerified.getTime();
}
