import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import type { Incident } from "../../lib/types";
import { STATUS_STYLE, formatLocation, formatWhen, shortId } from "../../lib/incidentFormat";

export default function RecentIncidents({
  incidents,
  loading,
  listError,
  title = "Recent Incidents",
}: {
  incidents: Incident[];
  loading: boolean;
  listError: string | null;
  title?: string;
}) {
  return (
    <section id="recent-incidents">
      <h2 className="text-[13px] font-semibold tracking-[0.1em] text-ink-faint uppercase mb-3">
        {title}
      </h2>

      <div className="rounded-card bg-white/90 shadow-card ring-1 ring-white/70 overflow-hidden">
        {loading && (
          <div className="px-6 py-5 space-y-3">
            {[0, 1].map((i) => (
              <div key={i} className="h-4 w-2/3 rounded bg-bg-panel animate-pulse" />
            ))}
          </div>
        )}

        {!loading && listError && (
          <p className="px-6 py-6 text-[13.5px] text-red">{listError}</p>
        )}

        {!loading && !listError && incidents.length === 0 && (
          <div className="px-6 py-8 text-center">
            <p className="text-[14px] font-medium text-ink-dim">No incidents yet</p>
            <p className="mt-1 text-[13px] text-ink-faint">
              Your reported incidents will appear here.
            </p>
          </div>
        )}

        {!loading &&
          !listError &&
          incidents.map((incident, i) => {
            const location = formatLocation(incident);
            return (
              <motion.div
                key={incident.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.04 }}
                className={i > 0 ? "border-t border-line" : ""}
              >
               <Link
                to={`/dashboard/incidents/${incident.id}`}
                className="flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-bg-panel/60"
               >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-medium text-ink">
                      Incident #{shortId(incident.id)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${STATUS_STYLE[incident.status]}`}
                    >
                      {incident.status}
                    </span>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1 text-[12.5px] text-ink-dim truncate">
                    <MapPin size={11} aria-hidden />
                    {location}
                  </p>
                </div>
                <span className="shrink-0 text-[12px] text-ink-faint">
                  {formatWhen(incident.created_at)}
                </span>
               </Link>
              </motion.div>
            );
          })}
      </div>
    </section>
  );
}
