import type { ReactNode } from "react";
import { useAuth } from "../../auth/useAuth";
import { useHospitalData } from "../../layouts/hospitalPortalContext";
import HospitalPageHeader from "../../components/hospital/HospitalPageHeader";
import { NoHospitalBanner } from "../../components/hospital/Notices";

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="py-2.5 flex items-center justify-between gap-4">
      <span className="text-[13px] text-ink-dim">{label}</span>
      <span className="text-[13px] font-medium text-ink text-right">
        {value || <span className="text-ink-faint italic font-normal">Not provided</span>}
      </span>
    </div>
  );
}

export default function HospitalProfile() {
  const { user, profile } = useAuth();
  const { hospital, hospitalLoading } = useHospitalData();

  return (
    <>
      <HospitalPageHeader title="Hospital Profile" subtitle="Your hospital and your staff account." />
      {!hospitalLoading && !hospital && <NoHospitalBanner />}

      <div className="space-y-6">
        <section className="rounded-card bg-white/90 shadow-card ring-1 ring-white/70 px-6 py-6">
          <h2 className="text-[13px] font-semibold tracking-[0.1em] text-ink-faint uppercase mb-3">Hospital</h2>
          {hospitalLoading ? (
            <div className="h-24 rounded-xl bg-bg-panel animate-pulse" />
          ) : (
            <div className="divide-y divide-line">
              <Row label="Name" value={hospital?.name} />
              <Row label="Address" value={hospital?.address} />
              <Row label="City" value={hospital?.city} />
              <Row label="Phone" value={hospital?.phone} />
            </div>
          )}
          <p className="mt-3 text-[12px] text-ink-faint">
            Hospital details are maintained by a LifeLens administrator.
          </p>
        </section>

        <section className="rounded-card bg-white/90 shadow-card ring-1 ring-white/70 px-6 py-6">
          <h2 className="text-[13px] font-semibold tracking-[0.1em] text-ink-faint uppercase mb-3">Your account</h2>
          <div className="divide-y divide-line">
            <Row label="Name" value={profile?.full_name} />
            <Row label="Email" value={user?.email} />
            <Row label="Role" value={profile?.role} />
          </div>
        </section>
      </div>
    </>
  );
}
