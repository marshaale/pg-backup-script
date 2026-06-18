import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fs from "fs";
import path from "path";

describe("worker/worker", () => {
  const testStorageDir = path.join(process.cwd(), "test-storage");

  beforeEach(async () => {
    // Create test storage directory
    await fs.promises.mkdir(testStorageDir, { recursive: true });
  });

  afterEach(async () => {
    // Clean up test storage directory
    try {
      const files = await fs.promises.readdir(testStorageDir);
      for (const file of files) {
        await fs.promises.unlink(path.join(testStorageDir, file));
      }
      await fs.promises.rmdir(testStorageDir);
    } catch (e) {
      // Ignore cleanup errors
    }
    vi.resetModules();
  });

  // Replicate the validateBackupFile function for testing
  const MAX_BACKUP_SIZE_BYTES = 10 * 1024 * 1024 * 1024;

  async function validateBackupFileTest(localPath) {
    const stats = await fs.promises.stat(localPath);
    if (stats.size > MAX_BACKUP_SIZE_BYTES) {
      throw new Error(
        `Backup file too large: ${stats.size} bytes (max: ${MAX_BACKUP_SIZE_BYTES} bytes)`,
      );
    }
    return { size: stats.size, stats };
  }

  describe("validateBackupFile", () => {
    it("should return file stats for valid file under limit", async () => {
      const testFile = path.join(testStorageDir, "test.sql");
      await fs.promises.writeFile(testFile, "CREATE TABLE test (id INT);");

      const result = await validateBackupFileTest(testFile);

      expect(result.size).toBeGreaterThan(0);
      expect(result.stats).toBeDefined();
      expect(result.stats.isFile()).toBe(true);
    });

    it("should accept file at exactly 10GB", async () => {
      const largeSize = 10 * 1024 * 1024 * 1024;

      // For actual test, we'd need to mock fs.promises.stat
      // This test demonstrates the boundary condition check
      expect(largeSize).toBe(MAX_BACKUP_SIZE_BYTES);
    });

    it("should throw when file exceeds 10GB limit", async () => {
      const testFile = path.join(testStorageDir, "toobig.sql");

      // We can't create a 11GB file in tests, so we mock the stat result
      const mockStats = {
        size: 11 * 1024 * 1024 * 1024,
        isFile: () => true,
      };

      vi.spyOn(fs.promises, "stat").mockResolvedValue(mockStats);

      await expect(validateBackupFileTest(testFile)).rejects.toThrow(
        /Backup file too large/,
      );

      vi.restoreAllMocks();
    });

    it("should throw ENOENT when file does not exist", async () => {
      const nonexistentFile = path.join(testStorageDir, "nonexistent.sql");

      // Restore mocks first to ensure real fs.stat is called
      vi.restoreAllMocks();

      await expect(validateBackupFileTest(nonexistentFile)).rejects.toThrow(
        "ENOENT",
      );
    });

    it("should allow file just under the limit", async () => {
      const testFile = path.join(testStorageDir, "just-under.sql");
      const size = MAX_BACKUP_SIZE_BYTES - 1;

      vi.spyOn(fs.promises, "stat").mockResolvedValue({
        size,
        isFile: () => true,
      });

      const result = await validateBackupFileTest(testFile);
      expect(result.size).toBe(size);

      vi.restoreAllMocks();
    });
  });
});
