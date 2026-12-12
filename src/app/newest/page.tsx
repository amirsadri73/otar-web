import { getBusinesses, SAVEH_UUID, Business } from "@/lib/api";
import BusinessListPage from "@/components/BusinessListPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "جدیدترین کسب‌وکارها | اتار" };

// «مشاهده همه» for «جدید ترین کسب و کارها» (desktop home section): all
// businesses of the city, newest first (createdAt desc, client-side —
// the API ignores orderBy). Mobile gets the same Flutter list page.
const SAVEH_CENTER = { lat: "35.0245", long: "50.3536" };

export default async function NewestPage() {
  const r = await getBusinesses({ "nearestCityUuid[eq]": SAVEH_UUID, ...SAVEH_CENTER, includeCategories: "1", perPage: 20 }).catch(() => ({ data: [] as Business[] }));
  const initial = [...(r.data ?? [])].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  return (
    <BusinessListPage
      title="جدیدترین کسب‌وکارها"
      desktopTitle="جدید ترین کسب و کارها"
      subtitle="تازه ترین کسب و کارهای ثبت شده در اتار"
      initial={initial}
      baseParams={{ "nearestCityUuid[eq]": SAVEH_UUID, ...SAVEH_CENTER, includeCategories: "1" }}
      defaultDesktopSort="newest"
    />
  );
}
