#!/usr/bin/env node
// Database and uploads backups. One implementation for the nightly job, the
// admin page and the command line:
//   node scripts/backup.js run     dump, check, clean up, then copy off-site
//   node scripts/backup.js drill   restore the newest backup into a temporary database
const { spawn } = require("child_process");
const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");
const { Transform } = require("stream");
const { pipeline } = require("stream/promises");
const zlib = require("zlib");

const KEEP_AT_LEAST = 3;
const TIMEOUT_MS = 10 * 60 * 1000;
const DRILL_DATABASE = "wcwiki_restore_drill";
const COMPLETE = "PostgreSQL database dump complete";

const backupDir = () => process.env.BACKUP_DIR || "/opt/backups/wcwiki";
const retentionDays = () => parseInt(process.env.BACKUP_RETENTION_DAYS || "14", 10) || 14;
const isBackup = (name) => /^wcwiki-.*\.sql\.gz$/.test(name);
const statusFile = () => path.join(backupDir(), "backup-status.json");

function readStatus() {
  try {
    return JSON.parse(fs.readFileSync(statusFile(), "utf8"));
  } catch {
    return {};
  }
}

function saveStatus(changes) {
  const status = { ...readStatus(), retentionDays: retentionDays(), backupDir: backupDir(), ...changes };
  fs.writeFileSync(`${statusFile()}.tmp`, JSON.stringify(status, null, 2));
  fs.renameSync(`${statusFile()}.tmp`, statusFile());
  return status;
}

/** Like Prisma, leave a "%" alone when it does not start a valid code: passwords may contain one. */
const decodePart = (value) =>
  value.replace(/(%[0-9a-f]{2})+/gi, (codes) => {
    try {
      return decodeURIComponent(codes);
    } catch {
      return codes;
    }
  });

/** Start a PostgreSQL tool. The password goes in the environment, never in arguments or errors. */
function postgres(tool, args, stdio, database) {
  const url = new URL(process.env.DATABASE_URL);
  const child = spawn(
    tool,
    [
      "-h", url.hostname, "-p", url.port || "5432", "-U", decodePart(url.username),
      "-d", database || decodePart(url.pathname.slice(1)), ...args,
    ],
    { env: { ...process.env, PGPASSWORD: decodePart(url.password) }, stdio, timeout: TIMEOUT_MS }
  );
  let stderr = "";
  child.stderr.on("data", (chunk) => (stderr = (stderr + chunk).slice(-2000)));
  const done = new Promise((resolve, reject) => {
    child.on("error", (error) => reject(new Error(`${tool} could not start: ${error.code || error.message}`)));
    child.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`${tool} failed: ${stderr.trim() || `exit ${code}`}`))
    );
  });
  done.catch(() => {}); // Reported by whoever awaits it.
  return { child, done };
}

async function query(sql, database) {
  const { child, done } = postgres("psql", ["-XAtq", "-v", "ON_ERROR_STOP=1", "-c", sql], ["ignore", "pipe", "pipe"], database);
  let out = "";
  child.stdout.on("data", (chunk) => (out += chunk));
  await done;
  return out.trim();
}

/** Read the whole file back: catches truncated or corrupt archives and incomplete dumps. */
async function verifyBackup(file) {
  let tail = "";
  let tables = 0;
  let carry = "";
  await pipeline(
    fs.createReadStream(file),
    zlib.createGunzip(),
    new Transform({
      transform(chunk, _encoding, next) {
        const text = carry + chunk.toString("latin1");
        const end = text.lastIndexOf("\n") + 1;
        tables += (text.slice(0, end).match(/^CREATE TABLE /gm) || []).length;
        carry = text.slice(end);
        tail = (tail + chunk.toString("latin1")).slice(-500);
        next();
      },
    })
  );
  if (!tail.includes(COMPLETE)) throw new Error("The dump is incomplete");
  if (tables === 0) throw new Error("The dump contains no tables");
}

async function listBackups() {
  const names = (await fsp.readdir(backupDir())).filter(isBackup);
  const files = await Promise.all(
    names.map(async (name) => ({ name, time: (await fsp.stat(path.join(backupDir(), name))).mtimeMs }))
  );
  return files.sort((a, b) => b.time - a.time);
}

async function cleanUp() {
  const cutoff = Date.now() - retentionDays() * 24 * 60 * 60 * 1000;
  const files = await listBackups();
  const old = files.slice(KEEP_AT_LEAST).filter((file) => file.time < cutoff);
  for (const { name } of old) await fsp.unlink(path.join(backupDir(), name));
  // Left behind when a container stops in the middle of a dump.
  for (const name of (await fsp.readdir(backupDir())).filter((n) => /^wcwiki-.*\.partial$/.test(n))) {
    const file = path.join(backupDir(), name);
    if ((await fsp.stat(file)).mtimeMs < Date.now() - 24 * 60 * 60 * 1000) await fsp.unlink(file);
  }
  return { deleted: old.length, remaining: files.length - old.length };
}

async function createBackup() {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
  const name = `wcwiki-${stamp}.sql.gz`;
  const file = path.join(backupDir(), name);
  const partial = `${file}.partial`;
  try {
    await fsp.mkdir(backupDir(), { recursive: true });
    const { child, done } = postgres("pg_dump", ["--no-owner", "--no-acl"], ["ignore", "pipe", "pipe"]);
    const [dumped, written] = await Promise.allSettled([
      done,
      pipeline(child.stdout, zlib.createGzip(), fs.createWriteStream(partial, { mode: 0o600 })),
    ]);
    if (written.status === "rejected") throw written.reason;
    if (dumped.status === "rejected") throw dumped.reason;
    await verifyBackup(partial);
    await fsp.rename(partial, file);

    const { deleted, remaining } = await cleanUp();
    const size = `${((await fsp.stat(file)).size / (1024 * 1024)).toFixed(1)} MB`;
    const now = new Date().toISOString();
    saveStatus({
      success: true, error: undefined, lastBackup: now, lastSuccess: now,
      lastFile: name, lastSize: size, totalBackups: remaining,
    });
    return { success: true, file: name, size, deletedOld: deleted, totalBackups: remaining };
  } catch (error) {
    await fsp.rm(partial, { force: true }).catch(() => {});
    try {
      // Keep the details of the last good backup next to the error.
      saveStatus({ success: false, error: error.message, lastBackup: new Date().toISOString() });
    } catch {
      // The folder itself may be the problem.
    }
    return { success: false, error: error.message };
  }
}

/** Off-site settings, or null when they are not set. Any S3-compatible private bucket works. */
function offsiteTarget() {
  const { BACKUP_S3_ENDPOINT: endpoint, BACKUP_S3_BUCKET: bucket } = process.env;
  const { BACKUP_S3_ACCESS_KEY_ID: accessKeyId, BACKUP_S3_SECRET_ACCESS_KEY: secretAccessKey } = process.env;
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null;
  const { AwsClient } = require("aws4fetch");
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region: "auto" });
  const base = `${endpoint.replace(/\/+$/, "")}/${bucket}`;
  const call = async (suffix, init) => {
    const response = await client.fetch(`${base}${suffix}`, init);
    if (!response.ok) throw new Error(`Off-site storage answered ${response.status}`);
    return response;
  };
  const keyPath = (key) => `/${key.split("/").map(encodeURIComponent).join("/")}`;
  return {
    async put(key, file) {
      const body = await fs.openAsBlob(file);
      await call(keyPath(key), { method: "PUT", body, headers: { "Content-Length": String(body.size) } });
      const stored = Number((await call(keyPath(key), { method: "HEAD" })).headers.get("content-length"));
      if (stored !== body.size) throw new Error(`Off-site copy of ${key} is incomplete`);
    },
    async list(prefix) {
      const found = new Map();
      let token = "";
      do {
        const params = new URLSearchParams({ "list-type": "2", "encoding-type": "url", prefix });
        if (token) params.set("continuation-token", token);
        const xml = await (await call(`?${params}`)).text();
        for (const [, item] of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
          const field = (name) => item.match(new RegExp(`<${name}>([^<]*)</${name}>`))?.[1] ?? "";
          found.set(decodeURIComponent(field("Key")), {
            size: Number(field("Size")), time: Date.parse(field("LastModified")),
          });
        }
        token = xml.match(/<NextContinuationToken>([^<]*)</)?.[1]?.replace(/&amp;/g, "&") ?? "";
      } while (token);
      return found;
    },
  };
}

async function listUploads(root, folder = "") {
  const files = [];
  for (const entry of await fsp.readdir(path.join(root, folder), { withFileTypes: true })) {
    const name = folder ? `${folder}/${entry.name}` : entry.name;
    if (entry.name.startsWith(".") || name === "logs") continue;
    if (entry.isDirectory()) files.push(...(await listUploads(root, name)));
    else if (entry.isFile()) files.push(name);
  }
  return files;
}

/** Save server space: keep only the newest dumps here once the older ones are stored off-site. */
async function trimLocal(stored) {
  const files = await listBackups();
  let remaining = files.length;
  for (const { name } of files.slice(KEEP_AT_LEAST)) {
    const file = path.join(backupDir(), name);
    if (stored.get(`database/${name}`)?.size !== (await fsp.stat(file)).size) continue;
    await fsp.unlink(file);
    remaining -= 1;
  }
  return remaining;
}

/** Copy the dump and any new or changed uploads. Nothing off-site is ever deleted from here. */
async function copyOffsite(dumpName) {
  const target = offsiteTarget();
  if (!target) {
    saveStatus({ offsite: { configured: false } });
    return { configured: false };
  }
  try {
    await target.put(`database/${dumpName}`, path.join(backupDir(), dumpName));
    const root = process.env.UPLOAD_DIR || "./uploads";
    const stored = await target.list("uploads/");
    let copied = 0;
    const names = fs.existsSync(root) ? await listUploads(root) : [];
    for (const name of names) {
      const { size, mtimeMs } = await fsp.stat(path.join(root, name));
      const copy = stored.get(`uploads/${name}`);
      if (copy && copy.size === size && copy.time >= Math.floor(mtimeMs / 1000) * 1000) continue;
      await target.put(`uploads/${name}`, path.join(root, name));
      copied += 1;
    }
    const offsite = { configured: true, success: true, at: new Date().toISOString(), uploads: names.length, copied };
    saveStatus({ offsite, totalBackups: await trimLocal(await target.list("database/")) });
    return offsite;
  } catch (error) {
    const offsite = { configured: true, success: false, at: new Date().toISOString(), error: error.message };
    saveStatus({ offsite });
    return offsite;
  }
}

/** Prove the newest backup can be restored, using a temporary database that is dropped afterwards. */
async function restoreDrill() {
  const at = new Date().toISOString();
  let file;
  try {
    file = (await listBackups())[0]?.name;
    if (!file) throw new Error("There is no backup to restore");
    if (new URL(process.env.DATABASE_URL).pathname.slice(1) === DRILL_DATABASE) {
      throw new Error("Refusing to run against the drill database itself");
    }
    await query(`DROP DATABASE IF EXISTS ${DRILL_DATABASE} WITH (FORCE)`);
    await query(`CREATE DATABASE ${DRILL_DATABASE}`);
    const { child, done } = postgres(
      "psql", ["-Xq", "-v", "ON_ERROR_STOP=1", "--single-transaction"], ["pipe", "ignore", "pipe"], DRILL_DATABASE
    );
    const [restored, fed] = await Promise.allSettled([
      done,
      pipeline(fs.createReadStream(path.join(backupDir(), file)), zlib.createGunzip(), child.stdin),
    ]);
    if (restored.status === "rejected") throw restored.reason;
    if (fed.status === "rejected") throw fed.reason;
    const counts = async (database) =>
      Number(await query("SELECT count(*) FROM pg_tables WHERE schemaname = 'public'", database));
    const [tables, live, users] = [
      await counts(DRILL_DATABASE), await counts(), Number(await query('SELECT count(*) FROM "User"', DRILL_DATABASE)),
    ];
    if (tables !== live) throw new Error(`Restored ${tables} tables, but the live database has ${live}`);
    const restoreTest = { success: true, at, file, tables, users };
    saveStatus({ restoreTest });
    return restoreTest;
  } catch (error) {
    const restoreTest = { success: false, at, file, error: error.message };
    try {
      saveStatus({ restoreTest });
    } catch {}
    return restoreTest;
  } finally {
    await query(`DROP DATABASE IF EXISTS ${DRILL_DATABASE} WITH (FORCE)`).catch(() => {});
  }
}

async function runBackup() {
  const result = await createBackup();
  return { ...result, offsite: result.success ? await copyOffsite(result.file) : undefined };
}

module.exports = { runBackup, restoreDrill, verifyBackup, readStatus };

if (require.main === module) {
  const command = { run: runBackup, drill: restoreDrill }[process.argv[2]];
  if (!command) {
    console.error("Usage: node scripts/backup.js run|drill");
    process.exit(2);
  }
  command().then((result) => {
    console.log(JSON.stringify(result));
    process.exitCode = result.success ? 0 : 1;
  });
}
