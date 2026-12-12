"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient, Business } from "@/lib/api";
import { toFaDigits } from "@/lib/format";
import { Icon } from "@/components/icons";
import { Banner, BusinessImage } from "@/components/ui";
import { ListSort, SearchFilterValues, formatDistance, runBusinessSearch, useSearchFilters } from "@/components/SearchFilters";
import { LimeSpinner } from "@/components/SubHeader";
import { ListCard, Pagination } from "@/components/desktop";

export type DesktopListSort = "popular" | "nearest" | "newest";

const DESKTOP_SORT_LABELS: Record<DesktopListSort, string> = {
  popular: "محبوب ترین",
  nearest: "نزدیک ترین",
  newest: "جدید ترین",
};

/**
 * The Flutter list page shown for a category, «کسب‌وکارهای نزدیک شما» and
 * «محبوب‌ترین کسب‌وکارها»: header «<title> (N نتیجه)» with a back chevron,
 * two big grey buttons (فیلتر / مرتب‌سازی), and plain rows — thumbnail on
 * the right, name, purple outline heart on the left, hairline dividers.
 * Sort sheet has only two radios (نزدیک‌ترین / جدیدترین) + purple «اعمال»;
 * the filter button opens the full-screen «جستجو» form sheet.
 *
 * Desktop (lg ≥1024px, client design «see-all.png»): title + subtitle,
 * toolbar (search input / «فیلتر ها» dropdown panel / «مرتب سازی : …»
 * dropdown), 3-column ListCards and pagination (9 per page). Sorting is
 * client-side (the API ignores orderBy): popular = commentsCount desc,
 * newest = createdAt desc, nearest = distance asc.
 */
export default function BusinessListPage({
  title,
  initial,
  baseParams,
  categoryUuid,
  popularSort = false,
  desktopTitle,
  subtitle,
  defaultDesktopSort,
}: {
  title: string;
  initial: Business[];
  baseParams: Record<string, string>;
  categoryUuid?: string;
  popularSort?: boolean;
  /** Desktop heading (design spacing, e.g. «محبوب ترین کسب و کارها»). */
  desktopTitle?: string;
  subtitle?: string;
  defaultDesktopSort?: DesktopListSort;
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
  // --- Desktop-only state ---
  const [dQuery, setDQuery] = useState("");
  const [dSort, setDSort] = useState<DesktopListSort>(defaultDesktopSort ?? (popularSort ? "popular" : "nearest"));
  const [dPage, setDPage] = useState(1);
  const [dFilterOpen, setDFilterOpen] = useState(false);
  const [dSortOpen, setDSortOpen] = useState(false);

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
    setDFilterOpen(false);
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

  // Desktop list: toolbar search filters by title, sort is client-side.
  const dList = useMemo(() => {
    const q = dQuery.trim();
    const filtered = q ? list.filter((b) => b.title.includes(q)) : [...list];
    if (dSort === "popular") filtered.sort((a, b) => (b.commentsCount ?? 0) - (a.commentsCount ?? 0));
    else if (dSort === "newest") filtered.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    else filtered.sort((a, b) => (a.distance ?? Number.POSITIVE_INFINITY) - (b.distance ?? Number.POSITIVE_INFINITY));
    return filtered;
  }, [list, dQuery, dSort]);

  useEffect(() => { setDPage(1); }, [dQuery, dSort, list]);

  const dTotalPages = Math.max(1, Math.ceil(dList.length / 9));
  const dPageItems = dList.slice((dPage - 1) * 9, dPage * 9);

  const dropdownBtn =
    "flex h-[52px] w-full items-center justify-between rounded-[10px] border-[1.5px] border-[#d9d9de] bg-white px-4 text-[15px] transition-colors hover:border-[#b9b9c4] dark:border-[#3a3a42] dark:bg-[#232329] dark:hover:border-[#4a4a54]";

  return (
    <>
      {/* ================= Mobile (Flutter replica, unchanged) ================= */}
      <div className="lg:hidden">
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
        </div>
      </div>

      {/* ================= Desktop (client design: see-all.png) ================= */}
      <div className="hidden lg:block">
        <div className="dwrap pb-4 pt-12">
          <h1 className="text-[30px] font-extrabold">{desktopTitle ?? title}</h1>
          {subtitle && <p className="mt-2.5 text-[15px] text-gray-500 dark:text-gray-400">{subtitle}</p>}

          {/* Toolbar: search (right, wide) / فیلتر ها / مرتب سازی */}
          <div className="mt-9 grid grid-cols-[1fr_285px_285px] gap-4">
            <div className="relative">
              <input
                className="dfield !pl-12"
                placeholder="جستجوی کسب وکار...."
                value={dQuery}
                onChange={(e) => setDQuery(e.target.value)}
              />
              <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            </div>

            {/* فیلتر ها — dropdown panel with the shared filter form */}
            <div className="relative">
              <button type="button" className={dropdownBtn} onClick={() => { setDFilterOpen(!dFilterOpen); setDSortOpen(false); }}>
                <span className="text-gray-500">فیلتر ها</span>
                <Icon name="chevron-down" className={`h-5 w-5 shrink-0 text-gray-500 transition-transform ${dFilterOpen ? "rotate-180" : ""}`} />
              </button>
              {dFilterOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setDFilterOpen(false)} />
                  <div className="absolute right-0 top-[calc(100%+8px)] z-30 max-h-[72vh] w-[420px] overflow-y-auto rounded-2xl border border-[#e3e3e8] bg-white p-5 shadow-xl dark:border-[#2a2a32] dark:bg-[#1c1c22]">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-[16px] font-extrabold">فیلتر ها</h3>
                      <button className="text-sm font-semibold text-[#7c3aed]" onClick={filters.clearAll}>پاک کردن همه</button>
                    </div>
                    {filters.form}
                  </div>
                </>
              )}
            </div>

            {/* مرتب سازی — client-side sort dropdown */}
            <div className="relative">
              <button type="button" className={dropdownBtn} onClick={() => { setDSortOpen(!dSortOpen); setDFilterOpen(false); }}>
                <span>
                  <span className="text-gray-500">مرتب سازی : </span>
                  <span className="font-bold">{DESKTOP_SORT_LABELS[dSort]}</span>
                </span>
                <Icon name="chevron-down" className={`h-5 w-5 shrink-0 text-gray-500 transition-transform ${dSortOpen ? "rotate-180" : ""}`} />
              </button>
              {dSortOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setDSortOpen(false)} />
                  <div className="absolute inset-x-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-[14px] border border-gray-200 bg-white py-1.5 shadow-xl dark:border-[#3a3a42] dark:bg-[#1c1c22]">
                    {(Object.keys(DESKTOP_SORT_LABELS) as DesktopListSort[]).map((v) => (
                      <button key={v} type="button"
                        onClick={() => { setDSort(v); setDSortOpen(false); }}
                        className={`flex w-full items-center justify-between px-4 py-3 text-right text-[15px] hover:bg-gray-50 dark:hover:bg-white/5 ${dSort === v ? "font-bold text-[#7c3aed]" : ""}`}>
                        <span>{DESKTOP_SORT_LABELS[v]}</span>
                        {dSort === v && <Icon name="check" className="h-5 w-5 text-[#7c3aed]" />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {error && <div className="mt-6"><Banner>{error}</Banner></div>}
          {loading && <LimeSpinner />}

          {!loading && dList.length === 0 ? (
            <div className="dcard mt-10 p-12 text-center">
              <p className="text-[17px] font-bold">نتیجه‌ای یافت نشد</p>
              <p className="mt-1.5 text-sm text-gray-500">عبارت دیگری را امتحان کنید</p>
            </div>
          ) : (
            <>
              <div className="mt-10 grid grid-cols-3 gap-7">
                {dPageItems.map((b) => <ListCard key={b.uuid} b={b} />)}
              </div>
              <Pagination page={dPage} totalPages={dTotalPages} onPage={setDPage} />
            </>
          )}
        </div>
      </div>

      {/* Map picker shared by the mobile sheet and the desktop filter panel */}
      {filters.mapPicker}
    </>
  );
}
