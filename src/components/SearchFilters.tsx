"use client";
import { useEffect, useRef, useState } from "react";
import { apiClient, Business, Category, getCategoriesTree, reverseGeocode } from "@/lib/api";
import { toFaDigits } from "@/lib/format";
import { Icon } from "@/components/icons";
import { FullMapPicker } from "@/components/MapPicker";

export interface Loc { lat: number; lng: number; address: string | null }

export interface SearchFilterValues {
  q: string;
  category: string;
  loc: Loc | null;
  distanceOn: boolean;
  distanceKm: number;
  photoOn: boolean;
  rating: number;
}

export type ListSort = "nearest" | "newest";

/** Distance shown under a result when a location is set (Flutter format:
 *  metres below 1 km, otherwise km with «/» as the decimal separator). */
export function formatDistance(km: number) {
  if (km < 1) return `${toFaDigits(Math.round(km * 1000))} متر`;
  return `${toFaDigits(km.toFixed(2).replace(".", "/"))} کیلومتر`;
}

/** Green toggle switch (Flutter: bright green ON, grey OFF). */
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-[#22c55e]" : "bg-gray-300"}`}>
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "right-0.5" : "left-0.5"}`} />
    </button>
  );
}

/**
 * Builds the /businesses query exactly like the Flutter app (from the Dart
 * bundle): categories[] (categoryUuid[eq] is silently ignored by the API),
 * picturesCount[gt], search, lat/long, distance[lte], orderBy. The API
 * ignores orderBy in every serialization, so ordering stays the API order —
 * same as the app.
 */
export function buildBusinessParams(values: SearchFilterValues | null, sort: ListSort, extra: Record<string, string> = {}) {
  const params = new URLSearchParams({ perPage: "20", orderBy: sort === "nearest" ? "distance,asc" : "createdAt,desc" });
  for (const [k, v] of Object.entries(extra)) params.set(k, v);
  if (values) {
    if (values.category && !("categories[]" in extra)) params.set("categories[]", values.category);
    if (values.photoOn) params.set("picturesCount[gt]", "0");
    if (values.q.trim()) params.set("search", values.q.trim());
    if (values.loc) { params.set("lat", String(values.loc.lat)); params.set("long", String(values.loc.lng)); }
    if (values.distanceOn && values.loc) params.set("distance[lte]", String(values.distanceKm));
  }
  return params;
}

export async function runBusinessSearch(values: SearchFilterValues | null, sort: ListSort, extra: Record<string, string> = {}): Promise<Business[]> {
  const params = buildBusinessParams(values, sort, extra);
  const r = await apiClient<{ data: Business[] }>(`/businesses?${params.toString()}`);
  let list = r.data ?? [];
  // The list API returns averageRating null for every business and
  // averageRating[gte]=N answers HTTP 500, so the rating filter is applied
  // client-side on the same display rating the cards show.
  if (values && values.rating > 0) list = list.filter((b) => (b.averageRating ?? (b.commentsCount ? 5 : 0)) >= values.rating);
  return list;
}

/**
 * The Flutter «جستجو» filter form (search, category, location, distance,
 * photo, rating) as a reusable hook — used by the category / nearby /
 * popular list pages' filter sheet. The search tab keeps its own copy.
 */
export function useSearchFilters(initialCategory: string, onSubmit: (v: SearchFilterValues) => void) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loc, setLoc] = useState<Loc | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [distanceOn, setDistanceOn] = useState(false);
  const [distanceKm, setDistanceKm] = useState(1);
  const [photoOn, setPhotoOn] = useState(false);
  const [rating, setRating] = useState(0);
  const [banner, setBanner] = useState("");
  const submitRef = useRef(onSubmit);
  submitRef.current = onSubmit;

  useEffect(() => { getCategoriesTree().then(setCategories).catch(() => {}); }, []);

  const values: SearchFilterValues = { q, category, loc, distanceOn, distanceKm, photoOn, rating };

  function clearAll() {
    setQ(""); setCategory(initialCategory); setLoc(null); setDistanceOn(false); setDistanceKm(1);
    setPhotoOn(false); setRating(0); setBanner("");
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

  const form = (
    <div className="space-y-5">
      {banner && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm font-medium text-amber-800">
          <Icon name="warning" className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">{banner}</span>
          <button onClick={() => setBanner("")} aria-label="بستن"><Icon name="close" className="h-4 w-4" /></button>
        </div>
      )}
      <div className="relative">
        <input className="field !pl-4 !pr-11" placeholder="جستجو..." value={q} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submitRef.current(values)} />
        <Icon name="search" className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
      </div>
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
      <div className="flex items-center justify-between">
        <h3 className="text-right text-[15px] font-bold">دارای تصویر</h3>
        <Toggle on={photoOn} onChange={setPhotoOn} label="دارای تصویر" />
      </div>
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
      <button className="btn-primary" onClick={() => submitRef.current(values)}>جستجو</button>
    </div>
  );

  const mapPicker = mapOpen ? (
    <FullMapPicker
      initial={loc ? [loc.lat, loc.lng] : [35.0245, 50.3536]}
      onClose={() => setMapOpen(false)}
      onConfirm={async (lat, lng, address) => {
        const addr = address ?? await reverseGeocode(lat, lng);
        setLoc({ lat, lng, address: addr });
        setMapOpen(false);
      }}
    />
  ) : null;

  return { values, form, clearAll, mapPicker };
}
