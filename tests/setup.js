// Prevent dotenv from loading .env files in tests
import dotenv from "dotenv";

// Mock dotenv.config to do nothing
dotenv.config = () => ({ parsed: {} });

// Also prevent other modules from loading dotenv
const originalLoad = dotenv.load;
dotenv.load = () => ({ parsed: {} });
dotenv.parse = () => ({});

// Clear any environment variables that might have been loaded from .env
const envKeysToKeep = ["PATH", "HOME", "USER", "SHELL", "TERM", "PWD"];

for (const key of Object.keys(process.env)) {
  if (!envKeysToKeep.includes(key)) {
    delete process.env[key];
  }
}

// Set test environment
process.env.NODE_ENV = "test";

// Required env vars for all tests
process.env.DATABASE_CONNECTION = "postgresql";
process.env.DB_HOST = "localhost";
process.env.DB_NAME = "testdb";
process.env.DB_USER = "testuser";
process.env.DB_PASSWORD = "testpass";
process.env.DB_PORT = "5432";
process.env.RD_HOST = "localhost";
process.env.RD_PORT = "6379";
process.env.DO_SPACES_KEY = "testkey";
process.env.DO_SPACES_SECRET = "testsecret";
process.env.DO_SPACES_BUCKET = "testbucket";
process.env.DO_SPACES_REGION = "nyc3";
process.env.DO_SPACES_ENDPOINT = "nyc3.digitaloceanspaces.com";
process.env.CRON_SCHEDULE = "0 2 * * *";
process.env.BACKUP_STORAGE_DIR = "/tmp/test-storage";
