import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import type { Profile } from "../auth/context";
import type { EmergencyContact, Incident, PatientDetails } from "../lib/types";

export type PatientInfo = {
  profile: Pick<Profile, "id" | "full_name" | "blood_group" | "allergies" | "medical_notes"> | null;
  contacts: EmergencyContact[];
  /** What the bystander reported about the patient (name/age/gender/notes). May be null. */
  details: PatientDetails | null;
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
  const incidentId = incident?.id;
  const [state, setState] = useState<{ key: string; info: PatientInfo; error: string | null } | null>(null);
  const key = authorised && reporterId && incidentId ? `${reporterId}|${incidentId}` : "";

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const [rid, iid] = key.split("|");
    Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, blood_group, allergies, medical_notes")
        .eq("id", rid)
        .maybeSingle(),
      supabase
        .from("emergency_contacts")
        .select("*")
        .eq("user_id", rid)
        .order("is_primary", { ascending: false })
        .order("created_at", { ascending: true }),
      supabase.from("incident_patient_details").select("*").eq("incident_id", iid).maybeSingle(),
    ]).then(([p, c, d]) => {
      if (cancelled) return;
      setState({
        key,
        info: {
          profile: (p.data as PatientInfo["profile"]) ?? null,
          contacts: (c.data ?? []) as EmergencyContact[],
          details: (d.data as PatientDetails | null) ?? null,
        },
        error: p.error?.message ?? c.error?.message ?? d.error?.message ?? null,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  const ready = Boolean(key) && state?.key === key;
  return {
    loading: Boolean(key) && !ready,
    info: ready ? state!.info : { profile: null, contacts: [], details: null },
    error: ready ? state!.error : null,
  };
}
