import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

describe("config/env", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    // Reset modules to re-validate env
    vi.resetModules();
  });

  afterEach(() => {
    vi.resetModules();
  });

  const requireConfigEnv = () => {
    // Clear require cache for this module
    const modulePath = require.resolve("../../src/config/env");
    delete require.cache[modulePath];
    return require("../../src/config/env");
  };

  it("should not throw when all required variables are set", () => {
    expect(() => requireConfigEnv()).not.toThrow();
  });

  it("should throw when DB_HOST is missing", () => {
    delete process.env.DB_HOST;
    expect(() => requireConfigEnv()).toThrow(/DB_HOST/);
    // Restore
    process.env.DB_HOST = "localhost";
  });

  it("should throw when DB_NAME is missing", () => {
    delete process.env.DB_NAME;
    expect(() => requireConfigEnv()).toThrow(/DB_NAME/);
    process.env.DB_NAME = "testdb";
  });

  it("should throw when DB_USER is missing", () => {
    delete process.env.DB_USER;
    expect(() => requireConfigEnv()).toThrow(/DB_USER/);
    process.env.DB_USER = "testuser";
  });

  it("should throw when DB_PASSWORD is missing", () => {
    delete process.env.DB_PASSWORD;
    expect(() => requireConfigEnv()).toThrow(/DB_PASSWORD/);
    process.env.DB_PASSWORD = "testpass";
  });

  it("should throw when RD_HOST is missing", () => {
    delete process.env.RD_HOST;
    expect(() => requireConfigEnv()).toThrow(/RD_HOST/);
    process.env.RD_HOST = "localhost";
  });

  it("should throw when DO_SPACES_KEY is missing", () => {
    delete process.env.DO_SPACES_KEY;
    expect(() => requireConfigEnv()).toThrow(/DO_SPACES_KEY/);
    process.env.DO_SPACES_KEY = "testkey";
  });

  it("should throw when DO_SPACES_SECRET is missing", () => {
    delete process.env.DO_SPACES_SECRET;
    expect(() => requireConfigEnv()).toThrow(/DO_SPACES_SECRET/);
    process.env.DO_SPACES_SECRET = "testsecret";
  });

  it("should throw when DO_SPACES_BUCKET is missing", () => {
    delete process.env.DO_SPACES_BUCKET;
    expect(() => requireConfigEnv()).toThrow(/DO_SPACES_BUCKET/);
    process.env.DO_SPACES_BUCKET = "testbucket";
  });

  it("should throw when DO_SPACES_REGION is missing", () => {
    delete process.env.DO_SPACES_REGION;
    expect(() => requireConfigEnv()).toThrow(/DO_SPACES_REGION/);
    process.env.DO_SPACES_REGION = "nyc3";
  });

  it("should throw when DO_SPACES_ENDPOINT is missing", () => {
    delete process.env.DO_SPACES_ENDPOINT;
    expect(() => requireConfigEnv()).toThrow(/DO_SPACES_ENDPOINT/);
    process.env.DO_SPACES_ENDPOINT = "nyc3.digitaloceanspaces.com";
  });

  it("should throw on invalid DATABASE_CONNECTION", () => {
    process.env.DATABASE_CONNECTION = "oracle";
    expect(() => requireConfigEnv()).toThrow(/DATABASE_CONNECTION/);
    process.env.DATABASE_CONNECTION = "postgresql";
  });

  it("should throw on DB_NAME with path traversal", () => {
    process.env.DB_NAME = "../etc/passwd";
    expect(() => requireConfigEnv()).toThrow(
      /DB_NAME contains invalid characters/,
    );
    process.env.DB_NAME = "testdb";
  });

  it("should throw on DB_NAME with forward slash", () => {
    process.env.DB_NAME = "my/db";
    expect(() => requireConfigEnv()).toThrow(
      /DB_NAME contains invalid characters/,
    );
    process.env.DB_NAME = "testdb";
  });

  it("should throw on DB_NAME with backslash", () => {
    process.env.DB_NAME = "my\\db";
    expect(() => requireConfigEnv()).toThrow(
      /DB_NAME contains invalid characters/,
    );
    process.env.DB_NAME = "testdb";
  });

  it("should accept mysql as DATABASE_CONNECTION", () => {
    process.env.DATABASE_CONNECTION = "mysql";
    expect(() => requireConfigEnv()).not.toThrow();
    process.env.DATABASE_CONNECTION = "postgresql";
  });

  it("should use default DB_PORT as 5432 when database is postgresql", () => {
    process.env.DATABASE_CONNECTION = "postgresql";
    delete process.env.DB_PORT;
    const env = requireConfigEnv();
    expect(env.DB_PORT).toBe("5432");
    process.env.DB_PORT = "5432";
  });

  it("should use default RD_PORT as 6379", () => {
    delete process.env.RD_PORT;
    const env = requireConfigEnv();
    expect(env.RD_PORT).toBe(6379);
    process.env.RD_PORT = "6379";
  });

  it("should export all expected environment variables", () => {
    const env = requireConfigEnv();
    expect(env.DB_HOST).toBe("localhost");
    expect(env.DB_USER).toBe("testuser");
    expect(env.DB_PASSWORD).toBe("testpass");
    expect(env.DB_NAME).toBe("testdb");
    expect(env.RD_HOST).toBe("localhost");
    expect(env.DO_SPACES_KEY).toBe("testkey");
    expect(env.DO_SPACES_SECRET).toBe("testsecret");
    expect(env.DO_SPACES_BUCKET).toBe("testbucket");
    expect(env.DO_SPACES_REGION).toBe("nyc3");
    expect(env.DO_SPACES_ENDPOINT).toBe("nyc3.digitaloceanspaces.com");
  });
});
