import { useState } from "react";
import { Pencil } from "lucide-react";
import type { Profile } from "../../auth/context";
import EmergencyProfileModal from "./EmergencyProfileModal";

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="py-2.5">
      <p className="text-[11.5px] text-ink-faint">{label}</p>
      <p className={"text-[14px] mt-0.5 " + (value ? "text-ink" : "text-ink-faint italic")}>
        {value || "Not added"}
      </p>
    </div>
  );
}

export default function EmergencyProfile({ profile }: { profile: Profile | null }) {
  const [editing, setEditing] = useState(false);

  return (
    <section id="emergency-profile" className="rounded-card bg-white/90 shadow-card ring-1 ring-white/70 px-6 py-6">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-[13px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
          Emergency Profile
        </h2>
        <button
          onClick={() => setEditing(true)}
          className="flex items-center gap-1.5 text-[12.5px] font-medium text-cyan-ink hover:text-cyan-ink"
        >
          <Pencil size={12} aria-hidden />
          Complete profile
        </button>
      </div>

      <div className="divide-y divide-line">
        <Field label="Name" value={profile?.full_name ?? null} />
        <Field label="Blood group" value={profile?.blood_group ?? null} />
        <Field label="Allergies" value={profile?.allergies ?? null} />
        <Field label="Medical notes" value={profile?.medical_notes ?? null} />
      </div>

      {editing && <EmergencyProfileModal profile={profile} onClose={() => setEditing(false)} />}
    </section>
  );
}
