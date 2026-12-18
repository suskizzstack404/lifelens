import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, ChevronDown, Search, Settings, UserRound } from "lucide-react";

/** Search box + notifications + account menu shown in the portal top bar. */
export default function PortalTopActions({
  userName,
  userRole,
  searchTo,
  settingsTo,
  profileTo,
  leading,
}: {
  userName: string;
  userRole: string;
  searchTo: string;
  settingsTo: string;
  profileTo: string;
  leading?: React.ReactNode;
}) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    navigate(term ? `${searchTo}?q=${encodeURIComponent(term)}` : searchTo);
  };

  return (
    <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2.5 sm:gap-3">
      <form onSubmit={submit} role="search" className="hidden max-w-[380px] flex-1 md:block">
        <label className="flex h-11 items-center gap-2.5 rounded-2xl bg-bg-panel px-4 text-ink-faint focus-within:bg-white focus-within:ring-2 focus-within:ring-cyan/30">
          <Search size={16} aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search incidents"
            aria-label="Search incidents"
            className="w-full bg-transparent text-[13.5px] text-ink outline-none placeholder:text-ink-faint"
          />
        </label>
      </form>

      {leading}

      <div className="relative">
        <button
          onClick={() => {
            setNotifOpen((o) => !o);
            setMenuOpen(false);
          }}
          aria-label="Notifications"
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-ink-dim shadow-card ring-1 ring-line transition-colors hover:text-ink"
        >
          <Bell size={18} aria-hidden />
        </button>
        <AnimatePresence>
          {notifOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} />
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-14 z-40 w-64 rounded-2xl bg-white p-4 shadow-float ring-1 ring-line"
              >
                <p className="text-[13px] font-medium text-ink">Notifications</p>
                <p className="mt-1 text-[12.5px] text-ink-dim">No new notifications yet.</p>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      <div className="relative">
        <button
          onClick={() => {
            setMenuOpen((o) => !o);
            setNotifOpen(false);
          }}
          aria-label="Account menu"
          aria-expanded={menuOpen}
          className="flex h-11 items-center gap-2.5 rounded-2xl bg-white pl-1.5 pr-3 shadow-card ring-1 ring-line"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-tint text-[12px] font-semibold text-cyan-ink">
            {userName.slice(0, 1).toUpperCase()}
          </span>
          <span className="hidden max-w-[140px] text-left leading-tight sm:block">
            <span className="block truncate text-[12.5px] font-medium text-ink">{userName}</span>
            <span className="block truncate text-[10.5px] text-ink-faint">{userRole}</span>
          </span>
          <ChevronDown size={14} className="text-ink-faint" aria-hidden />
        </button>
        <AnimatePresence>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-14 z-40 w-56 rounded-2xl bg-white p-2 shadow-float ring-1 ring-line"
              >
                <div className="px-3 py-2">
                  <p className="truncate text-[13px] font-medium text-ink">{userName}</p>
                  <p className="truncate text-[11.5px] text-ink-faint">{userRole}</p>
                </div>
                <Link
                  to={profileTo}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-ink-dim hover:bg-bg-panel hover:text-ink"
                >
                  <UserRound size={15} aria-hidden /> Profile
                </Link>
                <Link
                  to={settingsTo}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-ink-dim hover:bg-bg-panel hover:text-ink"
                >
                  <Settings size={15} aria-hidden /> Settings
                </Link>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
