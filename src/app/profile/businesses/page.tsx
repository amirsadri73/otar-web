"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { apiClient, Business } from "@/lib/api";
import { BusinessImage } from "@/components/ui";
import { useAuth } from "@/components/providers";
import { Icon } from "@/components/icons";
import { LimeSpinner, SubHeader, SubPage } from "@/components/SubHeader";
import { ListCard } from "@/components/desktop";

// Flutter «کسب‌وکارهای من» (verified in-app 2026-12-05): header with back
// chevron (left), centred title and a «+» button at the top RIGHT; lime
// spinner while loading; empty state = a large grey storefront icon,
// bold «هنوز کسب‌وکاری ندارید», grey subtext, purple «ثبت کسب‌وکار جدید».
// Desktop: «کسب و کارهای من» title + purple register button, 3-col
// ListCards, same empty state restyled.
export default function MyBusinessesPage() {
  const { profile, loading } = useAuth();
  const [items, setItems] = useState<Business[] | null>(null);
  useEffect(() => {
    if (!profile) return;
    apiClient<{ data: Business[] }>("/profile/businesses").then((r) => setItems(r.data ?? [])).catch(() => setItems([]));
  }, [profile]);

  const plus = (
    <Link href="/register-business" aria-label="ثبت کسب‌وکار جدید"
      className="absolute right-4 flex h-9 w-9 items-center justify-center lg:right-6">
      <Icon name="plus" className="h-6 w-6" />
    </Link>
  );

  return (
    <>
      {/* ---------- Mobile (Flutter replica, unchanged) ---------- */}
      <div className="lg:hidden">
        <SubPage>
          <SubHeader title="کسب‌وکارهای من" action={plus} />
          {loading || (profile && items === null) ? (
            <LimeSpinner />
          ) : !profile ? (
            <p className="py-14 text-center text-sm text-gray-500">
              برای ادامه <Link href="/auth/welcome" className="font-semibold text-[#7c3aed]">وارد شوید یا ثبت‌نام کنید</Link>
            </p>
          ) : (items ?? []).length === 0 ? (
            <div className="flex flex-col items-center px-2 pt-16 text-center">
              <Icon name="storefront" className="h-28 w-28 text-gray-300" />
              <p className="mt-6 text-lg font-extrabold">هنوز کسب‌وکاری ندارید</p>
              <p className="mt-2 text-sm leading-7 text-gray-500">اولین کسب‌وکار خود را ثبت کنید و آن را اینجا مدیریت کنید.</p>
              <Link href="/register-business" className="btn-primary mt-7 block w-full">ثبت کسب‌وکار جدید</Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-[#2a2a32]">
              {(items ?? []).map((b) => (
                <Link key={b.uuid} href={`/business/${b.uuid}`} className="flex items-center gap-3 py-3.5">
                  <BusinessImage b={b} className="h-[72px] w-[72px] shrink-0 rounded-2xl object-cover shadow-md" />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-bold">{b.title}</h3>
                    <p className="mt-0.5 truncate text-xs text-gray-500">{b.address ?? b.nearestCityName ?? ""}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </SubPage>
      </div>

      {/* ---------- Desktop ---------- */}
      <div className="hidden lg:block">
        <div className="dwrap pb-20 pt-12">
          <div className="mb-8 flex items-center justify-between">
            <h1 className="text-[26px] font-extrabold">کسب و کارهای من</h1>
            <Link href="/register-business" className="btn-purple-d">ثبت کسب‌وکار جدید</Link>
          </div>
          {loading || (profile && items === null) ? (
            <LimeSpinner />
          ) : !profile ? (
            <p className="py-14 text-center text-[15px] text-gray-500">
              برای ادامه <Link href="/auth/login" className="font-bold text-[#7c3aed]">وارد شوید یا ثبت‌نام کنید</Link>
            </p>
          ) : (items ?? []).length === 0 ? (
            <div className="flex flex-col items-center pt-16 text-center">
              <Icon name="storefront" className="h-28 w-28 text-gray-300" />
              <p className="mt-6 text-lg font-extrabold">هنوز کسب‌وکاری ندارید</p>
              <p className="mt-2 text-sm leading-7 text-gray-500">اولین کسب‌وکار خود را ثبت کنید و آن را اینجا مدیریت کنید.</p>
              <Link href="/register-business" className="btn-purple-d mt-7 !px-12">ثبت کسب‌وکار جدید</Link>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-6">
              {(items ?? []).map((b) => <ListCard key={b.uuid} b={b} />)}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
