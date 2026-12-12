"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { apiClient, Business, Category, MAMUNIYEH_UUID, SAVEH_UUID, getCategoriesTree, reverseGeocode } from "@/lib/api";
import { toFaDigits } from "@/lib/format";
import { Icon } from "@/components/icons";
import { Banner, BusinessImage, Stars } from "@/components/ui";
import { FullMapPicker } from "@/components/MapPicker";
import { LimeSpinner } from "@/components/SubHeader";
import { CategorySelect, DistanceSlider, RatingRow, Toggle } from "@/components/SearchFilters";
import { SearchRowCard, displayRating } from "@/components/desktop";

type Sort = "nearest" | "newest" | "rating" | "popular";

interface Loc { lat: number; lng: number; address: string | null }

const SORT_LABELS: Record<Sort, string> = {
  popular: "محبوب ترین",
  nearest: "نزدیک ترین",
  newest: "جدید ترین",
  rating: "بالاترین امتیاز",
};

const CITIES = [
  { uuid: SAVEH_UUID, name: "ساوه", lat: 35.0245, lng: 50.3536 },
  // Mamuniyeh centre (approx.) — the API's city objects carry no coords;
  // only used as the distance origin when no location is picked.
  { uuid: MAMUNIYEH_UUID, name: "مامونیه", lat: 35.3597, lng: 50.5725 },
];

/** Distance shown under a result when a location is set (Flutter format:
 *  metres below 1 km, otherwise km with «/» as the decimal separator). */
function formatDistance(km: number) {
  if (km < 1) return `${toFaDigits(Math.round(km * 1000))} متر`;
  return `${toFaDigits(km.toFixed(2).replace(".", "/"))} کیلومتر`;
}

interface SearchOverrides {
  category?: string; sort?: Sort; q?: string; city?: string;
  loc?: Loc | null; photoOn?: boolean; rating?: number;
  distanceOn?: boolean; distanceKm?: number;
}

function SearchInner() {
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [category, setCategory] = useState(sp.get("category") ?? "");
  const [categories, setCategories] = useState<Category[]>([]);
  const [results, setResults] = useState<Business[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [sort, setSort] = useState<Sort>("nearest");
  const [favs, setFavs] = useState<Record<string, boolean>>({});
  // --- Filter state (Flutter filter sheet, top to bottom) ---
  const [loc, setLoc] = useState<Loc | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [distanceOn, setDistanceOn] = useState(false);
  const [distanceKm, setDistanceKm] = useState(1);
  const [photoOn, setPhotoOn] = useState(false);
  const [rating, setRating] = useState(0);
  const [banner, setBanner] = useState("");
  // --- Desktop-only state (client design 02-search.png) ---
  const [city, setCity] = useState(SAVEH_UUID);
  const [dKm, setDKm] = useState(10); // 1–10 km slider; 10 = no distance limit
  const [onlineOrder, setOnlineOrder] = useState(true); // visual only — no API data
  const [open24, setOpen24] = useState(false); // visual only — no API data
  const [dPanelOpen, setDPanelOpen] = useState(true);
  const [dCityOpen, setDCityOpen] = useState(false);
  const [dSortOpen, setDSortOpen] = useState(false);

  useEffect(() => { getCategoriesTree().then(setCategories).catch(() => {}); }, []);

  const runSearch = useCallback(async (overrides?: SearchOverrides) => {
    setLoading(true); setError("");
    const cat = overrides?.category ?? category;
    const s = overrides?.sort ?? sort;
    const query = overrides?.q ?? q;
    const cityUuid = overrides?.city ?? city;
    const effLoc = overrides && "loc" in overrides ? overrides.loc : loc;
    const effPhoto = overrides?.photoOn ?? photoOn;
    const effRating = overrides?.rating ?? rating;
    const effDistOn = overrides?.distanceOn ?? distanceOn;
    const effDistKm = overrides?.distanceKm ?? distanceKm;
    const orderBy = s === "nearest" ? "distance,asc" : s === "newest" ? "createdAt,desc" : s === "rating" ? "averageRating,desc" : "commentsCount,desc";
    try {
      const params = new URLSearchParams({ perPage: "20", orderBy, includeCategories: "1" });
      // City scoping is a desktop-design feature (city dropdown); the
      // mobile search keeps the app behaviour of searching all cities.
      if (typeof window !== "undefined" && window.innerWidth >= 1024) params.set("nearestCityUuid[eq]", cityUuid);
      // Flutter sends categories[] — categoryUuid[eq] is silently ignored
      // by the API and returns every business (verified live 2026-12-05).
      if (cat) params.set("categories[]", cat);
      if (effPhoto) params.set("picturesCount[gt]", "0");
      if (query.trim()) params.set("search", query.trim());
      // Always send coordinates (picked location, else the city centre) so
      // results carry `distance` for the desktop cards / nearest sort.
      // Mobile cards only show distance when a location was picked.
      const centre = CITIES.find((c) => c.uuid === cityUuid) ?? CITIES[0];
      const coords = effLoc ?? centre;
      params.set("lat", String(coords.lat)); params.set("long", String(coords.lng));
      // Verified live 2026-12-05: distance[lte]=<km> filters by distance (with lat/long).
      if (effDistOn) params.set("distance[lte]", String(effDistKm));
      const r = await apiClient<{ data: Business[]; meta?: { total?: number } }>(`/businesses?${params.toString()}`);
      let list = r.data ?? [];
      // NOTE: the list API returns averageRating null for every business and
      // averageRating[gte]=N answers HTTP 500, so the rating filter is applied
      // client-side on the same display rating the cards show (5 when the
      // business has comments, otherwise 0).
      if (effRating > 0) list = list.filter((b) => (b.averageRating ?? (b.commentsCount ? 5 : 0)) >= effRating);
      setResults(list); setTotal(list.length);
    } catch { setError("خطای اتصال — دوباره تلاش کنید."); setResults([]); }
    setLoading(false);
  }, [category, sort, photoOn, q, loc, distanceOn, distanceKm, rating, city]);

  // Auto-run when opened with a category or a query (home search bar), and
  // on desktop always (the design shows results immediately); mobile keeps
  // the Flutter behaviour of an empty form until «جستجو» is tapped.
  useEffect(() => {
    if (sp.get("category") || sp.get("q") || window.innerWidth >= 1024) runSearch();
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, []);

  const toggleFav = async (b: Business) => {
    const next = !favs[b.uuid];
    setFavs((f) => ({ ...f, [b.uuid]: next }));
    try {
      if (next) await apiClient(`/profile/businesses/${b.uuid}/favorite`, { method: "POST" });
      else await apiClient(`/profile/businesses/${b.uuid}/favorite`, { method: "DELETE" });
    } catch { setFavs((f) => ({ ...f, [b.uuid]: !next })); }
  };

  function clearAll() {
    setQ(""); setCategory(""); setLoc(null); setDistanceOn(false); setDistanceKm(1);
    setPhotoOn(false); setRating(0); setResults(null); setBanner("");
  }

  // Desktop «پاک کردن همه»: reset everything and reload unfiltered results.
  function dClearAll() {
    setQ(""); setCategory(""); setLoc(null); setDistanceOn(false); setDistanceKm(1);
    setPhotoOn(false); setRating(0); setBanner("");
    setCity(SAVEH_UUID); setDKm(10); setOnlineOrder(true); setOpen24(false);
    runSearch({ q: "", category: "", loc: null, photoOn: false, rating: 0, distanceOn: false, city: SAVEH_UUID });
  }

  function tryDistance(on: boolean) {
    if (on && !loc) {
      setBanner("برای استفاده از این فیلتر، یک موقعیت انتخاب کنید.");
      setTimeout(() => setBanner(""), 4000);
      return;
    }
    setDistanceOn(on);
  }

  // Desktop apply: the 1–10 km slider limits distance only below 10.
  const dApply = () => runSearch({ distanceKm: dKm, distanceOn: dKm < 10 });

  function useMyLocation() {
    if (!navigator.geolocation) { setMapOpen(true); return; }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const addr = await reverseGeocode(lat, lng).catch(() => null);
        setLoc({ lat, lng, address: addr ?? "مکان فعلی" });
      },
      () => setMapOpen(true),
      { timeout: 8000 },
    );
  }

  const top = categories.filter((c) => !c.parentUuid);
  const cityName = CITIES.find((c) => c.uuid === city)?.name ?? "ساوه";

  // Desktop results are sorted client-side (the API ignores orderBy).
  const dResults = useMemo(() => {
    if (!results) return null;
    const l = [...results];
    if (sort === "popular") l.sort((a, b) => (b.commentsCount ?? 0) - (a.commentsCount ?? 0));
    else if (sort === "newest") l.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    else if (sort === "rating") l.sort((a, b) => (displayRating(b) ?? 0) - (displayRating(a) ?? 0));
    else l.sort((a, b) => (a.distance ?? Number.POSITIVE_INFINITY) - (b.distance ?? Number.POSITIVE_INFINITY));
    return l;
  }, [results, sort]);

  // The search form — the same component as the Flutter filter sheet
  // (search, category, location, distance, photo, rating, جستجو button).
  const form = (
    <div className="space-y-5">
      {banner && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm font-medium text-amber-800">
          <Icon name="warning" className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">{banner}</span>
          <button onClick={() => setBanner("")} aria-label="بستن"><Icon name="close" className="h-4 w-4" /></button>
        </div>
      )}
      {/* Search field — magnifier at the right end */}
      <div className="relative">
        <input className="field !pl-4 !pr-11" placeholder="جستجو..." value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && runSearch()} />
        <Icon name="search" className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
      </div>
      {/* دسته‌بندی‌ها — custom dropdown so the menu aligns with the field */}
      <div>
        <h3 className="mb-2 text-right text-[17px] font-extrabold">دسته‌بندی‌ها</h3>
        <CategorySelect options={top} value={category} onChange={setCategory} />
      </div>
      {/* موقعیت — address field, opens the fullscreen map picker */}
      <div>
        <h3 className="mb-2 text-right text-[17px] font-extrabold">موقعیت</h3>
        <button type="button" onClick={() => setMapOpen(true)} className="field flex w-full items-center justify-between text-right">
          <span className={loc ? "text-gray-900" : "text-gray-400"}>{loc ? (loc.address ?? "موقعیت انتخاب‌شده") : "آدرس"}</span>
          <Icon name="location" className="h-5 w-5 shrink-0 text-gray-500" />
        </button>
        {loc && (
          <p className="mt-1.5 text-xs text-gray-500" dir="ltr">
            موقعیت انتخاب‌شده: {loc.lng.toFixed(14)} ,{loc.lat.toFixed(14)}
          </p>
        )}
      </div>
      {/* فاصله — toggle + 1–50 km slider (no numeric readout, like the app) */}
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-right text-[17px] font-extrabold">فاصله</h3>
          <Toggle on={distanceOn} onChange={tryDistance} label="فاصله" />
        </div>
        <div className="mt-2">
          <DistanceSlider value={distanceKm} onChange={setDistanceKm} disabled={!distanceOn} />
        </div>
      </div>
      {/* دارای تصویر */}
      <div className="flex items-center justify-between">
        <h3 className="text-right text-[17px] font-extrabold">دارای تصویر</h3>
        <Toggle on={photoOn} onChange={setPhotoOn} label="دارای تصویر" />
      </div>
      {/* امتیاز */}
      <div>
        <h3 className="mb-2 text-right text-[17px] font-extrabold">امتیاز</h3>
        <RatingRow rating={rating} onChange={setRating} />
      </div>
      <button className="btn-primary" onClick={() => { setFilterOpen(false); runSearch(); }} disabled={loading}>
        {loading ? "در حال جستجو..." : "جستجو"}
      </button>
    </div>
  );

  const panelCls =
    "absolute inset-x-0 top-[calc(100%+8px)] z-30 max-h-72 overflow-auto rounded-[14px] border border-gray-200 bg-white py-1.5 shadow-xl dark:border-[#3a3a42] dark:bg-[#1c1c22]";
  const optionCls = (active: boolean) =>
    `flex w-full items-center justify-between px-4 py-3 text-right text-[15px] hover:bg-gray-50 dark:hover:bg-white/5 ${active ? "font-bold text-[#7c3aed]" : ""}`;

  return (
    <>
      {/* ================= Mobile (Flutter replica, unchanged) ================= */}
      <div className="lg:hidden">
        {/* Flutter search page (user screenshot 2026-12-06): plain white page,
            no card around the form; the header row has «جستجو» CENTRED and
            «پاک کردن همه» in purple at the far LEFT. */}
        <div className="-mx-4 -mt-4 min-h-dvh bg-white px-4 pt-4 lg:-mx-6 lg:px-6 dark:bg-[#101014]">
          <div className="mx-auto max-w-[430px] lg:max-w-none">
            <div className="relative flex items-center justify-center">
              <h1 className="text-xl font-extrabold">جستجو</h1>
              <button className="absolute left-0 text-sm font-semibold text-[#7c3aed]" onClick={clearAll}>پاک کردن همه</button>
            </div>
            <div className="mt-5">{form}</div>

            {error && <div className="mt-4"><Banner>{error}</Banner></div>}

            {loading && <LimeSpinner />}

            {results !== null && !loading && (
              <div className="mt-6">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-extrabold">نتایج جستجو ({toFaDigits(total)} نتیجه)</h2>
                  <div className="flex gap-2">
                    <button onClick={() => setFilterOpen(true)} className="flex items-center gap-1 rounded-full border border-[#ececf1] bg-white px-3 py-1.5 text-xs font-bold">
                      <span>فیلتر</span>
                      <Icon name="sliders" className="h-4 w-4" />
                    </button>
                    <button onClick={() => setSortOpen(true)} className="flex items-center gap-1 rounded-full border border-[#ececf1] bg-white px-3 py-1.5 text-xs font-bold">
                      <span>مرتب‌سازی</span>
                      <Icon name="chevron-down" className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {results.length === 0 ? (
                  <div className="card rounded-2xl p-8 text-center shadow-sm">
                    <p className="font-bold">نتیجه‌ای یافت نشد</p>
                    <p className="mt-1 text-sm text-gray-500">عبارت دیگری را امتحان کنید</p>
                    <button className="btn-primary mt-4 !w-auto px-6" onClick={() => { setQ(""); setCategory(""); }}>تغییر جستجو</button>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {results.map((b) => (
                      <div key={b.uuid} className="card relative overflow-hidden rounded-2xl shadow-sm">
                        <Link href={`/business/${b.uuid}`}>
                          <BusinessImage b={b} className="h-36 w-full object-cover" />
                          <div className="p-3">
                            <h3 className="font-bold">{b.title}</h3>
                            <p className="mt-0.5 truncate text-xs text-gray-500">{b.address ?? b.nearestCityName ?? ""}</p>
                            {loc && b.distance != null && (
                              <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                                <Icon name="location" className="h-3.5 w-3.5" />
                                {formatDistance(b.distance)}
                              </p>
                            )}
                            <div className="mt-2 flex items-center gap-1 text-xs">
                              <Stars value={b.averageRating ?? (b.commentsCount ? 5 : 0)} />
                              <span className="text-gray-500">({toFaDigits(b.commentsCount ?? 0)} نظر)</span>
                            </div>
                          </div>
                        </Link>
                        <button aria-label="افزودن به علاقه‌مندی‌ها" onClick={() => toggleFav(b)} className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow">
                          <Icon name="heart" filled={!!favs[b.uuid] || !!b.isSaved} className="h-5 w-5 text-[#7c3aed]" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Filter sheet — the same form, full-screen sheet titled «جستجو» */}
            {filterOpen && (
              <div className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-[#101014]">
                <div className="flex items-center justify-between border-b border-[#ececf1] px-4 py-3">
                  <button onClick={() => setFilterOpen(false)} aria-label="بستن"><Icon name="close" className="h-6 w-6" /></button>
                  <h3 className="text-lg font-extrabold">جستجو</h3>
                  <button className="text-sm font-semibold text-[#7c3aed]" onClick={clearAll}>پاک کردن همه</button>
                </div>
                <div className="flex-1 overflow-y-auto p-4 pb-8">{form}</div>
              </div>
            )}
            {/* Sort sheet */}
            {sortOpen && (
              <Sheet onClose={() => setSortOpen(false)} title="مرتب‌سازی">
                {([["nearest", "نزدیک‌ترین"], ["newest", "جدیدترین"], ["rating", "بالاترین امتیاز"], ["popular", "محبوب‌ترین"]] as [Sort, string][]).map(([v, label]) => (
                  <button key={v} onClick={() => setSort(v)} className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-right hover:bg-gray-50">
                    <span className="font-semibold">{label}</span>
                    {sort === v && <Icon name="check" className="h-5 w-5 text-[#7c3aed]" />}
                  </button>
                ))}
                <button className="btn-green mt-4 w-full" onClick={() => { setSortOpen(false); runSearch(); }}>اعمال</button>
              </Sheet>
            )}
          </div>
        </div>
      </div>

      {/* ================= Desktop (client design: 02-search.png) ================= */}
      <div className="hidden lg:block">
        <div className="dwrap pb-4 pt-12">
          {/* Labels row, aligned over the controls below */}
          <div className="mb-3 flex items-end gap-4">
            <div className="w-[170px] shrink-0" />
            <div className="flex-1 text-[15px] font-bold">دنبال چه کسب و کاری میگردید؟</div>
            <div className="w-[285px] shrink-0 text-[15px] font-bold">دسته بندی ها</div>
            <div className="w-[285px] shrink-0" />
          </div>

          {/* Controls row (right→left): جستجو / نام کسب و کار / دسته بندی / شهر */}
          <div className="flex gap-4">
            <button type="button" onClick={dApply} disabled={loading}
              className="btn-lime h-[52px] w-[170px] shrink-0 !py-0 text-[16px] disabled:opacity-60">
              جستجو
            </button>
            <div className="relative flex-1">
              <input
                className="dfield !pr-12"
                placeholder="نام کسب و کار یا خدمت مورد نظر...."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && dApply()}
              />
              <Icon name="search" className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            </div>
            <div className="w-[285px] shrink-0">
              <DCategorySelect options={top} value={category} onChange={setCategory} placeholder="همه دسته بندی ها" />
            </div>
            {/* City dropdown — pin right, name centred, chevron left */}
            <div className="relative w-[285px] shrink-0">
              <button type="button" onClick={() => setDCityOpen(!dCityOpen)} className="dfield relative text-center font-medium">
                <Icon name="location" className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-700 dark:text-gray-300" />
                {cityName}
                <Icon name="chevron-down" className={`absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500 transition-transform ${dCityOpen ? "rotate-180" : ""}`} />
              </button>
              {dCityOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setDCityOpen(false)} />
                  <div className={panelCls}>
                    {CITIES.map((c) => (
                      <button key={c.uuid} type="button" className={optionCls(city === c.uuid)}
                        onClick={() => { setCity(c.uuid); setDCityOpen(false); runSearch({ city: c.uuid, distanceKm: dKm, distanceOn: dKm < 10 }); }}>
                        <span>{c.name}</span>
                        {city === c.uuid && <Icon name="check" className="h-5 w-5 text-[#7c3aed]" />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Results (right) + filter panel (left) */}
          <div className="mt-10 flex items-start gap-6">
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-[20px] font-extrabold">نتایج جستجو</h2>
                <div className="relative w-[285px] shrink-0">
                  <button type="button" onClick={() => setDSortOpen(!dSortOpen)}
                    className="dfield flex items-center justify-between text-right">
                    <span>
                      <span className="text-gray-500">مرتب سازی براساس : </span>
                      <span className="font-bold">{SORT_LABELS[sort]}</span>
                    </span>
                    <Icon name="chevron-down" className={`h-5 w-5 shrink-0 text-gray-500 transition-transform ${dSortOpen ? "rotate-180" : ""}`} />
                  </button>
                  {dSortOpen && (
                    <>
                      <div className="fixed inset-0 z-20" onClick={() => setDSortOpen(false)} />
                      <div className={panelCls}>
                        {(Object.keys(SORT_LABELS) as Sort[]).map((v) => (
                          <button key={v} type="button" className={optionCls(sort === v)}
                            onClick={() => { setSort(v); setDSortOpen(false); }}>
                            <span>{SORT_LABELS[v]}</span>
                            {sort === v && <Icon name="check" className="h-5 w-5 text-[#7c3aed]" />}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {error && <div className="mt-5"><Banner>{error}</Banner></div>}
              {loading && <LimeSpinner />}

              {!loading && dResults !== null && (
                dResults.length === 0 ? (
                  <div className="dcard mt-6 p-12 text-center">
                    <p className="text-[17px] font-bold">نتیجه‌ای یافت نشد</p>
                    <p className="mt-1.5 text-sm text-gray-500">عبارت دیگری را امتحان کنید</p>
                  </div>
                ) : (
                  <div className="mt-6 space-y-4">
                    {dResults.map((b) => <SearchRowCard key={b.uuid} b={b} />)}
                  </div>
                )
              )}
            </div>

            {/* Filter panel */}
            {dPanelOpen ? (
              <aside className="w-[400px] shrink-0 rounded-2xl border border-[#e3e3e8] bg-white p-6 dark:border-[#2a2a32] dark:bg-[#1c1c22]">
                <div className="relative flex items-center justify-center">
                  <button type="button" aria-label="بستن فیلتر ها" onClick={() => setDPanelOpen(false)}
                    className="absolute right-0 flex h-8 w-8 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
                    <Icon name="close" className="h-5 w-5" />
                  </button>
                  <h3 className="text-[17px] font-extrabold">فیلتر ها</h3>
                  <button type="button" onClick={dClearAll}
                    className="absolute left-0 text-sm font-semibold text-[#7c3aed] hover:underline">
                    پاک کردن همه
                  </button>
                </div>

                <div className="mt-7 space-y-6">
                  <div>
                    <h4 className="dlabel">دسته بندی ها</h4>
                    <DCategorySelect options={top} value={category} onChange={setCategory} placeholder="انتخاب دسته بندی" />
                  </div>

                  <div>
                    <h4 className="dlabel">موقعیت مکانی</h4>
                    <button type="button" onClick={() => setMapOpen(true)}
                      className="dfield flex items-center justify-between text-right">
                      <span className={loc ? "truncate" : "text-gray-400"}>{loc ? (loc.address ?? "موقعیت انتخاب‌شده") : "مکان فعلی"}</span>
                      <Icon name="location" className="h-5 w-5 shrink-0 text-gray-700 dark:text-gray-300" />
                    </button>
                    <button type="button" onClick={useMyLocation}
                      className="mt-2 text-[13px] font-semibold text-[#7c3aed] hover:underline">
                      استفاده از موقعیت فعلی من
                    </button>
                  </div>

                  <div>
                    <h4 className="dlabel">فاصله</h4>
                    <DDistanceSlider value={dKm} onChange={setDKm} />
                  </div>

                  {/* سفارش آنلاین — design element, no API data (visual only) */}
                  <div className="flex items-center justify-between">
                    <h4 className="text-[15px] font-bold">سفارش آنلاین</h4>
                    <PurpleToggle on={onlineOrder} onChange={setOnlineOrder} label="سفارش آنلاین" />
                  </div>

                  <div>
                    <h4 className="dlabel">امتیاز</h4>
                    <div className="grid grid-cols-4 gap-2">
                      {[4, 3, 2, 1].map((n) => (
                        <button key={n} type="button" dir="ltr" onClick={() => setRating(rating === n ? 0 : n)}
                          className={`flex items-center justify-center gap-1 rounded-[8px] py-2 transition-colors ${rating === n
                            ? "border-[1.5px] border-[#7c3aed] text-[#7c3aed]"
                            : "border border-[#d9d9de] hover:border-[#c4b5fd] dark:border-[#3a3a42] dark:hover:border-[#7c3aed]/50"}`}>
                          <Icon name="star" filled className={`h-4 w-4 ${rating === n ? "text-[#7c3aed]" : "text-gray-900 dark:text-gray-100"}`} />
                          <span className="text-[14px] font-bold">{n} +</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="dlabel">سایر فیلترها</h4>
                    <div className="space-y-3">
                      <button type="button" onClick={() => setPhotoOn(!photoOn)} aria-pressed={photoOn}
                        className={`flex h-[52px] w-full items-center justify-between rounded-[10px] border px-4 text-[15px] transition-colors ${photoOn
                          ? "border-[1.5px] border-[#7c3aed] bg-[#f5f3ff] font-bold text-[#7c3aed] dark:bg-[#241b3a]"
                          : "border-[#d9d9de] hover:border-[#b9b9c4] dark:border-[#3a3a42]"}`}>
                        <span>دارای عکس</span>
                        <Icon name={photoOn ? "check" : "chevron-left"} className="h-5 w-5 shrink-0" />
                      </button>
                      {/* فعالیت 24 ساعته — design element, no API data (visual only) */}
                      <button type="button" onClick={() => setOpen24(!open24)} aria-pressed={open24}
                        className={`flex h-[52px] w-full items-center justify-between rounded-[10px] border px-4 text-[15px] transition-colors ${open24
                          ? "border-[1.5px] border-[#7c3aed] bg-[#f5f3ff] font-bold text-[#7c3aed] dark:bg-[#241b3a]"
                          : "border-[#d9d9de] hover:border-[#b9b9c4] dark:border-[#3a3a42]"}`}>
                        <span>فعالیت 24 ساعته</span>
                        <Icon name={open24 ? "check" : "chevron-left"} className="h-5 w-5 shrink-0" />
                      </button>
                    </div>
                  </div>

                  <button type="button" onClick={dApply} disabled={loading}
                    className="btn-purple-d w-full !py-4 text-[16px] disabled:opacity-60">
                    اعمال فیلترها
                  </button>
                </div>
              </aside>
            ) : (
              <button type="button" onClick={() => setDPanelOpen(true)}
                className="btn-outline-d flex w-[400px] shrink-0 items-center justify-center gap-2">
                فیلتر ها
                <Icon name="sliders" className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Fullscreen map picker for موقعیت (shared mobile + desktop) */}
      {mapOpen && (
        <FullMapPicker
          initial={loc ? [loc.lat, loc.lng] : [35.0245, 50.3536]}
          onClose={() => setMapOpen(false)}
          onConfirm={async (lat, lng, address) => {
            const addr = address ?? await reverseGeocode(lat, lng);
            setLoc({ lat, lng, address: addr });
            setMapOpen(false);
          }}
        />
      )}
    </>
  );
}

/** Desktop category dropdown (design style, with an «همه» reset option). */
function DCategorySelect({ options, value, onChange, placeholder }: {
  options: Category[]; value: string; onChange: (v: string) => void; placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((c) => c.uuid === value);
  const opt = (active: boolean) =>
    `flex w-full items-center justify-between px-4 py-3 text-right text-[15px] hover:bg-gray-50 dark:hover:bg-white/5 ${active ? "font-bold text-[#7c3aed]" : ""}`;
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(!open)} className="dfield flex items-center justify-between text-right">
        <span className={selected ? "" : "text-gray-400"}>{selected ? selected.name : placeholder}</span>
        <Icon name="chevron-down" className={`h-5 w-5 shrink-0 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 top-[calc(100%+8px)] z-30 max-h-72 overflow-auto rounded-[14px] border border-gray-200 bg-white py-1.5 shadow-xl dark:border-[#3a3a42] dark:bg-[#1c1c22]">
            <button type="button" className={opt(!value)} onClick={() => { onChange(""); setOpen(false); }}>
              <span>همه دسته بندی ها</span>
              {!value && <Icon name="check" className="h-5 w-5 text-[#7c3aed]" />}
            </button>
            {options.map((c) => (
              <button key={c.uuid} type="button" className={opt(c.uuid === value)}
                onClick={() => { onChange(c.uuid); setOpen(false); }}>
                <span>{c.name}</span>
                {c.uuid === value && <Icon name="check" className="h-5 w-5 text-[#7c3aed]" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Purple toggle from the search design (ON = purple track, knob left). */
function PurpleToggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-7 w-[52px] shrink-0 rounded-full transition-colors ${on ? "bg-[#7c3aed]" : "bg-gray-300 dark:bg-[#3a3a42]"}`}>
      <span className="absolute top-[3px] h-[22px] w-[22px] rounded-full bg-white shadow transition-all duration-200"
        style={{ left: on ? 3 : "calc(100% - 25px)" }} />
    </button>
  );
}

/**
 * Distance slider 1–10 km from the search design: LTR track, «1 km» at the
 * left and «10 km» at the right (Latin labels), lime fill from the left
 * edge to a solid lime thumb.
 */
function DDistanceSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const pct = ((value - 1) / 9) * 100;
  function setFromClientX(x: number) {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (x - r.left) / r.width));
    onChange(Math.round(1 + frac * 9));
  }
  function onPointerDown(e: React.PointerEvent) {
    setFromClientX(e.clientX);
    const move = (ev: PointerEvent) => setFromClientX(ev.clientX);
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
  return (
    <div dir="ltr">
      <div className="flex items-center justify-between text-[13px] text-gray-500">
        <span>1 km</span>
        <span>10 km</span>
      </div>
      <div ref={ref} role="slider" aria-label="فاصله" aria-valuemin={1} aria-valuemax={10} aria-valuenow={value}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") onChange(Math.min(10, value + 1));
          if (e.key === "ArrowLeft") onChange(Math.max(1, value - 1));
        }}
        className="relative mt-1 flex h-7 cursor-pointer touch-none items-center outline-none">
        <div className="relative h-[5px] w-full rounded-full bg-gray-200 dark:bg-[#2a2a32]">
          <div className="absolute inset-y-0 left-0 rounded-full bg-[#a3d635]" style={{ width: `${pct}%` }} />
        </div>
        <span className="absolute top-1/2 h-[22px] w-[22px] -translate-y-1/2 rounded-full bg-[#a3d635] shadow"
          style={{ left: `calc(${pct}% - 11px)` }} />
      </div>
    </div>
  );
}

function Sheet({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div className="sheet w-full max-w-[430px] rounded-t-3xl bg-white p-5 pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-extrabold">{title}</h3>
          <button onClick={onClose} aria-label="بستن"><Icon name="close" className="h-6 w-6" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return <Suspense fallback={<LimeSpinner />}><SearchInner /></Suspense>;
}
