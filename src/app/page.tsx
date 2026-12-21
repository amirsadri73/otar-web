import { getBusinesses, getCategoriesTree, getCities, getProvinces, MARKAZI_UUID, Paged, Business, SAVEH_UUID } from "@/lib/api";
import HomeClient from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [provinces, cities, tree, nearby] = await Promise.all([
    getProvinces().catch(() => []),
    getCities(MARKAZI_UUID).catch(() => []),
    getCategoriesTree().catch(() => []),
    getBusinesses({
      "nearestCityUuid[eq]": SAVEH_UUID, perPage: 20,
      includeCategories: 1, lat: 35.0245, long: 50.3536,
    }).catch(() => ({ data: [], meta: {} }) as Paged<Business>),
  ]);
  const topCategories = tree.filter((c) => !c.parentUuid);
  const popular = [...(nearby.data ?? [])].sort((a, b) => (b.commentsCount ?? 0) - (a.commentsCount ?? 0));
  return <HomeClient provinces={provinces} cities={cities} topCategories={topCategories} initialBusinesses={nearby.data ?? []} popularBusinesses={popular} />;
}
