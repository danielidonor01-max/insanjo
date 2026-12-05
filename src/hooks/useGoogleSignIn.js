
import { useCallback, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { useAuth } from "./useAuth";
import * as customerAuth from "../services/customerAuth";
import * as vendorAuth from "../services/auth";
import { getSafeNext } from "../utils/authRedirect";

export function useGoogleSignIn({
  role = "customer",
  onError,
} = {}) {
  const { startSession } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [busy, setBusy] = useState(false);

  const next = getSafeNext(searchParams);

  const handleCredential = useCallback(
    async (idToken) => {
      if (busy) return;

      setBusy(true);
      onError?.("");

      try {
        const session =
          role === "vendor"
            ? await vendorAuth.googleLogin(idToken)
            : await customerAuth.googleLogin(idToken);

        if (session?.requiresDeviceApproval) {
          if (!session.approvalId) {
            throw new Error(
              "Unable to start device verification. Please try again."
            );
          }

          const params = new URLSearchParams({
            approvalId: session.approvalId,
            role,
          });

          if (next) {
            params.set("next", next);
          }

          navigate(`/device-approval?${params.toString()}`);
          return;
        }

        if (session?.requiresReactivation) {
          const email =
            session.email ||
            session.user?.email ||
            session.account?.email;

          if (!email) {
            throw new Error(
              "Your account requires reactivation, but we could not retrieve your email address. Please contact support."
            );
          }

          const params = new URLSearchParams({
            email,
            loginMethod: "google",
          });

          if (next) {
            params.set("next", next);
          }

          const path =
            role === "customer"
              ? "/customer/reactivate-account"
              : "/reactivate-account";

          navigate(`${path}?${params.toString()}`, {
            state: { idToken },
          });

          return;
        }

        if (!session?.token || !session?.user) {
          throw new Error(
            session?.message ||
              "Google sign-in was not completed. Please try again."
          );
        }

        await startSession({
          user: session.user,
          role,
        });
      } catch (err) {
        onError?.(
          err.userMessage ||
            err.message ||
            "Google sign-in failed. Please try again."
        );

        setBusy(false);
      }
    },
    [busy, navigate, next, onError, role, startSession]
  );

  return {
    busy,
    handleCredential,
  };
}
