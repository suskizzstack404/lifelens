import { motion } from "framer-motion";
import { Outlet } from "react-router-dom";
import { Activity, Building2, History, LayoutGrid, Settings, Siren } from "lucide-react";
import { useAuth } from "../auth/useAuth";
import { useLogout } from "../auth/useLogout";
import { useHospitalPortal } from "../hospital/useHospitalPortal";
import PortalSidebar, { type PortalNavItem } from "../components/portal/PortalSidebar";

const NAV_ITEMS: PortalNavItem[] = [
  { to: "/hospital", label: "Overview", icon: LayoutGrid, end: true },
  { to: "/hospital/incidents", label: "Incoming Incidents", icon: Siren },
  { to: "/hospital/active", label: "Active Cases", icon: Activity },
  { to: "/hospital/history", label: "Incident History", icon: History },
  { to: "/hospital/profile", label: "Hospital Profile", icon: Building2 },
  { to: "/hospital/settings", label: "Settings", icon: Settings },
];

export default function HospitalLayout() {
  const { profile } = useAuth();
  const portal = useHospitalPortal();

  const handleLogout = useLogout();

  return (
    <PortalSidebar
        items={NAV_ITEMS}
        homeTo="/hospital"
        tag="Hospital Portal"
        userName={profile?.full_name || portal.hospital?.name || "Hospital staff"}
        userRole={portal.hospital ? portal.hospital.name : "HOSPITAL_STAFF"}
        onLogout={handleLogout}
        searchTo="/hospital/incidents"
        settingsTo="/hospital/settings"
        profileTo="/hospital/profile"
      >

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        <Outlet context={portal} />
      </motion.div>
    </PortalSidebar>
  );
}
