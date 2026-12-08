import webApi from './webApi';
import { getToken } from './auth';

/**
 * Signed-in CUSTOMER account API (Bearer token). Endpoints and payloads mirror
 * the Android app (services/customer.ts):
 *
 *   GET   /customers/profile
 *   PATCH /customers/profile                 { firstName, lastName, username }
 *   POST  /customers/link-google             { token: googleIdToken }
 *   POST  /customers/unlink-google
 *   PATCH /customers/change-password         { currentPassword, newPassword }
 *   POST  /customers/set-password            { token: sessionToken, newPassword }   (Google-only accounts)
 *   POST  /customers/{action}-account/request { email, phrase }  → emails an OTP (Google-only accounts)
 *   POST  /customers/{action}-account        { action, phrase, otp?, password? }
 *   POST  /customers/support                 { type: 'enquiry'|'complaint', subject, message }
 *   GET   /customers/support
 *
 * Every function resolves to plain data and rejects with an Error carrying
 * `userMessage` (the server's message when it sent one).
 */

export const ACCOUNT_PHRASES = {
  deactivate: 'DEACTIVATE MY ACCOUNT',
  delete: 'DELETE MY ACCOUNT',
};

function toUserError(err, fallback) {
  const message =
    err?.response?.data?.message || err?.response?.data?.error?.message || err?.userMessage || fallback;
  const error = new Error(message);
  error.userMessage = message;
  error.status = err?.response?.status;
  return error;
}

const unwrap = (res) => res?.data?.data ?? res?.data ?? {};

async function call(request, fallback) {
  try {
    return unwrap(await request());
  } catch (err) {
    throw toUserError(err, fallback);
  }
}

/**
 * How the account signs in: 'email' | 'google' | 'both'.
 * Google is "linked" for 'google' and 'both'; a password exists for 'email' and 'both'.
 */
export const getLoginMethod = (profile) => String(profile?.loginMethod || 'email').toLowerCase();

export const getProfile = () => call(() => webApi.get('/customers/profile'), 'Failed to load your profile.');

export const updateProfile = ({ firstName, lastName, username }) =>
  call(() => webApi.patch('/customers/profile', { firstName, lastName, username }), 'Failed to update your profile.');

export const linkGoogle = (idToken) =>
  call(() => webApi.post('/customers/link-google', { token: idToken }), 'Google account linking failed. Please try again.');

export const unlinkGoogle = () =>
  call(() => webApi.post('/customers/unlink-google'), 'Failed to unlink your Google account.');

export const changePassword = ({ currentPassword, newPassword }) =>
  call(
    () => webApi.patch('/customers/change-password', { currentPassword, newPassword }),
    'Failed to change password.',
  );

export const setPassword = (newPassword) =>
  call(() => webApi.post('/customers/set-password', { token: getToken(), newPassword }), 'Failed to set password.');

/** Emails a verification code before deactivating/deleting a Google-only account. */
export const sendAccountActionOtp = (email, action) =>
  call(
    () => webApi.post(`/customers/${action}-account/request`, { email, phrase: ACCOUNT_PHRASES[action] }),
    "Couldn't send the verification code. Please try again.",
  );

/** Deactivates or permanently deletes the account. Pass `password`, or `otp` for Google-only accounts. */
export const performAccountAction = ({ action, otp, password }) =>
  call(
    () =>
      webApi.post(`/customers/${action}-account`, {
        action,
        phrase: ACCOUNT_PHRASES[action],
        otp: otp || undefined,
        password: password || undefined,
      }),
    'Failed to complete the account action. Please try again later.',
  );

export const submitSupportMessage = ({ type, subject, message }) =>
  call(
    () => webApi.post('/customers/support', { type, subject, message }),
    'An error occurred while submitting your message. Please try again.',
  );

export async function fetchSupportMessages() {
  const data = await call(
    () => webApi.get('/customers/support'),
    'An error occurred while fetching your messages. Please try again.',
  );
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.messages) ? data.messages : Array.isArray(data?.items) ? data.items : [];
}
