import { getBusinesses, getCategoriesTree, getCities, getProvinces, MARKAZI_UUID, Paged, Business, SAVEH_UUID } from "@/lib/api";
import HomeClient from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [provinces, cities, tree, nearby] = await Promise.all([
    getProvinces().catch(() => []),
    getCities(MARKAZI_UUID).catch(() => []),
    getCategoriesTree().catch(() => []),
    // Desktop home cards show distance + categories, so the list is fetched
    // with includeCategories and the Saveh centre (35.0245, 50.3536).
    // HomeClient strips both fields before rendering the mobile variant,
    // whose cards must stay exactly as the Flutter app's.
    getBusinesses({
      "nearestCityUuid[eq]": SAVEH_UUID, perPage: 20,
      includeCategories: 1, lat: 35.0245, long: 50.3536,
    }).catch(() => ({ data: [], meta: {} }) as Paged<Business>),
  ]);
  const topCategories = tree.filter((c) => !c.parentUuid);
  // «محبوب‌ترین کسب‌وکارها» in the Flutter app: same 6 businesses as nearby,
  // re-ordered by commentsCount desc (stable — ties keep the API order).
  // Verified in-app 2026-12-05: نرگس (۲ نظر) first, then the 1-comment businesses,
  // then the 0-comment ones. The list API's orderBy does not change the order,
  // so the sort is done here, exactly reproducing the Flutter order.
  const popular = [...(nearby.data ?? [])].sort((a, b) => (b.commentsCount ?? 0) - (a.commentsCount ?? 0));
  return <HomeClient provinces={provinces} cities={cities} topCategories={topCategories} initialBusinesses={nearby.data ?? []} popularBusinesses={popular} />;
}
