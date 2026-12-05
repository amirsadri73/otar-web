"use client";
import { useState } from "react";
import Link from "next/link";
import { Business, Category, City, Province, SAVEH_UUID, apiClient, sortPopular } from "@/lib/api";
import { toFaDigits } from "@/lib/format";
import { Icon } from "./icons";
import { BusinessCard, BusinessImage, SectionHead } from "./ui";
import { LimeSpinner } from "./SubHeader";

export default function HomeClient({ provinces, cities, topCategories, initialBusinesses, popularBusinesses, total }: {
  provinces: Province[]; cities: City[]; topCategories: Category[]; initialBusinesses: Business[]; popularBusinesses: Business[]; total: number;
}) {
  const [city, setCity] = useState<City | null>(cities.find((c) => c.uuid === SAVEH_UUID) ?? cities[0] ?? null);
  const [businesses, setBusinesses] = useState<Business[]>(initialBusinesses);
  const [popular, setPopular] = useState<Business[]>(popularBusinesses);
  const [count, setCount] = useState(total);
  const [sheet, setSheet] = useState(false);
  const [loading, setLoading] = useState(false);

  async function pickCity(c: City) {
    setCity(c); setSheet(false); setLoading(true);
    try {
      const r = await apiClient<{ data: Business[]; meta?: { total?: number } }>(
        `/businesses?nearestCityUuid[eq]=${c.uuid}&perPage=20`);
      setBusinesses(r.data ?? []); setPopular(sortPopular(r.data ?? [])); setCount(r.meta?.total ?? r.data?.length ?? 0);
    } catch { /* keep previous list */ }
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-[430px] lg:max-w-none">
      {/* City pill */}
      <button onClick={() => setSheet(true)} className="card mb-4 flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold shadow-sm">
        <Icon name="location" className="h-5 w-5 text-[#7c3aed]" />
        {city?.name ?? "انتخاب شهر"}
        <Icon name="chevron-down" className="h-4 w-4 text-gray-400" />
      </button>

      {/* Categories */}
      <SectionHead title="دسته‌بندی‌ها" href="/categories" />
      <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-3 lg:overflow-visible lg:px-0">
        {topCategories.map((c) => (
          <Link key={c.uuid} href={`/category/${c.uuid}`} className="flex w-[76px] shrink-0 flex-col items-center gap-2 lg:w-auto">
            <span className="flex h-[68px] w-[68px] items-center justify-center overflow-hidden rounded-full bg-[#ede9fe] shadow-sm lg:h-16 lg:w-16">
              {c.image ? <img src={c.image} alt={c.name} className="h-full w-full object-cover" /> : <Icon name="grid" className="h-7 w-7 text-[#7c3aed]" />}
            </span>
            <span className="text-center text-[11px] font-semibold leading-4">{c.name}</span>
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
            <p className="mb-3 text-xs text-gray-500">{`${toFaDigits(count)} نتیجه`}</p>
            {businesses.length === 0 && (
              <div className="card rounded-2xl p-6 text-center text-sm text-gray-500">نتیجه‌ای یافت نشد<br />عبارت دیگری را امتحان کنید</div>
            )}
            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3 xl:grid-cols-4">
              {businesses.map((b) => <BusinessCard key={b.uuid} b={b} />)}
            </div>
          </div>

          {/* Most popular — last section on the Flutter home, directly below nearby.
              Flutter cards show ONLY image + name (no rating/comments/distance/category). */}
          <div className="mt-6">
            <SectionHead title="محبوب‌ترین کسب‌وکارها" href="/popular" />
            {popular.length > 0 && (
              <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3 xl:grid-cols-4">
                {popular.map((b) => (
                  <Link key={b.uuid} href={`/business/${b.uuid}`} className="card block w-[240px] shrink-0 overflow-hidden rounded-2xl shadow-sm sm:w-auto">
                    <BusinessImage b={b} className="h-32 w-full object-cover" />
                    <p className="truncate p-3 text-[15px] font-bold">{b.title}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* City sheet */}
      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => setSheet(false)}>
          <div className="sheet w-full max-w-[430px] rounded-t-3xl bg-white p-5 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold">انتخاب شهر</h3>
              <button onClick={() => setSheet(false)} aria-label="بستن"><Icon name="close" className="h-6 w-6" /></button>
            </div>
            {provinces.map((p) => (
              <div key={p.uuid}>
                <p className="mb-2 text-sm font-bold text-gray-500">{p.name}</p>
                <input className="field mb-3" placeholder="جستجو در فهرست" readOnly />
                {cities.map((c) => (
                  <button key={c.uuid} onClick={() => pickCity(c)} className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-right hover:bg-gray-50">
                    <span className="font-semibold">{c.name}</span>
                    {city?.uuid === c.uuid && <Icon name="check" className="h-5 w-5 text-[#7c3aed]" />}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
