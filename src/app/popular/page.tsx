import { getBusinesses, SAVEH_UUID, Business, sortPopular } from "@/lib/api";
import BusinessListPage from "@/components/BusinessListPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "محبوب‌ترین کسب‌وکارها | اتار" };

// Flutter «مشاهده همه» for «محبوب‌ترین کسب‌وکارها» — the same list page
// as a category (title + (N نتیجه), filter/sort buttons, rows), with the
// businesses ordered by commentsCount desc (stable), as in the app.
// Desktop: see-all design (title/subtitle, toolbar, 3-col cards) — the
// includeCategories + lat/long params feed the desktop cards' category
// line and distance sort; mobile rows do not render them.
const SAVEH_CENTER = { lat: "35.0245", long: "50.3536" };

export default async function PopularPage() {
  const r = await getBusinesses({ "nearestCityUuid[eq]": SAVEH_UUID, ...SAVEH_CENTER, includeCategories: "1", perPage: 20 }).catch(() => ({ data: [] as Business[] }));
  return (
    <BusinessListPage
      title="محبوب‌ترین کسب‌وکارها"
      desktopTitle="محبوب ترین کسب و کارها"
      subtitle="بهترین کسب و کارهای پیشنهادی اتار"
      initial={sortPopular(r.data ?? [])}
      baseParams={{ "nearestCityUuid[eq]": SAVEH_UUID, ...SAVEH_CENTER, includeCategories: "1" }}
      popularSort
    />
  );
}
