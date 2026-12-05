"use client";
import { useEffect, useState } from "react";
import { apiClient, getInstallationId, NotificationItem } from "@/lib/api";
import { useAuth } from "@/components/providers";
import { timeAgoFa } from "@/lib/format";

export default function NotificationsPage() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<"all" | "unread">("all");
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    const installationId = getInstallationId();
    apiClient<{ data: NotificationItem[] }>(`/notifications?installationId=${installationId}`)
      .then((r) => setItems(r.data ?? [])).catch(() => { setErr("دریافت اعلان‌ها انجام نشد. اتصال را بررسی و دوباره تلاش کنید."); setItems([]); });
  }, []);
  const markRead = async () => {
    try { await apiClient("/notifications/read", { method: "POST" }); setItems((it) => (it ?? []).map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() }))); } catch {}
  };
  const shown = tab === "unread" ? (items ?? []).filter((n) => !n.isRead && !n.readAt) : (items ?? []);
  return (
    <div className="mx-auto max-w-[430px]">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-extrabold">اعلان‌ها</h1>
        <button onClick={markRead} className="text-sm font-semibold text-[#7c3aed]">خواندن همه</button>
      </div>
      <div className="mb-4 flex rounded-xl bg-[#f3f4f6] p-1 text-sm font-bold">
        <button onClick={() => setTab("all")} className={`flex-1 rounded-lg py-2 ${tab === "all" ? "bg-white shadow" : ""}`}>همه</button>
        <button onClick={() => setTab("unread")} className={`flex-1 rounded-lg py-2 ${tab === "unread" ? "bg-white shadow" : ""}`}>خوانده‌نشده</button>
      </div>
      {items === null ? <p className="text-center text-sm text-gray-500">در حال دریافت اعلان‌ها...</p>
        : err ? <p className="card rounded-2xl p-6 text-center text-sm text-gray-500">{err}</p>
        : shown.length === 0 ? (
          <div className="card rounded-2xl p-8 text-center shadow-sm">
            <p className="font-bold">{tab === "unread" ? "اعلان خوانده‌نشده‌ای ندارید." : "هنوز اعلانی ندارید."}</p>
          </div>
        ) : shown.map((n) => (
          <div key={n.uuid} className="card mb-2 rounded-2xl p-4 shadow-sm">
            <p className="font-bold">{n.title ?? "اعلان"}</p>
            <p className="mt-1 text-sm text-gray-600">{n.body ?? n.message ?? ""}</p>
            <p className="mt-2 text-xs text-gray-400">{timeAgoFa(n.createdAt)}</p>
          </div>
        ))}
      {!profile && <p className="mt-4 text-center text-xs text-gray-400">برای دریافت اعلان‌های شخصی وارد شوید.</p>}
    </div>
  );
}
