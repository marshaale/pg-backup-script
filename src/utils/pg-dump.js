/**
 * @fileoverview PostgreSQL database backup utility using pg_dump.
 * @module utils/pg-dump
 */

const { spawn } = require("child_process");

/**
 * Executes pg_dump to create a plain-text SQL backup of a PostgreSQL database.
 * Password is passed via environment variable to avoid exposure in process arguments.
 * @param {Object} config - Database connection configuration.
 * @param {string} config.host - Database host.
 * @param {number} config.port - Database port.
 * @param {string} config.user - Database username.
 * @param {string} config.password - Database password (sent via PGPASSWORD env var).
 * @param {string} config.database - Database name to backup.
 * @param {string} outputPath - Path where the SQL backup file will be written.
 * @returns {Promise<void>} Resolves when backup completes successfully.
 * @rejects {Error} If pg_dump exits with non-zero code.
 */
function runPgDump(config, outputPath) {
  return new Promise((resolve, reject) => {
    // Send the password through the environment so it is not exposed in the
    // pg_dump process arguments.
    const pgDump = spawn(
      "pg_dump",
      [
        "--host",
        config.host,
        "--port",
        String(config.port),
        "--username",
        config.user,
        "--dbname",
        config.database,
        "--format",
        "plain",
        "--file",
        outputPath,
      ],
      {
        env: {
          ...process.env,
          PGPASSWORD: config.password,
        },
        stdio: ["ignore", "ignore", "pipe"],
      },
    );

    let stderr = "";

    // pg_dump writes useful failure details to stderr; keep them for the
    // error message returned to the caller.
    pgDump.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    pgDump.on("error", (error) => {
      reject(error);
    });

    pgDump.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(
        new Error(
          `pg_dump exited with code ${code}${stderr ? `: ${stderr.trim()}` : ""}`,
        ),
      );
    });
  });
}

/**
 * Runs pg_dump to create a PostgreSQL database backup.
 * @function runPgDump
 * @param {Object} config - Database connection config.
 * @param {string} config.host - Database host.
 * @param {number} config.port - Database port.
 * @param {string} config.user - Database username.
 * @param {string} config.password - Database password.
 * @param {string} config.database - Database name.
 * @param {string} outputPath - Output file path.
 * @returns {Promise<void>} Resolves on success.
 */

module.exports = {
  runPgDump,
};
