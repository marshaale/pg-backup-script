/**
 * @fileoverview MySQL database backup utility using mysqldump.
 * @module utils/mysql-dump
 */

const { spawn } = require("child_process");

/**
 * Executes mysqldump to create a plain-text SQL backup of a MySQL database.
 * Password is passed via environment variable to avoid exposure in process arguments.
 * @param {Object} config - Database connection configuration.
 * @param {string} config.host - Database host.
 * @param {number} config.port - Database port.
 * @param {string} config.user - Database username.
 * @param {string} config.password - Database password (sent via MYSQL_PWD env var).
 * @param {string} config.database - Database name to backup.
 * @param {string} outputPath - Path where the SQL backup file will be written.
 * @returns {Promise<void>} Resolves when backup completes successfully.
 * @rejects {Error} If mysqldump exits with non-zero code.
 */
function runMysqldump(config, outputPath) {
  return new Promise((resolve, reject) => {
    // Send the password through the environment so it is not exposed in the
    // mysqldump process arguments.
    const args = [
      "--host",
      config.host,
      "--port",
      String(config.port),
      "--user",
      config.user,
      "--single-transaction",
      "--quick",
      "--lock-tables=false",
      "--result-file",
      outputPath,
    ];

    // Add database last (required by mysqldump)
    if (config.database) {
      args.push(config.database);
    }

    const mysqldump = spawn("mysqldump", args, {
      env: {
        ...process.env,
        MYSQL_PWD: config.password,
      },
      stdio: ["ignore", "ignore", "pipe"],
    });

    let stderr = "";

    // mysqldump writes useful failure details to stderr; keep them for the
    // error message returned to the caller.
    mysqldump.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    mysqldump.on("error", (error) => {
      reject(error);
    });

    mysqldump.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(
        new Error(
          `mysqldump exited with code ${code}${stderr ? `: ${stderr.trim()}` : ""}`,
        ),
      );
    });
  });
}

/**
 * Runs mysqldump to create a MySQL database backup.
 * @function runMysqldump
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
  runMysqldump,
};
