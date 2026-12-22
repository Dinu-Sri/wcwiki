// Starts the standalone build the way the Docker image does, against the test database.
import { cpSync, rmSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

const database = process.env.E2E_DATABASE_URL;
if (!database) throw new Error('Set E2E_DATABASE_URL to an empty PostgreSQL database whose name ends in "_test".');

cpSync("public", ".next/standalone/public", { recursive: true });
cpSync("scripts", ".next/standalone/scripts", { recursive: true });
cpSync(".next/static", ".next/standalone/.next/static", { recursive: true });

const backups = join(tmpdir(), "wcwiki-e2e-backups");
rmSync(backups, { recursive: true, force: true });

Object.assign(process.env, {
  HOSTNAME: "localhost",
  DATABASE_URL: database,
  AUTH_URL: process.env.BASE_URL,
  NEXTAUTH_URL: process.env.BASE_URL,
  NEXT_PUBLIC_BASE_URL: process.env.BASE_URL, // otherwise links point at the live site
  AUTH_SECRET: "test-only-secret",
  NEXTAUTH_SECRET: "test-only-secret",
  BACKUP_DIR: backups,
  UPLOAD_DIR: join(tmpdir(), "wcwiki-e2e-uploads"),
});
await import("../../.next/standalone/server.js");
