import { describe, it, expect } from "vitest";

const { assertRequiredEnv } = await import("../../src/utils/env");

describe("utils/env", () => {
  describe("assertRequiredEnv", () => {
    it("should not throw when all variables are present", () => {
      expect(() => assertRequiredEnv("Test", { key: "value" })).not.toThrow();
    });

    it("should not throw with non-empty string values", () => {
      expect(() =>
        assertRequiredEnv("Test", { a: "abc", b: "123" }),
      ).not.toThrow();
    });

    it("should throw when single variable is empty", () => {
      expect(() => assertRequiredEnv("Test", { key: "" })).toThrow(
        "Missing Test environment variables: key",
      );
    });

    it("should throw when multiple variables are empty", () => {
      expect(() => assertRequiredEnv("Test", { a: "", b: "" })).toThrow(
        "Missing Test environment variables: a, b",
      );
    });

    it("should throw when variable is null", () => {
      expect(() => assertRequiredEnv("Test", { key: null })).toThrow(
        "Missing Test environment variables: key",
      );
    });

    it("should throw when variable is undefined", () => {
      expect(() => assertRequiredEnv("Test", { key: undefined })).toThrow(
        "Missing Test environment variables: key",
      );
    });

    it("should handle mixed valid and invalid values", () => {
      expect(() =>
        assertRequiredEnv("Test", { valid: "value", invalid: "" }),
      ).toThrow("Missing Test environment variables: invalid");
    });

    it("should throw with empty object", () => {
      expect(() => assertRequiredEnv("Test", {})).not.toThrow();
    });

    it("should throw with only falsy values", () => {
      expect(() => assertRequiredEnv("Test", { a: 0, b: false })).toThrow(
        "Missing Test environment variables: a, b",
      );
    });
  });
});
