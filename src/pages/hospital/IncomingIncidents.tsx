import { useNavigate } from "react-router-dom";
import { useHospitalData } from "../../layouts/hospitalPortalContext";
import HospitalPageHeader from "../../components/hospital/HospitalPageHeader";
import IncidentCard from "../../components/hospital/IncidentCard";
import { useIncidentSearch } from "../../lib/useIncidentSearch";
import { NoHospitalBanner } from "../../components/hospital/Notices";

export default function IncomingIncidents() {
  const navigate = useNavigate();
  const search = useIncidentSearch();
  const { pending: allPending, loading, listError, hospital, hospitalLoading, busyId, actionError, clearActionError, act } =
    useHospitalData();
  const pending = allPending.filter(search.matches);
  const noHospital = !hospitalLoading && !hospital;

  async function accept(id: string) {
    const ok = await act("accept", id);
    if (ok) navigate(`/hospital/incidents/${id}`);
  }

  return (
    <>
      <HospitalPageHeader
        title="Incoming Incidents"
        subtitle="Emergency reports waiting for a hospital to respond."
      />
      {noHospital && <NoHospitalBanner />}
      {search.notice}
      {listError && <p className="mb-4 text-[13.5px] text-red">{listError}</p>}
      {actionError && (
        <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-tint px-4 py-3">
          <p className="text-[13px] text-red">{actionError}</p>
          <button onClick={clearActionError} className="text-[12px] font-medium text-red hover:underline">
            Dismiss
          </button>
        </div>
      )}

      <section>
        <h2 className="text-[13px] font-semibold tracking-[0.1em] text-ink-faint uppercase mb-3">
          Awaiting response {!loading && <span className="text-ink-faint">· {pending.length}</span>}
        </h2>
        {loading && <div className="h-28 rounded-2xl bg-white border border-line animate-pulse" />}
        {!loading && pending.length === 0 && (
          <div className="rounded-card bg-white/90 shadow-card ring-1 ring-white/70 px-6 py-10 text-center">
            <p className="text-[14px] font-medium text-ink-dim">No incidents awaiting response</p>
            <p className="mt-1 text-[13px] text-ink-faint">
              New reports from users appear here as they are submitted.
            </p>
          </div>
        )}
        <div className="space-y-4">
          {pending.map((incident) => (
            <IncidentCard
              key={incident.id}
              incident={incident}
              onAccept={() => accept(incident.id)}
              accepting={busyId === incident.id}
              disabled={busyId !== null || noHospital}
            />
          ))}
        </div>
      </section>

    </>
  );
}
