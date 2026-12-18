import { Link, useLocation, useSearchParams } from "react-router-dom";
import type { Incident } from "./types";
import { HOSPITAL_STATUS_LABEL, formatLocation, shortId } from "./incidentFormat";
import { regionLabel, isRegionKey } from "../anatomy/regions";

/** Filters incidents by the top-bar search term (?q=): id, address, status, notes, marked regions. */
export function useIncidentSearch() {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const q = (params.get("q") ?? "").trim();
  const needle = q.toLowerCase();

  const matches = (i: Incident) =>
    !needle ||
    [
      shortId(i.id),
      i.id,
      formatLocation(i, ""),
      HOSPITAL_STATUS_LABEL[i.status],
      i.status,
      i.notes ?? "",
      ...(i.injury_regions ?? []).map((r) => (isRegionKey(r) ? regionLabel(r) : r)),
    ]
      .join(" ")
      .toLowerCase()
      .includes(needle);

  const notice = q ? (
    <p className="mb-4 text-[13px] text-ink-dim">
      Showing results for <span className="font-medium text-ink">“{q}”</span> ·{" "}
      <Link to={pathname} className="font-medium text-cyan-ink hover:underline">
        Clear search
      </Link>
    </p>
  ) : null;

  return { q, matches, notice };
}
