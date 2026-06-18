const fs = require("fs");
const {
  DB_HOST,
  DB_NAME,
  DB_PASSWORD,
  DB_PORT,
  DB_USER,
  DATABASE_CONNECTION,
} = require("../config/env");
const { createBackupPaths } = require("../utils/backup-paths");
const { assertRequiredEnv } = require("../utils/env");
const { runMysqldump } = require("../utils/mysql-dump");
const { logger } = require("../utils/logger");
const { runPgDump } = require("../utils/pg-dump");

const requiredEnv = {
  DB_HOST,
  DB_NAME,
  DB_PASSWORD,
  DB_PORT,
  DB_USER,
};

const validDatabases = ["postgresql", "mysql"];

if (!validDatabases.includes(DATABASE_CONNECTION)) {
  throw new Error(
    `Invalid DATABASE_CONNECTION: "${DATABASE_CONNECTION}". Must be one of: ${validDatabases.join(", ")}`,
  );
}

async function createLocalBackup() {
  const dbLabel = DATABASE_CONNECTION === "mysql" ? "MySQL" : "PostgreSQL";
  assertRequiredEnv(dbLabel, requiredEnv);

  const { backupDate, fileName, localDirectory, localPath, objectKey } =
    createBackupPaths(DB_NAME, DATABASE_CONNECTION);

  await fs.promises.mkdir(localDirectory, { recursive: true });

  if (DATABASE_CONNECTION === "mysql") {
    logger.info("backup", `creating local MySQL dump at ${localPath}`);
    await runMysqldump(
      {
        host: DB_HOST,
        port: DB_PORT,
        user: DB_USER,
        database: DB_NAME,
        password: DB_PASSWORD,
      },
      localPath,
    );
  } else {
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
  }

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
