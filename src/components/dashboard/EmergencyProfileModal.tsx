import { useState } from "react";
import { useAuth } from "../../auth/useAuth";
import type { Profile } from "../../auth/context";
import Modal from "./Modal";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function EmergencyProfileModal({
  profile,
  onClose,
}: {
  profile: Profile | null;
  onClose: () => void;
}) {
  const { updateProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [bloodGroup, setBloodGroup] = useState(profile?.blood_group ?? "");
  const [allergies, setAllergies] = useState(profile?.allergies ?? "");
  const [notes, setNotes] = useState(profile?.medical_notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const result = await updateProfile({
      full_name: fullName.trim() || null,
      blood_group: bloodGroup || null,
      allergies: allergies.trim() || null,
      medical_notes: notes.trim() || null,
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error ?? "Could not save your profile.");
      return;
    }
    onClose();
  }

  return (
    <Modal title="Complete emergency profile" onClose={onClose}>
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-[12.5px] font-medium text-ink-dim mb-1">Full name</label>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-lg border border-line px-3 py-2 text-[14px] text-ink focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
          />
        </div>

        <div>
          <label className="block text-[12.5px] font-medium text-ink-dim mb-1">Blood group</label>
          <select
            value={bloodGroup}
            onChange={(e) => setBloodGroup(e.target.value)}
            className="w-full rounded-lg border border-line px-3 py-2 text-[14px] text-ink focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
          >
            <option value="">Not set</option>
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[12.5px] font-medium text-ink-dim mb-1">Allergies</label>
          <input
            value={allergies}
            onChange={(e) => setAllergies(e.target.value)}
            placeholder="e.g. Penicillin"
            className="w-full rounded-lg border border-line px-3 py-2 text-[14px] text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
          />
        </div>

        <div>
          <label className="block text-[12.5px] font-medium text-ink-dim mb-1">Medical notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Anything responders should know"
            className="w-full rounded-lg border border-line px-3 py-2 text-[14px] text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400 resize-none"
          />
        </div>

        {error && <p className="text-[13px] text-red">{error}</p>}

        <div className="flex items-center gap-2 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-slate-900 px-5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors duration-150"
          >
            {saving ? "Saving..." : "Save"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-5 py-2.5 text-[13.5px] font-medium text-ink-dim hover:text-ink"
          >
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}
