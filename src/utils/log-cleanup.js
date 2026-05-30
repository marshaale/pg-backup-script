const fs = require("fs");
const path = require("path");
const cron = require("node-cron");
const { logger, LOG_DIR } = require("./logger");

const DEFAULT_RETENTION_DAYS = 7;

/**
 * Delete log files older than specified days
 * @param {number} retentionDays - Number of days to retain logs (default: 7)
 * @returns {Promise<number>} Number of deleted files
 */
async function cleanupOldLogs(retentionDays = DEFAULT_RETENTION_DAYS) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

  let deletedCount = 0;

  try {
    const files = await fs.promises.readdir(LOG_DIR);

    for (const file of files) {
      if (!file.endsWith(".log")) {
        continue;
      }

      const filePath = path.join(LOG_DIR, file);
      const stats = await fs.promises.stat(filePath);

      if (stats.mtime < cutoffDate) {
        await fs.promises.unlink(filePath);
        deletedCount++;
      }
    }
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }

  return deletedCount;
}

/**
 * Schedule daily log cleanup at a specified time
 * Default: runs at 3:00 AM local time
 * @param {string} cronExpression - Cron expression for cleanup schedule
 */
function scheduleLogCleanup(cronExpression = "0 3 * * *") {
  cron.schedule(cronExpression, async () => {
    logger.info("log-cleanup", "Starting daily log cleanup...");
    try {
      const deletedCount = await cleanupOldLogs();
      logger.info(
        "log-cleanup",
        `Cleaned up ${deletedCount} old log file(s)`,
      );
    } catch (error) {
      logger.error("log-cleanup", "Log cleanup failed", error);
    }
  });

  logger.info("log-cleanup", `Daily cleanup scheduled at ${cronExpression}`);
}

module.exports = {
  cleanupOldLogs,
  scheduleLogCleanup,
  DEFAULT_RETENTION_DAYS,
};