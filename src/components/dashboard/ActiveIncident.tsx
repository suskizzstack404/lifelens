import { motion } from "framer-motion";
import { MapPin } from "lucide-react";
import type { Incident, IncidentStatus } from "../../lib/types";
import { formatLocation, shortId, timeAgo } from "../../lib/incidentFormat";

const STEP_LABELS = [
  "Incident reported",
  "Location acquired",
  "AI assessment",
  "Hospital assistance",
  "Response",
];

// Maps the real IncidentStatus onto how many of the five steps above are
// complete. RESPONDING is set for real when a hospital accepts the
// incident; ANALYZING/MATCHED belong to AI assessment and automatic hospital
// matching, which are not built yet, so nothing sets them today.
const STEP_COUNT: Record<IncidentStatus, number> = {
  REPORTED: 1,
  LOCATED: 2,
  ANALYZING: 3,
  MATCHED: 4,
  RESPONDING: 5,
  RESOLVED: 5,
  CANCELLED: 1,
};

const ACTIVE_STATUSES: IncidentStatus[] = ["REPORTED", "LOCATED", "ANALYZING", "MATCHED", "RESPONDING"];

export default function ActiveIncident({ incidents }: { incidents: Incident[] }) {
  const active = incidents.find((inc) => ACTIVE_STATUSES.includes(inc.status));

  if (!active) {
    return (
      <section className="rounded-card bg-white/90 shadow-card ring-1 ring-white/70 px-6 py-6">
        <h2 className="text-[13px] font-semibold tracking-[0.1em] text-ink-faint uppercase mb-2">
          Active Incident
        </h2>
        <p className="text-[15px] font-medium text-ink">No active incident</p>
        <p className="mt-1 text-[13.5px] text-ink-dim">
          You're currently not involved in an active emergency.
        </p>
      </section>
    );
  }

  const doneSteps = STEP_COUNT[active.status];
  const location = formatLocation(active);

  return (
    <section className="rounded-2xl ring-1 ring-red/15 bg-red-tint px-6 py-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-red animate-pulse-soft" />
          <h2 className="text-[13px] font-semibold tracking-[0.1em] text-red uppercase">
            Active
          </h2>
        </div>
        <span className="text-[12.5px] font-mono text-ink-dim">
          Incident #{shortId(active.id)}
        </span>
      </div>

      {location && (
        <p className="flex items-center gap-1.5 text-[13.5px] text-ink-dim mb-4">
          <MapPin size={13} aria-hidden />
          {location}
          <span className="text-ink-faint">•</span>
          {timeAgo(active.created_at)}
        </p>
      )}

      <div className="space-y-2.5">
        {STEP_LABELS.map((label, i) => {
          const isDone = i < doneSteps;
          const isCurrent = i === doneSteps - 1;
          return (
            <motion.div
              key={label}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
              className="flex items-center gap-2.5"
            >
              <span
                className={
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] " +
                  (isDone ? "bg-red text-white" : "border border-slate-300 bg-white")
                }
              >
                {isDone ? "●" : ""}
              </span>
              <span
                className={
                  "text-[13px] " +
                  (isDone ? "text-ink font-medium" : "text-ink-faint") +
                  (isCurrent ? " underline decoration-red-300 decoration-2 underline-offset-4" : "")
                }
              >
                {label}
              </span>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
