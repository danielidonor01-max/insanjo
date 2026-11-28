
import webApi from "./webApi";

const TOKEN_KEY = "authToken";
const DEVICE_ID_KEY = "insanjoBrowserDeviceId";

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

function setToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // storage may be unavailable
  }
}

export function logout() {
  setToken("");
}

function unwrap(response) {
  return response?.data?.data ?? response?.data ?? {};
}

function createUserError(error, fallback) {
  const message =
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.userMessage ||
    error?.message ||
    fallback;

  const result = new Error(message);
  result.userMessage = message;
  result.status = error?.response?.status;
  result.data = error?.response?.data;

  return result;
}

async function post(url, payload) {
  try {
    const response = await webApi.post(url, payload);
    return unwrap(response);
  } catch (error) {
    throw createUserError(error, "Something went wrong. Please try again.");
  }
}

async function get(url, config) {
  try {
    const response = await webApi.get(url, config);
    return unwrap(response);
  } catch (error) {
    throw createUserError(error, "Something went wrong. Please try again.");
  }
}

/**
 * Generate and persist a stable browser device ID.
 */
export function getBrowserDeviceId() {
  try {
    let deviceId = localStorage.getItem(DEVICE_ID_KEY);

    if (!deviceId) {
      deviceId =
        globalThis.crypto?.randomUUID?.() ||
        `web-${Date.now()}-${Math.random().toString(36).slice(2)}`;

      localStorage.setItem(DEVICE_ID_KEY, deviceId);
    }

    return deviceId;
  } catch {
    return `web-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

/**
 * Check whether an email is already registered.
 */
export async function checkEmail(email) {
  return post("/pages/check-email", {
    email: email.trim().toLowerCase(),
  });
}

/**
 * Validate a referral code.
 */
export async function checkReferralCode(code, email) {
  const response = await get("/pages/check-referral-code", {
    params: {
      code: code.trim().toUpperCase(),
      email: email.trim().toLowerCase(),
    },
  });

  return typeof response.valid === "boolean"
    ? response.valid
    : Boolean(response.data?.valid ?? response.valid);
}

/**
 * Request an OTP for a new vendor account.
 */
export async function requestOtp({
  firstName,
  lastName,
  email,
  password,
  referredBy = null,
}) {
  return post("/pages/request-otp", {
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: email.trim().toLowerCase(),
    password,
    referredBy: referredBy || null,
    policyAccepted: true,
  });
}

/**
 * Verify registration OTP.
 */
export async function verifyOtp({ email, otp }) {
  return post("/pages/verify-otp", {
    email: email.trim().toLowerCase(),
    otp: String(otp).trim(),
  });
}

/**
 * Resend registration OTP.
 */
export async function resendOtp(email) {
  return post("/pages/resend-otp", {
    email: email.trim().toLowerCase(),
  });
}

/**
 * Browser login.
 *
 * Device approval responses are returned without saving a token.
 * The token is saved only after normal login or approval.
 */
export async function login(identifier, password) {
  const value = identifier.trim();
  const isEmail = value.includes("@");

  const response = await post("/pages/login", {
    [isEmail ? "email" : "username"]: isEmail
      ? value.toLowerCase()
      : value,
    password,
    deviceId: getBrowserDeviceId(),
    deviceInfo: {
      deviceType: "DESKTOP",
      platform: "web",
      browser: navigator.userAgent,
      deviceName: navigator.platform || "Web Browser",
    },
  });

  if (
    response.requiresDeviceApproval ||
    response.requiresReactivation
  ) {
    return {
      ...response,
      token: null,
      user: null,
    };
  }

  if (response.token) {
    setToken(response.token);
  }

  return {
    ...response,
    user: response.user ?? null,
  };
}

/**
 * Check the status of a pending device approval.
 */
export async function getDeviceApprovalStatus(approvalId) {
  if (!approvalId) {
    throw new Error("Missing device approval ID.");
  }

  return get(
    `/device-approvals/${encodeURIComponent(approvalId)}/status`
  );
}

/**
 * Save the session after the new device has been approved.
 */
export function completeDeviceApproval({ token, deviceId, user }) {
  if (!token) {
    throw new Error("The approval response did not contain an authentication token.");
  }

  setToken(token);

  if (deviceId) {
    try {
      localStorage.setItem(DEVICE_ID_KEY, deviceId);
    } catch {
      // storage may be unavailable
    }
  }

  return user ?? null;
}

/**
 * Get the currently authenticated user's profile.
 */
export async function fetchCurrentUser() {
  const response = await get("/pages/profile");

  return {
    user:
      response.user ??
      response.data?.user ??
      response.data ??
      response,
  };
}


/**
 * Request a password reset link.
 */
export async function requestPasswordReset(email) {
  return post("/pages/request-reset-link", {
    email: email.trim().toLowerCase(),
  });
}


/**
 * Referral endpoint has not yet been confirmed.
 */
export async function fetchReferrals() {
  return [];
}

export const isDemoAuth = false;
