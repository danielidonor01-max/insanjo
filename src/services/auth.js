
import webApi from "./webApi";

const TOKEN_KEY = "authToken";
const ROLE_KEY = "authRole";
const DEVICE_ID_KEY = "insanjoBrowserDeviceId";

export const REACTIVATE_PHRASE = "REACTIVATE MY ACCOUNT";

const VALID_ROLES = ["vendor", "customer"];

function normalizeRole(role) {
  return VALID_ROLES.includes(role) ? role : "vendor";
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

/** @returns {"vendor" | "customer"} */
export function getSessionRole() {
  try {
    return normalizeRole(localStorage.getItem(ROLE_KEY));
  } catch {
    return "vendor";
  }
}

function setToken(token, role = "vendor") {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(ROLE_KEY, normalizeRole(role));
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(ROLE_KEY);
    }
  } catch {
    // Storage may be unavailable.
  }
}

export function saveAuthToken(token, role = "vendor") {
  if (!token) {
    throw new Error("Authentication token is required.");
  }

  setToken(token, role);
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

export async function checkEmail(email) {
  return post("/pages/check-email", {
    email: email.trim().toLowerCase(),
  });
}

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

export async function verifyOtp({ email, otp }) {
  return post("/pages/verify-otp", {
    email: email.trim().toLowerCase(),
    otp: String(otp).trim(),
  });
}

export async function resendOtp(email) {
  return post("/pages/resend-otp", {
    email: email.trim().toLowerCase(),
  });
}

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

  if (response.requiresDeviceApproval || response.requiresReactivation) {
    return {
      ...response,
      token: null,
      user: null,
    };
  }

  if (response.token) {
    setToken(response.token, "vendor");
  }

  return {
    ...response,
    user: response.user ?? null,
  };
}

export async function getDeviceApprovalStatus(approvalId) {
  if (!approvalId) {
    throw new Error("Missing device approval ID.");
  }

  return get(
    `/device-approvals/${encodeURIComponent(approvalId)}/status`
  );
}

export function completeDeviceApproval({
  token,
  deviceId,
  user,
  role = "vendor",
}) {
  if (!token) {
    throw new Error(
      "The approval response did not contain an authentication token."
    );
  }

  if (!VALID_ROLES.includes(role)) {
    throw new Error("Invalid account type for device verification.");
  }

  // Persist the token and its account role together.
  setToken(token, role);

  if (deviceId) {
    try {
      localStorage.setItem(DEVICE_ID_KEY, deviceId);
    } catch {
      // Storage may be unavailable.
    }
  }

  return user ?? null;
}

export async function sendReactivateOtp(params) {
  const body = {
    phrase: params.phrase || REACTIVATE_PHRASE,
  };

  if (params.idToken) {
    body.idToken = params.idToken;
  } else {
    body.email = params.email?.trim().toLowerCase();
    body.password = params.password;
  }

  return post("/pages/reactivate-vendor/request", body);
}

export async function reactivateAccount({
  requestId,
  otp,
  phrase = REACTIVATE_PHRASE,
}) {
  if (!requestId) {
    throw new Error("Missing reactivation request ID.");
  }

  return post("/pages/reactivate-vendor", {
    requestId,
    otp: String(otp).trim(),
    phrase,
  });
}

export async function googleLogin(idToken) {
  if (!idToken) {
    throw new Error("Google authentication token is required.");
  }

  const response = await post("/pages/google-login", {
    idToken,
    deviceId: getBrowserDeviceId(),
    deviceInfo: {
      deviceType: "DESKTOP",
      platform: "web",
      browser: navigator.userAgent,
      deviceName: navigator.platform || "Web Browser",
    },
  });

  if (response.requiresDeviceApproval || response.requiresReactivation) {
    return {
      ...response,
      token: null,
      user: null,
    };
  }

  if (response.token) {
    setToken(response.token, "vendor");
  }

  return {
    ...response,
    user: response.user ?? null,
  };
}

export async function fetchCurrentUser(role = getSessionRole()) {
  const sessionRole = normalizeRole(role);

  const response = await get(
    sessionRole === "customer"
      ? "/customers/profile"
      : "/pages/profile"
  );

  return {
    user:
      response?.user ??
      response?.data?.user ??
      response,
  };
}

export async function requestPasswordReset(email) {
  return post("/pages/request-reset-link", {
    email: email.trim().toLowerCase(),
  });
}

export async function fetchReferrals() {
  return [];
}

export const isDemoAuth = false;

export async function linkGoogle(idToken) {
  if (!idToken) {
    throw new Error("Google authentication token is required.");
  }

  return post("/pages/link-google", {
    token: idToken,
  });
}

export async function unlinkGoogle() {
  return post("/pages/unlink-google", {});
}
