import Link from "next/link";
import { getBusinesses, getCategoriesTree } from "@/lib/api";
import { Icon } from "@/components/icons";
import { toFaDigits } from "@/lib/format";
import CategoriesDesktop from "./CategoriesDesktop";

export const dynamic = "force-dynamic";
export const metadata = { title: "دسته‌بندی‌ها | اتار" };

export default async function CategoriesPage() {
  const tree = await getCategoriesTree().catch(() => []);
  const top = tree.filter((c) => !c.parentUuid);
  const subs = (uuid: string) => tree.filter((c) => c.parentUuid === uuid);
  // Desktop cards show a real «N کسب و کار» count. recursiveBusinessesCount
  // is bogus (23 for every category), so each count comes from the list
  // endpoint's meta.total — 20 parallel perPage=1 queries, revalidated
  // with the rest of the public reads. A failed query omits its count line.
  const counts = await Promise.all(top.map(async (c) => {
    try {
      const r = await getBusinesses({ "categories[]": c.uuid, perPage: 1 });
      return r.meta?.total ?? null;
    } catch { return null; }
  }));
  const desktopCategories = top.map((c, i) => ({
    uuid: c.uuid, name: c.name, image: c.image ?? null, count: counts[i],
  }));
  return (
    <>
      {/* Mobile (Flutter replica — unchanged) */}
      <div className="lg:hidden">
        <div className="mx-auto max-w-[430px] lg:max-w-none">
          <h1 className="mb-4 text-xl font-extrabold">دسته‌بندی‌ها</h1>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {top.map((c) => (
              <div key={c.uuid} className="card rounded-2xl p-4 shadow-sm">
                <Link href={`/category/${c.uuid}`} className="flex items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#ede9fe]">
                    {c.image ? <img src={c.image} alt={c.name} className="h-full w-full object-cover" /> : <Icon name="grid" className="h-6 w-6 text-[#7c3aed]" />}
                  </span>
                  <span className="flex-1">
                    <span className="block font-bold">{c.name}</span>
                    <span className="text-xs text-gray-500">{toFaDigits(c.recursiveBusinessesCount ?? 0)} کسب‌وکار</span>
                  </span>
                  <Icon name="chevron-left" className="h-5 w-5 text-gray-300" />
                </Link>
                {subs(c.uuid).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#ececf1] pt-3">
                    {subs(c.uuid).map((s) => (
                      <Link key={s.uuid} href={`/category/${s.uuid}`} className="rounded-full bg-[#f3f4f6] px-2.5 py-1 text-[11px] font-semibold text-gray-600 hover:bg-[#ede9fe] hover:text-[#7c3aed]">{s.name}</Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          {top.length === 0 && <p className="card rounded-2xl p-6 text-center text-sm text-gray-500">دسته‌بندی‌ای یافت نشد.</p>}
        </div>
      </div>

      {/* Desktop (client design categories.png) */}
      <div className="hidden lg:block">
        <CategoriesDesktop categories={desktopCategories} />
      </div>
    </>
  );
}
