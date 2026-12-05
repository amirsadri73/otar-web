"use client";
import { useEffect, useState } from "react";
import { apiClient, DeviceItem } from "@/lib/api";
import { Icon } from "@/components/icons";
import { getTheme, setTheme } from "@/components/providers";
import { useAuth } from "@/components/providers";
import { timeAgoFa } from "@/lib/format";

export default function SettingsPage() {
  const { profile } = useAuth();
  const [lang, setLang] = useState("fa");
  const [theme, setThemeState] = useState("system");
  const [devices, setDevices] = useState<DeviceItem[] | null>(null);
  const [showDevices, setShowDevices] = useState(false);
  useEffect(() => { setThemeState(getTheme()); const l = localStorage.getItem("otar_lang") || "fa"; setLang(l); }, []);
  const saveLang = (v: string) => { setLang(v); localStorage.setItem("otar_lang", v); };
  const saveTheme = (v: "system" | "light" | "dark") => { setThemeState(v); setTheme(v); };
  const loadDevices = async () => {
    setShowDevices(true);
    try { const r = await apiClient<{ data: DeviceItem[] }>("/profile/devices"); setDevices(r.data ?? []); } catch { setDevices([]); }
  };
  const revoke = async (uuid: string) => {
    try { await apiClient(`/profile/devices/${uuid}`, { method: "DELETE" }); setDevices((d) => (d ?? []).filter((x) => x.uuid !== uuid)); } catch { /* ignore */ }
  };
  return (
    <div className="mx-auto max-w-[430px] space-y-3">
      <h1 className="mb-4 text-xl font-extrabold">تنظیمات</h1>
      <button onClick={loadDevices} className="card flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-right shadow-sm">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ede9fe] text-[#7c3aed]"><Icon name="phone" className="h-5 w-5" /></span>
        <span className="flex-1 font-semibold">مدیریت دستگاه‌ها</span><Icon name="chevron-left" className="h-5 w-5 text-gray-300" />
      </button>
      {showDevices && (
        <div className="card rounded-2xl p-4 shadow-sm">
          {devices === null ? <p className="text-sm text-gray-500">در حال بارگذاری دستگاه‌ها...</p> : devices.length === 0 ? <p className="text-sm text-gray-500">دستگاه واردشده‌ای پیدا نشد.</p> : devices.map((d) => (
            <div key={d.uuid} className="flex items-center justify-between border-b border-[#ececf1] py-2 last:border-0">
              <div><p className="font-semibold">{d.deviceName ?? d.name ?? "دستگاه"}</p><p className="text-xs text-gray-500">{d.platform ?? ""} {d.lastUsedAt ? `· ${timeAgoFa(d.lastUsedAt)}` : ""}</p></div>
              <button onClick={() => revoke(d.uuid)} aria-label="حذف دستگاه"><Icon name="trash" className="h-5 w-5 text-red-500" /></button>
            </div>
          ))}
        </div>
      )}
      <div className="card rounded-2xl p-4 shadow-sm">
        <p className="mb-2 font-bold">زبان برنامه</p>
        {(["fa", "en"] as const).map((v) => (
          <button key={v} onClick={() => saveLang(v)} className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-right hover:bg-gray-50">
            <span className="font-semibold">{v === "fa" ? "فارسی" : "English"}</span>
            {lang === v && <Icon name="check" className="h-5 w-5 text-[#7c3aed]" />}
          </button>
        ))}
        <button className="btn-green mt-3 w-full" onClick={() => alert("ذخیره شد")}>ذخیره</button>
      </div>
      <div className="card rounded-2xl p-4 shadow-sm">
        <p className="mb-2 font-bold">پوسته</p>
        {(["system", "light", "dark"] as const).map((v) => (
          <button key={v} onClick={() => saveTheme(v)} className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-right hover:bg-gray-50">
            <span className="font-semibold">{v === "system" ? "پیش‌فرض سیستم" : v === "light" ? "روشن" : "تاریک"}</span>
            {theme === v && <Icon name="check" className="h-5 w-5 text-[#7c3aed]" />}
          </button>
        ))}
        <button className="btn-green mt-3 w-full" onClick={() => alert("ذخیره شد")}>ذخیره</button>
      </div>
      {!profile && <p className="text-center text-xs text-gray-500">برای مدیریت دستگاه‌ها وارد شوید.</p>}
    </div>
  );
}
