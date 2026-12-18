import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Loader2, Siren } from "lucide-react";
import type { ReportStage } from "../../incidents/useIncidents";

const STEPS: { stage: ReportStage[]; label: string }[] = [
  { stage: ["locating"], label: "Confirm emergency" },
  { stage: ["located", "saving"], label: "Capture location" },
  { stage: ["success"], label: "Create incident" },
];

const BUSY_STAGES: ReportStage[] = ["locating", "located", "saving"];

function stepState(stepIndex: number, stage: ReportStage): "done" | "active" | "pending" {
  if (stage === "idle" || stage === "error") return "pending";
  const order: ReportStage[] = ["locating", "located", "saving", "success"];
  const currentIndex = order.indexOf(stage);
  const stepStartIndex = order.indexOf(STEPS[stepIndex].stage[0]);
  const stepEndIndex = order.indexOf(STEPS[stepIndex].stage[STEPS[stepIndex].stage.length - 1]);
  if (currentIndex > stepEndIndex || (stage === "success" && stepIndex < 2)) return "done";
  if (currentIndex >= stepStartIndex && currentIndex <= stepEndIndex) return "active";
  return "pending";
}

export default function EmergencyAction({
  stage,
  stageError,
  onReport,
}: {
  stage: ReportStage;
  stageError: string | null;
  onReport: () => void;
}) {
  const busy = BUSY_STAGES.includes(stage);
  const inFlight = stage !== "idle" && stage !== "error";

  return (
    <section
      id="report-incident"
      className="rounded-2xl bg-gradient-to-br from-red-tint/70 via-white to-white ring-1 ring-red/15 px-6 py-7 md:px-8 md:py-8"
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="max-w-lg">
          <div className="flex items-center gap-2 text-red mb-2">
            <Siren size={16} aria-hidden />
            <p className="text-[12px] font-semibold tracking-[0.12em] uppercase">
              Emergency Assistance
            </p>
          </div>
          <h2 className="text-[22px] md:text-[24px] font-semibold text-ink">
            Need help right now?
          </h2>
          <p className="mt-1.5 text-[14px] text-ink-dim leading-relaxed">
            Report an accident and share your current location with LifeLens —
            we'll capture your GPS position and log it immediately.
          </p>
        </div>

        <div className="shrink-0 flex flex-col items-start md:items-end gap-2">
          <motion.button
            type="button"
            onClick={onReport}
            disabled={busy}
            whileHover={busy ? undefined : { scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="whitespace-nowrap rounded-full bg-red px-8 py-4 text-[15px] font-semibold text-white shadow-[0_10px_28px_rgba(220,38,38,0.25)] transition-colors duration-150 hover:bg-red active:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {busy && <Loader2 size={17} className="animate-spin" aria-hidden />}
            {stage === "success" && <CheckCircle2 size={17} aria-hidden />}
            {stage === "idle" || stage === "error" ? "Report Incident" : STAGE_LABEL[stage]}
          </motion.button>
          <p className="text-[11.5px] text-ink-faint max-w-[220px] text-left md:text-right">
            Only use this for a genuine emergency.
          </p>
        </div>
      </div>

      {stage === "error" && stageError && (
        <motion.p
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          role="alert"
          className="mt-4 flex items-center gap-1.5 text-[13px] text-red"
        >
          <AlertTriangle size={14} aria-hidden />
          {stageError}
        </motion.p>
      )}

      {inFlight && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mt-6 flex items-center gap-2"
        >
          {STEPS.map((step, i) => {
            const state = stepState(i, stage);
            return (
              <div key={step.label} className="flex items-center gap-2 flex-1">
                <div className="flex items-center gap-2 flex-1">
                  <span
                    className={
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold " +
                      (state === "done"
                        ? "bg-emerald-500 text-white"
                        : state === "active"
                          ? "bg-red text-white"
                          : "bg-slate-200 text-ink-faint")
                    }
                  >
                    {state === "done" ? "✓" : i + 1}
                  </span>
                  <span
                    className={
                      "text-[12px] font-medium " +
                      (state === "pending" ? "text-ink-faint" : "text-ink-dim")
                    }
                  >
                    {step.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && <div className="h-px flex-1 bg-slate-200" />}
              </div>
            );
          })}
        </motion.div>
      )}
    </section>
  );
}

const STAGE_LABEL: Partial<Record<ReportStage, string>> = {
  locating: "Locating you...",
  located: "Location acquired",
  saving: "Reporting incident...",
  success: "Incident reported",
};
