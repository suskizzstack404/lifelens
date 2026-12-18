import { motion } from "framer-motion";
import { Outlet } from "react-router-dom";
import { LayoutGrid, ListChecks, Settings, UserRound } from "lucide-react";
import { useAuth } from "../auth/useAuth";
import { useLogout } from "../auth/useLogout";
import { useIncidents } from "../incidents/useIncidents";
import EmergencyCall from "../components/portal/EmergencyCall";
import PortalSidebar, { type PortalNavItem } from "../components/portal/PortalSidebar";

const NAV_ITEMS: PortalNavItem[] = [
  { to: "/dashboard", label: "Home", icon: LayoutGrid, end: true },
  { to: "/dashboard/incidents", label: "My Incidents", icon: ListChecks },
  { to: "/dashboard/profile", label: "Emergency Profile", icon: UserRound },
  { to: "/dashboard/settings", label: "Settings", icon: Settings },
];

export default function UserLayout() {
  const { profile } = useAuth();
  const incidentState = useIncidents();

  const handleLogout = useLogout();

  return (
    <PortalSidebar
        items={NAV_ITEMS}
        homeTo="/dashboard"
        userName={profile?.full_name || "there"}
        userRole={profile?.role ?? "USER"}
        onLogout={handleLogout}
        searchTo="/dashboard/incidents"
        settingsTo="/dashboard/settings"
        profileTo="/dashboard/profile"
        topLeading={<EmergencyCall compact />}
      >

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        <Outlet context={incidentState} />
      </motion.div>
    </PortalSidebar>
  );
}
