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
