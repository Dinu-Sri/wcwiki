import type { UserRole } from "@prisma/client";
import { NextRequest } from "next/server";
import { type Mock } from "vitest";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

const session = auth as unknown as Mock;

export const signOut = () => void session.mockReset().mockResolvedValue(null);

let count = 0;
export function createUser(role: UserRole = "USER") {
  count += 1;
  return db.user.create({
    data: { name: `Person ${count}`, email: `person${count}@example.org`, role, acceptedTermsAt: new Date() },
  });
}

export async function signInAs(role: UserRole = "USER") {
  const user = await createUser(role);
  session.mockResolvedValue({ user: { id: user.id, role } });
  return user;
}

export const switchTo = (user: { id: string; role: string }) =>
  void session.mockResolvedValue({ user: { id: user.id, role: user.role } });

export function request(method: string, body?: unknown, headers?: Record<string, string>) {
  return new NextRequest("http://test.local/", {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export const params = <T>(value: T) => ({ params: Promise.resolve(value) });

/** Empty every table. Much faster than TRUNCATE for a handful of rows. */
export async function resetDatabase() {
  const tables = await db.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  await db.$transaction([
    db.$executeRawUnsafe("SET LOCAL session_replication_role = replica"),
    ...tables.map((t) => db.$executeRawUnsafe(`DELETE FROM "${t.tablename}"`)),
  ]);
}
