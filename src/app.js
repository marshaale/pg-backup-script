const { createLocalBackup } = require("./services/create-backup");
const { dispatchBackupJob, closeBackupQueue } = require("./queue/backup-queue");

async function main() {
  const metadata = await createLocalBackup();
  const job = await dispatchBackupJob(metadata);

  console.log(`[backup] queued upload job ${job.id} for ${metadata.objectKey}`);
}

main()
  .catch((error) => {
    console.error("[backup] failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeBackupQueue();
  });
