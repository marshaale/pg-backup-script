import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe("utils/logger", () => {
  const testLogDir = path.join(process.cwd(), "logs-test");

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

  it("should export logger object with info and error methods", () => {
    const { logger } = require("../../src/utils/logger");
    expect(logger).toHaveProperty("info");
    expect(logger).toHaveProperty("error");
    expect(typeof logger.info).toBe("function");
    expect(typeof logger.error).toBe("function");
  });

  it("should export LOG_DIR constant", () => {
    const { LOG_DIR } = require("../../src/utils/logger");
    expect(LOG_DIR).toBeDefined();
    expect(typeof LOG_DIR).toBe("string");
  });
});

describe("logger functions", () => {
  describe("getLogFileName", () => {
    it("should generate filename with prefix and date", () => {
      const { logger } = require("../../src/utils/logger");
      const prefix = "backup";
      const date = new Date().toISOString().split("T")[0];
      // This is an indirect test since getLogFileName is not exported
      // But we can verify the logger works by checking it doesn't throw
      expect(() => logger.info(prefix, "test message")).not.toThrow();
    });
  });

  describe("logger.info", () => {
    it("should write info log without throwing", async () => {
      const { logger } = require("../../src/utils/logger");
      await logger.info("test-prefix", "test message");
      // No error means success
    });

    it("should handle empty message", async () => {
      const { logger } = require("../../src/utils/logger");
      await logger.info("test-prefix", "");
    });
  });

  describe("logger.error", () => {
    it("should write error log with string error", async () => {
      const { logger } = require("../../src/utils/logger");
      await logger.error("test-prefix", "error message", "some error");
    });

    it("should write error log with Error object", async () => {
      const { logger } = require("../../src/utils/logger");
      const error = new Error("test error message");
      await logger.error("test-prefix", "error message", error);
    });

    it("should handle error without second parameter", async () => {
      const { logger } = require("../../src/utils/logger");
      await logger.error("test-prefix", "error message");
    });

    it("should handle empty error message", async () => {
      const { logger } = require("../../src/utils/logger");
      await logger.error("test-prefix", "", new Error(""));
    });
  });
});
