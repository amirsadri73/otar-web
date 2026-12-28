"use client";
import { useEffect, useState } from "react";
import { getTheme, setTheme } from "@/components/providers";
import { OptionCards, SubHeader, SubPage } from "@/components/SubHeader";
import { ProfileDesktop } from "@/components/desktop";
import { useLang } from "@/lib/i18n";

const OPTIONS = [
  { value: "system", label: "پیش‌فرض سیستم" },
  { value: "light", label: "روشن" },
  { value: "dark", label: "تاریک" },
];

export default function ThemePage() {
  const [theme, setThemeState] = useState("system");
  const { t } = useLang();
  useEffect(() => { setThemeState(getTheme()); }, []);
  const save = () => { setTheme(theme as "system" | "light" | "dark"); };
  return (
    <>
      <div className="lg:hidden">
        <SubPage>
          <SubHeader title={t("پوسته", "Theme")} fallback="/profile/settings" />
          <div className="pt-5">
            <OptionCards options={OPTIONS.map((o) => ({ value: o.value, label: o.value === "system" ? t("پیش‌فرض سیستم", "System default") : o.value === "light" ? t("روشن", "Light") : t("تاریک", "Dark") }))} value={theme} onChange={setThemeState} />
            <button className="btn-primary mt-8" onClick={save}>{t("ذخیره", "Save")}</button>
          </div>
        </SubPage>
      </div>

      <div className="hidden lg:block">
        <ProfileDesktop title={t("پوسته", "Theme")} active="پوسته">
          <div className="max-w-[420px] space-y-4">
            {OPTIONS.map((o) => {
              const selected = o.value === theme;
              return (
                <button key={o.value} onClick={() => setThemeState(o.value)}
                  className="flex h-[62px] w-full items-center gap-3 rounded-[10px] border border-[#d9d9de] bg-white px-5 text-right dark:border-[#2a2a32] dark:bg-[#1c1c22]">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-[#7c3aed]" : "border-[#7c3aed]/60"}`}>
                    {selected && <span className="h-3.5 w-3.5 rounded-full bg-[#b8e740]" />}
                  </span>
                  <span className="flex-1 text-[15px] font-medium">{o.value === "system" ? t("پیش‌فرض سیستم", "System default") : o.value === "light" ? t("روشن", "Light") : t("تاریک", "Dark")}</span>
                </button>
              );
            })}
          </div>
          <button className="btn-purple-d mt-10 w-full max-w-[420px] !py-4" onClick={save}>{t("ذخیره", "Save")}</button>
        </ProfileDesktop>
      </div>
    </>
  );
}
