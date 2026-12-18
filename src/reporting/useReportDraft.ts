import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../auth/useAuth";
import type { DraftPatch, Incident, IncidentDraft } from "../lib/types";

/**
 * The ONE open draft for the signed-in user.
 *
 * - get_or_create_incident_draft() returns the same row every time (race-safe, one open draft per user),
 *   so refreshing the page or leaving and returning resumes the same report.
 * - Every step writes to this row. Nothing here creates an incident.
 * - submit() calls submit_incident_draft(), which is idempotent and locked server-side, and is also
 *   guarded here so a double click cannot even send two requests.
 * - Sensitive content lives in Supabase (RLS: only the reporter can read the draft), never in localStorage.
 */
export function useReportDraft() {
  const { user, configured } = useAuth();
  const [draft, setDraft] = useState<IncidentDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const draftRef = useRef<IncidentDraft | null>(null);
  const writeChain = useRef<Promise<unknown>>(Promise.resolve());
  const submitLock = useRef(false);

  useEffect(() => {
    if (!user || !configured) return;
    let cancelled = false;
    supabase.rpc("get_or_create_incident_draft").then(({ data, error }) => {
      if (cancelled) return;
      if (error || !data) {
        setLoadError(error?.message ?? "Could not start a report.");
      } else {
        draftRef.current = data as IncidentDraft;
        setDraft(data as IncidentDraft);
        setLoadError(null);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [user, configured]);

  /** Update local state immediately and persist to the SAME draft row, in order. */
  const save = useCallback((patch: DraftPatch): Promise<boolean> => {
    const current = draftRef.current;
    if (!current) return Promise.resolve(false);
    const next = { ...current, ...patch } as IncidentDraft;
    draftRef.current = next;
    setDraft(next);
    const run = writeChain.current.then(async () => {
      const { error } = await supabase.from("incident_drafts").update(patch).eq("id", current.id);
      if (error) {
        setSaveError(error.message);
        return false;
      }
      setSaveError(null);
      return true;
    });
    writeChain.current = run;
    return run;
  }, []);

  /** Returns the created (or already-created) incident, or null on failure. Safe to retry. */
  const submit = useCallback(async (): Promise<Incident | null> => {
    const current = draftRef.current;
    if (!current || submitLock.current) return null;
    submitLock.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await writeChain.current; // make sure every edit has reached the database first
      const { data, error } = await supabase.rpc("submit_incident_draft", { p_draft_id: current.id });
      if (error || !data) {
        setSubmitError(error?.message ?? "Submission failed.");
        submitLock.current = false; // retry is safe: the server returns the same incident if it already exists
        return null;
      }
      return data as Incident; // lock stays on: this draft is done
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Submission failed.");
      submitLock.current = false;
      return null;
    } finally {
      setSubmitting(false);
    }
  }, []);

  return { draft, loading, loadError, saveError, submitting, submitError, save, submit };
}
