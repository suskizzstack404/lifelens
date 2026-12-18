import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** Rounded white card used across both portals (the reference's soft floating panels). */
export function Card({
  children,
  className = "",
  as: Tag = "section",
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
}) {
  return (
    <Tag className={"rounded-card bg-white/90 shadow-card ring-1 ring-white/70 " + className}>{children}</Tag>
  );
}

const TONES = {
  cyan: "bg-cyan-tint text-cyan-ink",
  red: "bg-red-tint text-red",
  amber: "bg-amber-tint text-amber",
  green: "bg-green-tint text-green",
  slate: "bg-bg-panel text-ink-dim",
} as const;
export type Tone = keyof typeof TONES;

export function IconTile({ icon: Icon, tone = "cyan", size = 36 }: { icon: LucideIcon; tone?: Tone; size?: number }) {
  return (
    <span
      className={"inline-flex shrink-0 items-center justify-center rounded-xl " + TONES[tone]}
      style={{ width: size, height: size }}
    >
      <Icon size={Math.round(size * 0.5)} strokeWidth={2} aria-hidden />
    </span>
  );
}

/** Card title row: icon tile + title (+ optional right-hand action). */
export function CardHeader({
  icon,
  tone,
  title,
  action,
}: {
  icon?: LucideIcon;
  tone?: Tone;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {icon && <IconTile icon={icon} tone={tone} />}
        <h2 className="truncate text-[17px] font-medium tracking-[-0.01em] text-ink">{title}</h2>
      </div>
      {action}
    </div>
  );
}

/** The cyan "View Records ↗"-style pill button from the reference. */
export const pillButton =
  "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-cyan px-3.5 py-2 text-[12.5px] font-medium text-white shadow-[0_6px_16px_-6px_rgba(15,143,163,0.7)] transition-colors hover:bg-cyan-ink";

/** Neutral inline message shown where there is no real data yet. */
export function EmptyNote({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-bg-panel/70 px-5 py-8 text-center">
      <p className="text-[14px] font-medium text-ink">{title}</p>
      {children && <p className="mt-1 text-[12.5px] text-ink-dim">{children}</p>}
    </div>
  );
}
