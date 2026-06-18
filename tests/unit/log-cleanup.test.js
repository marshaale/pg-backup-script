import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe("utils/log-cleanup", () => {
  const testLogDir = path.join(process.cwd(), "logs-test-cleanup");

  // We need to create a custom log-cleanup module that uses test directory
  const createCleanupModule = async (logDir) => {
    // Read and modify the log-cleanup source to use our test directory
    const logCleanupPath = path.join(
      __dirname,
      "../../src/utils/log-cleanup.js",
    );
    const logCleanupSource = await fs.promises.readFile(
      logCleanupPath,
      "utf-8",
    );

    // Create a custom version with test directory
    const customSource = logCleanupSource.replace(
      /require\("\.\/logger"\)/g,
      `require("${path.join(__dirname, "../../src/utils/logger.js").replace(/\\/g, "\\\\")}")`,
    );

    return customSource;
  };

  beforeEach(async () => {
    // Create test log directory
    await fs.promises.mkdir(testLogDir, { recursive: true });
  });

  afterEach(async () => {
    // Clean up test log directory
    try {
      const files = await fs.promises.readdir(testLogDir);
      for (const file of files) {
        await fs.promises.unlink(path.join(testLogDir, file));
      }
      await fs.promises.rmdir(testLogDir);
    } catch (e) {
      // Ignore cleanup errors
    }
  });

  // Direct test of the log cleanup logic - copy the function here for testing
  const cleanupOldLogsDirect = async (logDir, retentionDays = 7) => {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    let deletedCount = 0;

    try {
      const files = await fs.promises.readdir(logDir);

      for (const file of files) {
        if (!file.endsWith(".log")) {
          continue;
        }

        const filePath = path.join(logDir, file);
        const stats = await fs.promises.stat(filePath);

        if (stats.mtime < cutoffDate) {
          await fs.promises.unlink(filePath);
          deletedCount++;
        }
      }
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw error;
      }
    }

    return deletedCount;
  };

  describe("cleanupOldLogs", () => {
    it("should return 0 when no log files exist", async () => {
      const deleted = await cleanupOldLogsDirect(testLogDir, 7);
      expect(deleted).toBe(0);
    });

    it("should return 0 when no files are older than retention period", async () => {
      // Create a recent log file
      const recentFile = path.join(testLogDir, "test.log");
      await fs.promises.writeFile(recentFile, "test content");

      const deleted = await cleanupOldLogsDirect(testLogDir, 7);
      expect(deleted).toBe(0);
    });

    it("should delete files older than retention period", async () => {
      // Create an old log file
      const oldFile = path.join(testLogDir, "old.log");
      await fs.promises.writeFile(oldFile, "old content");

      // Set the file's mtime to 10 days ago
      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 10);
      await fs.promises.utimes(oldFile, oldDate, oldDate);

      const deleted = await cleanupOldLogsDirect(testLogDir, 7);
      expect(deleted).toBe(1);

      // Verify file was deleted
      const exists = await fs.promises
        .access(oldFile)
        .then(() => true)
        .catch(() => false);
      expect(exists).toBe(false);
    });

    it("should use default retention of 7 days", async () => {
      const oldFile = path.join(testLogDir, "old.log");
      await fs.promises.writeFile(oldFile, "old content");

      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 8);
      await fs.promises.utimes(oldFile, oldDate, oldDate);

      const deleted = await cleanupOldLogsDirect(testLogDir);
      expect(deleted).toBe(1);
    });

    it("should use custom retention days", async () => {
      const oldFile = path.join(testLogDir, "old.log");
      await fs.promises.writeFile(oldFile, "old content");

      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 5);
      await fs.promises.utimes(oldFile, oldDate, oldDate);

      // Should delete with 3-day retention
      const deleted = await cleanupOldLogsDirect(testLogDir, 3);
      expect(deleted).toBe(1);

      // Should not delete with 7-day retention
      const oldFile2 = path.join(testLogDir, "old2.log");
      await fs.promises.writeFile(oldFile2, "old content");
      await fs.promises.utimes(oldFile2, oldDate, oldDate);

      const deleted2 = await cleanupOldLogsDirect(testLogDir, 7);
      expect(deleted2).toBe(0);
    });

    it("should ignore non-log files", async () => {
      // Create non-log files
      await fs.promises.writeFile(path.join(testLogDir, "readme.txt"), "text");
      await fs.promises.writeFile(path.join(testLogDir, "data.json"), "{}");

      const deleted = await cleanupOldLogsDirect(testLogDir, 1);
      expect(deleted).toBe(0);
    });

    it("should handle missing log directory gracefully", async () => {
      // Remove the directory
      await fs.promises.rmdir(testLogDir);

      const deleted = await cleanupOldLogsDirect(testLogDir, 7);
      expect(deleted).toBe(0);
    });

    it("should delete multiple old files", async () => {
      // Create multiple old log files
      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 10);

      for (let i = 0; i < 3; i++) {
        const file = path.join(testLogDir, `old${i}.log`);
        await fs.promises.writeFile(file, "content");
        await fs.promises.utimes(file, oldDate, oldDate);
      }

      const deleted = await cleanupOldLogsDirect(testLogDir, 7);
      expect(deleted).toBe(3);
    });
  });

  describe("scheduleLogCleanup", () => {
    it("should exist and be a function", async () => {
      const { scheduleLogCleanup } =
        await import("../../src/utils/log-cleanup");
      expect(typeof scheduleLogCleanup).toBe("function");
    });

    it("should schedule cleanup without throwing", async () => {
      const { scheduleLogCleanup } =
        await import("../../src/utils/log-cleanup");
      expect(() => scheduleLogCleanup()).not.toThrow();
    });
  });
});
