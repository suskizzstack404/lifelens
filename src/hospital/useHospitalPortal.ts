import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import type { Hospital, Incident } from "../lib/types";
import { useAuth } from "../auth/useAuth";
import { useIncidentChanges } from "../lib/useIncidentChanges";

export type HospitalAction = "accept" | "resolve" | "release";

const RPC_BY_ACTION: Record<HospitalAction, string> = {
  accept: "hospital_accept_incident",
  resolve: "hospital_resolve_incident",
  release: "hospital_release_incident",
};

/**
 * All hospital-portal data. Every read goes through Supabase RLS, so this
 * only ever returns what the signed-in staff member is allowed to see:
 *   - unclaimed incidents (hospital_id is null), and
 *   - incidents their own hospital has accepted.
 * Status changes go through the SECURITY DEFINER functions only.
 */
export function useHospitalPortal() {
  const { user, configured } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [hospital, setHospital] = useState<Hospital | null>(null);
  const [hospitalLoading, setHospitalLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const refresh = useCallback(
    async (silent = false) => {
      if (!user || !configured) {
        setIncidents([]);
        setLoading(false);
        return;
      }
      if (!silent) setLoading(true);
      const { data, error } = await supabase
        .from("incidents")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) {
        setListError(error.message);
      } else {
        setListError(null);
        setIncidents((data ?? []) as Incident[]);
      }
      setLoading(false);
    },
    [user, configured],
  );

  useEffect(() => {
    // Fetch on mount / user change — an external-system sync; state is set
    // only after the awaited request resolves.
    // oxlint-disable-next-line react/set-state-in-effect
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!user || !configured) return;
    let cancelled = false;
    // RLS returns only the staff member's own hospital row.
    supabase
      .from("hospitals")
      .select("*")
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return;
        setHospital((data as Hospital | null) ?? null);
        setHospitalLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, configured]);

  useIncidentChanges(Boolean(user && configured), () => {
    void refresh(true);
  });

  const act = useCallback(
    async (action: HospitalAction, incidentId: string): Promise<boolean> => {
      setBusyId(incidentId);
      setActionError(null);
      const { error } = await supabase.rpc(RPC_BY_ACTION[action], { p_incident_id: incidentId });
      setBusyId(null);
      if (error) {
        setActionError(error.message);
        await refresh(true);
        return false;
      }
      await refresh(true);
      return true;
    },
    [refresh],
  );

  const mine = incidents.filter((i) => i.hospital_id !== null);
  const pending = incidents.filter((i) => i.hospital_id === null);

  return {
    incidents,
    pending,
    mine,
    loading,
    listError,
    hospital,
    hospitalLoading,
    busyId,
    actionError,
    clearActionError: () => setActionError(null),
    act,
    refresh,
  };
}

export type HospitalPortalContext = ReturnType<typeof useHospitalPortal>;
