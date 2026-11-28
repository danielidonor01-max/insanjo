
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

  const signIn = useCallback((nextUser) => {
    if (!nextUser) return;

    setUser(nextUser);
    setStatus("authenticated");
  }, []);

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

      signIn(result.user);

      return result;
    },
    [signIn]
  );

  const completeDeviceApproval = useCallback(
    async ({ token, deviceId, user: approvedUser }) => {
      auth.completeDeviceApproval({
        token,
        deviceId,
        user: approvedUser,
      });

      let nextUser = approvedUser ?? null;

      if (!nextUser) {
        try {
          const profile = await auth.fetchCurrentUser();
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

      signIn(nextUser);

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
    status,
    isAuthenticated: status === "authenticated",
    isDemo: auth.isDemoAuth,
    login,
    signup,
    logout,
    completeDeviceApproval,
    completeReactivation,
    getDeviceApprovalStatus: auth.getDeviceApprovalStatus,
  }),
  [
    user,
    status,
    login,
    signup,
    logout,
    completeDeviceApproval,
    completeReactivation,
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
