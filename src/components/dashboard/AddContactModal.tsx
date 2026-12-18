import { useState } from "react";
import { useEmergencyContacts } from "../../contacts/useEmergencyContacts";
import Modal from "./Modal";

export default function AddContactModal({ onClose }: { onClose: () => void }) {
  const { addContact } = useEmergencyContacts();
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [phone, setPhone] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setError("Name and phone number are required.");
      return;
    }
    setSaving(true);
    setError(null);
    const result = await addContact({ name, relationship, phone, isPrimary });
    setSaving(false);
    if (!result.ok) {
      setError(result.error ?? "Could not save this contact.");
      return;
    }
    onClose();
  }

  return (
    <Modal title="Add emergency contact" onClose={onClose}>
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-[12.5px] font-medium text-ink-dim mb-1">Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Priya Sharma"
            className="w-full rounded-lg border border-line px-3 py-2 text-[14px] text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
          />
        </div>

        <div>
          <label className="block text-[12.5px] font-medium text-ink-dim mb-1">Relationship</label>
          <input
            value={relationship}
            onChange={(e) => setRelationship(e.target.value)}
            placeholder="e.g. Mother, Spouse, Friend"
            className="w-full rounded-lg border border-line px-3 py-2 text-[14px] text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
          />
        </div>

        <div>
          <label className="block text-[12.5px] font-medium text-ink-dim mb-1">Phone number</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            type="tel"
            placeholder="e.g. +91 98765 43210"
            className="w-full rounded-lg border border-line px-3 py-2 text-[14px] text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
          />
        </div>

        <label className="flex items-center gap-2 text-[13px] text-ink-dim">
          <input
            type="checkbox"
            checked={isPrimary}
            onChange={(e) => setIsPrimary(e.target.checked)}
            className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-400"
          />
          Set as primary contact
        </label>

        {error && <p className="text-[13px] text-red">{error}</p>}

        <div className="flex items-center gap-2 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-slate-900 px-5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors duration-150"
          >
            {saving ? "Saving..." : "Add contact"}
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
