"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/components/providers";
import { Icon } from "@/components/icons";
import { timeAgoFa } from "@/lib/format";
import { LimeSpinner, SubHeader, SubPage } from "@/components/SubHeader";
import { ProfileSidebar, profileSidebarItems } from "@/components/desktop";
import { useLang } from "@/lib/i18n";

interface MyComment {
  uuid: string;
  content: string;
  createdAt?: string;
  businessUuid?: string;
  businessTitle?: string;
}

function parseComments(raw: unknown): MyComment[] {
  const list = ((raw as { data?: Record<string, unknown>[] })?.data
    ?? (Array.isArray(raw) ? (raw as Record<string, unknown>[]) : []));
  return list
    .map((it) => {
      const biz = (it.business ?? {}) as Record<string, unknown>;
      return {
        uuid: String(it.uuid ?? ""),
        content: String(it.content ?? it.body ?? it.message ?? ""),
        createdAt: (it.createdAt ?? it.created_at) as string | undefined,
        businessUuid: (it.businessUuid ?? biz.uuid) as string | undefined,
        businessTitle: (it.businessTitle ?? biz.title) as string | undefined,
      };
    })
    .filter((c) => c.uuid && c.content);
}

export default function MyCommentsPage() {
  const { profile, loading, logout } = useAuth();
  const { t } = useLang();
  const [items, setItems] = useState<MyComment[] | null>(null);

  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    (async () => {
      try {
        const all: MyComment[] = [];
        let page = 1, lastPage = 1;
        do {
          const r = await apiClient<{ data: Record<string, unknown>[]; meta?: { lastPage?: number } }>(
            `/profile/comments?page=${page}&perPage=15`);
          all.push(...parseComments(r));
          lastPage = r.meta?.lastPage ?? 1;
          page++;
        } while (page <= lastPage && page <= 20);
        if (!cancelled) setItems(all);
      } catch { if (!cancelled) setItems([]); }
    })();
    return () => { cancelled = true; };
  }, [profile]);

  async function remove(uuid: string) {
    const prev = items ?? [];
    setItems(prev.filter((c) => c.uuid !== uuid));
    try {
      await apiClient(`/businesses/comments/${uuid}`, { method: "DELETE" });
    } catch { setItems(prev); }
  }

  const guest = (
    <p className="py-14 text-center text-sm text-gray-500 lg:text-[15px]">
      {t("برای مشاهده نظراتتان", "To see your reviews,")} <Link href="/auth/login" className="font-bold text-[#7c3aed]">{t("وارد شوید", "log in")}</Link>
    </p>
  );
  const empty = (
    <div className="flex flex-col items-center pt-16 text-center">
      <Icon name="support" className="h-24 w-24 text-gray-300" />
      <p className="mt-6 text-lg font-extrabold">{t("هنوز نظری ثبت نکرده‌اید", "No reviews yet")}</p>
      <p className="mt-2 text-sm leading-7 text-gray-500">{t("نظراتی که برای کسب‌وکارها ثبت کنید اینجا نمایش داده می‌شوند.", "Reviews you post for businesses appear here.")}</p>
    </div>
  );
  const state = loading || (profile && items === null) ? "loading"
    : !profile ? "guest"
    : (items ?? []).length === 0 ? "empty" : "list";

  return (
    <>
      <div className="lg:hidden">
        <SubPage>
          <SubHeader title={t("نظرات من", "My Reviews")} />
          {state === "loading" ? <LimeSpinner />
          : state === "guest" ? guest
          : state === "empty" ? empty
          : (
            <div className="divide-y divide-gray-100 dark:divide-[#2a2a32]">
              {(items ?? []).map((c) => (
                <div key={c.uuid} className="py-4">
                  {c.businessTitle && (
                    c.businessUuid
                      ? <Link href={`/business/${c.businessUuid}`} className="font-bold text-[#7c3aed]">{c.businessTitle}</Link>
                      : <p className="font-bold">{c.businessTitle}</p>
                  )}
                  <p className="mt-1 text-sm leading-7 text-gray-600 dark:text-gray-400">{c.content}</p>
                  <div className="mt-1.5 flex items-center justify-between">
                    <p className="text-xs text-gray-400">{timeAgoFa(c.createdAt)}</p>
                    <button onClick={() => remove(c.uuid)} aria-label="حذف نظر" className="text-gray-400">
                      <Icon name="trash" className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SubPage>
      </div>

      <div className="hidden lg:block">
        <div className="dwrap grid grid-cols-[300px_1fr] items-start gap-10 pb-20 pt-12">
          <ProfileSidebar title="پروفایل کاربری" items={profileSidebarItems(logout)} active="نظرات من" />
          <div>
            <h1 className="mb-8 text-[26px] font-extrabold">{t("نظرات من", "My Reviews")}</h1>
            {state === "loading" ? <LimeSpinner />
            : state === "guest" ? guest
            : state === "empty" ? empty
            : (
              <div className="space-y-3">
                {(items ?? []).map((c) => (
                  <div key={c.uuid}
                    className="rounded-2xl border border-[#e3e3e8] bg-white px-6 py-5 dark:border-[#2a2a32] dark:bg-[#1c1c22]">
                    <div className="flex items-center justify-between gap-4">
                      {c.businessTitle
                        ? (c.businessUuid
                          ? <Link href={`/business/${c.businessUuid}`} className="font-extrabold hover:text-[#7c3aed]">{c.businessTitle}</Link>
                          : <p className="font-extrabold">{c.businessTitle}</p>)
                        : <span />}
                      <span className="flex shrink-0 items-center gap-3">
                        <p className="text-[13px] text-gray-500">{timeAgoFa(c.createdAt)}</p>
                        <button onClick={() => remove(c.uuid)} aria-label="حذف نظر"
                          className="text-gray-400 transition-colors hover:text-red-500">
                          <Icon name="trash" className="h-5 w-5" />
                        </button>
                      </span>
                    </div>
                    <p className="mt-2 text-[15px] leading-8 text-gray-700 dark:text-gray-300">{c.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
