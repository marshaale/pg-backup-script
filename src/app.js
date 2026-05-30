const cron = require("node-cron");
const { createLocalBackup } = require("./services/create-backup");
const { dispatchBackupJob, closeBackupQueue } = require("./queue/backup-queue");
const { CRON_SCHEDULE } = require("./config/env");

async function runBackup() {
  const metadata = await createLocalBackup();
  const job = await dispatchBackupJob(metadata);

  console.log(`[backup] queued upload job ${job.id}`);
}

function main() {
  cron.schedule(CRON_SCHEDULE, async () => {
    console.log(
      `[backup] running scheduled backup at ${new Date().toISOString()}`,
    );
    try {
      await runBackup();
    } catch (error) {
      console.error("[backup] scheduled backup failed:", error);
    }
  });

  console.log("[backup] cron job scheduled, process running...");

  // Run immediately on startup
  console.log("[backup] running initial backup...");
  runBackup().catch((error) => {
    console.error("[backup] initial backup failed:", error);
  });
}

main();

// Handle graceful shutdown
process.on("SIGINT", async () => {
  console.log("[backup] shutting down...");
  await closeBackupQueue();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("[backup] shutting down...");
  await closeBackupQueue();
  process.exit(0);
});
