import type { ProfileRole } from "../auth/context";

/** Where each role lands after sign-in. The two portals are kept separate. */
export function homeForRole(role: ProfileRole | null | undefined): string {
  return role === "HOSPITAL_STAFF" ? "/hospital" : "/dashboard";
}
