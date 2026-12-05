"use client";
import { useEffect, useState } from "react";
import { apiClient, DeviceItem } from "@/lib/api";
import { Icon } from "@/components/icons";
import { LimeSpinner, SubHeader, SubPage } from "@/components/SubHeader";

// Flutter device-management page (verified in-app 2026-12-05): lime
// spinner + «در حال بارگذاری دستگاه‌ها...» while loading, then a plain
// white list with hairline dividers — device name (dark) with the UUID in
// smaller grey LTR below, and a GREY outline trash icon at the far left.
export default function DevicesPage() {
  const [devices, setDevices] = useState<DeviceItem[] | null>(null);
  useEffect(() => {
    apiClient<{ data: DeviceItem[] }>("/profile/devices")
      .then((r) => setDevices(r.data ?? []))
      .catch(() => setDevices([]));
  }, []);
  const revoke = async (uuid: string) => {
    try { await apiClient(`/profile/devices/${uuid}`, { method: "DELETE" }); setDevices((d) => (d ?? []).filter((x) => x.uuid !== uuid)); } catch { /* ignore */ }
  };
  return (
    <SubPage>
      <SubHeader title="مدیریت دستگاه‌ها" fallback="/profile/settings" />
      {devices === null ? (
        <LimeSpinner label="در حال بارگذاری دستگاه‌ها..." />
      ) : devices.length === 0 ? (
        <p className="py-14 text-center text-sm text-gray-500">دستگاه واردشده‌ای پیدا نشد.</p>
      ) : (
        <ul className="divide-y divide-gray-100 dark:divide-[#2a2a32]">
          {devices.map((d) => {
            const name = d.deviceName ?? d.name ?? d.platform ?? "";
            return (
              <li key={d.uuid} className="flex items-center gap-3 py-4">
                <div className="min-w-0 flex-1">
                  {name && <p className="font-semibold">{name}</p>}
                  <p className="truncate text-xs text-gray-500" dir="ltr">{d.uuid}</p>
                </div>
                <button onClick={() => revoke(d.uuid)} aria-label="حذف دستگاه" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-gray-100">
                  <Icon name="trash" className="h-5 w-5 text-gray-400" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </SubPage>
  );
}
