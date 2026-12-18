import { useAuth } from "../../auth/useAuth";
import PortalHeader from "../portal/PortalHeader";
import { useHospitalData } from "../../layouts/hospitalPortalContext";

export default function HospitalPageHeader({
  title,
  subtitle,
  eyebrow = "Hospital Portal",
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
}) {
  const { profile } = useAuth();
  const { hospital } = useHospitalData();
  return (
    <PortalHeader
      eyebrow={eyebrow}
      title={title}
      subtitle={subtitle}
      displayName={profile?.full_name?.trim() || "Staff"}
      role={hospital?.name ?? "HOSPITAL_STAFF"}
    />
  );
}
