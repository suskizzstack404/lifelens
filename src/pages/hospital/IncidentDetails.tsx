import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  ClipboardList,
  ExternalLink,
  Loader2,
  Lock,
  MapPin,
  Phone,
  Undo2,
  UserRound,
  Users,
} from "lucide-react";
import { useHospitalData } from "../../layouts/hospitalPortalContext";
import { useIncidentPatient } from "../../hospital/useIncidentPatient";
import HospitalPageHeader from "../../components/hospital/HospitalPageHeader";
import { StatusBadge, WaitingBadge } from "../../components/hospital/Badges";
import { AiAssessmentNotice, InjuryImagesNotice } from "../../components/hospital/Notices";
import IncidentBodyViewer from "../../components/hospital/IncidentBodyViewer";
import { Card, CardHeader } from "../../components/portal/ui";
import { formatDateTime, formatLocation, shortId } from "../../lib/incidentFormat";

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <span className="shrink-0 text-[13px] text-ink-dim">{label}</span>
      <span className="min-w-0 break-words text-right text-[13px] font-medium text-ink">{value}</span>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="py-2.5">
      <p className="text-[11.5px] text-ink-faint">{label}</p>
      <p className={"mt-0.5 text-[14px] " + (value ? "text-ink" : "italic text-ink-faint")}>
        {value || "Not provided"}
      </p>
    </div>
  );
}

function Locked({ children }: { children: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-bg-panel/70 px-4 py-4">
      <Lock size={16} className="mt-0.5 shrink-0 text-ink-faint" aria-hidden />
      <p className="text-[12.5px] text-ink-dim">{children}</p>
    </div>
  );
}

const btnBase =
  "inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-[13.5px] font-semibold transition-colors duration-150 disabled:opacity-60";

export default function IncidentDetails() {
  const { id } = useParams<{ id: string }>();
  const { incidents, loading, hospital, busyId, actionError, clearActionError, act } = useHospitalData();
  const [confirm, setConfirm] = useState<"resolve" | "release" | null>(null);

  const incident = incidents.find((i) => i.id === id);
  const unclaimed = incident?.hospital_id === null;
  // RLS only returns claimed incidents that belong to this hospital, so
  // "claimed and visible" means "ours".
  const ours = Boolean(incident && incident.hospital_id !== null);
  const patient = useIncidentPatient(incident, ours);
  const busy = busyId === incident?.id;

  const back = (
    <Link
      to={ours && incident?.status !== "RESPONDING" ? "/hospital/history" : "/hospital/incidents"}
      className="mb-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-dim hover:text-ink"
    >
      <ArrowLeft size={14} aria-hidden /> Back
    </Link>
  );

  if (loading && !incident) {
    return (
      <>
        <HospitalPageHeader title="Incident details" />
        <div className="h-40 animate-pulse rounded-card bg-white/80" />
      </>
    );
  }

  if (!incident) {
    return (
      <>
        <HospitalPageHeader title="Incident details" />
        {back}
        <Card className="mt-3 px-6 py-10 text-center">
          <p className="text-[14px] font-medium text-ink">Incident not available</p>
          <p className="mt-1 text-[13px] text-ink-dim">
            It may have been accepted by another hospital, cancelled, or you may not have access to it.
          </p>
        </Card>
      </>
    );
  }

  const hasCoords = incident.latitude !== null && incident.longitude !== null;
  const mapsUrl = hasCoords ? `https://www.google.com/maps?q=${incident.latitude},${incident.longitude}` : null;

  return (
    <>
      <HospitalPageHeader
        eyebrow={`Incident ${shortId(incident.id)}`}
        title="Incident details"
        subtitle="Review the report and respond."
      />
      {back}

      {actionError && (
        <div className="mt-3 flex items-start justify-between gap-3 rounded-2xl bg-red-tint px-4 py-3 ring-1 ring-red/20">
          <p className="text-[13px] text-red">{actionError}</p>
          <button onClick={clearActionError} className="text-[12px] font-medium text-red hover:underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="mt-3 space-y-5">
        {/* ---------- summary + response actions ---------- */}
        <Card className="bg-gradient-to-br from-red-tint/70 via-white to-white p-6">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[14px] font-medium text-ink">{shortId(incident.id)}</span>
            <StatusBadge status={incident.status} />
            {unclaimed && <WaitingBadge createdAt={incident.created_at} />}
            <span className="ml-auto text-[12.5px] text-ink-dim">Reported {formatDateTime(incident.created_at)}</span>
          </div>

          {unclaimed && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => act("accept", incident.id)}
                disabled={busy || !hospital}
                className={btnBase + " bg-red text-white shadow-[0_8px_18px_-8px_rgba(232,56,44,0.8)] hover:bg-red/90"}
              >
                {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Check size={14} aria-hidden />}
                Accept &amp; respond
              </button>
              <p className="text-[12.5px] text-ink-dim">
                Accepting assigns this incident to {hospital?.name ?? "your hospital"} and unlocks the patient's
                emergency information.
              </p>
            </div>
          )}

          {ours && incident.status === "RESPONDING" && (
            <div className="flex flex-wrap items-center gap-3">
              {confirm === null && (
                <>
                  <button
                    onClick={() => setConfirm("resolve")}
                    className={btnBase + " bg-green text-white hover:bg-green/90"}
                  >
                    <Check size={14} aria-hidden /> Mark resolved
                  </button>
                  <button
                    onClick={() => setConfirm("release")}
                    className={btnBase + " bg-white text-ink-dim ring-1 ring-line hover:text-ink"}
                  >
                    <Undo2 size={14} aria-hidden /> Release to queue
                  </button>
                </>
              )}
              {confirm !== null && (
                <>
                  <p className="text-[13px] text-ink">
                    {confirm === "resolve"
                      ? "Mark this incident as resolved? This closes it for the reporter."
                      : "Hand this incident back so another hospital can respond?"}
                  </p>
                  <button
                    onClick={async () => {
                      await act(confirm, incident.id);
                      setConfirm(null);
                    }}
                    disabled={busy}
                    className={btnBase + " bg-ink text-white hover:bg-ink/90"}
                  >
                    {busy && <Loader2 size={13} className="animate-spin" aria-hidden />}
                    Confirm
                  </button>
                  <button onClick={() => setConfirm(null)} className="text-[13px] font-medium text-ink-dim hover:text-ink">
                    Cancel
                  </button>
                </>
              )}
            </div>
          )}

          {ours && incident.status !== "RESPONDING" && (
            <p className="text-[13px] text-ink-dim">
              {incident.status === "RESOLVED"
                ? "This incident has been resolved. No further actions are available."
                : incident.status === "CANCELLED"
                  ? "The reporter cancelled this incident. No further actions are available."
                  : "No further actions are available."}
            </p>
          )}
        </Card>

        {(incident.description || incident.original_transcript) && (
          <Card className="p-6">
            <CardHeader icon={ClipboardList} tone="amber" title="Bystander's description" />
            {incident.description && <p className="text-[14px] text-ink">{incident.description}</p>}
            {incident.original_transcript && incident.original_transcript !== incident.description && (
              <p className="mt-3 text-[12.5px] text-ink-dim">
                <span className="font-medium">Original wording:</span> {incident.original_transcript}
              </p>
            )}
            <p className="mt-3 text-[11.5px] text-ink-faint">Reported by the bystander — not verified by LifeLens.</p>
          </Card>
        )}

        {/* ---------- 3D viewer (centrepiece) + summary / location ---------- */}
        <div className="grid gap-5 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <IncidentBodyViewer regions={incident.injury_regions ?? []} />
          </div>

          <div className="flex flex-col gap-5 xl:col-span-5">
            <Card className="p-6">
              <CardHeader icon={ClipboardList} tone="cyan" title="Incident" />
              <div className="divide-y divide-line">
                <Row label="Incident ID" value={<span className="font-mono">{shortId(incident.id)}</span>} />
                <Row label="Status" value={<StatusBadge status={incident.status} />} />
                <Row label="Reported" value={formatDateTime(incident.created_at)} />
                {incident.accepted_at && <Row label="Accepted" value={formatDateTime(incident.accepted_at)} />}
                {incident.resolved_at && <Row label="Resolved" value={formatDateTime(incident.resolved_at)} />}
                {incident.incident_time && <Row label="Incident time" value={formatDateTime(incident.incident_time)} />}
                {incident.consciousness && <Row label="Consciousness (reported)" value={<span className="capitalize">{incident.consciousness}</span>} />}
                {incident.injured_count && <Row label="Injured people (reported)" value={incident.injured_count} />}
                {incident.notes && <Row label="Reporter notes" value={incident.notes} />}
              </div>
            </Card>

            <Card className="p-6">
              <CardHeader icon={MapPin} tone="red" title="Location" />
              <p className="text-[14px] text-ink">{formatLocation(incident, "Readable address unavailable")}</p>
              {hasCoords && (
                <div className="mt-3 divide-y divide-line">
                  <Row
                    label="GPS coordinates"
                    value={<span className="font-mono">{incident.latitude!.toFixed(6)}, {incident.longitude!.toFixed(6)}</span>}
                  />
                  {incident.accuracy_meters !== null && (
                    <Row label="Accuracy" value={`± ${Math.round(incident.accuracy_meters)} m`} />
                  )}
                </div>
              )}
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-cyan-ink hover:underline"
                >
                  Open in maps <ExternalLink size={12} aria-hidden />
                </a>
              )}
            </Card>
          </div>
        </div>

        {/* ---------- patient (authorised only) ---------- */}
        <div className="grid items-start gap-5 md:grid-cols-2">
          <Card className="p-6">
            <CardHeader icon={UserRound} tone="cyan" title="Patient emergency profile" />
            {!ours && (
              <Locked>
                Patient medical information is shared only with the hospital that accepts the incident. Accept it to view this patient's profile.
              </Locked>
            )}
            {ours && patient.loading && <div className="h-20 animate-pulse rounded-2xl bg-bg-panel" />}
            {ours && !patient.loading && patient.error && <p className="text-[13px] text-red">{patient.error}</p>}
            {ours && !patient.loading && !patient.error && patient.info.details && (
              <div className="mb-4 rounded-2xl bg-bg-panel/70 px-4 py-2">
                <p className="pt-2 text-[11px] font-medium text-ink-faint">Reported by the bystander about this patient</p>
                <div className="divide-y divide-line">
                  <Field label="Name" value={patient.info.details.patient_name} />
                  <Field label="Approximate age" value={patient.info.details.patient_age !== null ? String(patient.info.details.patient_age) : null} />
                  <Field label="Gender" value={patient.info.details.patient_gender} />
                  <Field label="Other details" value={patient.info.details.patient_notes} />
                </div>
              </div>
            )}
            {ours && !patient.loading && !patient.error && (
              <div className="divide-y divide-line">
                <Field label="Name" value={patient.info.profile?.full_name} />
                <Field label="Blood group" value={patient.info.profile?.blood_group} />
                <Field label="Allergies" value={patient.info.profile?.allergies} />
                <Field label="Medical notes" value={patient.info.profile?.medical_notes} />
              </div>
            )}
            {ours && !patient.loading && !patient.error && (
              <p className="mt-3 text-[11.5px] text-ink-faint">
                Self-reported by the patient; it may be incomplete or out of date.
              </p>
            )}
          </Card>

          <Card className="p-6">
            <CardHeader icon={Users} tone="amber" title="Emergency contacts" />
            {!ours && <Locked>Emergency contacts are shown after your hospital accepts the incident.</Locked>}
            {ours && patient.loading && <div className="h-20 animate-pulse rounded-2xl bg-bg-panel" />}
            {ours && !patient.loading && patient.info.contacts.length === 0 && (
              <p className="text-[13px] text-ink-dim">The patient has not added any emergency contacts.</p>
            )}
            {ours && !patient.loading && patient.info.contacts.length > 0 && (
              <ul className="divide-y divide-line">
                {patient.info.contacts.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-medium text-ink">
                        {c.name}
                        {c.is_primary && (
                          <span className="ml-2 rounded-full bg-cyan-tint px-2 py-0.5 text-[10px] font-semibold text-cyan-ink">
                            Primary
                          </span>
                        )}
                      </p>
                      <p className="text-[12px] text-ink-faint">{c.relationship || "Relationship not given"}</p>
                    </div>
                    <a
                      href={`tel:${c.phone}`}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-cyan-tint px-3 py-1.5 text-[12.5px] font-medium text-cyan-ink hover:bg-cyan hover:text-white"
                    >
                      <Phone size={12} aria-hidden /> {c.phone}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="grid items-start gap-5 md:grid-cols-2">
          <InjuryImagesNotice />
          <AiAssessmentNotice />
        </div>
      </div>
    </>
  );
}
