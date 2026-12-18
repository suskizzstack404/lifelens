import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import ReportFlow from "../../reporting/ReportFlow";
import EmergencyCall from "../../components/portal/EmergencyCall";
import { Wordmark } from "../../components/portal/PortalSidebar";

/**
 * Focused, full-screen guided report. It opens from Home (it is not a sidebar item) and keeps
 * the 112 button visible at all times. The five steps edit ONE draft; see src/reporting.
 */
export default function ReportIncident() {
  return (
    <div className="portal-canvas min-h-screen p-0 text-ink sm:p-4 lg:p-6">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1000px] flex-col overflow-hidden bg-shell/90 shadow-shell ring-1 ring-white/80 sm:rounded-[var(--radius-shell)]">
        <div className="flex items-center justify-between gap-3 border-b border-line bg-white/80 px-4 py-3.5 sm:px-8">
          <Wordmark to="/dashboard" />
          <div className="flex items-center gap-3">
            <EmergencyCall compact />
            <Link
              to="/dashboard"
              className="inline-flex h-11 items-center gap-1.5 rounded-2xl bg-white px-4 text-[13.5px] font-medium text-ink-dim shadow-card ring-1 ring-line hover:text-ink"
            >
              <ArrowLeft size={15} aria-hidden /> Exit
            </Link>
          </div>
        </div>

        <main className="flex-1 px-4 pb-12 pt-8 sm:px-8">
          <p className="mono-label mb-2 text-cyan-ink">Emergency</p>
          <h1 className="text-[28px] font-medium leading-[1.1] tracking-[-0.02em] md:text-[34px]">Report an accident</h1>
          <p className="mb-6 mt-2 max-w-[62ch] text-[14.5px] text-ink-dim">
            Call 112 first if anyone is in danger — you never have to finish this report before calling.
            Nothing is sent to a hospital until you confirm on the last step.
          </p>
          <ReportFlow />
        </main>
      </div>
    </div>
  );
}
