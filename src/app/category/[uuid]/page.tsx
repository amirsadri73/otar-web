import { getBusinesses, getCategories, SAVEH_UUID, Business } from "@/lib/api";
import BusinessListPage from "@/components/BusinessListPage";

export const dynamic = "force-dynamic";

// Flutter: tapping a category opens its own list page —
// «<نام دسته> (N نتیجه)» with filter/sort buttons and business rows —
// not the search tab. The API's category filter is `categories[]`
// (categoryUuid[eq] is silently ignored); combined with the current city
// it returns exactly the app's list (verified live 2026-12-05: tech +
// Saveh = the same 5 businesses, in the same order as the app).
const SAVEH_CENTER = { lat: "35.0245", long: "50.3536" };

export async function generateMetadata({ params }: { params: Promise<{ uuid: string }> }) {
  const { uuid } = await params;
  const cats = await getCategories().catch(() => []);
  const cat = cats.find((c) => c.uuid === uuid);
  return { title: `${cat?.name ?? "دسته‌بندی"} | اتار` };
}

export default async function CategoryPage({ params }: { params: Promise<{ uuid: string }> }) {
  const { uuid } = await params;
  const [cats, r] = await Promise.all([
    getCategories().catch(() => []),
    getBusinesses({ "categories[]": uuid, "nearestCityUuid[eq]": SAVEH_UUID, ...SAVEH_CENTER, includeCategories: "1", perPage: 20 }).catch(() => ({ data: [] as Business[] })),
  ]);
  const cat = cats.find((c) => c.uuid === uuid);
  return (
    <BusinessListPage
      title={cat?.name ?? "دسته‌بندی"}
      subtitle="کسب و کارهای این دسته بندی"
      initial={r.data ?? []}
      baseParams={{ "categories[]": uuid, "nearestCityUuid[eq]": SAVEH_UUID, ...SAVEH_CENTER, includeCategories: "1" }}
      categoryUuid={uuid}
      defaultDesktopSort="popular"
    />
  );
}
