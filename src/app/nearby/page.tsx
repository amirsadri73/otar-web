import { getBusinesses, SAVEH_UUID, Business } from "@/lib/api";
import BusinessListPage from "@/components/BusinessListPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "کسب‌وکارهای نزدیک شما | اتار" };

// Flutter «مشاهده همه» for «کسب‌وکارهای نزدیک شما» — the same list page
// as a category: title + (N نتیجه), filter/sort buttons, business rows.
const SAVEH_CENTER = { lat: "35.0245", long: "50.3536" };

export default async function NearbyPage() {
  const r = await getBusinesses({ "nearestCityUuid[eq]": SAVEH_UUID, ...SAVEH_CENTER, perPage: 20 }).catch(() => ({ data: [] as Business[] }));
  return (
    <BusinessListPage
      title="کسب‌وکارهای نزدیک شما"
      initial={r.data ?? []}
      baseParams={{ "nearestCityUuid[eq]": SAVEH_UUID, ...SAVEH_CENTER }}
    />
  );
}
