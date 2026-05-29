/**
 * @fileoverview Environment variable validation utilities.
 * @module utils/env
 */

/**
 * Validates that required environment variables are present.
 * Throws early at startup with specific missing keys rather than failing
 * later with vague connection or authentication errors.
 * @param {string} label - Human-readable label for the group of variables (e.g., "Redis", "PostgreSQL").
 * @param {Object} values - Object mapping variable names to their values.
 * @returns {void} If all required variables are present.
 * @throws {Error} If any required variables are missing or empty.
 */
function assertRequiredEnv(label, values) {
  const missingEnv = Object.entries(values)
    .filter(([, value]) => !value)
    .map(([name]) => name);

  if (missingEnv.length > 0) {
    throw new Error(
      `Missing ${label} environment variables: ${missingEnv.join(", ")}`,
    );
  }
}

/**
 * Validates required environment variables are present.
 * @function assertRequiredEnv
 * @param {string} label - Group label for error messages.
 * @param {Object} values - Key-value pairs of env var names and values.
 * @throws {Error} Throws if any required variables are missing or empty.
 */

module.exports = {
  assertRequiredEnv,
};
