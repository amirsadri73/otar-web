"use client";
import { useEffect, useState } from "react";
import { apiClient, getInstallationId, NotificationItem } from "@/lib/api";
import { Icon, IconName } from "@/components/icons";
import { timeAgoFa } from "@/lib/format";
import { LimeSpinner, SubHeader, SubPage } from "@/components/SubHeader";

// Flutter notifications page (verified in-app 2026-12-05): back chevron
// inside a small light-grey circle, centred title «اعلان‌ها», then a
// segmented pill in a rounded container with a PURPLE border — right
// segment «خوانده‌نشده», left segment «همه»; the selected segment is solid
// purple with white text, the other is white with purple text. Loading =
// lime spinner + «در حال دریافت اعلان‌ها...». Empty (both tabs) = centred
// grey bell icon + grey text «اعلان خوانده‌نشده‌ای ندارید.».
//
// Desktop (design notifications.png): «اعلان ها» + purple bell, subtext
// «همه اعلان های شما در یکجا», filter buttons همه / خوانده نشده / خوانده شده,
// bordered rows with unread dot, grey icon square (purple icon), title +
// body, relative time at the far left. Same fetch; the «read» tab exists
// only on desktop (mobile keeps its two segments).
function notifIcon(n: NotificationItem): IconName {
  const t = `${n.title ?? ""} ${n.body ?? n.message ?? ""}`;
  if (t.includes("علاقه")) return "heart";
  if (t.includes("نظر") || t.includes("امتیاز")) return "star";
  return "bell";
}

export default function NotificationsPage() {
  const [tab, setTab] = useState<"all" | "unread" | "read">("all");
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  useEffect(() => {
    const installationId = getInstallationId();
    apiClient<{ data: NotificationItem[] }>(`/notifications?installationId=${installationId}`)
      .then((r) => setItems(r.data ?? [])).catch(() => setItems([]));
  }, []);
  const isRead = (n: NotificationItem) => !!(n.isRead || n.readAt);
  const shown = tab === "unread" ? (items ?? []).filter((n) => !isRead(n))
    : tab === "read" ? (items ?? []).filter(isRead)
    : (items ?? []);

  const seg = (active: boolean) =>
    `flex-1 rounded-full py-2.5 text-sm font-bold transition-colors ${active ? "bg-[#7c3aed] text-white" : "bg-white text-[#7c3aed] dark:bg-transparent"}`;

  const filterBtn = (active: boolean) =>
    `min-w-[130px] rounded-[10px] border px-6 py-3 text-[15px] font-bold transition-colors ${active
      ? "border-[#7c3aed] bg-[#7c3aed] text-white"
      : "border-[#d9d9de] bg-white hover:border-[#7c3aed] hover:text-[#7c3aed] dark:border-[#2a2a32] dark:bg-[#1c1c22]"}`;

  return (
    <>
      {/* ---------- Mobile (Flutter replica, unchanged) ---------- */}
      <div className="lg:hidden">
        <SubPage>
          <SubHeader title="اعلان‌ها" circled fallback="/" />
          <div className="mt-5 flex rounded-full border border-[#7c3aed] p-1">
            <button onClick={() => setTab("unread")} className={seg(tab === "unread")}>خوانده‌نشده</button>
            <button onClick={() => setTab("all")} className={seg(tab === "all")}>همه</button>
          </div>

          {items === null ? (
            <LimeSpinner label="در حال دریافت اعلان‌ها..." />
          ) : shown.length === 0 ? (
            <div className="flex flex-col items-center pt-20 text-center">
              <Icon name="bell" className="h-20 w-20 text-gray-300" />
              <p className="mt-5 text-[15px] text-gray-500">اعلان خوانده‌نشده‌ای ندارید.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-[#2a2a32]">
              {shown.map((n) => (
                <div key={n.uuid} className="py-4">
                  <p className="font-bold">{n.title ?? "اعلان"}</p>
                  <p className="mt-1 text-sm leading-7 text-gray-600 dark:text-gray-400">{n.body ?? n.message ?? ""}</p>
                  <p className="mt-1.5 text-xs text-gray-400">{timeAgoFa(n.createdAt)}</p>
                </div>
              ))}
            </div>
          )}
        </SubPage>
      </div>

      {/* ---------- Desktop (notifications.png) ---------- */}
      <div className="hidden lg:block">
        <div className="dwrap pb-20 pt-12">
          <div className="mx-auto max-w-[1120px]">
            <div className="flex items-start justify-between gap-6">
              <div>
                <h1 className="flex items-center gap-3 text-[26px] font-extrabold">
                  <Icon name="bell" className="h-8 w-8 text-[#7c3aed]" />
                  اعلان ها
                </h1>
                <p className="mt-3 text-[15px] text-gray-600 dark:text-gray-300">همه اعلان های شما در یکجا</p>
              </div>
              <div className="flex shrink-0 gap-2.5 pt-10">
                <button onClick={() => setTab("all")} className={filterBtn(tab === "all")}>همه</button>
                <button onClick={() => setTab("unread")} className={filterBtn(tab === "unread")}>خوانده نشده</button>
                <button onClick={() => setTab("read")} className={filterBtn(tab === "read")}>خوانده شده</button>
              </div>
            </div>

            {items === null ? (
              <LimeSpinner label="در حال دریافت اعلان‌ها..." />
            ) : shown.length === 0 ? (
              <div className="flex flex-col items-center pt-20 text-center">
                <Icon name="bell" className="h-20 w-20 text-gray-300" />
                <p className="mt-5 text-[15px] text-gray-500">
                  {tab === "read" ? "اعلان خوانده‌شده‌ای ندارید." : "اعلان خوانده‌نشده‌ای ندارید."}
                </p>
              </div>
            ) : (
              <div className="mt-8 space-y-3">
                {shown.map((n) => (
                  <div key={n.uuid}
                    className="flex items-center gap-5 rounded-[10px] border border-[#d9d9de] bg-white px-6 py-5 dark:border-[#2a2a32] dark:bg-[#1c1c22]">
                    <span className={`h-3 w-3 shrink-0 rounded-full ${isRead(n) ? "bg-transparent" : "bg-gray-900 dark:bg-gray-100"}`} />
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#ececec] dark:bg-[#2a2a32]">
                      <Icon name={notifIcon(n)} className="h-7 w-7 text-[#7c3aed]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold">{n.title ?? "اعلان"}</p>
                      <p className="mt-1.5 truncate text-[14px] text-gray-600 dark:text-gray-300">{n.body ?? n.message ?? ""}</p>
                    </div>
                    <p className="shrink-0 text-[13px] text-gray-500">{timeAgoFa(n.createdAt)}</p>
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
