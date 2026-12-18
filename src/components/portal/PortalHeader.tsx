import type { ReactNode } from "react";

/**
 * Page heading used at the top of every portal page (large title + subtitle, as in the
 * reference). The bell and account menu live in the shell's top bar, so the legacy
 * displayName/role/showBell props are accepted but unused.
 */
export default function PortalHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  displayName?: string;
  role?: string;
  showBell?: boolean;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 pb-6 pt-8 lg:pt-10">
      <div className="min-w-0">
        <p className="mono-label mb-2 text-cyan-ink">{eyebrow}</p>
        <h1 className="text-[28px] font-medium leading-[1.1] tracking-[-0.02em] text-ink md:text-[36px]">
          {title}
        </h1>
        {subtitle && <p className="mt-2 max-w-[60ch] text-[14.5px] text-ink-dim">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
    </header>
  );
}
