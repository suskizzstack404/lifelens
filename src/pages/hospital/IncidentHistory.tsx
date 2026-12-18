import { useState } from "react";
import { useHospitalData } from "../../layouts/hospitalPortalContext";
import HospitalPageHeader from "../../components/hospital/HospitalPageHeader";
import IncidentCard from "../../components/hospital/IncidentCard";
import { useIncidentSearch } from "../../lib/useIncidentSearch";
import type { IncidentStatus } from "../../lib/types";

type Filter = "ALL" | Extract<IncidentStatus, "RESPONDING" | "RESOLVED" | "CANCELLED">;

const FILTERS: { key: Filter; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "RESPONDING", label: "Responding" },
  { key: "RESOLVED", label: "Resolved" },
  { key: "CANCELLED", label: "Cancelled" },
];

export default function IncidentHistory() {
  const search = useIncidentSearch();
  const { mine: allMine, loading, listError } = useHospitalData();
  const mine = allMine.filter(search.matches);
  const [filter, setFilter] = useState<Filter>("ALL");

  const counts: Record<Filter, number> = {
    ALL: mine.length,
    RESPONDING: mine.filter((i) => i.status === "RESPONDING").length,
    RESOLVED: mine.filter((i) => i.status === "RESOLVED").length,
    CANCELLED: mine.filter((i) => i.status === "CANCELLED").length,
  };
  const shown = filter === "ALL" ? mine : mine.filter((i) => i.status === filter);

  return (
    <>
      <HospitalPageHeader
        title="Incident History"
        subtitle="Incidents your hospital has accepted — responding, resolved, or cancelled by the reporter."
      />
      {search.notice}
      {listError && <p className="mb-4 text-[13.5px] text-red">{listError}</p>}

      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter incidents">
        {FILTERS.map(({ key, label }) => {
          const active = filter === key;
          return (
            <button
              key={key}
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(key)}
              className={
                "rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition-colors duration-150 " +
                (active
                  ? "border-red-200 bg-red-tint text-red"
                  : "border-line bg-white text-ink-dim hover:border-slate-300")
              }
            >
              {label} <span className="text-ink-faint">{loading ? "" : counts[key]}</span>
            </button>
          );
        })}
      </div>

      {loading && <div className="h-28 rounded-2xl bg-white border border-line animate-pulse" />}
      {!loading && shown.length === 0 && (
        <div className="rounded-card bg-white/90 shadow-card ring-1 ring-white/70 px-6 py-10 text-center">
          <p className="text-[14px] font-medium text-ink-dim">
            {mine.length === 0 ? "No incident history yet" : "No incidents match this filter"}
          </p>
          <p className="mt-1 text-[13px] text-ink-faint">
            Incidents appear here once your hospital accepts them.
          </p>
        </div>
      )}
      <div className="space-y-4">
        {shown.map((incident) => (
          <IncidentCard key={incident.id} incident={incident} />
        ))}
      </div>
    </>
  );
}
