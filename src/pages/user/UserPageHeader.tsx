import { useAuth } from "../../auth/useAuth";
import PortalHeader from "../../components/portal/PortalHeader";

/** Header shared by every user-portal page. */
export default function UserPageHeader({
  title,
  subtitle,
  eyebrow = "Dashboard",
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
}) {
  const { profile } = useAuth();
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || "there";
  return (
    <PortalHeader
      eyebrow={eyebrow}
      title={title}
      subtitle={subtitle}
      displayName={firstName}
      role={profile?.role ?? "USER"}
      showBell
    />
  );
}
