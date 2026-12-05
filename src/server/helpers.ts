import crypto from "node:crypto";

/**
 * Validate and trim a user-provided text string.
 */
export function validateTextInput(
  text: unknown,
  maxLength: number,
  fieldName = "Input",
): { isValid: boolean; cleanedText: string; errorMessage: string } {
  if (text === null || text === undefined || typeof text !== "string") {
    return {
      isValid: false,
      cleanedText: "",
      errorMessage: `${fieldName} must be a valid text string.`,
    };
  }

  const cleaned = text.trim();
  if (!cleaned) {
    return {
      isValid: false,
      cleanedText: "",
      errorMessage: `${fieldName} cannot be empty.`,
    };
  }

  if (cleaned.length > maxLength) {
    return {
      isValid: false,
      cleanedText: "",
      errorMessage: `${fieldName} exceeds the maximum allowed length of ${maxLength} characters.`,
    };
  }

  return { isValid: true, cleanedText: cleaned, errorMessage: "" };
}

/**
 * Return a SHA-256 hex digest for privacy-preserving scan references.
 */
export function hashInputSha256(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

/**
 * Return a short prefix of the SHA-256 hash for compact UI display.
 */
export function shortHashReference(value: string, length = 12): string {
  return hashInputSha256(value).slice(0, length);
}

/**
 * Return the current UTC timestamp in ISO-8601 format (seconds precision).
 */
export function utcTimestampIso(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "+00:00");
}
