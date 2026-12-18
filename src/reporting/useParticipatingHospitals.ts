import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import type { ParticipatingHospital } from "../lib/types";

export function useParticipatingHospitals() {
  const [state, setState] = useState<{ hospitals: ParticipatingHospital[]; error: string | null; loading: boolean }>({
    hospitals: [],
    error: null,
    loading: true,
  });
  useEffect(() => {
    let cancelled = false;
    supabase.rpc("list_participating_hospitals").then(({ data, error }) => {
      if (cancelled) return;
      setState({ hospitals: (data ?? []) as ParticipatingHospital[], error: error?.message ?? null, loading: false });
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}
