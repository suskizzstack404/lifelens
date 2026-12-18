import { useAuth } from "../../auth/useAuth";
import { useLogout } from "../../auth/useLogout";
import UserPageHeader from "./UserPageHeader";
import DashboardSettings from "../../components/dashboard/DashboardSettings";

export default function SettingsPage() {
  const { user, profile } = useAuth();

  const handleLogout = useLogout();

  return (
    <>
      <UserPageHeader eyebrow="Account" title="Settings" />
      <DashboardSettings
        email={user?.email ?? ""}
        role={profile?.role ?? "USER"}
        onLogout={handleLogout}
      />
    </>
  );
}
