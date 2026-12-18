import { useState } from "react";
import { motion } from "framer-motion";
import { Crosshair, Loader2, MapPin } from "lucide-react";
import { reverseGeocode, type GeocodedAddress } from "../../lib/reverseGeocode";

type State = "idle" | "checking" | "found" | "error";

export default function LocationStatus() {
  const [state, setState] = useState<State>("idle");
  const [address, setAddress] = useState<GeocodedAddress | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function checkLocation() {
    if (!("geolocation" in navigator)) {
      setState("error");
      setError("Geolocation is not supported by this browser.");
      return;
    }
    setState("checking");
    setError(null);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10_000,
        });
      });
      setCoords({ lat: position.coords.latitude, lon: position.coords.longitude });
      const result = await reverseGeocode(position.coords.latitude, position.coords.longitude);
      setAddress(result);
      setState("found");
    } catch {
      setState("error");
      setError("Your location could not be determined right now.");
    }
  }

  return (
    <section className="rounded-card bg-white/90 shadow-card ring-1 ring-white/70 px-6 py-6">
      <h2 className="text-[13px] font-semibold tracking-[0.1em] text-ink-faint uppercase mb-1">
        Your Current Location
      </h2>

      {state === "idle" && (
        <>
          <p className="text-[13.5px] text-ink-dim mb-4">Location services are ready.</p>
          <button
            onClick={checkLocation}
            className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-[13px] font-medium text-ink-dim hover:border-cyan hover:text-cyan-ink transition-colors duration-150"
          >
            <Crosshair size={14} aria-hidden />
            Use current location
          </button>
        </>
      )}

      {state === "checking" && (
        <p className="flex items-center gap-2 text-[13.5px] text-ink-dim">
          <Loader2 size={14} className="animate-spin" aria-hidden />
          Locating you...
        </p>
      )}

      {state === "found" && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <p className="flex items-center gap-1.5 text-[13px] font-medium text-emerald-600 mb-2">
            <MapPin size={13} aria-hidden />
            Location acquired
          </p>
          {address ? (
            <>
              <p className="text-[15px] font-medium text-ink">{address.primary}</p>
              {address.secondary && <p className="text-[13.5px] text-ink-dim">{address.secondary}</p>}
            </>
          ) : (
            <p className="text-[14px] text-ink-dim">Coordinates captured</p>
          )}
          {coords && (
            <p className="mt-2 text-[11.5px] font-mono text-ink-faint">
              {coords.lat.toFixed(4)}, {coords.lon.toFixed(4)}
            </p>
          )}
          <button
            onClick={checkLocation}
            className="mt-3 text-[12.5px] font-medium text-cyan-ink hover:text-cyan-ink"
          >
            Check again
          </button>
        </motion.div>
      )}

      {state === "error" && (
        <>
          <p className="text-[13.5px] text-red mb-3">{error}</p>
          <button
            onClick={checkLocation}
            className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-[13px] font-medium text-ink-dim hover:border-cyan hover:text-cyan-ink transition-colors duration-150"
          >
            <Crosshair size={14} aria-hidden />
            Try again
          </button>
        </>
      )}
    </section>
  );
}
