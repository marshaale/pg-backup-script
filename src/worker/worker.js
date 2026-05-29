const fs = require("fs");
const { Worker } = require("bullmq");
const connection = require("../config/redis-connection");
const { writeObject } = require("../config/space-client");
const { BACKUP_QUEUE_NAME } = require("../queue/constants");

const worker = new Worker(
  BACKUP_QUEUE_NAME,
  async (job) => {
    const { localPath, objectKey, fileName, backupDate, dbName } = job.data;

    if (!localPath || !objectKey) {
      throw new Error("Backup job is missing localPath or objectKey");
    }

    await job.log(`Uploading ${localPath} to ${objectKey}`);
    console.log(
      `[worker] uploading job ${job.id}: ${localPath} -> ${objectKey}`,
    );

    await writeObject(objectKey, fs.createReadStream(localPath), {
      contentType: "application/sql",
      metadata: {
        "backup-date": String(backupDate || ""),
        "database-name": String(dbName || ""),
        "file-name": String(fileName || ""),
      },
    });

    await job.log(`Upload complete for ${objectKey}`);
    await fs.promises.unlink(localPath);
    await job.log(`Deleted local backup ${localPath}`);

    console.log(`[worker] uploaded and deleted local backup for job ${job.id}`);

    return {
      objectKey,
      deletedLocalPath: localPath,
    };
  },
  {
    connection,
    concurrency: 2,
  },
);

worker.on("completed", (job, result) => {
  console.log(
    `[worker] job ${job.id} completed: ${result.deletedLocalPath} -> ${result.objectKey}`,
  );
});

worker.on("failed", (job, error) => {
  const jobId = job ? job.id : "unknown";
  console.error(`[worker] job ${jobId} failed:`, error);
});

worker.on("error", (error) => {
  console.error("[worker] worker error:", error);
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

console.log(`[worker] listening for ${BACKUP_QUEUE_NAME} jobs`);
