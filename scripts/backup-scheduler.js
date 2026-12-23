#!/usr/bin/env node
// Runs next to the server: a backup every day at 03:10 UTC and a test restore
// after each Sunday's backup. See scripts/backup.js.
const { runBackup, restoreDrill, readStatus } = require("./backup");

const DAY = 24 * 60 * 60 * 1000;
const log = (message) => console.log(`[backup-scheduler] ${message}`);

async function backUp() {
  const result = await runBackup();
  if (!result.success) return console.error(`[backup-scheduler] FAILED: ${result.error}`);
  log(`Saved ${result.file} (${result.size}), ${result.totalBackups} kept`);
  if (!result.offsite.configured) log("Off-site copy is not configured");
  else if (result.offsite.success) log(`Off-site copy done, ${result.offsite.copied} uploads copied`);
  else console.error(`[backup-scheduler] OFF-SITE COPY FAILED: ${result.offsite.error}`);

  const tested = readStatus().restoreTest;
  if (new Date().getUTCDay() === 0 || !tested?.success) {
    const drill = await restoreDrill();
    if (drill.success) log(`Test restore passed: ${drill.tables} tables`);
    else console.error(`[backup-scheduler] TEST RESTORE FAILED: ${drill.error}`);
  }
}

function scheduleNext() {
  const next = new Date();
  next.setUTCHours(3, 10, 0, 0);
  if (next.getTime() <= Date.now()) next.setTime(next.getTime() + DAY);
  log(`Next backup at ${next.toISOString()}`);
  setTimeout(() => backUp().finally(scheduleNext), next.getTime() - Date.now());
}

// A restart at the wrong moment must not skip a day.
setTimeout(async () => {
  const last = Date.parse(readStatus().lastSuccess || "") || 0;
  if (Date.now() - last > DAY) await backUp();
  scheduleNext();
}, 60 * 1000);
