import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./useAuth";

/**
 * Sign out and land on the public home page.
 *
 * Navigation happens BEFORE the session is cleared: once the session is
 * gone the protected routes would otherwise redirect to /login first.
 */
export function useLogout() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  return useCallback(async () => {
    navigate("/", { replace: true });
    await signOut();
  }, [navigate, signOut]);
}
