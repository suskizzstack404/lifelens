import { useAuth } from "../../auth/useAuth";
import UserPageHeader from "./UserPageHeader";
import EmergencyProfile from "../../components/dashboard/EmergencyProfile";
import EmergencyContacts from "../../components/dashboard/EmergencyContacts";

export default function EmergencyProfilePage() {
  const { profile } = useAuth();
  return (
    <>
      <UserPageHeader
        eyebrow="Medical information"
        title="Emergency Profile"
        subtitle="Your medical details and emergency contacts. Shared with a responding hospital only after it accepts your incident."
      />
      <div className="space-y-8">
        <EmergencyProfile profile={profile} />
        <EmergencyContacts />
      </div>
    </>
  );
}
