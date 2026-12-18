import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { homeForRole } from "./roles";

/**
 * Wraps /login and /signup — an already-authenticated user visiting either
 * is sent straight to their portal (user dashboard or hospital portal)
 * instead of seeing the auth forms again.
 */
export default function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { user, profile, loading, profileLoading } = useAuth();

  if (loading || (user && profileLoading)) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <span className="mono-label text-[11px] text-ink-dim animate-pulse-soft">
          Verifying Session...
        </span>
      </div>
    );
  }

  if (user) {
    return <Navigate to={homeForRole(profile?.role)} replace />;
  }

  return <>{children}</>;
}
