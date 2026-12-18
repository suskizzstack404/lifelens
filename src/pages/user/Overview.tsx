import { Link } from "react-router-dom";
import { ArrowRight, Siren, Sparkles, UserRound } from "lucide-react";
import { useAuth } from "../../auth/useAuth";
import { useUserPortal } from "../../layouts/userPortalContext";
import UserPageHeader from "./UserPageHeader";
import ActiveIncident from "../../components/dashboard/ActiveIncident";
import EmergencyCall from "../../components/portal/EmergencyCall";
import RecentIncidents from "../../components/dashboard/RecentIncidents";

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function Overview() {
  const { profile } = useAuth();
  const { incidents, loading, listError } = useUserPortal();
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || "there";
  // A minimal, honest definition of "complete": a name and a blood group on file.
  const profileComplete = Boolean(profile?.full_name && profile?.blood_group);

  return (
    <>
      <UserPageHeader
        title={`${greeting()}, ${firstName.toUpperCase()}`}
        subtitle="Stay prepared. Help is only a few steps away."
      />
      <div className="space-y-5">
        <div className="grid gap-5 xl:grid-cols-12">
          <section className="relative overflow-hidden rounded-card bg-gradient-to-br from-red-tint via-white to-cyan-tint p-8 shadow-card ring-1 ring-white/70 xl:col-span-7">
            <div className="max-w-md">
              <p className="mono-label flex items-center gap-2 text-red">
                <Siren size={15} aria-hidden /> Emergency assistance
              </p>
              <h2 className="mt-3 text-[30px] font-medium leading-[1.1] tracking-[-0.02em] text-ink">
                Need help right now?
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-dim">
                Report an accident and share your live location. Only use this for a genuine emergency.
              </p>
              <Link
                to="/dashboard/report"
                aria-label="Report an accident"
                className="mt-6 inline-flex items-center gap-2.5 rounded-2xl bg-red px-8 py-4 text-[16px] font-semibold text-white shadow-[0_14px_30px_-10px_rgba(232,56,44,0.8)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red"
              >
                <Siren size={18} aria-hidden /> Report an accident
              </Link>
              <div className="mt-6 flex items-start gap-3 rounded-2xl bg-white/80 px-4 py-3 ring-1 ring-line">
                <Sparkles size={16} className="mt-0.5 shrink-0 text-ink-faint" aria-hidden />
                <p className="text-[12.5px] text-ink-dim">
                  <span className="font-medium text-ink">AI voice and text assistant — not connected yet.</span>{" "}
                  Manual reporting works now and is always available.
                </p>
              </div>
            </div>
            <span
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full border border-red/10"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-red/10"
            />
          </section>
          <div className="xl:col-span-5">
            <ActiveIncident incidents={incidents} />
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <RecentIncidents incidents={incidents.slice(0, 3)} loading={loading} listError={listError} />
            {incidents.length > 3 && (
              <Link
                to="/dashboard/incidents"
                className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-cyan-ink hover:underline"
              >
                View all {incidents.length} incidents <ArrowRight size={13} aria-hidden />
              </Link>
            )}
          </div>
          <div className="space-y-5 xl:col-span-5">
            <Link
              to="/dashboard/profile"
              className="flex items-center gap-4 rounded-card bg-white/90 p-5 shadow-card ring-1 ring-white/70 transition-colors hover:bg-white"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-tint text-cyan-ink">
                <UserRound size={20} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-medium text-ink">Emergency Profile</span>
                <span className="block text-[12.5px] text-ink-dim">
                  {profileComplete
                    ? "Name and blood group are on file."
                    : "Add your name and blood group so responders can help you faster."}
                </span>
              </span>
              <ArrowRight size={16} className="text-ink-faint" aria-hidden />
            </Link>
            <div className="flex items-center justify-between gap-4 rounded-card bg-red-tint p-5 ring-1 ring-red/15">
              <div>
                <p className="text-[14px] font-medium text-ink">Emergency helpline</p>
                <p className="text-[12.5px] text-ink-dim">Call first. You do not need to report before calling.</p>
              </div>
              <EmergencyCall />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
