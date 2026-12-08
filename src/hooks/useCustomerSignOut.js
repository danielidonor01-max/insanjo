import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./useAuth";
import { setAuthNotice } from "../utils/authRedirect";

/**
 * Ends the customer session and shows `notice` on the customer login page.
 * Used for sign out, and after deactivate / delete / unlink / password changes.
 */
export default function useCustomerSignOut() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  return useCallback(
    (notice = "You’ve been signed out.") => {
      setAuthNotice(notice);
      logout();
      navigate("/customer/login", { replace: true, state: { notice } });
    },
    [logout, navigate],
  );
}
