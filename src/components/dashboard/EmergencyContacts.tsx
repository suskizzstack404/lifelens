import { useState } from "react";
import { Phone, Plus, Trash2 } from "lucide-react";
import { useEmergencyContacts } from "../../contacts/useEmergencyContacts";
import AddContactModal from "./AddContactModal";

export default function EmergencyContacts() {
  const { contacts, loading, listError, removeContact } = useEmergencyContacts();
  const [adding, setAdding] = useState(false);

  return (
    <section id="emergency-contacts" className="rounded-card bg-white/90 shadow-card ring-1 ring-white/70 px-6 py-6">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-[13px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
          Emergency Contacts
        </h2>
        <button
          onClick={() => setAdding(true)}
          className="flex items-center gap-1.5 text-[12.5px] font-medium text-cyan-ink hover:text-cyan-ink"
        >
          <Plus size={13} aria-hidden />
          Add contact
        </button>
      </div>

      {loading && (
        <div className="py-3 space-y-2">
          <div className="h-4 w-2/3 rounded bg-bg-panel animate-pulse" />
        </div>
      )}

      {!loading && listError && <p className="py-4 text-[13px] text-red">{listError}</p>}

      {!loading && !listError && contacts.length === 0 && (
        <div className="py-5">
          <p className="text-[13.5px] text-ink-dim">No emergency contacts added.</p>
        </div>
      )}

      {!loading && !listError && contacts.length > 0 && (
        <div className="divide-y divide-line">
          {contacts.map((contact) => (
            <div key={contact.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-[14px] font-medium text-ink">{contact.name}</p>
                <p className="text-[12.5px] text-ink-faint">
                  {contact.is_primary ? "Primary contact" : contact.relationship || "Emergency contact"}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={`tel:${contact.phone}`}
                  className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[12.5px] font-medium text-ink-dim hover:border-cyan hover:text-cyan-ink transition-colors duration-150"
                >
                  <Phone size={12} aria-hidden />
                  Call
                </a>
                <button
                  onClick={() => removeContact(contact.id)}
                  aria-label={`Remove ${contact.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-ink-faint hover:text-red hover:bg-red-tint transition-colors duration-150"
                >
                  <Trash2 size={13} aria-hidden />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {adding && <AddContactModal onClose={() => setAdding(false)} />}
    </section>
  );
}
