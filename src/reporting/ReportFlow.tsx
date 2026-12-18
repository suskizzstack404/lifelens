import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { useReportDraft } from "./useReportDraft";
import { HospitalStep, InjuryStep, LocationStep, PatientStep, ReviewStep } from "./steps";
import { Card } from "../components/portal/ui";

const STEPS = [
  { n: 1, label: "Location" },
  { n: 2, label: "Patient" },
  { n: 3, label: "Injury" },
  { n: 4, label: "Hospital" },
  { n: 5, label: "Review" },
];

const TITLES: Record<number, string> = {
  1: "Where did it happen?",
  2: "Who needs help?",
  3: "What are the injuries?",
  4: "Choose a hospital",
  5: "Review and submit",
};

/**
 * Five steps, ONE draft. Moving between steps only updates that draft; the single
 * Submit button on step 5 is the only thing that creates an incident.
 */
export default function ReportFlow() {
  const navigate = useNavigate();
  const { draft, loading, loadError, saveError, submitting, submitError, save, submit } = useReportDraft();
  const [confirmed, setConfirmed] = useState(false);

  if (loading) return <div className="h-64 animate-pulse rounded-card bg-white/80" />;
  if (loadError || !draft) {
    return (
      <Card className="px-6 py-10 text-center">
        <p className="text-[14px] font-medium text-ink">Could not start a report</p>
        <p className="mt-1 text-[13px] text-ink-dim">{loadError ?? "Unknown error."} Call 112 if this is an emergency.</p>
      </Card>
    );
  }

  const step = Math.min(Math.max(draft.step, 1), 5);
  const goto = (n: number) => void save({ step: n });

  async function handleSubmit() {
    const incident = await submit();
    if (incident) navigate(`/dashboard/incidents/${incident.id}`, { replace: true });
  }

  return (
    <div>
      <ol className="mb-6 flex items-center gap-2 overflow-x-auto" aria-label="Report progress">
        {STEPS.map((s) => {
          const done = s.n < step;
          const current = s.n === step;
          return (
            <li key={s.n} className="flex min-w-0 flex-1 items-center gap-2">
              <button
                type="button"
                onClick={() => s.n < step && goto(s.n)}
                disabled={s.n > step}
                aria-current={current ? "step" : undefined}
                className={
                  "flex min-w-0 flex-1 items-center gap-2 rounded-2xl px-3 py-2.5 text-left text-[12.5px] font-medium " +
                  (current ? "bg-cyan-tint text-cyan-ink" : done ? "bg-white text-ink ring-1 ring-line" : "bg-white/60 text-ink-faint ring-1 ring-line")
                }
              >
                <span
                  className={
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] " +
                    (current ? "bg-cyan text-white" : done ? "bg-green text-white" : "bg-bg-panel text-ink-faint")
                  }
                >
                  {done ? <Check size={12} aria-hidden /> : s.n}
                </span>
                <span className="truncate">{s.label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <Card className="p-6 sm:p-8">
        <h2 className="mb-1 text-[22px] font-medium tracking-[-0.01em] text-ink">{TITLES[step]}</h2>
        <p className="mb-6 text-[12.5px] text-ink-faint">Step {step} of 5 · saved automatically to your draft</p>

        {step === 1 && <LocationStep draft={draft} save={save} />}
        {step === 2 && <PatientStep draft={draft} save={save} />}
        {step === 3 && <InjuryStep draft={draft} save={save} />}
        {step === 4 && <HospitalStep draft={draft} save={save} />}
        {step === 5 && (
          <div className="space-y-5">
            <ReviewStep draft={draft} goto={goto} />
            <label className="flex items-start gap-3 rounded-2xl bg-bg-panel/70 px-4 py-3.5 text-[13px] text-ink">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#0f8fa3]"
              />
              <span>
                I confirm this report is accurate to the best of my knowledge. LifeLens is an academic prototype and
                does not dispatch emergency services — I will call 112 for immediate help.
              </span>
            </label>
            {submitError && <p className="text-[13px] text-red">{submitError} You can try again.</p>}
          </div>
        )}

        {saveError && <p className="mt-4 text-[12.5px] text-red">Could not save your latest change: {saveError}</p>}

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5">
          <button
            type="button"
            onClick={() => goto(step - 1)}
            disabled={step === 1 || submitting}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-5 py-2.5 text-[13.5px] font-medium text-ink-dim ring-1 ring-line hover:text-ink disabled:invisible"
          >
            <ArrowLeft size={14} aria-hidden /> Back
          </button>
          {step < 5 ? (
            <button
              type="button"
              onClick={() => goto(step + 1)}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-cyan px-6 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(15,143,163,0.8)] hover:bg-cyan-ink"
            >
              Next <ArrowRight size={14} aria-hidden />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={!confirmed || submitting}
              className="inline-flex items-center gap-2 rounded-2xl bg-red px-7 py-3 text-[14px] font-semibold text-white shadow-[0_10px_22px_-8px_rgba(232,56,44,0.8)] hover:bg-red/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 size={14} className="animate-spin" aria-hidden />}
              {submitting ? "Submitting…" : "Submit report"}
            </button>
          )}
        </div>
      </Card>
    </div>
  );
}
