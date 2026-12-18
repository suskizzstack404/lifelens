import { useEffect, useRef } from "react";
import { supabase } from "./supabase";

/**
 * Calls `onChange` when incident rows change (Supabase Realtime) and when
 * the tab becomes visible/focused again.
 *
 * Realtime only delivers rows the signed-in user is allowed to read (RLS
 * applies), and requires the `incidents` table to be in the
 * `supabase_realtime` publication — the hospital_portal migration does
 * this. If Realtime is unavailable the focus/visibility refetch still
 * keeps the views reasonably fresh, and a normal page load always reads
 * the database directly.
 */
export function useIncidentChanges(
  enabled: boolean,
  onChange: () => void,
  /** Optional PostgREST-style row filter, e.g. `reporter_id=eq.<uuid>`. */
  filter?: string,
) {
  const handler = useRef(onChange);
  useEffect(() => {
    handler.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!enabled) return;

    const channel = supabase
      .channel(`incidents-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "incidents", ...(filter ? { filter } : {}) },
        () => handler.current(),
      )
      .subscribe();

    const onVisible = () => {
      if (document.visibilityState === "visible") handler.current();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      supabase.removeChannel(channel);
    };
  }, [enabled, filter]);
}
