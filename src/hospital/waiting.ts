export type WaitLevel = "new" | "waiting" | "long";

/**
 * Waiting-time indicator for an UNCLAIMED incident.
 *
 * This is deliberately based only on how long the report has been waiting.
 * It is NOT a clinical priority: real triage would need the AI image
 * assessment, which is not built yet.
 */
export function waitLevel(createdIso: string, now = Date.now()): { level: WaitLevel; minutes: number } {
  const minutes = Math.max(0, Math.floor((now - new Date(createdIso).getTime()) / 60000));
  if (minutes >= 30) return { level: "long", minutes };
  if (minutes >= 10) return { level: "waiting", minutes };
  return { level: "new", minutes };
}
