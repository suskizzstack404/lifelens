import { useUserPortal } from "../../layouts/userPortalContext";
import UserPageHeader from "./UserPageHeader";
import { useIncidentSearch } from "../../lib/useIncidentSearch";
import RecentIncidents from "../../components/dashboard/RecentIncidents";

export default function MyIncidents() {
  const search = useIncidentSearch();
  const { incidents: all, loading, listError } = useUserPortal();
  const incidents = all.filter(search.matches);
  return (
    <>
      <UserPageHeader
        eyebrow="History"
        title="My Incidents"
        subtitle="Every emergency you have reported, with its current status."
      />
      {search.notice}
      <RecentIncidents incidents={incidents} loading={loading} listError={listError} title="All incidents" />
    </>
  );
}
