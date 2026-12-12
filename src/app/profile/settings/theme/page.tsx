"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getTheme, setTheme, useAuth } from "@/components/providers";
import { OptionCards, SubHeader, SubPage } from "@/components/SubHeader";
import { ProfileSidebar, settingsSidebarItems } from "@/components/desktop";

// Theme page — built with the same verified option-card pattern as the
// language page (purple-bordered selected card, purple ring + lime centre
// radio, full-width purple «ذخیره»). Desktop: settings sidebar + centred
// column with the same radio rows as the language design (faq-1.png).
const OPTIONS = [
  { value: "system", label: "پیش‌فرض سیستم" },
  { value: "light", label: "روشن" },
  { value: "dark", label: "تاریک" },
];

export default function ThemePage() {
  const [theme, setThemeState] = useState("system");
  const router = useRouter();
  const { logout } = useAuth();
  useEffect(() => { setThemeState(getTheme()); }, []);
  const save = () => { setTheme(theme as "system" | "light" | "dark"); router.back(); };
  return (
    <>
      {/* ---------- Mobile (unchanged) ---------- */}
      <div className="lg:hidden">
        <SubPage>
          <SubHeader title="پوسته" fallback="/profile/settings" />
          <div className="pt-5">
            <OptionCards options={OPTIONS} value={theme} onChange={setThemeState} />
            <button className="btn-primary mt-8" onClick={save}>ذخیره</button>
          </div>
        </SubPage>
      </div>

      {/* ---------- Desktop ---------- */}
      <div className="hidden lg:block">
        <div className="dwrap grid grid-cols-[300px_1fr] items-start gap-10 pb-20 pt-12">
          <ProfileSidebar items={settingsSidebarItems(logout)} active="" />
          <div className="mx-auto w-full max-w-[420px] pt-4">
            <h1 className="text-center text-[34px] font-extrabold text-[#7c3aed]">پوسته</h1>
            <div className="mt-14 space-y-4">
              {OPTIONS.map((o) => {
                const selected = o.value === theme;
                return (
                  <button key={o.value} onClick={() => setThemeState(o.value)}
                    className="flex h-[62px] w-full items-center gap-3 rounded-[10px] border border-[#d9d9de] bg-white px-5 text-right dark:border-[#2a2a32] dark:bg-[#1c1c22]">
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-[#7c3aed]" : "border-[#7c3aed]/60"}`}>
                      {selected && <span className="h-3.5 w-3.5 rounded-full bg-[#b8e740]" />}
                    </span>
                    <span className="flex-1 text-[15px] font-medium">{o.label}</span>
                  </button>
                );
              })}
            </div>
            <button className="btn-purple-d mt-20 w-full !py-4" onClick={save}>ذخیره</button>
          </div>
        </div>
      </div>
    </>
  );
}
