export type PasswordUserError =
  | { error: "PASSWORD_TOO_SHORT"; minimumLength: number }
  | { error: "PASSWORD_TOO_LONG"; maximumLength: number }
  | { error: "PASSWORD_TOO_COMMON" }
  | { error: "PASSWORD_HAS_SURROUNDING_WHITESPACE" }
  | { error: "RATE_LIMITED"; retryAfterMs: number };

export function passwordErrorMessage(userError: PasswordUserError): string {
  switch (userError.error) {
    case "PASSWORD_TOO_SHORT":
      return `Password must be at least ${userError.minimumLength} characters`;
    case "PASSWORD_TOO_LONG":
      return `Password must be at most ${userError.maximumLength} characters`;
    case "PASSWORD_TOO_COMMON":
      return "This password is too common. Please choose a different one";
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "Password can't start or end with whitespace";
    case "RATE_LIMITED":
      return `Too many attempts. Try again in ${Math.ceil(userError.retryAfterMs / 1000)}s`;
  }
}

export type PasswordChangeFields = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export function validatePasswordChange(
  fields: PasswordChangeFields,
  minLength: number,
): Partial<Record<keyof PasswordChangeFields, string>> {
  const errors: Partial<Record<keyof PasswordChangeFields, string>> = {};
  if (!fields.currentPassword)
    errors.currentPassword = "Current password is required";
  if (!fields.newPassword) {
    errors.newPassword = "New password is required";
  } else if (fields.newPassword.length < minLength) {
    errors.newPassword = `Password must be at least ${minLength} characters`;
  } else if (fields.newPassword === fields.currentPassword) {
    errors.newPassword = "New password must be different from the current one";
  }
  if (!fields.confirmPassword) {
    errors.confirmPassword = "Confirm your new password";
  } else if (
    fields.newPassword &&
    fields.confirmPassword !== fields.newPassword
  ) {
    errors.confirmPassword = "Passwords don't match";
  }
  return errors;
}

// No 0/O/1/l/I: admins read temp passwords out to people.
export const TEMP_PASSWORD_ALPHABET =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
export const TEMP_PASSWORD_LENGTH = 16;

export function generateTempPassword(
  randomBytes: (n: number) => Uint8Array,
): string {
  const size = TEMP_PASSWORD_ALPHABET.length;
  // Rejection sampling: bytes at or above `limit` would bias `% size`.
  const limit = 256 - (256 % size);
  let password = "";
  while (password.length < TEMP_PASSWORD_LENGTH) {
    for (const byte of randomBytes(TEMP_PASSWORD_LENGTH)) {
      if (byte < limit && password.length < TEMP_PASSWORD_LENGTH) {
        password += TEMP_PASSWORD_ALPHABET[byte % size];
      }
    }
  }
  return password;
}
