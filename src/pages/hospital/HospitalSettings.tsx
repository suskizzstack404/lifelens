import { useAuth } from "../../auth/useAuth";
import { useLogout } from "../../auth/useLogout";
import HospitalPageHeader from "../../components/hospital/HospitalPageHeader";
import DashboardSettings from "../../components/dashboard/DashboardSettings";

export default function HospitalSettings() {
  const { user, profile } = useAuth();

  const handleLogout = useLogout();

  return (
    <>
      <HospitalPageHeader eyebrow="Account" title="Settings" />
      <DashboardSettings
        email={user?.email ?? ""}
        role={profile?.role ?? "HOSPITAL_STAFF"}
        onLogout={handleLogout}
      />
    </>
  );
}
