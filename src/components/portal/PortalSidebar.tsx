import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { LogOut, Menu, X, type LucideIcon } from "lucide-react";
import PortalTopActions from "./PortalTopActions";

export type PortalNavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Match only the exact path (needed for the portal's index route). */
  end?: boolean;
};

export function Wordmark({ to, tag }: { to: string; tag?: string }) {
  return (
    <Link to={to} className="flex items-center gap-3" aria-label="LifeLens AI home">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-red text-white shadow-[0_8px_18px_-8px_rgba(232,56,44,0.8)]">
        <svg
          viewBox="0 0 32 32"
          className="h-[18px] w-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M2 17h5l2.5-7 4 14 3-11 2 4h11.5" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className="block font-mono text-[13.5px] tracking-[0.1em] text-ink">
          LIFELENS <span className="text-red">AI</span>
        </span>
        {tag && (
          <span className="block text-[9.5px] font-semibold tracking-[0.16em] uppercase text-cyan-ink">
            {tag}
          </span>
        )}
      </span>
    </Link>
  );
}

function NavLinks({ items, onNavigate }: { items: PortalNavItem[]; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Primary">
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            "flex items-center gap-3 rounded-2xl px-3.5 py-3 text-[14px] font-medium transition-colors duration-150 " +
            (isActive
              ? "bg-cyan-tint text-cyan-ink shadow-[inset_0_0_0_1px_rgba(15,143,163,0.14)]"
              : "text-ink-dim hover:bg-bg-panel hover:text-ink")
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                size={18}
                strokeWidth={2}
                className={isActive ? "text-cyan" : "text-ink-faint"}
                aria-hidden
              />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function LogoutButton({ onLogout }: { onLogout: () => void }) {
  return (
    <button
      onClick={onLogout}
      className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-[14px] font-medium text-ink-dim transition-colors duration-150 hover:bg-red-tint hover:text-red"
    >
      <LogOut size={18} aria-hidden />
      Log out
    </button>
  );
}

/**
 * Shared premium app shell for both portals: soft gradient canvas, one large rounded
 * container, a top bar (logo · search · notifications · account) and a sidebar.
 */
export default function PortalSidebar({
  items,
  homeTo,
  tag,
  userName,
  userRole,
  onLogout,
  searchTo,
  settingsTo,
  profileTo,
  topLeading,
  children,
}: {
  items: PortalNavItem[];
  homeTo: string;
  /** Small label under the wordmark, e.g. "Hospital Portal". */
  tag?: string;
  userName: string;
  userRole: string;
  onLogout: () => void;
  /** Where the top-bar search submits to (it appends ?q=). */
  searchTo: string;
  settingsTo: string;
  profileTo: string;
  /** Optional control shown in the top bar before the bell (e.g. the 112 call button). */
  topLeading?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="portal-canvas min-h-screen p-0 text-ink sm:p-4 lg:p-6">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1480px] flex-col overflow-hidden bg-shell/90 shadow-shell ring-1 ring-white/80 backdrop-blur sm:rounded-[var(--radius-shell)]">
        {/* ================= top bar ================= */}
        <div className="flex items-center gap-3 border-b border-line bg-white/80 px-4 py-3.5 sm:px-6 lg:h-[84px] lg:px-8 lg:py-0">
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-ink-dim hover:bg-bg-panel lg:hidden"
          >
            <Menu size={20} aria-hidden />
          </button>
          <div className="lg:w-[216px] lg:shrink-0">
            <Wordmark to={homeTo} tag={tag} />
          </div>
          <PortalTopActions
            userName={userName}
            userRole={userRole}
            searchTo={searchTo}
            settingsTo={settingsTo}
            profileTo={profileTo}
            leading={topLeading}
          />
        </div>

        <div className="flex min-h-0 flex-1">
          {/* ================= desktop sidebar ================= */}
          <aside className="hidden w-[248px] shrink-0 flex-col justify-between border-r border-line bg-white/55 px-4 py-6 lg:flex">
            <NavLinks items={items} />
            <div className="border-t border-line pt-4">
              <LogoutButton onLogout={onLogout} />
            </div>
          </aside>

          <main className="min-w-0 flex-1 px-4 pb-12 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>

      {/* ================= mobile drawer ================= */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 bg-ink/30 lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 z-50 flex w-[82%] max-w-[300px] flex-col justify-between bg-white px-4 py-5 shadow-xl lg:hidden"
            >
              <div>
                <div className="mb-8 flex items-center justify-between">
                  <Wordmark to={homeTo} tag={tag} />
                  <button
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close menu"
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-dim hover:bg-bg-panel"
                  >
                    <X size={18} aria-hidden />
                  </button>
                </div>
                <NavLinks items={items} onNavigate={() => setMobileOpen(false)} />
              </div>
              <div className="border-t border-line pt-4">
                <LogoutButton onLogout={onLogout} />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
