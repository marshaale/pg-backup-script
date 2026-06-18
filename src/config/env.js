require("dotenv").config();

const DB_USER = process.env.DB_USER;
const DB_HOST = process.env.DB_HOST;
const DB_NAME = process.env.DB_NAME;
const DB_PORT = process.env.DB_PORT || "5432";
const RD_HOST = process.env.RD_HOST;
const RD_PORT = Number(process.env.RD_PORT || 6379);
const DB_PASSWORD = process.env.DB_PASSWORD;
const DO_SPACES_KEY = process.env.DO_SPACES_KEY;
const DO_SPACES_SECRET = process.env.DO_SPACES_SECRET;
const DO_SPACES_BUCKET = process.env.DO_SPACES_BUCKET;
const DO_SPACES_REGION = process.env.DO_SPACES_REGION;
const DO_SPACES_ENDPOINT = process.env.DO_SPACES_ENDPOINT;
const BACKUP_STORAGE_DIR = process.env.BACKUP_STORAGE_DIR;
const CRON_SCHEDULE = process.env.CRON_SCHEDULE || "0 2 * * *";
const DATABASE_CONNECTION = process.env.DATABASE_CONNECTION || "postgresql";

const VALID_DATABASE_TYPES = ["mysql", "postgresql"];

/**
 * Validates all required environment variables at startup.
 * Throws early with clear errors rather than failing silently.
 * @throws {Error} If any required variable is missing or invalid.
 */
function validateEnv() {
  const errors = [];

  // Required database variables
  if (!DB_HOST) errors.push("DB_HOST is required");
  if (!DB_NAME) errors.push("DB_NAME is required");
  if (!DB_USER) errors.push("DB_USER is required");
  if (!DB_PASSWORD) errors.push("DB_PASSWORD is required");

  // Validate DB_NAME for path safety (early detection)
  if (
    DB_NAME &&
    (DB_NAME.includes("..") || DB_NAME.includes("/") || DB_NAME.includes("\\"))
  ) {
    errors.push(
      `DB_NAME contains invalid characters: "${DB_NAME}". Avoid /, \\, and ..`,
    );
  }

  // Required Redis variables
  if (!RD_HOST) errors.push("RD_HOST is required");

  // Required DigitalOcean Spaces variables
  if (!DO_SPACES_KEY) errors.push("DO_SPACES_KEY is required");
  if (!DO_SPACES_SECRET) errors.push("DO_SPACES_SECRET is required");
  if (!DO_SPACES_BUCKET) errors.push("DO_SPACES_BUCKET is required");
  if (!DO_SPACES_REGION) errors.push("DO_SPACES_REGION is required");
  if (!DO_SPACES_ENDPOINT) errors.push("DO_SPACES_ENDPOINT is required");

  // Validate DATABASE_CONNECTION
  if (!VALID_DATABASE_TYPES.includes(DATABASE_CONNECTION)) {
    errors.push(
      `DATABASE_CONNECTION must be one of: ${VALID_DATABASE_TYPES.join(", ")}`,
    );
  }

  if (errors.length > 0) {
    throw new Error(`Environment validation failed:\n${errors.join("\n")}`);
  }
}

// Validate immediately on module load
validateEnv();

module.exports = {
  DB_HOST,
  DB_USER,
  DB_PASSWORD,
  DB_NAME,
  DB_PORT,
  RD_HOST,
  RD_PORT,
  DO_SPACES_KEY,
  DO_SPACES_SECRET,
  DO_SPACES_BUCKET,
  DO_SPACES_REGION,
  DO_SPACES_ENDPOINT,
  BACKUP_STORAGE_DIR,
  CRON_SCHEDULE,
  DATABASE_CONNECTION,
};
