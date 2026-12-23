import fs from "fs";
import http from "http";
import type { AddressInfo } from "net";
import os from "os";
import path from "path";
import zlib from "zlib";
import { PrismaClient } from "@prisma/client";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as health } from "@/app/api/health/route";
import { readStatus, restoreDrill, runBackup, verifyBackup } from "../../scripts/backup";
import { createUser } from "./helpers";

// Needs pg_dump and psql (PostgreSQL 16) on the PATH.
let dir: string;
let uploads: string;
const backups = () => fs.readdirSync(dir).filter((f) => f.endsWith(".sql.gz"));
const addOld = (name: string, daysAgo: number) => {
  fs.writeFileSync(path.join(dir, name), "x");
  const time = Date.now() / 1000 - daysAgo * 86400;
  fs.utimesSync(path.join(dir, name), time, time);
};

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "wcwiki-backup-"));
  uploads = path.join(dir, "uploads");
  vi.stubEnv("BACKUP_DIR", dir);
  vi.stubEnv("UPLOAD_DIR", uploads);
  vi.stubEnv("BACKUP_S3_ENDPOINT", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("database backups", () => {
  it("creates a backup that can be restored", async () => {
    await createUser();
    const result = await runBackup();
    expect(result).toMatchObject({ success: true, offsite: { configured: false } });
    expect(backups()).toEqual([result.file]);
    const drill = await restoreDrill();
    expect(drill, JSON.stringify(drill)).toMatchObject({ success: true, file: result.file, users: 1 });
    expect(readStatus()).toMatchObject({ success: true, restoreTest: { success: true } });
  });

  it("accepts a password with a percent sign that is not encoded, as Prisma does", async () => {
    const db = new PrismaClient();
    const url = new URL(process.env.DATABASE_URL!);
    const raw = `postgresql://wcwiki_percent:a%b^c%21@${url.host}${url.pathname}`;
    await db.$executeRawUnsafe("DROP ROLE IF EXISTS wcwiki_percent");
    await db.$executeRawUnsafe("CREATE ROLE wcwiki_percent LOGIN SUPERUSER PASSWORD 'a%b^c!'");
    const prisma = new PrismaClient({ datasourceUrl: raw });
    try {
      await prisma.$queryRaw`SELECT 1`;
      vi.stubEnv("DATABASE_URL", raw);
      const result = await runBackup();
      expect(result, JSON.stringify(result)).toMatchObject({ success: true });
      const drill = await restoreDrill();
      expect(drill, JSON.stringify(drill)).toMatchObject({ success: true });
    } finally {
      await prisma.$disconnect();
      await db.$executeRawUnsafe("DROP ROLE wcwiki_percent");
      await db.$disconnect();
    }
  });

  it("reports a failed dump, keeps every good copy, and never reveals the password", async () => {
    await runBackup();
    const good = readStatus().lastSuccess;
    addOld("wcwiki-old.sql.gz", 90);
    const before = backups();
    const url = new URL(process.env.DATABASE_URL!);
    url.password = "wrong-secret-value";
    url.pathname = "/missing_database";
    vi.stubEnv("DATABASE_URL", url.toString());

    const result = await runBackup();
    expect(result.success).toBe(false);
    expect(backups()).toEqual(before);
    expect(fs.readdirSync(dir).filter((f) => f.endsWith(".partial"))).toEqual([]);
    expect(readStatus()).toMatchObject({ success: false, lastSuccess: good });
    expect(JSON.stringify([result, readStatus()])).not.toContain("wrong-secret-value");
  });

  it("rejects incomplete and damaged files", async () => {
    const { file } = await runBackup();
    const whole = fs.readFileSync(path.join(dir, file!));
    const bad = path.join(dir, "bad.gz");
    fs.writeFileSync(bad, whole.subarray(0, whole.length / 2));
    await expect(verifyBackup(bad)).rejects.toThrow();
    const text = zlib.gunzipSync(whole);
    fs.writeFileSync(bad, zlib.gzipSync(text.subarray(0, text.length / 2)));
    await expect(verifyBackup(bad)).rejects.toThrow("incomplete");
    fs.writeFileSync(bad, zlib.gzipSync(""));
    await expect(verifyBackup(bad)).rejects.toThrow("incomplete");
  });

  it("fails the restore test when the backup is damaged", async () => {
    addOld("wcwiki-broken.sql.gz", 0);
    expect(await restoreDrill()).toMatchObject({ success: false });
  });

  it("deletes expired backups but always keeps the newest three", async () => {
    for (const age of [20, 30, 40, 50]) addOld(`wcwiki-${age}.sql.gz`, age);
    expect(await runBackup()).toMatchObject({ deletedOld: 2, totalBackups: 3 });
    expect(backups()).toEqual(expect.arrayContaining(["wcwiki-20.sql.gz", "wcwiki-30.sql.gz"]));
  });
});

describe("off-site copy", () => {
  const stored = new Map<string, { body: Buffer; time: string }>();
  let refuse = false;
  let puts: string[] = [];
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url!, "http://s3.local");
    const key = decodeURIComponent(url.pathname.replace(/^\/private\/?/, ""));
    if (refuse || !req.headers.authorization?.startsWith("AWS4-HMAC-SHA256 ")) return res.writeHead(403).end();
    if (req.method === "PUT") {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(chunk);
      stored.set(key, { body: Buffer.concat(chunks), time: new Date().toISOString() });
      puts.push(key);
      return res.end();
    }
    if (req.method === "HEAD") return res.writeHead(200, { "Content-Length": stored.get(key)!.body.length }).end();
    // One object per page, to exercise paging.
    const keys = [...stored.keys()].filter((k) => k.startsWith(url.searchParams.get("prefix")!)).sort();
    const page = Number(url.searchParams.get("continuation-token") || 0);
    const item = keys[page];
    res.end(
      "<ListBucketResult>" +
        (item ? `<Contents><Key>${encodeURIComponent(item)}</Key><LastModified>${stored.get(item)!.time}</LastModified><Size>${stored.get(item)!.body.length}</Size></Contents>` : "") +
        (page + 1 < keys.length ? `<NextContinuationToken>${page + 1}</NextContinuationToken>` : "") +
        "</ListBucketResult>"
    );
  });
  beforeAll(() => new Promise<void>((resolve) => void server.listen(0, "127.0.0.1", resolve)));
  afterAll(() => void server.close());
  beforeEach(() => {
    stored.clear();
    puts = [];
    refuse = false;
    vi.stubEnv("BACKUP_S3_ENDPOINT", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
    vi.stubEnv("BACKUP_S3_BUCKET", "private");
    vi.stubEnv("BACKUP_S3_ACCESS_KEY_ID", "test");
    vi.stubEnv("BACKUP_S3_SECRET_ACCESS_KEY", "test-secret-value");
    for (const folder of ["articles", "logs"]) fs.mkdirSync(path.join(uploads, folder), { recursive: true });
    fs.writeFileSync(path.join(uploads, "articles", "a b.webp"), "one");
    fs.writeFileSync(path.join(uploads, "articles", "c.webp"), "two");
    fs.writeFileSync(path.join(uploads, "logs", "app.jsonl"), "private");
  });

  it("copies the dump and images but not logs, then only what changed", async () => {
    const first = await runBackup();
    expect(first.offsite).toMatchObject({ success: true, uploads: 2, copied: 2 });
    expect([...stored.keys()].sort()).toEqual([`database/${first.file}`, "uploads/articles/a b.webp", "uploads/articles/c.webp"]);
    expect(stored.get(`database/${first.file}`)!.body.equals(fs.readFileSync(path.join(dir, first.file!)))).toBe(true);

    puts = [];
    fs.writeFileSync(path.join(uploads, "articles", "c.webp"), "changed");
    expect((await runBackup()).offsite).toMatchObject({ success: true, copied: 1 });
    expect(puts).toContain("uploads/articles/c.webp");
    expect(puts).not.toContain("uploads/articles/a b.webp");
  });

  it("removes older local dumps only when they are stored off-site", async () => {
    for (const age of [1, 2, 3, 4]) addOld(`wcwiki-${age}.sql.gz`, age);
    stored.set("database/wcwiki-3.sql.gz", { body: Buffer.from("x"), time: new Date().toISOString() });
    stored.set("database/wcwiki-4.sql.gz", { body: Buffer.from("other size"), time: new Date().toISOString() });
    const { file } = await runBackup();
    expect(backups().sort()).toEqual(["wcwiki-1.sql.gz", "wcwiki-2.sql.gz", "wcwiki-4.sql.gz", file].sort());
    expect(readStatus().totalBackups).toBe(4);
  });

  it("keeps the local backup and reports when storage refuses", async () => {
    refuse = true;
    const result = await runBackup();
    expect(result).toMatchObject({ success: true, offsite: { success: false } });
    expect(backups()).toEqual([result.file]);
    expect(JSON.stringify(readStatus())).not.toContain("test-secret-value");
  });
});

describe("health check", () => {
  it("reports each part and never fails because of search or disk", async () => {
    vi.stubEnv("MEILISEARCH_HOST", "http://127.0.0.1:1");
    const response = await health();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ checks: { database: true, search: expect.any(Boolean), disk: expect.any(Boolean) } });
  });
});
