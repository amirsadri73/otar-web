"use client";
/**
 * Desktop (lg ≥1024px) categories — client design categories.png.
 * The search input filters the already-fetched top-level categories
 * client-side; counts are real per-category totals fetched server-side
 * in page.tsx (null when that query failed → count line omitted).
 */
import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { toFaDigits } from "@/lib/format";

export interface DesktopCategory {
  uuid: string;
  name: string;
  image: string | null;
  count: number | null;
}

export default function CategoriesDesktop({ categories }: { categories: DesktopCategory[] }) {
  const [q, setQ] = useState("");
  const filtered = categories.filter((c) => c.name.includes(q.trim()));

  return (
    <div className="dwrap pb-4 pt-12">
      <h1 className="text-[30px] font-extrabold">دسته بندی ها</h1>
      <p className="mt-2.5 text-[15px] text-gray-600 dark:text-gray-300">
        دسته بندی مورد نظر خود را انتخاب کنید
      </p>

      <div className="relative mt-9 w-[520px] max-w-full">
        <input value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="جستجوی دسته بندی...." className="dfield !h-14 !pl-12" />
        <Icon name="search"
          className="pointer-events-none absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-gray-400" />
      </div>

      {filtered.length === 0 ? (
        <p className="dcard mt-10 p-8 text-center text-gray-500">دسته‌بندی‌ای یافت نشد.</p>
      ) : (
        <div className="mt-10 grid grid-cols-4 gap-6">
          {filtered.map((c) => (
            <Link key={c.uuid} href={`/category/${c.uuid}`}
              className="dcard group px-6 py-10 text-center transition-shadow hover:shadow-lg">
              <span className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-[#e4dbfc] p-4 dark:bg-[#2a2145]">
                {c.image
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={c.image} alt={c.name} className="max-h-full max-w-full object-contain" />
                  : <Icon name="grid" className="h-10 w-10 text-[#7c3aed]" />}
              </span>
              <span className="mt-6 block truncate text-[17px] font-extrabold">{c.name}</span>
              {c.count != null && (
                <span className="mt-2 block text-[14px] font-bold text-[#7c3aed]">
                  {toFaDigits(c.count)} کسب و کار
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
