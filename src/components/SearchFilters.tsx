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

/**
 * Toggle switch, exactly as the Flutter app (user screenshot 2026-12-06):
 * ON = bright LIME track with the white knob slid to the LEFT; OFF = grey
 * track with the knob at the RIGHT. (The app is RTL, so its switch flips
 * the LTR convention.) ~54×32 track, ~28px knob.
 */
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-8 w-[54px] shrink-0 rounded-full transition-colors ${on ? "bg-[#84cc16]" : "bg-gray-300 dark:bg-[#3a3a42]"}`}>
      <span className="absolute top-[2px] h-7 w-7 rounded-full bg-white shadow transition-all duration-200"
        style={{ left: on ? 2 : "calc(100% - 30px)" }} />
    </button>
  );
}

/**
 * Distance slider 1–50 km, exactly as the Flutter app (same screenshot):
 * minimum (۱ کیلومتر) at the RIGHT, maximum (۵۰ کیلومتر) at the LEFT,
 * a thin grey track whose filled part — from the right edge to the
 * thumb — is lime, and a solid lime thumb ~22px. Labels sit above the
 * track: «۱ کیلومتر» right, «۵۰ کیلومتر» left.
 */
export function DistanceSlider({ value, onChange, disabled = false }: {
  value: number; onChange: (v: number) => void; disabled?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const pct = ((value - 1) / 49) * 100;
  function setFromClientX(x: number) {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (r.right - x) / r.width));
    onChange(Math.round(1 + frac * 49));
  }
  function onPointerDown(e: React.PointerEvent) {
    setFromClientX(e.clientX);
    const move = (ev: PointerEvent) => setFromClientX(ev.clientX);
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
  return (
    <div>
      <div className="flex items-center justify-between text-[13px] text-gray-500">
        <span>{toFaDigits(1)} کیلومتر</span>
        <span>{toFaDigits(50)} کیلومتر</span>
      </div>
      <div ref={ref} role="slider" aria-label="فاصله" aria-valuemin={1} aria-valuemax={50} aria-valuenow={value}
        tabIndex={disabled ? -1 : 0}
        onPointerDown={disabled ? undefined : onPointerDown}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") onChange(Math.min(50, value + 1));
          if (e.key === "ArrowRight") onChange(Math.max(1, value - 1));
        }}
        className={`relative mt-1 flex h-7 touch-none items-center outline-none ${disabled ? "" : "cursor-pointer"}`}>
        <div className="relative h-[5px] w-full rounded-full bg-gray-200 dark:bg-[#2a2a32]">
          {/* Filled part only exists while the toggle is ON (in-app
              capture: with the toggle off the whole track stays grey and
              the thumb is medium grey; on, both turn lime). */}
          {!disabled && <div className="absolute inset-y-0 right-0 rounded-full bg-[#84cc16]" style={{ width: `${pct}%` }} />}
        </div>
        <span className={`absolute h-5 w-5 rounded-full ${disabled ? "bg-gray-400" : "bg-[#84cc16]"}`}
          style={{ right: `calc(${pct}% - 10px)` }} />
      </div>
    </div>
  );
}

/**
 * Category dropdown. A native <select>'s popup menu is rendered by the
 * OS and does NOT align with the field (user report 2026-12-06), so this
 * is a custom dropdown: the panel opens directly under the field, at
 * exactly the field's width, like the app's dropdown.
 */
export function CategorySelect({ options, value, onChange }: {
  options: Category[]; value: string; onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((c) => c.uuid === value);
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(!open)}
        className="field flex w-full items-center justify-between text-right">
        <span className={selected ? "text-gray-900 dark:text-gray-100" : "text-gray-400"}>
          {selected ? selected.name : "یک دسته‌بندی انتخاب کنید"}
        </span>
        <Icon name="chevron-down" className={`h-5 w-5 shrink-0 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 top-full z-30 mt-1.5 max-h-64 overflow-auto rounded-[14px] border border-gray-200 bg-white py-1.5 shadow-xl dark:border-[#3a3a42] dark:bg-[#1c1c22]">
            {options.map((c) => (
              <button key={c.uuid} type="button"
                onClick={() => { onChange(c.uuid); setOpen(false); }}
                className={`flex w-full items-center justify-between px-4 py-3 text-right text-[15px] hover:bg-gray-50 dark:hover:bg-white/5 ${c.uuid === value ? "font-bold text-[#7c3aed]" : ""}`}>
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

/**
 * Rating filter row, exactly as the Flutter app (same screenshot): four
 * equal white buttons with a light-grey border; right-to-left they read
 * 4+, 3+, 2+, 1+ — a BLACK filled star and the number in LATIN digits.
 */
export function RatingRow({ rating, onChange }: { rating: number; onChange: (v: number) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {[4, 3, 2, 1].map((n) => (
        <button key={n} type="button" dir="ltr" onClick={() => onChange(rating === n ? 0 : n)}
          className={`flex items-center justify-center gap-1.5 rounded-[10px] py-3 transition-colors duration-200 ${rating === n
            ? "border-2 border-[#7c3aed] bg-[#f5f3ff] dark:bg-[#241b3a]"
            : "border border-[#e3e3e8] bg-white hover:border-[#c4b5fd] hover:bg-[#faf7ff] dark:border-[#3a3a42] dark:bg-transparent dark:hover:border-[#7c3aed]/50 dark:hover:bg-white/5"}`}>
          <Icon name="star" filled className={`h-5 w-5 ${rating === n ? "text-[#7c3aed]" : "text-gray-900 dark:text-gray-100"}`} />
          <span className={`text-[15px] font-bold ${rating === n ? "text-[#7c3aed]" : ""}`}>{n}+</span>
        </button>
      ))}
    </div>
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
        <h3 className="mb-2 text-right text-[17px] font-extrabold">دسته‌بندی‌ها</h3>
        <CategorySelect options={top} value={category} onChange={setCategory} />
      </div>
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
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-right text-[17px] font-extrabold">فاصله</h3>
          <Toggle on={distanceOn} onChange={tryDistance} label="فاصله" />
        </div>
        <div className="mt-2">
          <DistanceSlider value={distanceKm} onChange={setDistanceKm} disabled={!distanceOn} />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <h3 className="text-right text-[17px] font-extrabold">دارای تصویر</h3>
        <Toggle on={photoOn} onChange={setPhotoOn} label="دارای تصویر" />
      </div>
      <div>
        <h3 className="mb-2 text-right text-[17px] font-extrabold">امتیاز</h3>
        <RatingRow rating={rating} onChange={setRating} />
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
