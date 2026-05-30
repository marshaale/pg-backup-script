const { Queue, QueueEvents } = require("bullmq");
const connection = require("../config/redis-connection");
const { BACKUP_QUEUE_NAME } = require("./constants");
const { logger } = require("../utils/logger");

const backupQueue = new Queue(BACKUP_QUEUE_NAME, {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 5000,
    },
    removeOnComplete: {
      age: 24 * 60 * 60,
      count: 100,
    },
    removeOnFail: {
      age: 7 * 24 * 60 * 60,
      count: 500,
    },
  },
});

const backupQueueEvents = new QueueEvents(BACKUP_QUEUE_NAME, { connection });

backupQueueEvents.on("completed", ({ jobId }) => {
  logger.info("queue", `backup job ${jobId} completed`);
});

backupQueueEvents.on("failed", ({ jobId, failedReason }) => {
  logger.error("queue", `backup job ${jobId} failed`, failedReason);
});

async function dispatchBackupJob(metadata) {
  const job = await backupQueue.add("upload-postgres-backup", metadata);

  logger.info(
    "queue",
    `dispatched backup job ${job.id}: ${metadata.localPath} -> ${metadata.objectKey}`,
  );

  return job;
}

async function closeBackupQueue() {
  await backupQueueEvents.close();
  await backupQueue.close();
  await connection.quit();
}

module.exports = {
  BACKUP_QUEUE_NAME,
  backupQueue,
  dispatchBackupJob,
  closeBackupQueue,
};
