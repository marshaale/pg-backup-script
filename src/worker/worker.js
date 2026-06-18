const fs = require("fs");
const { Worker } = require("bullmq");
const connection = require("../config/redis-connection");
const { writeObject } = require("../config/space-client");
const { BACKUP_QUEUE_NAME } = require("../queue/constants");
const { logger } = require("../utils/logger");

// Maximum allowed backup file size (10 GB)
const MAX_BACKUP_SIZE_BYTES = 10 * 1024 * 1024 * 1024;

/**
 * Validates that the backup file exists and is within size limits.
 * @param {string} localPath - Path to the backup file.
 * @returns {Promise<{size: number, stats: fs.Stats}>} File stats.
 * @throws {Error} If file doesn't exist or exceeds size limit.
 */
async function validateBackupFile(localPath) {
  const stats = await fs.promises.stat(localPath);

  if (stats.size > MAX_BACKUP_SIZE_BYTES) {
    throw new Error(
      `Backup file too large: ${stats.size} bytes (max: ${MAX_BACKUP_SIZE_BYTES} bytes)`,
    );
  }

  return { size: stats.size, stats };
}

const worker = new Worker(
  BACKUP_QUEUE_NAME,
  async (job) => {
    const { localPath, objectKey, fileName, backupDate, dbName } = job.data;

    if (!localPath || !objectKey) {
      throw new Error("Backup job is missing localPath or objectKey");
    }

    // Validate file exists and check size before upload
    const { size } = await validateBackupFile(localPath);
    const sizeMB = (size / (1024 * 1024)).toFixed(2);

    await job.log(`File size: ${sizeMB} MB`);
    logger.info("worker", `backup size: ${sizeMB} MB for ${localPath}`);

    await job.log(`Uploading ${localPath} to ${objectKey}`);
    logger.info(
      "worker",
      `uploading job ${job.id}: ${localPath} -> ${objectKey}`,
    );

    await writeObject(objectKey, fs.createReadStream(localPath), {
      contentType: "application/sql",
      metadata: {
        "backup-date": String(backupDate || ""),
        "database-name": String(dbName || ""),
        "file-name": String(fileName || ""),
        "file-size-bytes": String(size),
      },
    });

    await job.log(`Upload complete for ${objectKey}`);
    await fs.promises.unlink(localPath);
    await job.log(`Deleted local backup ${localPath}`);

    logger.info(
      "worker",
      `uploaded and deleted local backup for job ${job.id}`,
    );

    return {
      objectKey,
      deletedLocalPath: localPath,
      fileSizeBytes: size,
    };
  },
  {
    connection,
    concurrency: 2,
  },
);

worker.on("completed", (job, result) => {
  logger.info(
    "worker",
    `job ${job.id} completed: ${result.deletedLocalPath} -> ${result.objectKey}`,
  );
});

worker.on("failed", (job, error) => {
  const jobId = job ? job.id : "unknown";
  logger.error("worker", `job ${jobId} failed`, error);
});

worker.on("error", (error) => {
  logger.error("worker", "worker error", error);
});

process.on("SIGINT", async () => {
  await worker.close();
  await connection.quit();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await worker.close();
  await connection.quit();
  process.exit(0);
});

logger.info("worker", `listening for ${BACKUP_QUEUE_NAME} jobs`);
