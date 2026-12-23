import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { execFile } from "child_process";
import { readdir, stat, readFile } from "fs/promises";
import { existsSync, mkdirSync } from "fs";
import path from "path";

const BACKUP_DIR =
  process.env.BACKUP_DIR || "/opt/backups/wcwiki";
const STATUS_FILE = path.join(BACKUP_DIR, "backup-status.json");
const RETENTION_DAYS = parseInt(process.env.BACKUP_RETENTION_DAYS || "14", 10);

// Ensure backup directory exists
function ensureBackupDir() {
  if (!existsSync(BACKUP_DIR)) {
    mkdirSync(BACKUP_DIR, { recursive: true });
  }
}

// ─── GET — List backups + status ───────────────────────────────────────────

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  ensureBackupDir();

  // Read status file
  let status: Record<string, unknown> = {
    lastBackup: null,
    lastFile: null,
    lastSize: null,
    totalBackups: 0,
    retentionDays: RETENTION_DAYS,
    backupDir: BACKUP_DIR,
    success: false,
  };

  try {
    const raw = await readFile(STATUS_FILE, "utf-8");
    status = JSON.parse(raw);
  } catch {
    // No status file yet — no backups have run
  }

  // List backup files
  let files: {
    name: string;
    size: number;
    sizeFormatted: string;
    createdAt: string;
  }[] = [];

  try {
    const entries = await readdir(BACKUP_DIR);
    const backupFiles = entries.filter(
      (f) => f.endsWith(".sql.gz") && f.startsWith("wcwiki-")
    );

    files = await Promise.all(
      backupFiles.map(async (name) => {
        const stats = await stat(path.join(BACKUP_DIR, name));
        const sizeMB = (stats.size / (1024 * 1024)).toFixed(1);
        return {
          name,
          size: stats.size,
          sizeFormatted: `${sizeMB} MB`,
          createdAt: stats.birthtime.toISOString(),
        };
      })
    );

    // Sort newest first
    files.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch {
    // Directory might not exist yet
  }

  return NextResponse.json({
    status,
    files,
    config: {
      backupDir: BACKUP_DIR,
      retentionDays: RETENTION_DAYS,
    },
  });
}

// ─── POST — Trigger a new backup ───────────────────────────────────────────

export async function POST() {
  const session = await auth();
  if (!session?.user || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // The same script as the nightly job. It prints one line of JSON.
  const script = path.join(process.cwd(), "scripts", "backup.js");
  const output = await new Promise<string>((resolve) => {
    execFile(process.execPath, [script, "run"], { timeout: 20 * 60 * 1000 }, (_error, stdout) => resolve(stdout));
  });
  try {
    const result = JSON.parse(output.trim().split("\n").pop() || "");
    return NextResponse.json(result, { status: result.success ? 200 : 500 });
  } catch {
    return NextResponse.json({ success: false, error: "The backup did not finish. Check the container log." }, { status: 500 });
  }
}
