/**
 * Field validators shared by every auth form (customer now, vendor later).
 * Each returns an error string, or "" when the value is valid.
 */

const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SPECIAL_CHAR = /[!@#$%^&*(),.?":{}|<>_\-~`[\]\\/;'+=\s]/;

/** Same rules as components/PasswordStrength (used across the site). */
export const PASSWORD_RULES = [
  { key: 'length', label: 'At least 8 characters', test: (pw) => pw.length >= 8 },
  { key: 'upper', label: 'One uppercase letter', test: (pw) => /[A-Z]/.test(pw) },
  { key: 'lower', label: 'One lowercase letter', test: (pw) => /[a-z]/.test(pw) },
  { key: 'number', label: 'One number', test: (pw) => /\d/.test(pw) },
  { key: 'special', label: 'One special character', test: (pw) => SPECIAL_CHAR.test(pw) },
];

export function validateEmail(value) {
  const email = String(value || '').trim();
  if (!email) return 'Please enter your email.';
  if (!EMAIL_FORMAT.test(email)) return 'Please enter a valid email address.';
  return '';
}

/** For logging in: only presence is checked. */
export function validatePassword(value) {
  return value ? '' : 'Please enter your password.';
}

/** For choosing a password: every rule must pass. */
export function validateNewPassword(value) {
  if (!value) return 'Please create a password.';
  const failed = PASSWORD_RULES.find((rule) => !rule.test(value));
  return failed ? `Password needs ${failed.label.toLowerCase()}.` : '';
}

export function validateConfirmPassword(value, password) {
  if (!value) return 'Please confirm your password.';
  if (value !== password) return 'Passwords do not match.';
  return '';
}

export function validateRequired(value, label) {
  return String(value || '').trim() ? '' : `Please enter your ${label}.`;
}

export function validateOtp(value, length = 6) {
  const code = String(value || '');
  if (!code) return `Please enter the ${length}-digit code.`;
  if (!new RegExp(`^\\d{${length}}$`).test(code)) return `The code must be ${length} digits.`;
  return '';
}
