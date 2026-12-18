import { useHospitalData } from "../../layouts/hospitalPortalContext";
import HospitalPageHeader from "../../components/hospital/HospitalPageHeader";
import { NoHospitalBanner } from "../../components/hospital/Notices";
import {
  ActivityCard,
  AnalyticsCard,
  AnatomyFeatureCard,
  RecentIncomingCard,
  StatRow,
  StatusOverviewCard,
} from "../../components/hospital/OverviewCards";

export default function HospitalOverview() {
  const { incidents, pending, mine, loading, listError, hospital, hospitalLoading } = useHospitalData();
  const responding = mine.filter((i) => i.status === "RESPONDING").length;
  const resolved = mine.filter((i) => i.status === "RESOLVED").length;

  return (
    <>
      <HospitalPageHeader
        title="Hospital Overview"
        subtitle={hospital ? `Emergency reports for ${hospital.name}.` : "Emergency reports and your hospital's response."}
      />
      {!hospitalLoading && !hospital && <NoHospitalBanner />}
      {listError && <p className="mb-4 text-[13.5px] text-red">{listError}</p>}

      <StatRow
        loading={loading}
        total={incidents.length}
        pending={pending.length}
        responding={responding}
        resolved={resolved}
      />

      <div className="mt-5 grid gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <AnatomyFeatureCard incidents={incidents} loading={loading} />
        </div>
        <div className="flex flex-col gap-5 xl:col-span-5">
          <AnalyticsCard incidents={incidents} loading={loading} />
          <StatusOverviewCard incidents={incidents} loading={loading} />
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <RecentIncomingCard pending={pending} loading={loading} />
        </div>
        <div className="xl:col-span-5">
          <ActivityCard incidents={incidents} loading={loading} />
        </div>
      </div>
    </>
  );
}
