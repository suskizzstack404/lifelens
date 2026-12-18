import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { AuthContext, type Profile } from "./context";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  // The user id whose profile fetch has finished (successfully or not).
  // Deriving "loading" from this avoids setting state synchronously in the effect.
  const [profileSettledFor, setProfileSettledFor] = useState<string | null>(null);
  // Without real credentials there is nothing to resolve on load, so start
  // "not loading" instead of flipping it off a moment later from an effect.
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    // Supabase's client persists the session in localStorage and restores
    // it here, which is what makes the session survive a page refresh.
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    // Single subscription for the lifetime of the app — this is the one
    // real-time listener for auth state, per the "don't create multiple
    // independent listeners" requirement.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId || !isSupabaseConfigured) {
      // Resetting derived state when its source (the session) changes —
      // e.g. clearing the previous user's profile on logout.
      // oxlint-disable-next-line react/set-state-in-effect
      setProfile(null);
      // oxlint-disable-next-line react/set-state-in-effect
      setProfileSettledFor(null);
      return;
    }

    let cancelled = false;
    supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single()
      .then(({ data, error }) => {
        if (cancelled) return;
        setProfileSettledFor(userId);
        if (error) {
          // Expected transiently right after signup, before the
          // handle_new_user() trigger's row has replicated to this read.
          console.warn("[LifeLens] Could not load profile:", error.message);
          setProfile(null);
          return;
        }
        setProfile(data as Profile);
      });

    return () => {
      cancelled = true;
    };
  }, [session?.user?.id]);

  async function signOut() {
    if (!isSupabaseConfigured) return;
    await supabase.auth.signOut();
  }

  async function updateProfile(
    fields: Partial<Pick<Profile, "full_name" | "blood_group" | "allergies" | "medical_notes">>,
  ): Promise<{ ok: boolean; error?: string }> {
    const userId = session?.user?.id;
    if (!userId || !isSupabaseConfigured) {
      return { ok: false, error: "Not signed in." };
    }
    const { data, error } = await supabase
      .from("profiles")
      .update(fields)
      .eq("id", userId)
      .select("*")
      .single();
    if (error) {
      return { ok: false, error: error.message };
    }
    setProfile(data as Profile);
    return { ok: true };
  }

  return (
    <AuthContext.Provider
      value={{
        configured: isSupabaseConfigured,
        session,
        user: session?.user ?? null,
        profile,
        loading,
        profileLoading: Boolean(session?.user?.id) && profileSettledFor !== session?.user?.id,
        signOut,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
