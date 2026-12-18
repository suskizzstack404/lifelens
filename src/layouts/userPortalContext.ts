import { useOutletContext } from "react-router-dom";
import type { useIncidents } from "../incidents/useIncidents";

/** Incident state is owned by the layout so it survives moving between pages
 *  (e.g. a report in progress is not lost if the user clicks another tab). */
export type UserPortalContext = ReturnType<typeof useIncidents>;

export function useUserPortal(): UserPortalContext {
  return useOutletContext<UserPortalContext>();
}
