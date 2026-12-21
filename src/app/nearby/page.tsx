import { getBusinesses, SAVEH_UUID, Business } from "@/lib/api";
import BusinessListPage from "@/components/BusinessListPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "کسب‌وکارهای نزدیک شما | اتار" };

const SAVEH_CENTER = { lat: "35.0245", long: "50.3536" };

export default async function NearbyPage() {
  const r = await getBusinesses({ "nearestCityUuid[eq]": SAVEH_UUID, ...SAVEH_CENTER, includeCategories: "1", perPage: 20 }).catch(() => ({ data: [] as Business[] }));
  return (
    <BusinessListPage
      title="کسب‌وکارهای نزدیک شما"
      desktopTitle="کسب و کارهای نزدیک شما"
      subtitle="نزدیک ترین کسب و کارها به موقعیت شما"
      initial={r.data ?? []}
      baseParams={{ "nearestCityUuid[eq]": SAVEH_UUID, ...SAVEH_CENTER, includeCategories: "1" }}
      defaultDesktopSort="nearest"
    />
  );
}
