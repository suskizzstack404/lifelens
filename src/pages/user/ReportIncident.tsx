import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useIncidents } from "../../incidents/useIncidents";
import EmergencyAction from "../../components/dashboard/EmergencyAction";
import BodyRegionPicker from "../../components/dashboard/BodyRegionPicker";
import EmergencyCall from "../../components/portal/EmergencyCall";
import { Wordmark } from "../../components/portal/PortalSidebar";
import type { RegionKey } from "../../anatomy/regions";

/**
 * Focused, full-screen reporting experience. It opens from Home (it is not a sidebar item)
 * and keeps the 112 call button visible at all times.
 * NOTE: this is still the single-step report; the five-step draft workflow replaces its body.
 */
export default function ReportIncident() {
  const { stage, stageError, reportIncident } = useIncidents();
  const [regions, setRegions] = useState<RegionKey[]>([]);
  const busy = stage === "locating" || stage === "located" || stage === "saving";

  return (
    <div className="portal-canvas min-h-screen p-0 text-ink sm:p-4 lg:p-6">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1100px] flex-col overflow-hidden bg-shell/90 shadow-shell ring-1 ring-white/80 sm:rounded-[var(--radius-shell)]">
        <div className="flex items-center justify-between gap-3 border-b border-line bg-white/80 px-4 py-3.5 sm:px-8">
          <Wordmark to="/dashboard" />
          <div className="flex items-center gap-3">
            <EmergencyCall compact />
            <Link
              to="/dashboard"
              className="inline-flex h-11 items-center gap-1.5 rounded-2xl bg-white px-4 text-[13.5px] font-medium text-ink-dim shadow-card ring-1 ring-line hover:text-ink"
            >
              <ArrowLeft size={15} aria-hidden /> Back to Home
            </Link>
          </div>
        </div>

        <main className="flex-1 px-4 pb-12 pt-8 sm:px-8">
          <p className="mono-label mb-2 text-cyan-ink">Emergency</p>
          <h1 className="text-[28px] font-medium leading-[1.1] tracking-[-0.02em] md:text-[36px]">
            Report an accident
          </h1>
          <p className="mt-2 mb-6 max-w-[60ch] text-[14.5px] text-ink-dim">
            Share your live location so help can be directed to you. Call 112 any time — you never have to
            finish this report first.
          </p>
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <EmergencyAction
                stage={stage}
                stageError={stageError}
                onReport={async () => {
                  const result = await reportIncident(regions);
                  if (result.ok) setRegions([]);
                }}
              />
            </div>
            <div className="lg:col-span-5">
              <BodyRegionPicker value={regions} onChange={setRegions} disabled={busy} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
