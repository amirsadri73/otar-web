"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { apiClient, Business, Category, getCategoriesTree, reverseGeocode } from "@/lib/api";
import { toFaDigits } from "@/lib/format";
import { Icon } from "@/components/icons";
import { Banner, BusinessImage, Stars } from "@/components/ui";
import { FullMapPicker } from "@/components/MapPicker";
import { LimeSpinner } from "@/components/SubHeader";

type Sort = "nearest" | "newest" | "rating" | "popular";

interface Loc { lat: number; lng: number; address: string | null }

/** Distance shown under a result when a location is set (Flutter format:
 *  metres below 1 km, otherwise km with «/» as the decimal separator). */
function formatDistance(km: number) {
  if (km < 1) return `${toFaDigits(Math.round(km * 1000))} متر`;
  return `${toFaDigits(km.toFixed(2).replace(".", "/"))} کیلومتر`;
}

/** Green toggle switch (Flutter: bright green ON, grey OFF, knob right/left). */
function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-[#22c55e]" : "bg-gray-300"}`}>
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "right-0.5" : "left-0.5"}`} />
    </button>
  );
}

function SearchInner() {
  const sp = useSearchParams();
  const [q, setQ] = useState("");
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

  useEffect(() => { getCategoriesTree().then(setCategories).catch(() => {}); }, []);

  const runSearch = useCallback(async (overrides?: { category?: string; sort?: Sort }) => {
    setLoading(true); setError("");
    const cat = overrides?.category ?? category;
    const s = overrides?.sort ?? sort;
    const orderBy = s === "nearest" ? "distance,asc" : s === "newest" ? "createdAt,desc" : s === "rating" ? "averageRating,desc" : "commentsCount,desc";
    try {
      const params = new URLSearchParams({ perPage: "20", orderBy });
      // Flutter sends categories[] — categoryUuid[eq] is silently ignored
      // by the API and returns every business (verified live 2026-12-05).
      if (cat) params.set("categories[]", cat);
      if (photoOn) params.set("picturesCount[gt]", "0");
      if (q.trim()) params.set("search", q.trim());
      if (loc) { params.set("lat", String(loc.lat)); params.set("long", String(loc.lng)); }
      // Verified live 2026-12-05: distance[lte]=<km> filters by distance (with lat/long).
      if (distanceOn && loc) params.set("distance[lte]", String(distanceKm));
      const r = await apiClient<{ data: Business[]; meta?: { total?: number } }>(`/businesses?${params.toString()}`);
      let list = r.data ?? [];
      // NOTE: the list API returns averageRating null for every business and
      // averageRating[gte]=N answers HTTP 500, so the rating filter is applied
      // client-side on the same display rating the cards show (5 when the
      // business has comments, otherwise 0).
      if (rating > 0) list = list.filter((b) => (b.averageRating ?? (b.commentsCount ? 5 : 0)) >= rating);
      setResults(list); setTotal(list.length);
    } catch { setError("خطای اتصال — دوباره تلاش کنید."); setResults([]); }
    setLoading(false);
  }, [category, sort, photoOn, q, loc, distanceOn, distanceKm, rating]);

  // Auto-run when opened with a category (e.g. from home / categories).
  useEffect(() => { if (sp.get("category")) runSearch(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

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

  function tryDistance(on: boolean) {
    if (on && !loc) {
      setBanner("برای استفاده از این فیلتر، یک موقعیت انتخاب کنید.");
      setTimeout(() => setBanner(""), 4000);
      return;
    }
    setDistanceOn(on);
  }

  const top = categories.filter((c) => !c.parentUuid);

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
      {/* دسته‌بندی‌ها */}
      <div>
        <h3 className="mb-2 text-right text-[15px] font-bold">دسته‌بندی‌ها</h3>
        <div className="relative">
          <select className="field appearance-none !pl-4 !pr-4" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">یک دسته‌بندی انتخاب کنید</option>
            {top.map((c) => <option key={c.uuid} value={c.uuid}>{c.name}</option>)}
          </select>
          <Icon name="chevron-down" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
        </div>
      </div>
      {/* موقعیت — address field, opens the fullscreen map picker */}
      <div>
        <h3 className="mb-2 text-right text-[15px] font-bold">موقعیت</h3>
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
          <h3 className="text-right text-[15px] font-bold">فاصله</h3>
          <Toggle on={distanceOn} onChange={tryDistance} label="فاصله" />
        </div>
        <div className={`mt-3 ${distanceOn ? "" : "pointer-events-none opacity-40"}`}>
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>کیلومتر {toFaDigits(50)}</span>
            <span>کیلومتر {toFaDigits(1)}</span>
          </div>
          <input type="range" min={1} max={50} step={1} dir="rtl" value={distanceKm}
            onChange={(e) => setDistanceKm(Number(e.target.value))}
            className="mt-1 w-full accent-[#22c55e]" aria-label="فاصله" />
        </div>
      </div>
      {/* دارای تصویر */}
      <div className="flex items-center justify-between">
        <h3 className="text-right text-[15px] font-bold">دارای تصویر</h3>
        <Toggle on={photoOn} onChange={setPhotoOn} label="دارای تصویر" />
      </div>
      {/* امتیاز */}
      <div>
        <h3 className="mb-2 text-right text-[15px] font-bold">امتیاز</h3>
        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((n) => (
            <button key={n} type="button" onClick={() => setRating(rating === n ? 0 : n)}
              className={`flex items-center justify-center gap-1 rounded-xl border py-2.5 text-sm font-bold ${rating === n ? "border-[#7c3aed] bg-[#ede9fe] text-[#7c3aed]" : "border-[#ececf1] bg-white text-gray-700"}`}>
              <Icon name="star" filled className="h-4 w-4 text-amber-400" />
              {toFaDigits(n)}+
            </button>
          ))}
        </div>
      </div>
      <button className="btn-primary" onClick={() => { setFilterOpen(false); runSearch(); }} disabled={loading}>
        {loading ? "در حال جستجو..." : "جستجو"}
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-[430px] lg:max-w-none">
      <h1 className="mb-4 text-xl font-extrabold">جستجو</h1>
      <div className="card rounded-2xl p-4 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <span />
          <button className="text-sm font-semibold text-[#7c3aed]" onClick={clearAll}>پاک کردن همه</button>
        </div>
        {form}
      </div>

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
      {/* Fullscreen map picker for موقعیت */}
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
