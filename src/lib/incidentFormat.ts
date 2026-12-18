import type { Incident, IncidentStatus } from "./types";

export function shortId(id: string): string {
  return `LL-${id.slice(0, 8).toUpperCase()}`;
}

export function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatWhen(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const isToday = date.toDateString() === today.toDateString();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();

  const time = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (isToday) return `Today · ${time}`;
  if (isYesterday) return `Yesterday · ${time}`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Readable address if reverse-geocoding succeeded, otherwise an honest fallback. */
export function formatLocation(incident: Incident, fallback = "Coordinates captured"): string {
  if (incident.address_line) {
    return `${incident.address_line}${incident.address_area ? `, ${incident.address_area}` : ""}`;
  }
  return incident.latitude !== null ? fallback : "Location pending";
}

export const STATUS_STYLE: Record<IncidentStatus, string> = {
  REPORTED: "bg-bg-panel text-ink-dim",
  LOCATED: "bg-cyan-tint text-cyan-ink",
  ANALYZING: "bg-cyan-tint text-cyan-ink",
  MATCHED: "bg-amber-50 text-amber-700",
  RESPONDING: "bg-amber-50 text-amber-700",
  RESOLVED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-bg-panel text-ink-faint",
};

/** Hospital-facing wording for the same underlying statuses. */
export const HOSPITAL_STATUS_LABEL: Record<IncidentStatus, string> = {
  REPORTED: "Reported",
  LOCATED: "Awaiting response",
  ANALYZING: "Awaiting response",
  MATCHED: "Awaiting response",
  RESPONDING: "Responding",
  RESOLVED: "Resolved",
  CANCELLED: "Cancelled by reporter",
};
