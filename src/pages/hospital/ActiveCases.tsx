import { useHospitalData } from "../../layouts/hospitalPortalContext";
import HospitalPageHeader from "../../components/hospital/HospitalPageHeader";
import IncidentCard from "../../components/hospital/IncidentCard";
import { NoHospitalBanner } from "../../components/hospital/Notices";
import { Card } from "../../components/portal/ui";
import { useIncidentSearch } from "../../lib/useIncidentSearch";

/** Incidents your hospital has accepted and is currently responding to. */
export default function ActiveCases() {
  const search = useIncidentSearch();
  const { mine, loading, listError, hospital, hospitalLoading } = useHospitalData();
  const active = mine.filter((i) => i.status === "RESPONDING").filter(search.matches);

  return (
    <>
      <HospitalPageHeader
        title="Active Cases"
        subtitle="Incidents your hospital has accepted and is responding to."
      />
      {!hospitalLoading && !hospital && <NoHospitalBanner />}
      {search.notice}
      {listError && <p className="mb-4 text-[13.5px] text-red">{listError}</p>}
      {loading && <div className="h-28 animate-pulse rounded-card bg-white/80" />}
      {!loading && active.length === 0 && (
        <Card className="px-6 py-10 text-center">
          <p className="text-[14px] font-medium text-ink">No active cases</p>
          <p className="mt-1 text-[13px] text-ink-dim">
            Incidents appear here after your hospital accepts them, until they are resolved or released.
          </p>
        </Card>
      )}
      <div className="space-y-4">
        {active.map((incident) => (
          <IncidentCard key={incident.id} incident={incident} />
        ))}
      </div>
    </>
  );
}
