import { useEffect, useRef, useState } from "react";
import { Loader2, LocateFixed, MapPin, Camera } from "lucide-react";
import type { Consciousness, DraftPatch, Gender, IncidentDraft } from "../lib/types";
import { distanceKm, formatDistance } from "../lib/geo";
import { regionLabel, isRegionKey, type RegionKey } from "../anatomy/regions";
import BodyRegionPicker from "../components/dashboard/BodyRegionPicker";
import { Card } from "../components/portal/ui";
import { useParticipatingHospitals } from "./useParticipatingHospitals";
import { captureLocation } from "./captureLocation";
import { Choice, Field, TextArea, TextField, inputCls } from "./fields";

type StepProps = { draft: IncidentDraft; save: (p: DraftPatch) => Promise<boolean> };

function toLocalInput(iso: string | null): string {
  const d = iso ? new Date(iso) : new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/* ------------------------------------------------------------------ step 1 */

export function LocationStep({ draft, save }: StepProps) {
  const [status, setStatus] = useState<"idle" | "locating">("idle");
  const [error, setError] = useState<string | null>(null);
  const attempted = useRef(false);
  const hasLocation = draft.latitude !== null || Boolean(draft.address_line);

  async function capture() {
    setStatus("locating");
    setError(null);
    try {
      const loc = await captureLocation();
      await save({ ...loc, location_corrected: false });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not get your location.");
    }
    setStatus("idle");
  }

  // Ask for GPS once, automatically, and only if this draft has no location yet.
  useEffect(() => {
    if (attempted.current || hasLocation) return;
    attempted.current = true;
    void capture();
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-2xl bg-cyan-tint px-4 py-3.5">
        <LocateFixed size={18} className="mt-0.5 shrink-0 text-cyan-ink" aria-hidden />
        <div className="min-w-0 flex-1 text-[13px]">
          {status === "locating" && (
            <p className="flex items-center gap-2 font-medium text-cyan-ink">
              <Loader2 size={14} className="animate-spin" aria-hidden /> Getting your location…
            </p>
          )}
          {status === "idle" && draft.latitude !== null && (
            <p className="font-medium text-cyan-ink">
              Location captured
              {draft.accuracy_meters !== null && ` (±${Math.round(draft.accuracy_meters)} m)`}. It is reused for the whole report.
            </p>
          )}
          {status === "idle" && draft.latitude === null && (
            <p className="text-ink-dim">
              {error ?? "Allow location access to fill this in automatically, or type the location below."}
            </p>
          )}
          {draft.latitude !== null && (
            <p className="mt-0.5 font-mono text-[11.5px] text-ink-dim">
              {draft.latitude.toFixed(6)}, {draft.longitude?.toFixed(6)}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => void capture()}
          disabled={status === "locating"}
          className="shrink-0 rounded-xl bg-white px-3 py-1.5 text-[12.5px] font-medium text-cyan-ink ring-1 ring-line hover:bg-bg-panel disabled:opacity-60"
        >
          {draft.latitude === null ? "Use my location" : "Update location"}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Location / landmark" hint="Edit this if the detected address is wrong.">
          <TextField
            value={draft.address_line}
            placeholder="e.g. Near Vasai station"
            maxLength={300}
            onCommit={(v) => void save({ address_line: v, location_corrected: true })}
          />
        </Field>
        <Field label="Area / city">
          <TextField
            value={draft.address_area}
            placeholder="e.g. Vasai West, Maharashtra"
            maxLength={300}
            onCommit={(v) => void save({ address_area: v, location_corrected: true })}
          />
        </Field>
      </div>
      {draft.location_corrected && (
        <p className="text-[12px] text-ink-dim">The address was corrected by you; GPS coordinates are unchanged.</p>
      )}

      <Field label="When did it happen?">
        <input
          type="datetime-local"
          value={toLocalInput(draft.incident_time)}
          max={toLocalInput(new Date().toISOString())}
          onChange={(e) => e.target.value && void save({ incident_time: new Date(e.target.value).toISOString() })}
          className={inputCls}
        />
      </Field>
    </div>
  );
}

/* ------------------------------------------------------------------ step 2 */

export function PatientStep({ draft, save }: StepProps) {
  return (
    <div className="space-y-5">
      <p className="text-[13px] text-ink-dim">
        Fill in only what you know. Leave anything else blank — nothing here is required.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Patient name">
          <TextField value={draft.patient_name} maxLength={200} onCommit={(v) => void save({ patient_name: v })} placeholder="Unknown" />
        </Field>
        <Field label="Approximate age">
          <input
            key={draft.patient_age ?? ""}
            type="number"
            min={0}
            max={120}
            inputMode="numeric"
            defaultValue={draft.patient_age ?? ""}
            placeholder="Unknown"
            onBlur={(e) => {
              const n = e.target.value === "" ? null : Math.min(120, Math.max(0, Math.round(Number(e.target.value))));
              if (n !== draft.patient_age) void save({ patient_age: n });
            }}
            className={inputCls}
          />
        </Field>
      </div>
      <Field label="Gender">
        <Choice<Gender>
          label="Gender"
          value={draft.patient_gender}
          onChange={(v) => void save({ patient_gender: v })}
          options={[
            { value: null, label: "Unknown" },
            { value: "male", label: "Male" },
            { value: "female", label: "Female" },
            { value: "other", label: "Other" },
          ]}
        />
      </Field>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Is the person conscious?" hint="As you observed it.">
          <Choice<Consciousness>
            label="Consciousness"
            value={draft.consciousness}
            onChange={(v) => void save({ consciousness: v })}
            options={[
              { value: null, label: "Not stated" },
              { value: "conscious", label: "Conscious" },
              { value: "unconscious", label: "Unconscious" },
              { value: "unknown", label: "Unsure" },
            ]}
          />
        </Field>
        <Field label="Number of injured people">
          <input
            key={draft.injured_count ?? ""}
            type="number"
            min={1}
            max={100}
            inputMode="numeric"
            defaultValue={draft.injured_count ?? ""}
            placeholder="Unknown"
            onBlur={(e) => {
              const n = e.target.value === "" ? null : Math.min(100, Math.max(1, Math.round(Number(e.target.value))));
              if (n !== draft.injured_count) void save({ injured_count: n });
            }}
            className={inputCls}
          />
        </Field>
      </div>
      <Field label="Other relevant details" hint="For example anything you were told about allergies or medication. Only what you actually know.">
        <TextArea value={draft.patient_notes} maxLength={1000} onCommit={(v) => void save({ patient_notes: v })} />
      </Field>
    </div>
  );
}

/* ------------------------------------------------------------------ step 3 */

export function InjuryStep({ draft, save }: StepProps) {
  const regions = draft.injury_regions.filter(isRegionKey) as RegionKey[];
  return (
    <div className="space-y-5">
      <BodyRegionPicker value={regions} onChange={(next) => void save({ injury_regions: next })} />
      <Field label="What happened and what do you see?" hint="Your own words. The original wording is kept for the hospital.">
        <TextArea
          value={draft.description}
          maxLength={2000}
          placeholder="e.g. Bike accident near the station. One person fell and his leg looks swollen."
          onCommit={(v) => void save({ description: v })}
        />
      </Field>
      <Card className="p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-bg-panel text-ink-faint">
            <Camera size={16} aria-hidden />
          </span>
          <div>
            <p className="text-[13.5px] font-medium text-ink">Injury photos — not available yet</p>
            <p className="mt-0.5 text-[12.5px] text-ink-dim">
              Photo upload and AI image observations are not connected yet. You can submit without photos.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ step 4 */

export function HospitalStep({ draft, save }: StepProps) {
  const { hospitals, error, loading } = useParticipatingHospitals();
  const withDistance = hospitals
    .map((h) => ({
      h,
      km:
        draft.latitude !== null && draft.longitude !== null && h.latitude !== null && h.longitude !== null
          ? distanceKm(draft.latitude, draft.longitude, h.latitude, h.longitude)
          : null,
    }))
    .sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity));

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-ink-dim">
        Only hospitals registered with LifeLens can receive a report. Choosing one is optional.
      </p>
      {loading && <div className="h-24 animate-pulse rounded-2xl bg-bg-panel" />}
      {error && <p className="text-[13px] text-red">Could not load hospitals: {error}</p>}
      {!loading && !error && withDistance.length === 0 && (
        <Card className="px-5 py-8 text-center">
          <p className="text-[14px] font-medium text-ink">No participating hospitals are registered yet</p>
          <p className="mt-1 text-[12.5px] text-ink-dim">
            You can still submit. Call 112 for immediate help — LifeLens does not dispatch emergency services.
          </p>
        </Card>
      )}
      <ul className="space-y-2.5" role="radiogroup" aria-label="Participating hospitals">
        {withDistance.map(({ h, km }) => {
          const on = draft.target_hospital_id === h.id;
          return (
            <li key={h.id}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => void save({ target_hospital_id: on ? null : h.id })}
                className={
                  "flex w-full items-center gap-4 rounded-2xl px-4 py-3.5 text-left ring-1 transition-colors " +
                  (on ? "bg-cyan-tint ring-cyan" : "bg-white ring-line hover:bg-bg-panel/60")
                }
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-cyan-ink shadow-card">
                  <MapPin size={18} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-medium text-ink">{h.name}</span>
                    <span className="rounded-full bg-green-tint px-2 py-0.5 text-[10.5px] font-semibold text-green">
                      Participating
                    </span>
                  </span>
                  <span className="block truncate text-[12.5px] text-ink-dim">
                    {[h.address, h.city].filter(Boolean).join(", ") || "Address not provided"}
                  </span>
                </span>
                <span className="shrink-0 text-[12.5px] text-ink-dim">
                  {km !== null ? formatDistance(km) : "Distance unknown"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-[11.5px] text-ink-faint">
        Other hospitals nearby that are not on LifeLens, and a map view, are not shown yet.
        {!draft.target_hospital_id && withDistance.length > 0 &&
          " If you do not choose one, the report is visible to participating hospital staff."}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ step 5 */

const CONSCIOUSNESS_LABEL: Record<Consciousness, string> = {
  conscious: "Conscious (as reported)",
  unconscious: "Unconscious (as reported)",
  unknown: "Unsure",
};

function Section({ title, step, goto, children }: { title: string; step: number; goto: (n: number) => void; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[14px] font-medium text-ink">{title}</h3>
        <button type="button" onClick={() => goto(step)} className="text-[12.5px] font-medium text-cyan-ink hover:underline">
          Edit
        </button>
      </div>
      <dl className="space-y-1.5 text-[13px]">{children}</dl>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="shrink-0 text-ink-dim">{label}</dt>
      <dd className={"min-w-0 break-words text-right " + (value ? "text-ink" : "italic text-ink-faint")}>
        {value || "Not provided"}
      </dd>
    </div>
  );
}

export function ReviewStep({ draft, goto }: { draft: IncidentDraft; goto: (n: number) => void }) {
  const { hospitals } = useParticipatingHospitals();
  const hospital = hospitals.find((h) => h.id === draft.target_hospital_id);
  const address = [draft.address_line, draft.address_area].filter(Boolean).join(", ");
  const regions = draft.injury_regions.filter(isRegionKey).map((r) => regionLabel(r as RegionKey));
  return (
    <div className="space-y-4">
      <Section title="Location and time" step={1} goto={goto}>
        <Row label="Location" value={address} />
        <Row label="GPS" value={draft.latitude !== null ? `${draft.latitude.toFixed(5)}, ${draft.longitude?.toFixed(5)}` : null} />
        <Row label="Time" value={draft.incident_time ? new Date(draft.incident_time).toLocaleString() : null} />
      </Section>
      <Section title="Patient" step={2} goto={goto}>
        <Row label="Name" value={draft.patient_name} />
        <Row label="Age" value={draft.patient_age} />
        <Row label="Gender" value={draft.patient_gender ? draft.patient_gender[0].toUpperCase() + draft.patient_gender.slice(1) : null} />
        <Row label="Consciousness" value={draft.consciousness ? CONSCIOUSNESS_LABEL[draft.consciousness] : null} />
        <Row label="Injured people" value={draft.injured_count} />
        <Row label="Other details" value={draft.patient_notes} />
      </Section>
      <Section title="Injury (reported by you)" step={3} goto={goto}>
        <Row label="Body regions" value={regions.length ? regions.join(", ") : null} />
        <Row label="Description" value={draft.description} />
        <Row label="Photos" value="None — upload is not available yet" />
        <Row label="AI observations" value="None — not connected yet" />
      </Section>
      <Section title="Hospital" step={4} goto={goto}>
        <Row label="Selected" value={hospital ? `${hospital.name} (participating)` : draft.target_hospital_id ? "Selected hospital" : "None chosen"} />
      </Section>
    </div>
  );
}
