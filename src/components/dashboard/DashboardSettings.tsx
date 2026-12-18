export default function DashboardSettings({
  email,
  role,
  onLogout,
}: {
  email: string;
  role: string;
  onLogout: () => void;
}) {
  return (
    <section id="settings" className="rounded-card bg-white/90 shadow-card ring-1 ring-white/70 px-6 py-6">
      <h2 className="text-[13px] font-semibold tracking-[0.1em] text-ink-faint uppercase mb-3">
        Settings
      </h2>
      <div className="divide-y divide-line">
        <div className="py-2.5 flex items-center justify-between">
          <span className="text-[13px] text-ink-dim">Email</span>
          <span className="text-[13px] font-medium text-ink">{email}</span>
        </div>
        <div className="py-2.5 flex items-center justify-between">
          <span className="text-[13px] text-ink-dim">Role</span>
          <span className="text-[13px] font-medium text-ink">{role}</span>
        </div>
      </div>
      <button
        onClick={onLogout}
        className="mt-4 rounded-full border border-line px-4 py-2 text-[13px] font-medium text-ink-dim hover:border-red-300 hover:text-red transition-colors duration-150"
      >
        Log out
      </button>
    </section>
  );
}
