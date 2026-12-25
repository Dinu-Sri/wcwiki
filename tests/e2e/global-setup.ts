import { execSync } from "child_process";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { testDatabaseUrl } from "../db/test-database";
import { admin, approver, artist, editor, gallery, galleryPaintings, member, painting, password } from "./accounts";

export default async function globalSetup() {
  const url = testDatabaseUrl("E2E_DATABASE_URL");
  const env = { ...process.env, DATABASE_URL: url };
  execSync("npx prisma migrate reset --force --skip-seed --skip-generate", { env, stdio: "pipe" });

  const db = new PrismaClient({ datasourceUrl: url });
  const hashedPassword = await bcrypt.hash(password, 10);
  await db.user.create({ data: { ...editor, role: "EDITOR", hashedPassword } });
  await db.user.create({ data: { ...approver, role: "APPROVER", hashedPassword } });
  await db.user.create({ data: { ...admin, role: "SUPER_ADMIN", hashedPassword } });
  await db.user.create({ data: { ...member, hashedPassword } });
  await db.artist.create({ data: { ...artist, paintings: { create: painting } } });
  await db.artist.create({ data: { ...gallery, paintings: { create: galleryPaintings } } });
  await db.$disconnect();

  if (process.env.MEILISEARCH_HOST) execSync("node scripts/sync-meilisearch.js", { env, stdio: "inherit" });
}
