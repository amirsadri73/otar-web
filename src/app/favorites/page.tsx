"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { apiClient, Business } from "@/lib/api";
import { BusinessImage } from "@/components/ui";
import { useAuth } from "@/components/providers";
import { Icon } from "@/components/icons";
import { LimeSpinner, SubHeader, SubPage } from "@/components/SubHeader";
import { HomeCard } from "@/components/desktop";

// Desktop design favorites.png: «علاقه مندی ها» title, 5-col HomeCards
// with a trash button that removes the favorite. Endpoint verified from
// the Flutter bundle's own parser (2026-12-12): GET /profile/favorites
// ?page=N → { data: [{ business: {...} }], meta: {currentPage,lastPage,
// perPage,total}, links }. All pages are loaded. On error only, falls
// back to the authenticated businesses list filtered by isSaved.
// Removal: DELETE /profile/businesses/{uuid}/favorite (optimistic,
// restored on error). Guests get a login prompt.
// Mobile: simple list in the app style (new route, no Flutter screen
// captured for it).
type FavItem = Business & { business?: Business };

function parseFavorites(raw: unknown): Business[] {
  const list = (raw as { data?: FavItem[] })?.data ?? (Array.isArray(raw) ? (raw as FavItem[]) : []);
  return list
    .map((it) => it.business ?? it)
    .filter((b): b is Business => !!b?.uuid && !!b?.title)
    .map((b) => ({ ...b, isSaved: true }));
}

export default function FavoritesPage() {
  const { profile, loading } = useAuth();
  const [items, setItems] = useState<Business[] | null>(null);

  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    (async () => {
      try {
        const all: Business[] = [];
        let page = 1, lastPage = 1;
        do {
          const r = await apiClient<{ data: FavItem[]; meta?: { lastPage?: number } }>(`/profile/favorites?page=${page}`);
          all.push(...parseFavorites(r));
          lastPage = r.meta?.lastPage ?? 1;
          page++;
        } while (page <= lastPage && page <= 20);
        if (!cancelled) setItems(all);
      } catch {
        try {
          const r = await apiClient<{ data: Business[] }>("/businesses?perPage=100");
          if (!cancelled) setItems((r.data ?? []).filter((b) => b.isSaved));
        } catch { if (!cancelled) setItems([]); }
      }
    })();
    return () => { cancelled = true; };
  }, [profile]);

  async function remove(uuid: string) {
    const prev = items ?? [];
    setItems(prev.filter((b) => b.uuid !== uuid));
    try {
      await apiClient(`/profile/businesses/${uuid}/favorite`, { method: "DELETE" });
    } catch { setItems(prev); }
  }

  const guest = (
    <p className="py-14 text-center text-sm text-gray-500 lg:text-[15px]">
      برای مشاهده علاقه‌مندی‌ها <Link href="/auth/login" className="font-bold text-[#7c3aed]">وارد شوید</Link>
    </p>
  );
  const empty = (
    <div className="flex flex-col items-center pt-16 text-center">
      <Icon name="heart" className="h-24 w-24 text-gray-300" />
      <p className="mt-6 text-lg font-extrabold">هنوز علاقه‌مندی‌ای ندارید</p>
      <p className="mt-2 text-sm leading-7 text-gray-500">با زدن قلب روی هر کسب‌وکار، آن را اینجا ذخیره کنید.</p>
    </div>
  );

  return (
    <>
      {/* ---------- Mobile ---------- */}
      <div className="lg:hidden">
        <SubPage>
          <SubHeader title="علاقه‌مندی‌ها" />
          {loading || (profile && items === null) ? (
            <LimeSpinner />
          ) : !profile ? guest
          : (items ?? []).length === 0 ? empty
          : (
            <div className="divide-y divide-gray-100 dark:divide-[#2a2a32]">
              {(items ?? []).map((b) => (
                <div key={b.uuid} className="flex items-center gap-3 py-3.5">
                  <Link href={`/business/${b.uuid}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <BusinessImage b={b} className="h-[72px] w-[72px] shrink-0 rounded-2xl object-cover shadow-md" />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-bold">{b.title}</h3>
                      <p className="mt-0.5 truncate text-xs text-gray-500">{b.address ?? b.nearestCityName ?? ""}</p>
                    </div>
                  </Link>
                  <button onClick={() => remove(b.uuid)} aria-label="حذف از علاقه‌مندی‌ها"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-gray-100">
                    <Icon name="trash" className="h-5 w-5 text-gray-400" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </SubPage>
      </div>

      {/* ---------- Desktop (favorites.png) ---------- */}
      <div className="hidden lg:block">
        <div className="dwrap pb-20 pt-12">
          <h1 className="mb-8 text-[26px] font-extrabold">علاقه مندی ها</h1>
          {loading || (profile && items === null) ? (
            <LimeSpinner />
          ) : !profile ? guest
          : (items ?? []).length === 0 ? empty
          : (
            <div className="grid grid-cols-5 gap-5">
              {(items ?? []).map((b) => (
                <HomeCard key={b.uuid} b={b} trash={() => remove(b.uuid)} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
