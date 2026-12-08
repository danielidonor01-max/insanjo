export function getSafeNext(searchParams, fallback = '/vendor/dashboard') {
  const next = searchParams.get('next') || '';

  return next.startsWith('/') && !next.startsWith('//')
    ? next
    : fallback;
}

/** Carry ?next= across the login <-> signup links. */
export function withNext(path, searchParams) {
  const next = searchParams.get('next');
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}
/*
 * One-time message for the login page after signing out ("You've been signed
 * out.", "Your account has been deactivated."…). Kept in sessionStorage because
 * signing out also makes ProtectedRoute redirect to login, which can replace
 * the navigation that carried the message in router state.
 */
const AUTH_NOTICE_KEY = 'authNotice';

export function setAuthNotice(message) {
  try {
    if (message) sessionStorage.setItem(AUTH_NOTICE_KEY, message);
  } catch {
    /* storage unavailable: the router-state notice still works */
  }
}

/** Returns the pending notice (if any) and clears it. */
export function takeAuthNotice() {
  try {
    const message = sessionStorage.getItem(AUTH_NOTICE_KEY) || '';
    sessionStorage.removeItem(AUTH_NOTICE_KEY);
    return message;
  } catch {
    return '';
  }
}
