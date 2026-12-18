import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, CircleDot, MapPin } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useUserPortal } from "../../layouts/userPortalContext";
import UserPageHeader from "./UserPageHeader";
import AnatomyViewerLazy from "../../anatomy/AnatomyViewerLazy";
import { isRegionKey, regionLabel, type RegionKey } from "../../anatomy/regions";
import { Card, CardHeader } from "../../components/portal/ui";
import { StatusBadge } from "../../components/hospital/Badges";
import { useParticipatingHospitals } from "../../reporting/useParticipatingHospitals";
import { formatDateTime, formatLocation, shortId } from "../../lib/incidentFormat";
import type { IncidentEvent } from "../../lib/types";

const EVENT_LABEL: Record<string, string> = {
  submitted: "Report submitted",
  accepted: "A hospital accepted and is responding",
  released: "Returned to the queue",
  resolved: "Marked resolved by the hospital",
  cancelled: "Cancelled",
  status_changed: "Status updated",
};

/** Where a user lands after submitting: live status, timeline and what they reported. */
export default function IncidentTracking() {
  const { id } = useParams<{ id: string }>();
  const { incidents, loading } = useUserPortal();
  const incident = incidents.find((i) => i.id === id);
  const { hospitals } = useParticipatingHospitals();
  const [events, setEvents] = useState<IncidentEvent[]>([]);
  const version = incident?.updated_at;

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    supabase
      .from("incident_events")
      .select("id, incident_id, event, created_at")
      .eq("incident_id", id)
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        if (!cancelled) setEvents((data ?? []) as IncidentEvent[]);
      });
    return () => {
      cancelled = true;
    };
    // re-read the timeline whenever the incident row changes (Realtime updates updated_at)
  }, [id, version]);

  const back = (
    <Link to="/dashboard/incidents" className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-dim hover:text-ink">
      <ArrowLeft size={14} aria-hidden /> My Incidents
    </Link>
  );

  if (loading && !incident) return <div className="mt-8 h-40 animate-pulse rounded-card bg-white/80" />;
  if (!incident) {
    return (
      <>
        <UserPageHeader eyebrow="Tracking" title="Incident not found" />
        {back}
        <Card className="px-6 py-10 text-center text-[13.5px] text-ink-dim">This incident does not exist or is not yours.</Card>
      </>
    );
  }

  const regions = incident.injury_regions.filter(isRegionKey) as RegionKey[];
  const target = hospitals.find((h) => h.id === incident.target_hospital_id);
  const closed = incident.status === "RESOLVED" || incident.status === "CANCELLED";

  return (
    <>
      <UserPageHeader
        eyebrow={`Incident ${shortId(incident.id)}`}
        title="Incident tracking"
        subtitle={
          incident.status === "RESPONDING"
            ? "A hospital has accepted your report and is responding."
            : incident.status === "RESOLVED"
              ? "This incident has been resolved."
              : closed
                ? "This incident is closed."
                : "Your report has been submitted. Waiting for a hospital to respond — call 112 if it is urgent."
        }
      />
      {back}

      <div className="grid gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-7">
          <Card className="p-6">
            <CardHeader icon={CircleDot} tone="cyan" title="Status" action={<StatusBadge status={incident.status} />} />
            {events.length === 0 ? (
              <p className="text-[13px] text-ink-dim">Reported {formatDateTime(incident.created_at)}.</p>
            ) : (
              <ol className="space-y-3">
                {events.map((e) => (
                  <li key={e.id} className="flex items-start gap-3">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-green" aria-hidden />
                    <div>
                      <p className="text-[13.5px] font-medium text-ink">{EVENT_LABEL[e.event] ?? e.event}</p>
                      <p className="text-[12px] text-ink-faint">{formatDateTime(e.created_at)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          <Card className="p-6">
            <CardHeader icon={MapPin} tone="red" title="What you reported" />
            <dl className="divide-y divide-line text-[13px]">
              <div className="flex justify-between gap-4 py-2.5"><dt className="text-ink-dim">Location</dt><dd className="text-right font-medium text-ink">{formatLocation(incident)}</dd></div>
              {incident.incident_time && <div className="flex justify-between gap-4 py-2.5"><dt className="text-ink-dim">Incident time</dt><dd className="text-right font-medium text-ink">{formatDateTime(incident.incident_time)}</dd></div>}
              {incident.consciousness && <div className="flex justify-between gap-4 py-2.5"><dt className="text-ink-dim">Consciousness</dt><dd className="text-right font-medium capitalize text-ink">{incident.consciousness}</dd></div>}
              {incident.injured_count && <div className="flex justify-between gap-4 py-2.5"><dt className="text-ink-dim">Injured people</dt><dd className="text-right font-medium text-ink">{incident.injured_count}</dd></div>}
              <div className="flex justify-between gap-4 py-2.5"><dt className="text-ink-dim">Selected hospital</dt><dd className="text-right font-medium text-ink">{target ? target.name : incident.target_hospital_id ? "Selected hospital" : "None chosen"}</dd></div>
              <div className="flex justify-between gap-4 py-2.5"><dt className="text-ink-dim">Body regions</dt><dd className="text-right font-medium text-ink">{regions.length ? regions.map(regionLabel).join(", ") : "None marked"}</dd></div>
              {incident.description && <div className="py-2.5"><dt className="text-ink-dim">Your description</dt><dd className="mt-1 text-ink">{incident.description}</dd></div>}
            </dl>
          </Card>
        </div>

        <div className="xl:col-span-5">
          <Card className="flex min-h-[460px] flex-col overflow-hidden p-0">
            <div className="px-6 pt-6">
              <h2 className="text-[17px] font-medium text-ink">Reported injury locations</h2>
              <p className="mt-1 text-[12.5px] text-ink-dim">
                {regions.length ? "Only the regions you marked." : "No injury regions reported."}
              </p>
            </div>
            <div className="portal-platform relative mt-2 min-h-[340px] flex-1">
              <div className="absolute inset-0"><AnatomyViewerLazy regions={regions} focus="full" className="h-full w-full" /></div>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
