const fs = require("fs");
const path = require("path");

const LOG_DIR = path.join(process.cwd(), "logs");

// Ensure log directory exists
async function ensureLogDir() {
  try {
    await fs.promises.mkdir(LOG_DIR, { recursive: true });
  } catch (error) {
    if (error.code !== "EEXIST") {
      throw error;
    }
  }
}

function getLogFileName(prefix) {
  const date = new Date().toISOString().split("T")[0];
  return `${prefix}-${date}.log`;
}

function getLogFilePath(prefix) {
  return path.join(LOG_DIR, getLogFileName(prefix));
}

async function writeLog(prefix, level, message) {
  await ensureLogDir();

  const timestamp = new Date().toISOString();
  const logEntry = `[${timestamp}] [${level.toUpperCase()}] ${message}\n`;
  const logFilePath = getLogFilePath(prefix);

  try {
    await fs.promises.appendFile(logFilePath, logEntry);
  } catch (error) {
    // Fallback to console if file write fails
    console.error("[logger] Failed to write log to file:", error);
  }

  // Also output to console with formatting
  const consoleMsg = `[${prefix}] ${message}`;
  if (level === "error") {
    console.error(consoleMsg);
  } else {
    console.log(consoleMsg);
  }
}

const logger = {
  info(prefix, message) {
    return writeLog(prefix, "info", message);
  },

  error(prefix, message, error) {
    const errorMessage = error
      ? `${message}: ${error.message || error}`
      : message;
    return writeLog(prefix, "error", errorMessage);
  },
};

module.exports = {
  logger,
  LOG_DIR,
};
