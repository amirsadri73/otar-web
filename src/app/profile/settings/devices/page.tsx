"use client";
import { useEffect, useState } from "react";
import { apiClient, DeviceItem } from "@/lib/api";
import { Icon } from "@/components/icons";
import { LimeSpinner, SubHeader, SubPage } from "@/components/SubHeader";
import { ProfileDesktop } from "@/components/desktop";
import { useLang } from "@/lib/i18n";

export default function DevicesPage() {
  const { t } = useLang();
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
          <SubHeader title={t("مدیریت دستگاه‌ها", "Manage Devices")} fallback="/profile/settings" />
          {devices === null ? (
            <LimeSpinner label={t("در حال بارگذاری دستگاه‌ها...", "Loading devices...")} />
          ) : devices.length === 0 ? (
            <p className="py-14 text-center text-sm text-gray-500">{t("دستگاه واردشده‌ای پیدا نشد.", "No signed-in devices found.")}</p>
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
        <ProfileDesktop title={t("مدیریت دستگاه‌ها", "Manage Devices")} active="مدیریت دستگاه‌ها">
          <div className="max-w-[640px]">
            {devices === null ? (
              <LimeSpinner label={t("در حال بارگذاری دستگاه‌ها...", "Loading devices...")} />
            ) : devices.length === 0 ? (
              <p className="py-14 text-center text-[15px] text-gray-500">{t("دستگاه واردشده‌ای پیدا نشد.", "No signed-in devices found.")}</p>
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
        </ProfileDesktop>
      </div>
    </>
  );
}
