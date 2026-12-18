import { Link } from "react-router-dom";
import { ArrowUpRight, Boxes, CheckCircle2, Clock3, Inbox, Siren, type LucideIcon } from "lucide-react";
import AnatomyViewerLazy from "../../anatomy/AnatomyViewerLazy";
import { regionLabel, type RegionKey } from "../../anatomy/regions";
import type { Incident, IncidentStatus } from "../../lib/types";
import { HOSPITAL_STATUS_LABEL, formatLocation, shortId, timeAgo } from "../../lib/incidentFormat";
import {
  activityEvents,
  avgMinutesToAccept,
  dailyBuckets,
  regionCounts,
  statusCounts,
} from "../../hospital/analytics";
import { Card, CardHeader, EmptyNote, IconTile, pillButton, type Tone } from "../portal/ui";
import { StatusBadge, WaitingBadge } from "./Badges";

/* ------------------------------------------------------------------ stat cards */

const STAT_BG: Record<Tone, string> = {
  cyan: "bg-cyan-tint",
  red: "bg-red-tint",
  amber: "bg-amber-tint",
  green: "bg-green-tint",
  slate: "bg-bg-panel",
};

export function StatCard({
  label,
  value,
  hint,
  tone,
  icon,
}: {
  label: string;
  value: number | string;
  hint: string;
  tone: Tone;
  icon: LucideIcon;
}) {
  return (
    <div className={"rounded-card px-6 py-5 shadow-card ring-1 ring-white/70 " + STAT_BG[tone]}>
      <div className="flex items-start justify-between">
        <p className="text-[13px] font-medium text-ink-dim">{label}</p>
        <IconTile icon={icon} tone={tone} size={34} />
      </div>
      <p className="mt-3 text-[40px] font-medium leading-none tracking-[-0.03em] text-ink">{value}</p>
      <p className="mt-2 text-[12px] text-ink-dim">{hint}</p>
    </div>
  );
}

export function StatRow({
  loading,
  total,
  pending,
  responding,
  resolved,
}: {
  loading: boolean;
  total: number;
  pending: number;
  responding: number;
  resolved: number;
}) {
  const v = (n: number) => (loading ? "–" : n);
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatCard label="Total incidents" value={v(total)} hint="Visible to your hospital" tone="cyan" icon={Boxes} />
      <StatCard label="Pending requests" value={v(pending)} hint="Awaiting a response" tone="red" icon={Inbox} />
      <StatCard label="Responding" value={v(responding)} hint="Accepted by your hospital" tone="amber" icon={Siren} />
      <StatCard label="Resolved" value={v(resolved)} hint="Closed by your hospital" tone="green" icon={CheckCircle2} />
    </div>
  );
}

/* ------------------------------------------------------------ 3D feature card */

export function AnatomyFeatureCard({ incidents, loading }: { incidents: Incident[]; loading: boolean }) {
  const active = incidents.filter((i) => i.status !== "RESOLVED" && i.status !== "CANCELLED");
  const counts = regionCounts(active);
  const regions = counts.map((c) => c.key) as RegionKey[];
  const withRegions = active.filter((i) => (i.injury_regions ?? []).length > 0).length;

  return (
    <Card className="relative flex min-h-[560px] flex-col overflow-hidden p-0">
      <div className="flex items-start justify-between gap-4 px-6 pt-6">
        <div>
          <h2 className="text-[19px] font-medium tracking-[-0.01em] text-ink">Reported injury locations</h2>
          <p className="mt-1 text-[12.5px] text-ink-dim">
            Body regions marked by reporters on active incidents. Drag to rotate.
          </p>
        </div>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-cyan px-3.5 py-1.5 text-[12px] font-medium text-white shadow-[0_6px_14px_-6px_rgba(15,143,163,0.8)]">
          3D View
        </span>
      </div>

      <div className="portal-platform relative mt-2 flex-1">
        {!loading && (
          <div className="absolute inset-0"><AnatomyViewerLazy regions={regions} focus="full" className="h-full w-full" /></div>
        )}

        {/* floating info panels */}
        <div className="pointer-events-none absolute bottom-4 left-4 z-10 hidden w-[210px] flex-col gap-2 md:flex">
          <div className="rounded-2xl bg-white/95 p-3.5 shadow-float ring-1 ring-line backdrop-blur">
            <p className="text-[11px] font-medium text-ink-faint">Active incidents</p>
            <p className="mt-0.5 text-[24px] font-medium leading-none text-ink">{active.length}</p>
            <p className="mt-1.5 text-[11.5px] text-ink-dim">
              {withRegions} with marked body regions
            </p>
          </div>
        </div>

        <div className="pointer-events-none absolute left-4 top-3 z-10 hidden w-[210px] md:block">
          <div className="rounded-2xl bg-white/95 p-3.5 shadow-float ring-1 ring-line backdrop-blur">
            <p className="text-[11px] font-medium text-ink-faint">Marked regions</p>
            {counts.length === 0 ? (
              <p className="mt-1 text-[12px] text-ink-dim">
                {loading ? "Loading…" : "None marked on active incidents."}
              </p>
            ) : (
              <ul className="mt-1.5 space-y-1">
                {counts.slice(0, 5).map((c) => (
                  <li key={c.key} className="flex items-center justify-between text-[12.5px] text-ink">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-red" aria-hidden />
                      {regionLabel(c.key)}
                    </span>
                    <span className="font-mono text-[11px] text-ink-dim">{c.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <p className="px-6 pb-4 pt-2 text-[11px] leading-snug text-ink-faint">
        Locations come only from what the reporter marked — not an assessment or diagnosis. Anatomy model:{" "}
        <a
          href="https://lifesciencedb.jp/bp3d/"
          target="_blank"
          rel="noreferrer"
          className="underline decoration-ink-faint/40 hover:text-ink-dim"
        >
          BodyParts3D
        </a>
        , © The Database Center for Life Science, CC BY 4.0.
      </p>
    </Card>
  );
}

/* ------------------------------------------------------------- analytics chart */

export function AnalyticsCard({ incidents, loading }: { incidents: Incident[]; loading: boolean }) {
  const buckets = dailyBuckets(incidents, 14);
  const max = Math.max(1, ...buckets.map((b) => Math.max(b.reported, b.resolved)));
  const top = Math.max(2, Math.ceil(max / 2) * 2);
  const hasData = buckets.some((b) => b.reported > 0 || b.resolved > 0);
  const avg = avgMinutesToAccept(incidents);

  const W = 520;
  const H = 190;
  const padL = 26;
  const padB = 22;
  const innerW = W - padL;
  const innerH = H - padB - 8;
  const slot = innerW / buckets.length;
  const bw = Math.min(10, slot / 3);
  const y = (n: number) => 8 + innerH - (n / top) * innerH;
  const ticks = [0, top / 2, top];

  return (
    <Card className="p-6">
      <CardHeader icon={Clock3} tone="cyan" title="Incident Analytics" />
      <div className="mb-3 flex items-center gap-4 text-[12px] text-ink-dim">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-cyan" /> Reported
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-green" /> Resolved
        </span>
        <span className="ml-auto">Last 14 days</span>
      </div>

      {loading ? (
        <div className="h-[190px] animate-pulse rounded-2xl bg-bg-panel" />
      ) : !hasData ? (
        <EmptyNote title="No incidents in the last 14 days">The chart fills in as reports arrive.</EmptyNote>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Incidents reported and resolved per day, last 14 days">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={W} y1={y(t)} y2={y(t)} stroke="rgba(16,21,31,0.08)" strokeDasharray={t === 0 ? undefined : "3 4"} />
              <text x={padL - 6} y={y(t) + 3.5} textAnchor="end" fontSize="10" fill="#94999f">
                {t}
              </text>
            </g>
          ))}
          {buckets.map((b, i) => {
            const cx = padL + slot * i + slot / 2;
            return (
              <g key={i}>
                <title>{`${b.label}: ${b.reported} reported, ${b.resolved} resolved`}</title>
                <rect x={cx - bw - 1} y={y(b.reported)} width={bw} height={y(0) - y(b.reported)} rx={3} fill="#0f8fa3" />
                <rect x={cx + 1} y={y(b.resolved)} width={bw} height={y(0) - y(b.resolved)} rx={3} fill="#138a5e" />
                {(i % 3 === buckets.length % 3 || i === buckets.length - 1) && (i === buckets.length - 1 || i < buckets.length - 2) && (
                  <text x={cx} y={H - 5} textAnchor="middle" fontSize="10" fill="#94999f">
                    {b.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}

      <div className="mt-4 flex items-center justify-between rounded-2xl bg-bg-panel/70 px-4 py-3">
        <span className="text-[12.5px] text-ink-dim">Average time to accept</span>
        <span className="text-[14px] font-medium text-ink">
          {avg === null ? "No accepted incidents yet" : `${avg < 1 ? "<1" : Math.round(avg)} min`}
        </span>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------ status overview */

const STATUS_COLOR: Record<IncidentStatus, string> = {
  REPORTED: "#94999f",
  LOCATED: "#0f8fa3",
  ANALYZING: "#0f8fa3",
  MATCHED: "#d98a0b",
  RESPONDING: "#d98a0b",
  RESOLVED: "#138a5e",
  CANCELLED: "#cfd3d8",
};

export function StatusOverviewCard({ incidents, loading }: { incidents: Incident[]; loading: boolean }) {
  const counts = statusCounts(incidents);
  const total = incidents.length;
  return (
    <Card className="p-6">
      <CardHeader icon={Boxes} tone="amber" title="Incident Status Overview" />
      {loading ? (
        <div className="h-16 animate-pulse rounded-2xl bg-bg-panel" />
      ) : total === 0 ? (
        <EmptyNote title="No incidents yet" />
      ) : (
        <>
          <div className="flex h-3.5 overflow-hidden rounded-full bg-bg-panel" role="img" aria-label="Share of incidents by status">
            {counts.map((c) => (
              <div key={c.status} style={{ width: `${(c.count / total) * 100}%`, background: STATUS_COLOR[c.status] }} />
            ))}
          </div>
          <ul className="mt-4 space-y-2">
            {counts.map((c) => (
              <li key={c.status} className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2 text-ink-dim">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLOR[c.status] }} />
                  {HOSPITAL_STATUS_LABEL[c.status]}
                </span>
                <span className="font-medium text-ink">
                  {c.count}{" "}
                  <span className="font-normal text-ink-faint">· {Math.round((c.count / total) * 100)}%</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------ recent incoming */

export function RecentIncomingCard({ pending, loading }: { pending: Incident[]; loading: boolean }) {
  const recent = pending.slice(0, 5);
  return (
    <Card className="p-6">
      <CardHeader
        icon={Inbox}
        tone="red"
        title="Recent Incoming Incidents"
        action={
          <Link to="/hospital/incidents" className={pillButton}>
            View all <ArrowUpRight size={13} aria-hidden />
          </Link>
        }
      />
      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-2xl bg-bg-panel" />
          ))}
        </div>
      ) : recent.length === 0 ? (
        <EmptyNote title="No pending incidents">New emergency reports will appear here.</EmptyNote>
      ) : (
        <ul className="space-y-1.5">
          {recent.map((incident) => (
            <li key={incident.id}>
              <Link
                to={`/hospital/incidents/${incident.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-bg-panel/80"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[13px] font-medium text-ink">{shortId(incident.id)}</span>
                    <StatusBadge status={incident.status} />
                    <WaitingBadge createdAt={incident.created_at} />
                  </div>
                  <p className="mt-0.5 truncate text-[12.5px] text-ink-dim">{formatLocation(incident)}</p>
                </div>
                <span className="shrink-0 text-[12px] text-ink-faint">{timeAgo(incident.created_at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-[11.5px] text-ink-faint">
        The waiting indicator shows only how long a report has been waiting. It is not a clinical priority —
        AI-assisted triage is not available yet.
      </p>
    </Card>
  );
}

/* ------------------------------------------------------------------- activity */

const EVENT_COPY = {
  reported: { text: "Incident reported", tone: "cyan" as Tone, icon: Siren },
  accepted: { text: "Accepted by hospital", tone: "amber" as Tone, icon: Clock3 },
  resolved: { text: "Incident resolved", tone: "green" as Tone, icon: CheckCircle2 },
};

export function ActivityCard({ incidents, loading }: { incidents: Incident[]; loading: boolean }) {
  const events = activityEvents(incidents, 6);
  return (
    <Card className="p-6">
      <CardHeader icon={Clock3} tone="cyan" title="Incident Activity" />
      {loading ? (
        <div className="h-32 animate-pulse rounded-2xl bg-bg-panel" />
      ) : events.length === 0 ? (
        <EmptyNote title="No activity yet" />
      ) : (
        <ol className="space-y-3.5">
          {events.map((e) => {
            const c = EVENT_COPY[e.kind];
            return (
              <li key={e.id}>
                <Link to={`/hospital/incidents/${e.incidentId}`} className="flex items-center gap-3">
                  <IconTile icon={c.icon} tone={c.tone} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium text-ink">{c.text}</span>
                    <span className="block font-mono text-[11.5px] text-ink-dim">{shortId(e.incidentId)}</span>
                  </span>
                  <span className="shrink-0 text-[12px] text-ink-faint">{timeAgo(e.at)}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
