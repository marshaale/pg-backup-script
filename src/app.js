const cron = require("node-cron");
const { createLocalBackup } = require("./services/create-backup");
const { dispatchBackupJob, closeBackupQueue } = require("./queue/backup-queue");
const { CRON_SCHEDULE } = require("./config/env");
const { logger } = require("./utils/logger");
const { scheduleLogCleanup } = require("./utils/log-cleanup");

async function runBackup() {
  const metadata = await createLocalBackup();
  const job = await dispatchBackupJob(metadata);

  logger.info("backup", `queued upload job ${job.id}`);
}

function main() {
  // Schedule daily log cleanup
  scheduleLogCleanup();

  cron.schedule(CRON_SCHEDULE, async () => {
    logger.info(
      "backup",
      `running scheduled backup at ${new Date().toISOString()}`,
    );
    try {
      await runBackup();
    } catch (error) {
      logger.error("backup", "scheduled backup failed", error);
    }
  });

  logger.info("backup", "cron job scheduled, process running...");

  // Run immediately on startup
  logger.info("backup", "running initial backup...");
  runBackup().catch((error) => {
    logger.error("backup", "initial backup failed", error);
  });
}

main();

// Handle graceful shutdown
process.on("SIGINT", async () => {
  logger.info("backup", "shutting down...");
  await closeBackupQueue();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  logger.info("backup", "shutting down...");
  await closeBackupQueue();
  process.exit(0);
});
