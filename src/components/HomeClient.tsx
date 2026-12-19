"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Business, Category, City, Province, SAVEH_UUID, MAMUNIYEH_UUID, apiClient, sortPopular } from "@/lib/api";
import { Icon } from "./icons";
import { BusinessImage, SectionHead } from "./ui";
import { LimeSpinner } from "./SubHeader";
import { DSectionHead, HomeCard } from "./desktop";

/**
 * City centres for the desktop cards' distance. The API's city objects carry
 * no coordinates (verified live 2026-12-12: uuid + name only), so the centres
 * live here: Saveh is the known centre; Mamuniyeh is the approximate town
 * centre.
 */
const CITY_CENTRES: Record<string, { lat: number; long: number }> = {
  [SAVEH_UUID]: { lat: 35.0245, long: 50.3536 },
  [MAMUNIYEH_UUID]: { lat: 35.3597, long: 50.5725 },
};

/**
 * The shared list is fetched with includeCategories + lat/long for the
 * desktop cards, but the mobile BusinessCard renders categories[0] and
 * distance when present — the Flutter home shows neither the category name
 * change nor a distance, so both fields are stripped for the mobile variant.
 */
function stripDesktopFields(list: Business[]): Business[] {
  return list.map(({ distance, categories, ...rest }) => rest);
}

export default function HomeClient({ provinces, cities, topCategories, initialBusinesses, popularBusinesses }: {
  provinces: Province[]; cities: City[]; topCategories: Category[]; initialBusinesses: Business[]; popularBusinesses: Business[];
}) {
  const router = useRouter();
  const [city, setCity] = useState<City | null>(cities.find((c) => c.uuid === SAVEH_UUID) ?? cities[0] ?? null);
  const [businesses, setBusinesses] = useState<Business[]>(initialBusinesses);
  const [popular, setPopular] = useState<Business[]>(popularBusinesses);
  const [sheet, setSheet] = useState(false);
  // City sheet levels (Flutter): opens on the city level (a province is
  // already selected); the back arrow goes to the province list.
  const [sheetLevel, setSheetLevel] = useState<"city" | "province">("city");
  const [sheetQuery, setSheetQuery] = useState("");
  const [sheetClosing, setSheetClosing] = useState(false);
  function closeSheet() {
    setSheetClosing(true);
    setTimeout(() => { setSheet(false); setSheetClosing(false); }, 300);
  }
  const [loading, setLoading] = useState(false);
  // Desktop-only state: search box text + city dropdown.
  const [q, setQ] = useState("");
  const [cityMenu, setCityMenu] = useState(false);

  async function pickCity(c: City) {
    setCity(c); closeSheet(); setCityMenu(false); setLoading(true);
    try {
      const params = new URLSearchParams({
        "nearestCityUuid[eq]": c.uuid, perPage: "20", includeCategories: "1",
      });
      const centre = CITY_CENTRES[c.uuid];
      if (centre) { params.set("lat", String(centre.lat)); params.set("long", String(centre.long)); }
      const r = await apiClient<{ data: Business[]; meta?: { total?: number } }>(
        `/businesses?${params.toString()}`);
      setBusinesses(r.data ?? []); setPopular(sortPopular(r.data ?? []));
    } catch { /* keep previous list */ }
    setLoading(false);
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    router.push(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : "/search");
  }

  const mobileBusinesses = stripDesktopFields(businesses);
  const mobilePopular = stripDesktopFields(popular);
  // Desktop sections: 5 cards each, sorted client-side (API order is fixed).
  const nearbyDesktop = [...businesses]
    .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity)).slice(0, 5);
  const popularDesktop = popular.slice(0, 5);
  const newestDesktop = [...businesses]
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")).slice(0, 5);

  return (
    <>
      {/* ================= Mobile (Flutter replica — unchanged) ================= */}
      <div className="lg:hidden">
        <div className="mx-auto max-w-[410px]">
          {/* City pill — centred on the page (user request 2026-12-06). */}
          <div className="mb-4 flex justify-center">
            <button onClick={() => { setSheetLevel("city"); setSheetQuery(""); setSheet(true); }} className="flex h-11 min-w-24 items-center justify-center gap-2 rounded-full bg-[#f7f7f7] px-4 text-sm font-medium dark:bg-[#232329]">
              <Icon name="location" className="h-[15px] w-3 text-[#7c3aed]" />
              {city?.name ?? "انتخاب شهر"}
              <Icon name="chevron-down" className="h-4 w-4 text-gray-400" />
            </button>
          </div>

          {/* Categories */}
          <SectionHead title="دسته‌بندی‌ها" href="/categories" />
          <div className="no-scrollbar -mx-3 mt-1 flex gap-3 overflow-x-auto px-3 pb-2">
            {topCategories.map((c) => (
              <Link key={c.uuid} href={`/category/${c.uuid}`} className="flex w-[50px] shrink-0 flex-col items-center gap-3">
                <span className="flex h-[50px] w-[50px] items-center justify-center rounded-full bg-white shadow-sm dark:bg-[#1c1c22]">
                  <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#eef6d8] dark:bg-[#2a3318]">
                    {c.image ? <img src={c.image} alt={c.name} className="h-8 w-8 object-contain" /> : <Icon name="grid" className="h-6 w-6 text-[#7c3aed]" />}
                  </span>
                </span>
                <span className="text-center text-[11px] leading-[17px]">{c.name}</span>
              </Link>
            ))}
          </div>

          {/* While a city change refetches, the app shows its lime spinner
              instead of the lists. */}
          {loading ? (
            <LimeSpinner />
          ) : (
            <>
              {/* Nearby */}
              <div className="mt-6">
                <SectionHead title="کسب‌وکارهای نزدیک شما" href="/nearby" />
                {mobileBusinesses.length === 0 && (
                  <div className="card rounded-2xl p-6 text-center text-sm text-gray-500">نتیجه‌ای یافت نشد<br />عبارت دیگری را امتحان کنید</div>
                )}
                <div className="no-scrollbar -mx-3 mt-3.5 flex gap-2 overflow-x-auto px-[10px] pb-2">
                  {mobileBusinesses.map((b) => (
                    <Link key={b.uuid} href={`/business/${b.uuid}`} className="card block h-[168px] w-[120px] shrink-0 overflow-hidden rounded-[10px] shadow-sm">
                      <BusinessImage b={b} className="h-20 w-full object-cover" />
                      <p className="line-clamp-2 px-2 pt-[9px] text-center text-xs font-medium leading-[14px]">{b.title}</p>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Most popular — last section on the Flutter home, directly below nearby.
                  Flutter cards show ONLY image + name (no rating/comments/distance/category). */}
              <div className="mt-8">
                <SectionHead title="محبوب‌ترین کسب‌وکارها" href="/popular" />
                {mobilePopular.length > 0 && (
                  <div className="no-scrollbar -mx-3 mt-3.5 flex gap-2 overflow-x-auto px-[10px] pb-2">
                    {mobilePopular.map((b) => (
                      <Link key={b.uuid} href={`/business/${b.uuid}`} className="card block h-[168px] w-[120px] shrink-0 overflow-hidden rounded-[10px] shadow-sm">
                        <BusinessImage b={b} className="h-20 w-full object-cover" />
                        <p className="line-clamp-2 px-2 pt-[9px] text-center text-xs font-medium leading-[14px]">{b.title}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* City sheet — Flutter measurements 2026-12-19: fills the body
              minus ~20px under the header, radius 20, no drag handle;
              search field with magnifier; rows 48px, selected row pale
              purple #e5d8fb with a purple check; city level opens first,
              back arrow (top-right) returns to the province list. */}
          {sheet && (
            <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={closeSheet}>
              <div aria-hidden className={`absolute inset-x-0 bottom-[61px] top-14 bg-black/50 ${sheetClosing ? "backdrop-out" : "backdrop-in"}`} />
              <div className={`sheet relative mb-[61px] flex h-[calc(100dvh-137px)] w-full max-w-[410px] flex-col rounded-t-[20px] bg-white dark:bg-[#1c1c22] ${sheetClosing ? "sheet-out" : "sheet-in"}`} onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-2 px-2 pt-4">
                  {sheetLevel === "province" ? (
                    <button onClick={closeSheet} aria-label="بستن"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f3f3f3] dark:bg-[#2a2a32]">
                      <Icon name="close" className="h-[13px] w-[13px] text-[#6c6c6c]" />
                    </button>
                  ) : (
                    <button onClick={() => { setSheetLevel("province"); setSheetQuery(""); }} aria-label="بازگشت به استان‌ها"
                      className="flex h-10 w-10 shrink-0 items-center justify-center">
                      <Icon name="chevron-right" className="h-4 w-4 text-[#6b6b6b]" />
                    </button>
                  )}
                  <div>
                    <h3 className="text-[17px] font-bold leading-6 text-[#2b2b2b] dark:text-gray-100">
                      {sheetLevel === "province" ? "استان" : "انتخاب شهر"}
                    </h3>
                    {sheetLevel === "city" && provinces[0] && (
                      <p className="text-[13px] leading-5 text-[#7b7b7b]">{provinces[0].name}</p>
                    )}
                  </div>
                </div>

                <div className="mx-4 mt-4 flex h-12 items-center gap-3 rounded-xl border border-[#eaeaea] bg-[#f7f7f7] px-3.5 focus-within:border-[#b8e740] dark:border-[#2a2a32] dark:bg-[#232329]">
                  <Icon name="search" className="h-4 w-4 shrink-0 text-[#6b6b6b]" />
                  <input value={sheetQuery} onChange={(e) => setSheetQuery(e.target.value)}
                    placeholder="جستجو در فهرست"
                    className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#6b6b6b]" />
                </div>

                <div className="mt-4 flex-1 overflow-y-auto px-3 pb-6">
                  {(() => {
                    const q = sheetQuery.trim();
                    const rows = sheetLevel === "province"
                      ? provinces.filter((p) => !q || p.name.includes(q)).map((p) => ({
                          key: p.uuid, name: p.name, selected: true,
                          onTap: () => { setSheetLevel("city"); setSheetQuery(""); },
                        }))
                      : cities.filter((c) => !q || c.name.includes(q)).map((c) => ({
                          key: c.uuid, name: c.name, selected: city?.uuid === c.uuid,
                          onTap: () => pickCity(c),
                        }));
                    if (rows.length === 0) return (
                      <div className="flex flex-col items-center gap-3 pt-14 text-[#6b6b6b]">
                        <Icon name="search" className="h-10 w-10 text-gray-300" />
                        <p className="text-sm">موردی با این عبارت پیدا نشد.</p>
                      </div>
                    );
                    return (
                      <div className="space-y-[2px]">
                        {rows.map((r) => (
                          <button key={r.key} onClick={r.onTap}
                            className={`flex h-12 w-full items-center justify-between rounded-xl px-4 text-right text-base font-medium ${
                              r.selected
                                ? "bg-[#e5d8fb] text-[#190c2f] dark:bg-[#3a2a5e] dark:text-gray-100"
                                : "text-[#2b2b2b] hover:bg-gray-50 dark:text-gray-100 dark:hover:bg-white/5"
                            }`}>
                            <span>{r.name}</span>
                            {r.selected && <Icon name="check" className="h-[13px] w-[17px] text-[#7c3aed]" />}
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ================= Desktop (client design 01-home.png) ================= */}
      <div className="hidden lg:block">
        <div className="dwrap pb-4 pt-6">
          {/* Search bar: search field right, city segment left. */}
          {cityMenu && (
            <button aria-hidden tabIndex={-1} onClick={() => setCityMenu(false)}
              className="fixed inset-0 z-10 cursor-default" />
          )}
          <form onSubmit={submitSearch}
            className="relative flex h-[60px] items-center rounded-[10px] border border-[#d9d9de] bg-white dark:border-[#3a3a42] dark:bg-[#1c1c22]">
            <Icon name="search" className="mr-5 h-6 w-6 shrink-0 text-gray-500" />
            <input value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="جستجو در کسب و کارها، خدمات و ...."
              className="h-full min-w-0 flex-1 bg-transparent px-3 text-[15px] outline-none placeholder:text-gray-400" />
            <div className="relative z-20 h-full shrink-0">
              <button type="button" onClick={() => setCityMenu((v) => !v)}
                className="flex h-full items-center gap-2.5 border-r border-[#d9d9de] px-6 text-[15px] font-semibold dark:border-[#3a3a42]">
                <Icon name="location" className="h-6 w-6" />
                {city?.name ?? "انتخاب شهر"}
                <Icon name="chevron-down" className="h-5 w-5" />
              </button>
              {cityMenu && (
                <div className="absolute left-0 top-[calc(100%+8px)] w-52 rounded-xl border border-[#e3e3e8] bg-white p-2 shadow-lg dark:border-[#2a2a32] dark:bg-[#1c1c22]">
                  {cities.map((c) => (
                    <button key={c.uuid} type="button" onClick={() => pickCity(c)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-right text-[15px] font-semibold hover:bg-[#f5f3ff] dark:hover:bg-white/5">
                      {c.name}
                      {city?.uuid === c.uuid && <Icon name="check" className="h-5 w-5 text-[#7c3aed]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </form>

          {/* Hero banner */}
          <section className="hero-bg mt-8 flex items-center overflow-hidden rounded-[20px] px-12 py-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/desktop/hero-illustration.png" alt=""
              className="max-h-[330px] w-[44%] shrink-0 object-contain" />
            <div className="flex-1 text-center">
              <h1 className="text-[44px] font-extrabold leading-[1.35]">
                بهترین کسب و کارها<br />
                <span className="text-[#7c3aed]">در دستان شما</span>
              </h1>
              <p className="mt-5 text-[17px] text-gray-700 dark:text-gray-200">
                به راحتی کسب و کار مورد نظر خود را پیدا کنید
              </p>
            </div>
          </section>

          {/* Categories: 8 real top categories + بیشتر */}
          <div className="mt-12 grid grid-cols-9 gap-5">
            {topCategories.slice(0, 8).map((c) => (
              <Link key={c.uuid} href={`/category/${c.uuid}`} className="group text-center">
                <span className="dcard flex aspect-square items-center justify-center p-4 transition-shadow group-hover:shadow-lg">
                  {c.image
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={c.image} alt={c.name} className="max-h-full max-w-full object-contain" />
                    : <Icon name="grid" className="h-10 w-10 text-[#7c3aed]" />}
                </span>
                <span className="mt-3 block truncate text-[14px] font-semibold">{c.name}</span>
              </Link>
            ))}
            <Link href="/categories" className="group text-center">
              <span className="dcard flex aspect-square items-center justify-center transition-shadow group-hover:shadow-lg">
                <Icon name="grid" className="h-11 w-11 text-[#7c3aed]" />
              </span>
              <span className="mt-3 block text-[14px] font-semibold text-[#7c3aed]">بیشتر</span>
            </Link>
          </div>

          {loading ? (
            <div className="py-24"><LimeSpinner /></div>
          ) : (
            <>
              <section className="mt-16">
                <DSectionHead title="کسب و کارهای نزدیک شما" linkLabel="مشاهده روی نقشه" href="/nearby" />
                {nearbyDesktop.length === 0 ? (
                  <p className="dcard p-8 text-center text-gray-500">نتیجه‌ای یافت نشد</p>
                ) : (
                  <div className="grid grid-cols-5 gap-5">
                    {nearbyDesktop.map((b) => <HomeCard key={b.uuid} b={b} />)}
                  </div>
                )}
              </section>

              <section className="mt-14">
                <DSectionHead title="محبوب ترین کسب و کارها" linkLabel="مشاهده همه" href="/popular" />
                <div className="grid grid-cols-5 gap-5">
                  {popularDesktop.map((b) => <HomeCard key={b.uuid} b={b} />)}
                </div>
              </section>

              <section className="mt-14">
                <DSectionHead title="جدید ترین کسب و کارها" linkLabel="مشاهده همه" href="/newest" />
                <div className="grid grid-cols-5 gap-5">
                  {newestDesktop.map((b) => <HomeCard key={b.uuid} b={b} />)}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </>
  );
}
