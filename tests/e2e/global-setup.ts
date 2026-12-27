import { execSync } from "child_process";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { testDatabaseUrl } from "../db/test-database";
import { admin, approver, artist, editor, gallery, galleryPaintings, member, painting, password, photos } from "./accounts";

export default async function globalSetup() {
  const url = testDatabaseUrl("E2E_DATABASE_URL");
  const env = { ...process.env, DATABASE_URL: url };
  execSync("npx prisma migrate reset --force --skip-seed --skip-generate", { env, stdio: "pipe" });

  const db = new PrismaClient({ datasourceUrl: url });
  const hashedPassword = await bcrypt.hash(password, 10);
  await db.user.create({ data: { ...editor, role: "EDITOR", hashedPassword } });
  await db.user.create({ data: { ...approver, role: "APPROVER", hashedPassword } });
  await db.user.create({ data: { ...admin, role: "SUPER_ADMIN", hashedPassword } });
  const person = await db.user.create({ data: { ...member, hashedPassword } });
  await db.artist.create({ data: { ...artist, paintings: { create: painting } } });
  await db.artist.create({ data: { ...gallery, paintings: { create: galleryPaintings } } });
  for (const photo of photos) await db.paintingReference.create({ data: { ...photo, submittedById: person.id } });
  const first = await db.paintingReference.findUniqueOrThrow({ where: { slug: photos[0].slug } });
  await db.communityArtwork.create({
    data: { title: "My boats", slug: "my-boats", imageUrl: "/logo.webp", thumbnailUrl: "/logo.webp", authorId: person.id, referenceId: first.id },
  });
  await db.$disconnect();

  if (process.env.MEILISEARCH_HOST) execSync("node scripts/sync-meilisearch.js", { env, stdio: "inherit" });
}
