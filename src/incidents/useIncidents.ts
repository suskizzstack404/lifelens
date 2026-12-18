import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import type { Incident } from "../lib/types";
import { useAuth } from "../auth/useAuth";
import { reverseGeocode, type GeocodedAddress } from "../lib/reverseGeocode";
import { useIncidentChanges } from "../lib/useIncidentChanges";

function geolocationErrorMessage(err: GeolocationPositionError): string {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return "Location access was denied. Enable location permissions and try again.";
    case err.POSITION_UNAVAILABLE:
      return "Your location could not be determined right now.";
    case err.TIMEOUT:
      return "Timed out getting your location. Try again.";
    default:
      return "Could not get your location.";
  }
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * A single report's real, plain progress — matches the actual
 * geolocation → reverse-geocode → Supabase-insert flow one for one, with
 * no artificial pacing:
 *
 *   idle → locating (GPS request in flight)
 *        → located  (real coords received; reverse-geocode kicked off)
 *        → saving   (Supabase insert in flight)
 *        → success (row written) | error
 */
export type ReportStage = "idle" | "locating" | "located" | "saving" | "success" | "error";

export type AddressStatus = "idle" | "pending" | "found" | "unavailable";

const RESET_DELAY_MS = 4000;
// The only fixed pause in the whole flow: just long enough that "Location
// acquired" is readable before the button moves on to "Reporting..." —
// not choreography for anything else, purely text legibility.
const LOCATED_READ_MS = 450;

/**
 * Fetches the signed-in user's own incidents (RLS-scoped — the query
 * simply cannot return anyone else's rows) and exposes a way to report a
 * new one using the browser's real geolocation API and a real
 * reverse-geocoding lookup.
 */
export function useIncidents() {
  const { user, configured } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [stage, setStage] = useState<ReportStage>("idle");
  const [stageError, setStageError] = useState<string | null>(null);
  const [detectedAddress, setDetectedAddress] = useState<GeocodedAddress | null>(null);
  const [addressStatus, setAddressStatus] = useState<AddressStatus>("idle");
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  useEffect(() => {
    return () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
  }, []);

  function scheduleReset() {
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => {
      setStage("idle");
      setDetectedAddress(null);
      setAddressStatus("idle");
    }, RESET_DELAY_MS);
  }

  async function reportIncident(injuryRegions: string[] = []): Promise<{ ok: boolean; error?: string }> {
    if (!user) {
      setStage("error");
      setStageError("Not signed in.");
      scheduleReset();
      return { ok: false, error: "Not signed in." };
    }
    if (!("geolocation" in navigator)) {
      setStage("error");
      setStageError("Geolocation is not supported by this browser.");
      scheduleReset();
      return { ok: false, error: "Geolocation is not supported by this browser." };
    }

    setStage("locating");
    setStageError(null);
    setDetectedAddress(null);
    setAddressStatus("idle");

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10_000,
        });
      });

      setStage("located");
      setAddressStatus("pending");

      // Real reverse-geocode lookup, kicked off immediately so it has as
      // much time as possible to resolve before the address is shown.
      const addressPromise = reverseGeocode(position.coords.latitude, position.coords.longitude);
      await wait(LOCATED_READ_MS);
      const address = await addressPromise;

      if (address) {
        setDetectedAddress(address);
        setAddressStatus("found");
      } else {
        setAddressStatus("unavailable");
      }

      setStage("saving");

      const { error } = await supabase.from("incidents").insert({
        reporter_id: user.id,
        status: "LOCATED",
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy_meters: position.coords.accuracy,
        // The real reverse-geocode result computed just above — never a
        // hardcoded example, and null on either side if geocoding failed.
        address_line: address?.primary ?? null,
        address_area: address?.secondary ?? null,
        // Only what the reporter explicitly marked; empty if they skipped the body map.
        injury_regions: injuryRegions,
      });

      if (error) {
        setStage("error");
        setStageError(error.message);
        scheduleReset();
        return { ok: false, error: error.message };
      }

      await refresh();
      setStage("success");
      scheduleReset();
      return { ok: true };
    } catch (err) {
      const message =
        err instanceof GeolocationPositionError
          ? geolocationErrorMessage(err)
          : err instanceof Error
            ? err.message
            : "Could not get your location.";
      setStage("error");
      setStageError(message);
      scheduleReset();
      return { ok: false, error: message };
    }
  }

  return {
    incidents,
    loading,
    listError,
    stage,
    stageError,
    detectedAddress,
    addressStatus,
    reportIncident,
    refresh,
  };
}
