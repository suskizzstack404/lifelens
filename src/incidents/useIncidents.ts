import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import type { Incident } from "../lib/types";
import { useAuth } from "../auth/useAuth";
import { useIncidentChanges } from "../lib/useIncidentChanges";

/**
 * Fetches the signed-in user's own incidents (RLS-scoped — the query
 * simply cannot return anyone else's rows) and keeps them live via Realtime.
 * Reporting itself lives in src/reporting (one draft, one submission).
 */
export function useIncidents() {
  const { user, configured } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  // `silent` refreshes (realtime / tab focus) update the list without
  // flashing the loading skeleton.
  const refresh = useCallback(async (silent = false) => {
    if (!user || !configured) {
      setIncidents([]);
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    const { data, error } = await supabase
      .from("incidents")
      .select("*")
      .eq("reporter_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setListError(error.message);
    } else {
      setListError(null);
      setIncidents((data ?? []) as Incident[]);
    }
    setLoading(false);
  }, [user, configured]);

  useEffect(() => {
    // Fetching on mount / when the signed-in user changes — a standard
    // "synchronize with an external system" effect. refresh() sets state
    // only after its awaited request resolves, not synchronously.
    // oxlint-disable-next-line react/set-state-in-effect
    refresh();
  }, [refresh]);

  // Hospital accept/resolve updates (and any other change to this user's
  // incidents) show up without a manual reload.
  useIncidentChanges(
    Boolean(user && configured),
    () => {
      void refresh(true);
    },
    user ? `reporter_id=eq.${user.id}` : undefined,
  );

  return {
    incidents,
    loading,
    listError,
    refresh,
  };
}
