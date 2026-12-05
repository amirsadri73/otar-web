"use client";
import { useEffect, useState } from "react";
import { apiClient, getInstallationId, NotificationItem } from "@/lib/api";
import { Icon } from "@/components/icons";
import { timeAgoFa } from "@/lib/format";
import { LimeSpinner, SubHeader, SubPage } from "@/components/SubHeader";

// Flutter notifications page (verified in-app 2026-12-05): back chevron
// inside a small light-grey circle, centred title «اعلان‌ها», then a
// segmented pill in a rounded container with a PURPLE border — right
// segment «خوانده‌نشده», left segment «همه»; the selected segment is solid
// purple with white text, the other is white with purple text. Loading =
// lime spinner + «در حال دریافت اعلان‌ها...». Empty (both tabs) = centred
// grey bell icon + grey text «اعلان خوانده‌نشده‌ای ندارید.».
export default function NotificationsPage() {
  const [tab, setTab] = useState<"all" | "unread">("all");
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  useEffect(() => {
    const installationId = getInstallationId();
    apiClient<{ data: NotificationItem[] }>(`/notifications?installationId=${installationId}`)
      .then((r) => setItems(r.data ?? [])).catch(() => setItems([]));
  }, []);
  const shown = tab === "unread" ? (items ?? []).filter((n) => !n.isRead && !n.readAt) : (items ?? []);

  const seg = (active: boolean) =>
    `flex-1 rounded-full py-2.5 text-sm font-bold transition-colors ${active ? "bg-[#7c3aed] text-white" : "bg-white text-[#7c3aed] dark:bg-transparent"}`;

  return (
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
  );
}
