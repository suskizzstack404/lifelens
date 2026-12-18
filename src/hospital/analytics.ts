import type { Incident, IncidentStatus } from "../lib/types";
import { isRegionKey, type RegionKey } from "../anatomy/regions";

/** Everything here is derived from real incident rows; nothing is estimated. */

const DAY = 86_400_000;

function dayStart(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export type DayBucket = { label: string; reported: number; resolved: number };

/** Incidents reported / resolved per local calendar day for the last `days` days (oldest first). */
export function dailyBuckets(incidents: Incident[], days = 14, now = new Date()): DayBucket[] {
  const today = dayStart(now);
  const buckets: DayBucket[] = [];
  const index = new Map<number, DayBucket>();
  for (let i = days - 1; i >= 0; i--) {
    const t = today - i * DAY;
    const b = { label: new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" }), reported: 0, resolved: 0 };
    buckets.push(b);
    index.set(t, b);
  }
  for (const inc of incidents) {
    const c = index.get(dayStart(new Date(inc.created_at)));
    if (c) c.reported += 1;
    if (inc.resolved_at) {
      const r = index.get(dayStart(new Date(inc.resolved_at)));
      if (r) r.resolved += 1;
    }
  }
  return buckets;
}

/** Average minutes between report and acceptance, over incidents that have been accepted. Null if none. */
export function avgMinutesToAccept(incidents: Incident[]): number | null {
  const xs = incidents
    .filter((i) => i.accepted_at)
    .map((i) => (new Date(i.accepted_at as string).getTime() - new Date(i.created_at).getTime()) / 60000)
    .filter((m) => m >= 0);
  if (xs.length === 0) return null;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

export function statusCounts(incidents: Incident[]): { status: IncidentStatus; count: number }[] {
  const order: IncidentStatus[] = ["REPORTED", "LOCATED", "ANALYZING", "MATCHED", "RESPONDING", "RESOLVED", "CANCELLED"];
  const m = new Map<IncidentStatus, number>();
  for (const i of incidents) m.set(i.status, (m.get(i.status) ?? 0) + 1);
  return order.filter((s) => m.has(s)).map((s) => ({ status: s, count: m.get(s)! }));
}

export type ActivityEvent = { id: string; incidentId: string; kind: "reported" | "accepted" | "resolved"; at: string };

/** Real timestamped events (reported / accepted / resolved), newest first. */
export function activityEvents(incidents: Incident[], limit = 7): ActivityEvent[] {
  const ev: ActivityEvent[] = [];
  for (const i of incidents) {
    ev.push({ id: i.id + "r", incidentId: i.id, kind: "reported", at: i.created_at });
    if (i.accepted_at) ev.push({ id: i.id + "a", incidentId: i.id, kind: "accepted", at: i.accepted_at });
    if (i.resolved_at) ev.push({ id: i.id + "x", incidentId: i.id, kind: "resolved", at: i.resolved_at });
  }
  return ev.sort((a, b) => +new Date(b.at) - +new Date(a.at)).slice(0, limit);
}

/** Reporter-marked regions across incidents, with how many incidents mention each. */
export function regionCounts(incidents: Incident[]): { key: RegionKey; count: number }[] {
  const m = new Map<RegionKey, number>();
  for (const i of incidents) {
    for (const k of new Set(i.injury_regions ?? [])) {
      if (isRegionKey(k)) m.set(k, (m.get(k) ?? 0) + 1);
    }
  }
  return [...m.entries()].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count);
}
