import { Hospital } from "lucide-react";

export default function NearbyAssistance() {
  return (
    <section className="rounded-card bg-white/90 shadow-card ring-1 ring-white/70 px-6 py-6">
      <h2 className="text-[13px] font-semibold tracking-[0.1em] text-ink-faint uppercase mb-3">
        Location / Assistance
      </h2>
      <div className="flex items-start gap-3 rounded-xl bg-bg-panel px-4 py-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white border border-line text-ink-faint">
          <Hospital size={16} aria-hidden />
        </span>
        <div>
          <p className="text-[13.5px] font-medium text-ink-dim">Nearby hospital matching</p>
          <p className="mt-0.5 text-[12.5px] text-ink-faint">
            Coming soon — LifeLens will surface nearby hospitals and response
            teams here once hospital matching goes live.
          </p>
        </div>
      </div>
    </section>
  );
}
