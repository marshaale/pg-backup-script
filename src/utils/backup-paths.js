/**
 * @fileoverview Backup path utilities for generating consistent file paths
 * across local storage and remote object storage.
 * @module utils/backup-paths
 */

const path = require("path");
const { BACKUP_STORAGE_DIR } = require("../config/env");

const storageRoot = BACKUP_STORAGE_DIR || path.join(__dirname, "..", "storage");

const VALID_DB_TYPES = ["mysql", "postgresql"];

/**
 * Sanitizes a string to be safe for use in file paths.
 * Prevents path traversal and removes problematic characters.
 * @param {string} str - The string to sanitize.
 * @param {string} fieldName - Name of the field for error messages.
 * @returns {string} Sanitized string safe for paths.
 * @throws {Error} If str is invalid or contains traversal attempts.
 */
function sanitizePathComponent(str, fieldName) {
  if (!str || typeof str !== "string") {
    throw new Error(`${fieldName} must be a non-empty string`);
  }

  // Check for path traversal attempts
  if (str.includes("..")) {
    throw new Error(
      `${fieldName} cannot contain path traversal (..): "${str}"`,
    );
  }

  // Remove null bytes and trim whitespace
  let sanitized = str.replace(/\0/g, "").trim();

  // Check for empty after sanitization
  if (!sanitized) {
    throw new Error(`${fieldName} cannot be empty after sanitization`);
  }

  // Replace path separators and other problematic chars with hyphens
  sanitized = sanitized.replace(/[\/\\]/g, "-");

  // Limit length to prevent filesystem issues
  const MAX_LENGTH = 255;
  if (sanitized.length > MAX_LENGTH) {
    sanitized = sanitized.slice(0, MAX_LENGTH);
  }

  return sanitized;
}

/**
 * Validates the database type is supported.
 * @param {string} dbType - Database type to validate.
 * @throws {Error} If dbType is invalid.
 */
function validateDbType(dbType) {
  if (!dbType) {
    throw new Error("dbType is required. Pass DATABASE_CONNECTION from env.");
  }

  if (!VALID_DB_TYPES.includes(dbType)) {
    throw new Error(
      `Invalid dbType: "${dbType}". Must be one of: ${VALID_DB_TYPES.join(", ")}`,
    );
  }
}

/**
 * Extracts the date portion (YYYY-MM-DD) from a Date object for directory naming.
 * @param {Date} date - The date to format.
 * @returns {string} Date string in YYYY-MM-DD format.
 */
function toDateDirectory(date) {
  // Date-only folders keep local backup retention and manual browsing simple.
  return date.toISOString().slice(0, 10);
}

/**
 * Converts a Date to an ISO-like timestamp safe for use in filenames.
 * Replaces colons and periods with hyphens to avoid filesystem issues.
 * @param {Date} date - The date to format.
 * @returns {string} Timestamp string suitable for filenames.
 */
function toSafeTimestamp(date) {
  // Keep ISO readability while avoiding ":" and "." in generated filenames.
  return date.toISOString().replace(/[:.]/g, "-");
}

/**
 * Generates all path components needed for a database backup.
 * Uses consistent date/file layout for both local and remote storage,
 * enabling traceability between disk and object storage.
 * @param {string} dbName - Name of the database being backed up.
 * @param {string} dbType - Database type (mysql or postgresql).
 * @param {Date} [date=new Date()] - Optional date for the backup (defaults to now).
 * @returns {Object} Path components: backupDate, fileName, localDirectory, localPath, objectKey.
 * @returns {string} returns.backupDate - Date string (YYYY-MM-DD).
 * @returns {string} returns.fileName - Backup filename.
 * @returns {string} returns.localDirectory - Local directory path.
 * @returns {string} returns.localPath - Full local file path.
 * @returns {string} returns.objectKey - Remote object storage key.
 * @throws {Error} If dbName or dbType is invalid.
 */
function createBackupPaths(dbName, dbType, date = new Date()) {
  // Validate inputs
  validateDbType(dbType);
  const safeDbName = sanitizePathComponent(dbName, "dbName");

  const fileName = `${safeDbName}-${toSafeTimestamp(date)}.sql`;
  const backupDate = toDateDirectory(date);
  const localDirectory = path.join(storageRoot, dbType, safeDbName, backupDate);
  const localPath = path.join(localDirectory, fileName);
  const objectKey = `backups/${dbType}/${safeDbName}/${backupDate}/${fileName}`;

  return {
    backupDate,
    fileName,
    localDirectory,
    localPath,
    objectKey,
  };
}

/**
 * Creates backup paths for a given database.
 * @function createBackupPaths
 * @param {string} dbName - Name of the database being backed up.
 * @param {string} dbType - Database type (mysql or postgresql).
 * @param {Date} [date] - Optional date for the backup.
 * @returns {Object} Path components for the backup.
 */

/**
 * Formats a date as a directory name (YYYY-MM-DD).
 * @function toDateDirectory
 * @param {Date} date - The date to format.
 * @returns {string} Date string in YYYY-MM-DD format.
 */

/**
 * Formats a date as a timestamp safe for filenames.
 * @function toSafeTimestamp
 * @param {Date} date - The date to format.
 * @returns {string} Timestamp string with hyphens instead of colons/periods.
 */

module.exports = {
  createBackupPaths,
  toDateDirectory,
  toSafeTimestamp,
  sanitizePathComponent,
  validateDbType,
};
