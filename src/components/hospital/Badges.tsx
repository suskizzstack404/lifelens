import type { IncidentStatus } from "../../lib/types";
import { HOSPITAL_STATUS_LABEL, STATUS_STYLE } from "../../lib/incidentFormat";
import { waitLevel, type WaitLevel } from "../../hospital/waiting";

export function StatusBadge({ status }: { status: IncidentStatus }) {
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${STATUS_STYLE[status]}`}>
      {HOSPITAL_STATUS_LABEL[status]}
    </span>
  );
}

const WAIT_STYLE: Record<WaitLevel, { chip: string; dot: string; label: string }> = {
  new: { chip: "bg-cyan-tint text-cyan-ink", dot: "bg-cyan", label: "New" },
  waiting: { chip: "bg-amber-50 text-amber-700", dot: "bg-amber-500", label: "Waiting" },
  long: { chip: "bg-red-tint text-red", dot: "bg-red", label: "Long wait" },
};

/** Waiting-time indicator (NOT a clinical priority) for an unclaimed incident. */
export function WaitingBadge({ createdAt }: { createdAt: string }) {
  const { level, minutes } = waitLevel(createdAt);
  const s = WAIT_STYLE[level];
  return (
    <span
      title="Based only on how long this report has been waiting. Not a clinical priority."
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${s.chip}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label} · {minutes < 1 ? "<1" : minutes} min
    </span>
  );
}
