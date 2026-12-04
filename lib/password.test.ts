import { describe, expect, it } from "vitest";
import {
  generateTempPassword,
  passwordErrorMessage,
  TEMP_PASSWORD_ALPHABET,
  TEMP_PASSWORD_LENGTH,
  validatePasswordChange,
} from "./password";

describe("passwordErrorMessage", () => {
  it.each([
    [
      { error: "PASSWORD_TOO_SHORT", minimumLength: 10 },
      "Password must be at least 10 characters",
    ],
    [
      { error: "PASSWORD_TOO_LONG", maximumLength: 256 },
      "Password must be at most 256 characters",
    ],
    [
      { error: "PASSWORD_TOO_COMMON" },
      "This password is too common. Please choose a different one",
    ],
    [
      { error: "PASSWORD_HAS_SURROUNDING_WHITESPACE" },
      "Password can't start or end with whitespace",
    ],
    [
      { error: "RATE_LIMITED", retryAfterMs: 1500 },
      "Too many attempts. Try again in 2s",
    ],
  ] as const)("maps %o", (userError, expected) => {
    expect(passwordErrorMessage(userError)).toBe(expected);
  });
});

describe("validatePasswordChange", () => {
  const ok = {
    currentPassword: "old-password-1",
    newPassword: "brand-new-pass",
    confirmPassword: "brand-new-pass",
  };

  it("accepts a valid change", () => {
    expect(validatePasswordChange(ok, 10)).toEqual({});
  });

  it("requires every field", () => {
    expect(
      validatePasswordChange(
        { currentPassword: "", newPassword: "", confirmPassword: "" },
        10,
      ),
    ).toEqual({
      currentPassword: "Current password is required",
      newPassword: "New password is required",
      confirmPassword: "Confirm your new password",
    });
  });

  it("rejects a short new password", () => {
    expect(
      validatePasswordChange(
        { ...ok, newPassword: "short", confirmPassword: "short" },
        10,
      ),
    ).toEqual({
      newPassword: "Password must be at least 10 characters",
    });
  });

  it("rejects a mismatched confirmation", () => {
    expect(
      validatePasswordChange({ ...ok, confirmPassword: "brand-new-pasS" }, 10),
    ).toEqual({
      confirmPassword: "Passwords don't match",
    });
  });

  it("rejects reusing the current password", () => {
    expect(
      validatePasswordChange(
        {
          currentPassword: ok.newPassword,
          newPassword: ok.newPassword,
          confirmPassword: ok.newPassword,
        },
        10,
      ),
    ).toEqual({
      newPassword: "New password must be different from the current one",
    });
  });
});

describe("generateTempPassword", () => {
  const cryptoBytes = (n: number) => crypto.getRandomValues(new Uint8Array(n));

  it("returns a password of the fixed length from the alphabet", () => {
    const password = generateTempPassword(cryptoBytes);
    expect(password).toHaveLength(TEMP_PASSWORD_LENGTH);
    for (const char of password) expect(TEMP_PASSWORD_ALPHABET).toContain(char);
  });

  it("skips bytes that would bias the alphabet", () => {
    const limit = 256 - (256 % TEMP_PASSWORD_ALPHABET.length);
    let call = 0;
    const bytes = () =>
      call++ === 0
        ? new Uint8Array(TEMP_PASSWORD_LENGTH).fill(limit)
        : new Uint8Array(TEMP_PASSWORD_LENGTH).fill(1);
    expect(generateTempPassword(bytes)).toBe(
      TEMP_PASSWORD_ALPHABET[1].repeat(TEMP_PASSWORD_LENGTH),
    );
  });

  it("is different each time", () => {
    expect(generateTempPassword(cryptoBytes)).not.toBe(
      generateTempPassword(cryptoBytes),
    );
  });
});
