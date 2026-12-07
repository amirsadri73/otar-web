"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient, Business } from "@/lib/api";
import { toFaDigits } from "@/lib/format";
import { Icon } from "@/components/icons";
import { Banner, BusinessImage } from "@/components/ui";
import { ListSort, SearchFilterValues, formatDistance, runBusinessSearch, useSearchFilters } from "@/components/SearchFilters";
import { LimeSpinner } from "@/components/SubHeader";

/**
 * The Flutter list page shown for a category, «کسب‌وکارهای نزدیک شما» and
 * «محبوب‌ترین کسب‌وکارها»: header «<title> (N نتیجه)» with a back chevron,
 * two big grey buttons (فیلتر / مرتب‌سازی), and plain rows — thumbnail on
 * the right, name, purple outline heart on the left, hairline dividers.
 * Sort sheet has only two radios (نزدیک‌ترین / جدیدترین) + purple «اعمال»;
 * the filter button opens the full-screen «جستجو» form sheet.
 */
export default function BusinessListPage({
  title,
  initial,
  baseParams,
  categoryUuid,
  popularSort = false,
}: {
  title: string;
  initial: Business[];
  baseParams: Record<string, string>;
  categoryUuid?: string;
  popularSort?: boolean;
}) {
  const router = useRouter();
  const [list, setList] = useState<Business[]>(initial);
  const [sort, setSort] = useState<ListSort>("nearest");
  const [pendingSort, setPendingSort] = useState<ListSort>("nearest");
  const [sortOpen, setSortOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [favs, setFavs] = useState<Record<string, boolean>>({});
  const [appliedLoc, setAppliedLoc] = useState<SearchFilterValues["loc"]>(null);

  const order = (l: Business[]) => (popularSort ? [...l].sort((a, b) => (b.commentsCount ?? 0) - (a.commentsCount ?? 0)) : l);

  async function reload(s: ListSort, values: SearchFilterValues | null) {
    setLoading(true); setError("");
    try {
      const extra = { ...baseParams };
      // On the category page the category is fixed by baseParams; a changed
      // category in the filter sheet navigates to that category's page.
      const r = await runBusinessSearch(values, s, extra);
      setList(order(r));
      setAppliedLoc(values?.loc ?? null);
    } catch { setError("خطای اتصال — دوباره تلاش کنید."); }
    setLoading(false);
  }

  const filters = useSearchFilters(categoryUuid ?? "", (v) => {
    if (v.category && v.category !== (categoryUuid ?? "")) { router.push(`/category/${v.category}`); return; }
    if (!v.category && categoryUuid) { router.push("/search"); return; }
    setFilterOpen(false);
    reload(sort, v);
  });

  const toggleFav = async (b: Business) => {
    const next = !favs[b.uuid];
    setFavs((f) => ({ ...f, [b.uuid]: next }));
    try {
      if (next) await apiClient(`/profile/businesses/${b.uuid}/favorite`, { method: "POST" });
      else await apiClient(`/profile/businesses/${b.uuid}/favorite`, { method: "DELETE" });
    } catch { setFavs((f) => ({ ...f, [b.uuid]: !next })); }
  };

  return (
    <div className="mx-auto max-w-[430px] lg:max-w-3xl">
      {/* Header — back chevron left, centred title, hairline below */}
      <div className="relative flex items-center justify-center border-b border-[#ececf1] pb-3">
        <button aria-label="بازگشت"
          onClick={() => { if (window.history.length > 1) router.back(); else router.push("/"); }}
          className="absolute left-0 flex h-9 w-9 items-center justify-center rounded-full hover:bg-gray-100">
          <Icon name="chevron-left" className="h-6 w-6" />
        </button>
        <h1 className="text-[17px] font-extrabold">{title} ({toFaDigits(list.length)} نتیجه)</h1>
      </div>

      {/* فیلتر / مرتب‌سازی — two big grey buttons */}
      <div className="mt-4 flex gap-3">
        <button onClick={() => setFilterOpen(true)}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#f4f4f6] py-4 font-bold text-gray-800 shadow-md">
          فیلتر
          <Icon name="sliders" className="h-5 w-5" />
        </button>
        <button onClick={() => { setPendingSort(sort); setSortOpen(true); }}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#f4f4f6] py-4 font-bold text-gray-800 shadow-md">
          مرتب‌سازی
          <Icon name="chevron-down" className="h-5 w-5" />
        </button>
      </div>

      {error && <div className="mt-4"><Banner>{error}</Banner></div>}
      {loading && <LimeSpinner />}

      {!loading && list.length === 0 ? (
        <div className="card mt-6 rounded-2xl p-8 text-center shadow-sm">
          <p className="font-bold">نتیجه‌ای یافت نشد</p>
          <p className="mt-1 text-sm text-gray-500">عبارت دیگری را امتحان کنید</p>
        </div>
      ) : (
        <div className="mt-2 divide-y divide-gray-100">
          {list.map((b) => (
            <div key={b.uuid} className="relative">
              <Link href={`/business/${b.uuid}`} className="flex items-start gap-3 py-3.5">
                <BusinessImage b={b} className="h-[92px] w-[92px] shrink-0 rounded-2xl object-cover shadow-md" />
                <div className="min-w-0 flex-1 pt-1">
                  <h3 className="truncate text-[16px] font-bold">{b.title}</h3>
                  {appliedLoc && b.distance != null && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                      <Icon name="location" className="h-3.5 w-3.5" />
                      {formatDistance(b.distance)}
                    </p>
                  )}
                </div>
              </Link>
              <button aria-label="افزودن به علاقه‌مندی‌ها" onClick={() => toggleFav(b)}
                className="absolute left-1 top-5 flex h-9 w-9 items-center justify-center">
                <Icon name="heart" filled={!!favs[b.uuid] || !!b.isSaved} className="h-6 w-6 text-[#7c3aed]" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Sort sheet — two radios + اعمال (Flutter) */}
      {sortOpen && (
        <div className="backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => setSortOpen(false)}>
          <div className="sheet sheet-in w-full max-w-[430px] rounded-t-3xl bg-white p-5 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-lg font-extrabold">مرتب‌سازی</h3>
              <button onClick={() => setSortOpen(false)} aria-label="بستن"><Icon name="close" className="h-6 w-6" /></button>
            </div>
            {([["nearest", "نزدیک‌ترین"], ["newest", "جدیدترین"]] as [ListSort, string][]).map(([v, label]) => (
              <button key={v} onClick={() => setPendingSort(v)} className="flex w-full items-center gap-3 px-1 py-3.5 text-right">
                <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${pendingSort === v ? "border-[#7c3aed]" : "border-gray-300"}`}>
                  {pendingSort === v && <span className="h-3 w-3 rounded-full bg-[#7c3aed]" />}
                </span>
                <span className="font-semibold">{label}</span>
              </button>
            ))}
            <button className="btn-primary mt-4" onClick={() => { setSort(pendingSort); setSortOpen(false); reload(pendingSort, filters.values); }}>
              اعمال
            </button>
          </div>
        </div>
      )}

      {/* Filter sheet — the full-screen «جستجو» form (Flutter layout:
          X top-right, title centred, «پاک کردن همه» top-left) */}
      {filterOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-[#101014]">
          <div className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-gray-300" />
          <div className="flex items-center justify-between border-b border-[#ececf1] px-4 py-3">
            <button onClick={() => setFilterOpen(false)} aria-label="بستن"><Icon name="close" className="h-6 w-6" /></button>
            <h3 className="text-lg font-extrabold">جستجو</h3>
            <button className="text-sm font-semibold text-[#7c3aed]" onClick={filters.clearAll}>پاک کردن همه</button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 pb-8">{filters.form}</div>
        </div>
      )}
      {filters.mapPicker}
    </div>
  );
}
