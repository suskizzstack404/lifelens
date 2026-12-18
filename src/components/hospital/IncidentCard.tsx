import { Link } from "react-router-dom";
import { ArrowRight, Check, Loader2, MapPin } from "lucide-react";
import type { Incident } from "../../lib/types";
import { formatLocation, formatWhen, shortId, timeAgo } from "../../lib/incidentFormat";
import { isRegionKey, regionLabel } from "../../anatomy/regions";
import { StatusBadge, WaitingBadge } from "./Badges";

function Fact({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-ink-faint">{label}</p>
      <p className={"text-[12.5px] truncate " + (muted ? "text-ink-faint italic" : "text-ink-dim")}>{value}</p>
    </div>
  );
}

export default function IncidentCard({
  incident,
  onAccept,
  accepting,
  disabled,
}: {
  incident: Incident;
  /** Provide to show an Accept / Respond button (only for unclaimed incidents). */
  onAccept?: () => void;
  accepting?: boolean;
  disabled?: boolean;
}) {
  const unclaimed = incident.hospital_id === null;
  return (
    <article className="rounded-card bg-white/90 shadow-card ring-1 ring-white/70 px-5 py-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[13px] font-medium text-ink">{shortId(incident.id)}</span>
        <StatusBadge status={incident.status} />
        {unclaimed && <WaitingBadge createdAt={incident.created_at} />}
      </div>

      <p className="mt-2 flex items-start gap-1.5 text-[13.5px] text-ink-dim">
        <MapPin size={14} className="mt-0.5 shrink-0 text-ink-faint" aria-hidden />
        <span>{formatLocation(incident)}</span>
      </p>
      <p className="mt-0.5 text-[12px] text-ink-faint">
        Reported {formatWhen(incident.created_at)} · {timeAgo(incident.created_at)}
      </p>

      {(incident.description || incident.injury_regions.length > 0) && (
        <div className="mt-3 rounded-2xl bg-bg-panel/70 px-4 py-3">
          <p className="text-[11px] font-medium text-ink-faint">Reported by bystander</p>
          {incident.description && <p className="mt-0.5 line-clamp-2 text-[13px] text-ink">{incident.description}</p>}
          {incident.injury_regions.length > 0 && (
            <p className="mt-1 text-[12px] text-ink-dim">
              Regions: {incident.injury_regions.map((r) => (isRegionKey(r) ? regionLabel(r) : r)).join(", ")}
            </p>
          )}
        </div>
      )}

      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-3">
        <Fact
          label="Patient"
          value={unclaimed ? "Shared after you accept" : "Open details"}
          muted={unclaimed}
        />
        <Fact label="AI assessment" value="Not available" muted />
        <Fact label="Injury images" value="None uploaded" muted />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <Link
          to={`/hospital/incidents/${incident.id}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-[13px] font-medium text-ink-dim hover:border-cyan hover:text-cyan-ink transition-colors duration-150"
        >
          View details <ArrowRight size={13} aria-hidden />
        </Link>
        {onAccept && (
          <button
            onClick={onAccept}
            disabled={disabled || accepting}
            className="inline-flex items-center gap-1.5 rounded-full bg-red px-4 py-2 text-[13px] font-semibold text-white hover:bg-red disabled:opacity-60 transition-colors duration-150"
          >
            {accepting ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <Check size={13} aria-hidden />}
            Accept &amp; respond
          </button>
        )}
      </div>
    </article>
  );
}
