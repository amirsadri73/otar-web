"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { apiClient, Business } from "@/lib/api";
import { BusinessCard } from "@/components/ui";
import { useAuth } from "@/components/providers";

export default function MyBusinessesPage() {
  const { profile, loading } = useAuth();
  const [items, setItems] = useState<Business[] | null>(null);
  useEffect(() => {
    if (!profile) return;
    apiClient<{ data: Business[] }>("/profile/businesses").then((r) => setItems(r.data ?? [])).catch(() => setItems([]));
  }, [profile]);
  if (loading) return <p className="p-6 text-center text-sm text-gray-500">در حال بارگذاری...</p>;
  if (!profile) return <p className="card mx-auto max-w-[430px] rounded-2xl p-6 text-center text-sm">برای ادامه وارد شوید یا ثبت‌نام کنید</p>;
  return (
    <div className="mx-auto max-w-[430px] lg:max-w-none">
      <h1 className="mb-4 text-xl font-extrabold">کسب‌وکارهای من</h1>
      {items === null ? <p className="text-center text-sm text-gray-500">در حال دریافت...</p> : items.length === 0 ? (
        <div className="card rounded-2xl p-8 text-center shadow-sm">
          <p className="font-bold">هنوز کسب‌وکاری ندارید</p>
          <p className="mt-1 text-sm text-gray-500">اولین کسب‌وکار خود را ثبت کنید و آن را اینجا مدیریت کنید.</p>
          <Link href="/register-business" className="btn-primary mt-5 block">ثبت کسب‌وکار جدید</Link>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((b) => <BusinessCard key={b.uuid} b={b} />)}
        </div>
      )}
    </div>
  );
}
