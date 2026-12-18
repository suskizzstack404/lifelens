import { createContext } from "react";
import type { Session, User } from "@supabase/supabase-js";

export type ProfileRole = "USER" | "BYSTANDER" | "HOSPITAL_STAFF" | "ADMIN";

export type Profile = {
  id: string;
  full_name: string | null;
  email: string;
  role: ProfileRole;
  /** Set only by an administrator, for HOSPITAL_STAFF. */
  hospital_id: string | null;
  blood_group: string | null;
  allergies: string | null;
  medical_notes: string | null;
  created_at: string;
  updated_at: string;
};

export type AuthContextValue = {
  /** True once Supabase env vars are present — see src/lib/supabase.ts. */
  configured: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  /** True while the initial session is being resolved on load/refresh. */
  loading: boolean;
  /** True while the signed-in user's profile row (and so their role) is still being fetched. */
  profileLoading: boolean;
  signOut: () => Promise<void>;
  /** Updates the signed-in user's own profile row and refreshes local state. */
  updateProfile: (fields: Partial<Pick<Profile, "full_name" | "blood_group" | "allergies" | "medical_notes">>) => Promise<{ ok: boolean; error?: string }>;
};

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
