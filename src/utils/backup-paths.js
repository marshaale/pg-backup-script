/**
 * @fileoverview Backup path utilities for generating consistent file paths
 * across local storage and remote object storage.
 * @module utils/backup-paths
 */

const path = require("path");
const { BACKUP_STORAGE_DIR } = require("../config/env");

const storageRoot = BACKUP_STORAGE_DIR || path.join(__dirname, "..", "storage");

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
 */
function createBackupPaths(dbName, dbType, date = new Date()) {
  const fileName = `${dbName}-${toSafeTimestamp(date)}.sql`;
  const backupDate = toDateDirectory(date);
  const localDirectory = path.join(storageRoot, dbType, dbName, backupDate);
  const localPath = path.join(localDirectory, fileName);
  const objectKey = `backups/${dbType}/${dbName}/${backupDate}/${fileName}`;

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
};
