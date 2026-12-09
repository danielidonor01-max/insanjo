
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import * as auth from "../services/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // "vendor" | "customer": which audience the current session belongs to.
  const [role, setRole] = useState(() => auth.getSessionRole());

  const [status, setStatus] = useState(() =>
    auth.getToken() ? "loading" : "anonymous"
  );

  useEffect(() => {
    if (status !== "loading") return;

    let cancelled = false;

    auth
      .fetchCurrentUser()
      .then((result) => {
        if (cancelled) return;

        const currentUser = result?.user ?? null;

       

        if (currentUser) {
          setUser(currentUser);
          setStatus("authenticated");
        } else {
          auth.logout();
          setUser(null);
          setStatus("anonymous");
        }
      })
      .catch(() => {
        if (cancelled) return;

        auth.logout();
        setUser(null);
        setStatus("anonymous");
      });

    return () => {
      cancelled = true;
    };
  }, [status]);

  const signIn = useCallback((nextUser, nextRole = "vendor") => {
    if (!nextUser) return;

    setUser(nextUser);
    setRole(nextRole);
    setStatus("authenticated");
  }, []);

  /**
   * Adopt a session whose token a role's auth service has already stored
   * (e.g. customerAuth.login). Prefers the full profile; falls back to the
   * user object the login response carried.
   */
  const startSession = useCallback(
    async ({ user: sessionUser = null, role: sessionRole }) => {
      let nextUser = sessionUser;

      try {
        const profile = await auth.fetchCurrentUser(sessionRole);
        nextUser = profile?.user ?? sessionUser;
      } catch {
        nextUser = sessionUser;
      }

      // The token is valid even if the profile call failed; keep the user signed in.
      signIn(nextUser || {}, sessionRole);
      return nextUser;
    },
    [signIn]
  );

  const login = useCallback(
    async (identifier, password) => {
      const result = await auth.login(identifier, password);

      if (result?.requiresReactivation) {
        auth.logout();
        setUser(null);
        setStatus("anonymous");
        return result;
      }

      if (result?.requiresDeviceApproval) {
        auth.logout();
        setUser(null);
        setStatus("anonymous");

        return {
          ...result,
          approvalId:
            result.approvalId ??
            result.approval?.id ??
            null,
        };
      }

      if (!result?.user || !result?.token) {
        auth.logout();
        setUser(null);
        setStatus("anonymous");
        return result;
      }

      signIn(result.user, "vendor");

      return result;
    },
    [signIn]
  );

  // const completeDeviceApproval = useCallback(
  //   async ({ token, deviceId, user: approvedUser }) => {
  //     auth.completeDeviceApproval({
  //       token,
  //       deviceId,
  //       user: approvedUser,
  //     });

  //     let nextUser = approvedUser ?? null;

  //     if (!nextUser) {
  //       try {
  //         const profile = await auth.fetchCurrentUser();
  //         nextUser = profile?.user ?? null;
  //       } catch (error) {
  //         auth.logout();
  //         throw error;
  //       }
  //     }

  //     if (!nextUser) {
  //       auth.logout();
  //       throw new Error(
  //         "Your device was approved, but we couldn't retrieve your account."
  //       );
  //     }

  //     signIn(nextUser, "vendor");

  //     return nextUser;
  //   },
  //   [signIn]
  // );

const completeDeviceApproval = useCallback(
  async ({ token, deviceId, user: approvedUser, role: approvedRole }) => {
    if (!["vendor", "customer"].includes(approvedRole)) {
      throw new Error("Invalid account type for device verification.");
    }

    if (!token) {
      throw new Error("Device verification did not return an authentication token.");
    }

    auth.completeDeviceApproval({
      token,
      deviceId,
      user: approvedUser,
      role: approvedRole,
    });

    let nextUser = approvedUser ?? null;

    if (!nextUser) {
      try {
        const profile = await auth.fetchCurrentUser(approvedRole);
        nextUser = profile?.user ?? null;
      } catch (error) {
        auth.logout();
        throw error;
      }
    }

    if (!nextUser) {
      auth.logout();
      throw new Error(
        "Your device was approved, but we couldn't retrieve your account."
      );
    }

    signIn(nextUser, approvedRole);

    return nextUser;
  },
  [signIn]
);

  const signup = useCallback(async (payload) => {
    return auth.requestOtp(payload);
  }, []);

  const completeReactivation = useCallback(async (result) => {
  const token = result?.data?.token ?? result?.token;

  if (!token) {
    throw new Error(
      "Your account was reactivated, but no authentication token was returned."
    );
  }

  auth.saveAuthToken(token);

  setUser(null);
  setStatus("anonymous");

  return result;
}, []);

  const logout = useCallback(() => {
    auth.logout();
    setUser(null);
    setStatus("anonymous");
  }, []);

 const value = useMemo(
  () => ({
    user,
    role,
    status,
    isAuthenticated: status === "authenticated",
    isDemo: auth.isDemoAuth,
    login,
    signup,
    logout,
    startSession,
    completeDeviceApproval,
    completeReactivation,
    getDeviceApprovalStatus: auth.getDeviceApprovalStatus,
  }),
  [
    user,
    role,
    status,
    login,
    signup,
    logout,
    completeDeviceApproval,
    completeReactivation,
    startSession,
  ]
);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
