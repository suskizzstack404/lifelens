import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import type { Profile } from "../auth/context";
import type { EmergencyContact, Incident } from "../lib/types";

export type PatientInfo = {
  profile: Pick<Profile, "id" | "full_name" | "blood_group" | "allergies" | "medical_notes"> | null;
  contacts: EmergencyContact[];
};

/**
 * Loads the patient's emergency profile and contacts for an incident.
 *
 * RLS only returns these rows to staff of the hospital that has ACCEPTED
 * the incident, so for an unclaimed incident both come back empty and the
 * UI shows a "shared after you accept" message instead. We deliberately
 * don't fetch at all unless the incident is the viewer's own hospital's.
 */
export function useIncidentPatient(incident: Incident | undefined, authorised: boolean) {
  const reporterId = incident?.reporter_id;
  const [state, setState] = useState<{ key: string; info: PatientInfo; error: string | null } | null>(null);
  const key = authorised && reporterId ? `${reporterId}` : "";

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, blood_group, allergies, medical_notes")
        .eq("id", key)
        .maybeSingle(),
      supabase
        .from("emergency_contacts")
        .select("*")
        .eq("user_id", key)
        .order("is_primary", { ascending: false })
        .order("created_at", { ascending: true }),
    ]).then(([p, c]) => {
      if (cancelled) return;
      setState({
        key,
        info: {
          profile: (p.data as PatientInfo["profile"]) ?? null,
          contacts: (c.data ?? []) as EmergencyContact[],
        },
        error: p.error?.message ?? c.error?.message ?? null,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  const ready = Boolean(key) && state?.key === key;
  return {
    loading: Boolean(key) && !ready,
    info: ready ? state!.info : { profile: null, contacts: [] },
    error: ready ? state!.error : null,
  };
}
