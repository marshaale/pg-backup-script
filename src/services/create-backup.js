const fs = require("fs");
const {
  DB_HOST,
  DB_NAME,
  DB_PASSWORD,
  DB_PORT,
  DB_USER,
} = require("../config/env");
const { createBackupPaths } = require("../utils/backup-paths");
const { assertRequiredEnv } = require("../utils/env");
const { runPgDump } = require("../utils/pg-dump");
const { logger } = require("../utils/logger");

const requiredEnv = {
  DB_HOST,
  DB_NAME,
  DB_PASSWORD,
  DB_PORT,
  DB_USER,
};

async function createLocalBackup() {
  assertRequiredEnv("PostgreSQL", requiredEnv);

  const { backupDate, fileName, localDirectory, localPath, objectKey } =
    createBackupPaths(DB_NAME);

  await fs.promises.mkdir(localDirectory, { recursive: true });

  logger.info("backup", `creating local PostgreSQL dump at ${localPath}`);
  await runPgDump(
    {
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      database: DB_NAME,
      password: DB_PASSWORD,
    },
    localPath,
  );
  logger.info("backup", `local dump created: ${localPath}`);

  return {
    backupDate,
    dbName: DB_NAME,
    fileName,
    localPath,
    objectKey,
  };
}

module.exports = {
  createLocalBackup,
};
