import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import type { ProfileRole } from "../auth/context";
import { homeForRole } from "./roles";

/**
 * Role gate for a whole portal. Wrap it INSIDE <ProtectedRoute> (which
 * guarantees a signed-in user).
 *
 * This is a UX guard only — it keeps the two portals separate and sends
 * people to the right one. It is NOT the security boundary: all hospital
 * data and actions are enforced by Supabase RLS / RPC functions, so a user
 * who bypasses this component still cannot read or change hospital data.
 */
export default function RoleRoute({
  allow,
  children,
}: {
  allow: ProfileRole[];
  children: ReactNode;
}) {
  const { profile, profileLoading } = useAuth();

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <span className="mono-label text-[11px] text-ink-dim animate-pulse-soft">
          Checking access...
        </span>
      </div>
    );
  }

  // If the profile could not be loaded, treat the person as an ordinary
  // user: they get the user portal, never the hospital one.
  const role: ProfileRole = profile?.role ?? "USER";
  if (!allow.includes(role)) {
    return <Navigate to={homeForRole(role)} replace />;
  }

  return <>{children}</>;
}
