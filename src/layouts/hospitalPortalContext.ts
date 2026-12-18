import { useOutletContext } from "react-router-dom";
import type { HospitalPortalContext } from "../hospital/useHospitalPortal";

export function useHospitalData(): HospitalPortalContext {
  return useOutletContext<HospitalPortalContext>();
}
