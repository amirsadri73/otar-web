"use client";
import { useEffect, useState } from "react";
import { apiClient, DeviceItem } from "@/lib/api";
import { useAuth } from "@/components/providers";
import { Icon } from "@/components/icons";
import { LimeSpinner, SubHeader, SubPage } from "@/components/SubHeader";
import { ProfileSidebar, settingsSidebarItems } from "@/components/desktop";

export default function DevicesPage() {
  const { logout } = useAuth();
  const [devices, setDevices] = useState<DeviceItem[] | null>(null);
  useEffect(() => {
    apiClient<{ data: DeviceItem[] }>("/profile/devices")
      .then((r) => setDevices(r.data ?? []))
      .catch(() => setDevices([]));
  }, []);
  const revoke = async (uuid: string) => {
    try { await apiClient(`/profile/devices/${uuid}`, { method: "DELETE" }); setDevices((d) => (d ?? []).filter((x) => x.uuid !== uuid)); } catch {  }
  };
  return (
    <>
      <div className="lg:hidden">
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
      </div>

      <div className="hidden lg:block">
        <div className="dwrap grid grid-cols-[300px_1fr] items-start gap-10 pb-20 pt-12">
          <ProfileSidebar items={settingsSidebarItems(logout)} active="" />
          <div className="mx-auto w-full max-w-[640px]">
            <h1 className="mb-7 text-[26px] font-extrabold">مدیریت دستگاه‌ها</h1>
            {devices === null ? (
              <LimeSpinner label="در حال بارگذاری دستگاه‌ها..." />
            ) : devices.length === 0 ? (
              <p className="py-14 text-center text-[15px] text-gray-500">دستگاه واردشده‌ای پیدا نشد.</p>
            ) : (
              <ul className="space-y-3">
                {devices.map((d) => {
                  const name = d.deviceName ?? d.name ?? d.platform ?? "";
                  return (
                    <li key={d.uuid} className="flex items-center gap-4 rounded-2xl border border-[#e3e3e8] bg-white px-5 py-4 dark:border-[#2a2a32] dark:bg-[#1c1c22]">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f1f1f3] dark:bg-[#2a2a32]">
                        <Icon name="laptop" className="h-6 w-6 text-[#7c3aed]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        {name && <p className="font-bold">{name}</p>}
                        <p className="truncate text-xs text-gray-500" dir="ltr">{d.uuid}</p>
                      </div>
                      <button onClick={() => revoke(d.uuid)} aria-label="حذف دستگاه" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
                        <Icon name="trash" className="h-5 w-5 text-gray-400" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
