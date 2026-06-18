import { describe, it, expect, beforeEach, vi } from "vitest";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Mock the env module before importing backup-paths
vi.mock("../../src/config/env", () => ({
  BACKUP_STORAGE_DIR: "/tmp/test-storage",
}));

const {
  createBackupPaths,
  toDateDirectory,
  toSafeTimestamp,
  sanitizePathComponent,
  validateDbType,
} = await import("../../src/utils/backup-paths");

describe("backup-paths", () => {
  describe("sanitizePathComponent", () => {
    it("should return valid string unchanged", () => {
      expect(sanitizePathComponent("my-database", "fieldName")).toBe(
        "my-database",
      );
    });

    it("should replace forward slashes with hyphens", () => {
      expect(sanitizePathComponent("my/database", "fieldName")).toBe(
        "my-database",
      );
    });

    it("should replace backslashes with hyphens", () => {
      expect(sanitizePathComponent("my\\database", "fieldName")).toBe(
        "my-database",
      );
    });

    it("should throw on path traversal attempt", () => {
      expect(() => sanitizePathComponent("../etc/passwd", "fieldName")).toThrow(
        "fieldName cannot contain path traversal (..)",
      );
    });

    it("should throw on null input", () => {
      expect(() => sanitizePathComponent(null, "fieldName")).toThrow(
        "fieldName must be a non-empty string",
      );
    });

    it("should throw on empty string", () => {
      expect(() => sanitizePathComponent("", "fieldName")).toThrow(
        "fieldName must be a non-empty string",
      );
    });

    it("should throw on whitespace only", () => {
      expect(() => sanitizePathComponent("   ", "fieldName")).toThrow(
        "fieldName cannot be empty after sanitization",
      );
    });

    it("should remove null bytes", () => {
      expect(sanitizePathComponent("test\0value", "fieldName")).toBe(
        "testvalue",
      );
    });

    it("should truncate strings exceeding max length", () => {
      const longString = "a".repeat(300);
      const result = sanitizePathComponent(longString, "fieldName");
      expect(result.length).toBeLessThanOrEqual(255);
    });

    it("should throw on mixed traversal attempt", () => {
      expect(() => sanitizePathComponent("test..folder", "fieldName")).toThrow(
        "fieldName cannot contain path traversal (..)",
      );
    });

    it("should handle undefined as input", () => {
      expect(() => sanitizePathComponent(undefined, "fieldName")).toThrow(
        "fieldName must be a non-empty string",
      );
    });

    it("should keep spaces in string", () => {
      // Note: sanitizePathComponent only replaces / and \, not spaces
      expect(sanitizePathComponent("my database", "fieldName")).toBe(
        "my database",
      );
    });
  });

  describe("validateDbType", () => {
    it("should accept postgresql", () => {
      expect(() => validateDbType("postgresql")).not.toThrow();
    });

    it("should accept mysql", () => {
      expect(() => validateDbType("mysql")).not.toThrow();
    });

    it("should throw on invalid type", () => {
      expect(() => validateDbType("oracle")).toThrow(
        'Invalid dbType: "oracle". Must be one of: mysql, postgresql',
      );
    });

    it("should throw on null input", () => {
      expect(() => validateDbType(null)).toThrow("dbType is required");
    });

    it("should throw on empty string", () => {
      expect(() => validateDbType("")).toThrow("dbType is required");
    });

    it("should be case-sensitive", () => {
      expect(() => validateDbType("MYSQL")).toThrow();
    });

    it("should throw on undefined input", () => {
      expect(() => validateDbType(undefined)).toThrow("dbType is required");
    });
  });

  describe("toDateDirectory", () => {
    it("should return date in YYYY-MM-DD format", () => {
      const date = new Date("2024-01-15T00:00:00Z");
      expect(toDateDirectory(date)).toBe("2024-01-15");
    });

    it("should handle leap year date", () => {
      const date = new Date("2024-02-29T00:00:00Z");
      expect(toDateDirectory(date)).toBe("2024-02-29");
    });

    it("should ignore time portion", () => {
      const date = new Date("2024-01-15T14:30:00Z");
      expect(toDateDirectory(date)).toBe("2024-01-15");
    });

    it("should handle December date", () => {
      const date = new Date("2024-12-31T00:00:00Z");
      expect(toDateDirectory(date)).toBe("2024-12-31");
    });
  });

  describe("toSafeTimestamp", () => {
    it("should replace colons with hyphens", () => {
      const date = new Date("2024-01-15T14:30:00Z");
      const result = toSafeTimestamp(date);
      expect(result).toContain("14-30-00");
    });

    it("should replace periods with hyphens in ISO format", () => {
      const result = toSafeTimestamp(new Date("2024-01-15T14:30:00.000Z"));
      expect(result).not.toContain(".");
    });

    it("should return ISO-like format with hyphens", () => {
      const date = new Date("2024-01-15T14:30:00.000Z");
      const result = toSafeTimestamp(date);
      expect(result).toMatch(/^2024-01-15T\d{2}-\d{2}-\d{2}-\d{3}Z$/);
    });
  });

  describe("createBackupPaths", () => {
    const testDate = new Date("2024-01-15T14:30:00Z");

    it("should generate correct paths for PostgreSQL", () => {
      const result = createBackupPaths("mydb", "postgresql", testDate);

      expect(result.backupDate).toBe("2024-01-15");
      expect(result.fileName).toBe("mydb-2024-01-15T14-30-00-000Z.sql");
      expect(result.localDirectory).toContain("postgresql");
      expect(result.localDirectory).toContain("mydb");
      expect(result.localDirectory).toContain("2024-01-15");
      expect(result.localPath).toContain("mydb-2024-01-15T14-30-00-000Z.sql");
      expect(result.objectKey).toBe(
        "backups/postgresql/mydb/2024-01-15/mydb-2024-01-15T14-30-00-000Z.sql",
      );
    });

    it("should generate correct paths for MySQL", () => {
      const result = createBackupPaths("mydb", "mysql", testDate);

      expect(result.objectKey).toBe(
        "backups/mysql/mydb/2024-01-15/mydb-2024-01-15T14-30-00-000Z.sql",
      );
    });

    it("should use current date when not provided", () => {
      const result = createBackupPaths("mydb", "postgresql");

      expect(result.backupDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it("should sanitize special characters in dbName", () => {
      const result = createBackupPaths("my-db_123", "postgresql", testDate);

      expect(result.fileName).toBe("my-db_123-2024-01-15T14-30-00-000Z.sql");
      expect(result.localDirectory).toContain("my-db_123");
    });

    it("should throw on invalid dbType", () => {
      expect(() => createBackupPaths("mydb", "oracle", testDate)).toThrow();
    });

    it("should throw on path traversal in dbName", () => {
      expect(() =>
        createBackupPaths("../mydb", "postgresql", testDate),
      ).toThrow();
    });

    it("should replace forward slash in dbName with hyphen", () => {
      const result = createBackupPaths("my/db", "postgresql", testDate);
      expect(result.fileName).toBe("my-db-2024-01-15T14-30-00-000Z.sql");
    });

    it("should replace backslash in dbName with hyphen", () => {
      const result = createBackupPaths("my\\db", "postgresql", testDate);
      expect(result.fileName).toBe("my-db-2024-01-15T14-30-00-000Z.sql");
    });

    it("should throw on null dbName", () => {
      expect(() => createBackupPaths(null, "postgresql", testDate)).toThrow();
    });

    it("should handle database name with dots", () => {
      const result = createBackupPaths("my.db.name", "postgresql", testDate);

      expect(result.fileName).toBe("my.db.name-2024-01-15T14-30-00-000Z.sql");
    });
  });
});
