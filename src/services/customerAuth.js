import webApi from './webApi';
import { getBrowserDeviceId, saveAuthToken } from './auth';

/**
 * Real CUSTOMER auth API — mounted at /customers (see api/routes/customers.js).
 * This is the single service layer every customer auth screen calls.
 *
 * Contracts confirmed against https://api.insanjo.com:
 *   GET  /customers/check-referral-code?code=…&email=…   → { valid, reason }
 *   POST /customers/check-email        { email }           → { exists, reason?, message? }
 *   POST /customers/request-otp { email, firstName, lastName, password, referralCode, policyAccepted, termsVersion }
 *   POST /customers/verify-otp         { email, otp }      → { token, username, email, publicId }
 *   POST /customers/resend-otp         { email }
 *   POST /customers/request-reset-link { email }           (emails a reset link)
 *   POST /customers/reset-password     { token, newPassword }
 *   POST /customers/google-login       { idToken }
 *   GET  /customers/profile            (Bearer token)
 *
 * NOT yet confirmed (shapes are read defensively, see normalizeSession):
 *   - /customers/login request body beyond { email, password } and its response
 *   - /customers/google-login response, and how it flags a brand-new user
 *   - /customers/profile response shape
 * There is no refresh or logout endpoint: the session is a bearer token.
 *
 * Every function resolves to plain data and rejects with an AuthError.
 */

/**
 * @typedef {Error & { userMessage: string, reason?: string, status?: number }} AuthError
 *
 * @typedef {Object} CustomerUser
 * @property {string} [firstName]
 * @property {string} [lastName]
 * @property {string} [username]
 * @property {string} [email]
 * @property {string} [publicId]
 *
 * @typedef {Object} CustomerSession
 * @property {string} token
 * @property {CustomerUser | null} user
 * @property {boolean} isNewUser  true when the server says the account was just created
 *
 * @typedef {Object} SignupPayload
 * @property {string} firstName
 * @property {string} lastName
 * @property {string} email
 * @property {string} password
 * @property {string | null} [referralCode]
 */

export const TERMS_VERSION = 'v1.0';

/** @returns {AuthError} */
function toUserError(err, fallback) {
  const message =
    err.response?.data?.message ||
    err.response?.data?.error?.message ||
    err.userMessage ||
    fallback;
  const error = new Error(message);
  error.userMessage = message;
  error.reason = err.response?.data?.reason;
  error.status = err.response?.status;
  return error;
}

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

/** Some routes wrap their payload in { data }, some don't. */
const unwrap = (res) => res?.data?.data ?? res?.data ?? {};

/**
 * Pulls a session out of a login / verify / google response without assuming
 * one exact shape. Returns null when the response carries no token.
 * @returns {CustomerSession | null}
 */
function normalizeSession(data) {
  const token = data?.token ?? data?.accessToken ?? data?.data?.token ?? null;
  if (!token) return null;

  const user =
    data.user ??
    data.customer ??
    (data.username || data.email || data.publicId
      ? {
          username: data.username,
          email: data.email,
          publicId: data.publicId,
          firstName: data.firstName,
          lastName: data.lastName,
        }
      : null);

  return {
    token,
    user,
    isNewUser: Boolean(data.isNewUser ?? data.newUser ?? data.created),
  };
}

/** Stores the token as a customer session. */
function persist(session) {
  saveAuthToken(session.token, 'customer');
  return session;
}

/** 1. Is this referral code real? (the system's "check".) */
export async function checkReferralCode(code, email) {
  try {
    const res = await webApi.get('/customers/check-referral-code', { params: { code, email } });
    return res.data; // { valid, reason }
  } catch (err) {
    throw toUserError(err, 'Could not verify your invite link. Please try again.');
  }
}

/** 2. Does a customer account already exist for this email? */
export async function checkEmail(email) {
  try {
    const res = await webApi.post('/customers/check-email', { email });
    return res.data; // { exists, reason?, message? }
  } catch (err) {
    throw toUserError(err, 'Could not check that email.');
  }
}

/** 3. Send the sign-up/activation OTP (stages account + referral on the server). */
export async function requestOTP(payload) {
  try {
    const res = await webApi.post('/customers/request-otp', payload);
    return res.data; // { message }
  } catch (err) {
    throw toUserError(err, 'Failed to send your verification code.');
  }
}

/** 4. Verify the OTP — creates the customer and returns a session token. */
export async function verifyOTP(email, otp) {
  try {
    const res = await webApi.post('/customers/verify-otp', { email, otp });
    return res.data; // { token, username, email, publicId }
  } catch (err) {
    throw toUserError(err, 'That code was incorrect or expired. Please request a new one.');
  }
}

/* ─────────────── Web customer auth flow ─────────────── */

/**
 * Email + password login. Stores the session on success.
 * @returns {Promise<CustomerSession>}
 */

export async function login(email, password) {
  let data;

  try {
    const res = await webApi.post('/customers/login', {
      email: normalizeEmail(email),
      password,
      deviceId: getBrowserDeviceId(),
      deviceInfo: {
        deviceType: 'DESKTOP',
        platform: 'web',
        browser: navigator.userAgent,
        deviceName: navigator.platform || 'Web Browser',
      },
    });

    data = unwrap(res);
  } catch (err) {
    const responseData = unwrap(err.response);
    
    // Preserve special authentication responses if the API returns
    // them with an error status.
    if (
      responseData?.requiresDeviceApproval ||
      responseData?.requiresReactivation
    ) {
      data = responseData;
    } else {
      const fallback = 'Incorrect email or password.';
      const error = toUserError(err, fallback);

      if (/invalid credentials/i.test(error.userMessage)) {
        error.userMessage = error.message = fallback;
      }

      throw error;
    }
  }

  if (data?.requiresDeviceApproval) {
    return {
      requiresDeviceApproval: true,
      approvalId: data.approvalId ?? data.approval?.id ?? null,
    };
  }

  if (data?.requiresReactivation) {
    return {
      requiresReactivation: true,
      email: data.email || data.user?.email || data.customer?.email || normalizeEmail(email),
    };
  }

  const session = normalizeSession(data);

  if (!session) {
    const message =
      data?.message || 'We couldn’t sign you in. Please try again.';

    throw Object.assign(new Error(message), {
      userMessage: message,
    });
  }

  return persist(session);
}


/**
 * Starts sign-up: checks the email is free, then has the server email an OTP.
 * @param {SignupPayload} payload
 */
export async function startSignup({ firstName, lastName, email, password, referralCode = null }) {
  const cleanEmail = normalizeEmail(email);

  try {
    const check = await checkEmail(cleanEmail);
    if (check?.exists && check?.reason !== 'reactivation_required') {
      const message = 'An account with this email already exists. Log in instead.';
      throw Object.assign(new Error(message), { userMessage: message, reason: 'exists' });
    }
  } catch (err) {
    if (err.reason === 'exists') throw err;
    // A failed pre-check isn't fatal: request-otp re-validates on the server.
  }

  return requestOTP({
    email: cleanEmail,
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    password,
    referralCode: referralCode || null,
    policyAccepted: true,
    termsVersion: TERMS_VERSION,
  });
}

/**
 * Finishes sign-up with the emailed code. Stores the session on success.
 * @returns {Promise<CustomerSession>}
 */
export async function completeSignup(email, otp) {
  const data = await verifyOTP(normalizeEmail(email), String(otp).trim());
  const session = normalizeSession(data);
  if (!session) {
    const message = 'Your account was created. Please log in to continue.';
    throw Object.assign(new Error(message), { userMessage: message, reason: 'no_token' });
  }
  return persist({ ...session, isNewUser: true });
}

/** Re-sends the sign-up code for a sign-up that is still in progress. */
export async function resendOTP(email) {
  try {
    const res = await webApi.post('/customers/resend-otp', { email: normalizeEmail(email) });
    return unwrap(res);
  } catch (err) {
    throw toUserError(err, 'Couldn’t resend the code. Please try again.');
  }
}

/**
 * Signs in (or up) with a Google ID token from Google Identity Services.
 * @param {string} idToken
 * @returns {Promise<CustomerSession>}
 */

export async function googleLogin(idToken) {
  let data;

  try {
    const res = await webApi.post('/customers/google-login', { idToken });
    data = unwrap(res);
  } catch (err) {
    const responseData = unwrap(err.response);

    if (responseData?.requiresDeviceApproval) {
      data = responseData;
    } else if (responseData?.requiresReactivation) {
      data = responseData;
    } else {
      throw toUserError(err, 'Google sign-in failed. Please try again.');
    }
  }

  if (data?.requiresDeviceApproval) {
    return {
      requiresDeviceApproval: true,
      approvalId: data.approvalId ?? data.approval?.id ?? null,
    };
  }

  if (data?.requiresReactivation) {
    return {
      requiresReactivation: true,
      email: data.email || data.user?.email || data.customer?.email || '',
    };
  }

  const session = normalizeSession(data);

  if (!session) {
    const message = data?.message || 'Google sign-in failed. Please try again.';

    throw Object.assign(new Error(message), {
      userMessage: message,
    });
  }

  return persist(session);
}


/** Emails a password-reset link (the link opens /customer/reset-password?token=…). */
export async function requestPasswordReset(email) {
  try {
    const res = await webApi.post('/customers/request-reset-link', { email: normalizeEmail(email) });
    return unwrap(res);
  } catch (err) {
    throw toUserError(err, 'Couldn’t send the reset link. Please try again.');
  }
}

/** Sets a new password using the token from the reset email. */
export async function resetPassword(token, newPassword) {
  try {
    const res = await webApi.post('/customers/reset-password', { token, newPassword });
    return unwrap(res);
  } catch (err) {
    throw toUserError(err, 'This reset link is invalid or has expired.');
  }
}

const REACTIVATE_PHRASE = 'REACTIVATE MY ACCOUNT';

/**
 * Sends a customer reactivation OTP.
 * Supports email/password and Google ID-token authentication.
 */
export async function sendCustomerReactivateOtp(params) {
  const body = {
    phrase: params.phrase || REACTIVATE_PHRASE,
  };

  if (params.idToken) {
    body.idToken = params.idToken;
  } else {
    body.email = normalizeEmail(params.email);
    body.password = params.password;
  }

  try {
    const res = await webApi.post(
      '/customers/reactivate-customer/request',
      body
    );

    return unwrap(res);
  } catch (err) {
    throw toUserError(
      err,
      'Failed to send the verification code. Please try again.'
    );
  }
}

/**
 * Completes customer account reactivation using the OTP request ID.
 */
export async function reactivateCustomerAccount({
  requestId,
  otp,
  phrase = REACTIVATE_PHRASE,
}) {
  try {
    const res = await webApi.post('/customers/reactivate-customer', {
      requestId,
      otp,
      phrase,
    });

    const data = unwrap(res);

    if (!data?.token && !data?.accessToken) {
      const message =
        data?.message || 'Your account was reactivated, but no session token was returned.';

      throw Object.assign(new Error(message), {
        userMessage: message,
      });
    }

    return persist({
      ...normalizeSession(data),
      isNewUser: false,
    });
  } catch (err) {
    if (err.userMessage) throw err;

    throw toUserError(
      err,
      'Failed to reactivate your account. Please try again.'
    );
  }
}