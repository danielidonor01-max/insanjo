import { Navigate, useLocation } from "react-router-dom";
import { useAuthContext } from "../context/AuthContext";

/** Where each audience signs in. */
export const LOGIN_PATH = {
  vendor: "/login",
  customer: "/customer/login",
};

/**
 * Renders children only for a signed-in user of the given role; otherwise
 * redirects to that role's login with ?next= so they come back here after.
 * `role` defaults to "vendor" so existing vendor routes behave as before.
 */
export default function ProtectedRoute({ children, role = "vendor" }) {
  const { status, isAuthenticated, role: sessionRole } = useAuthContext();
  const location = useLocation();

  if (status === "loading") {
    if (role === "customer") {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-auth-bg" role="status">
          <span className="sr-only">Loading…</span>
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-auth-line border-t-auth-primary" />
        </div>
      );
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-accent" />
          <p className="text-sm text-muted">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || sessionRole !== role) {
    const next = `${location.pathname}${location.search}${location.hash}`;

    return (
      <Navigate
        to={`${LOGIN_PATH[role] || LOGIN_PATH.vendor}?next=${encodeURIComponent(next)}`}
        replace
      />
    );
  }

  return children;
}
