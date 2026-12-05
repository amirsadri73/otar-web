"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getTheme, setTheme } from "@/components/providers";
import { OptionCards, SubHeader, SubPage } from "@/components/SubHeader";

// Theme page — built with the same verified option-card pattern as the
// language page (purple-bordered selected card, purple ring + lime centre
// radio, full-width purple «ذخیره»).
export default function ThemePage() {
  const [theme, setThemeState] = useState("system");
  const router = useRouter();
  useEffect(() => { setThemeState(getTheme()); }, []);
  return (
    <SubPage>
      <SubHeader title="پوسته" fallback="/profile/settings" />
      <div className="pt-5">
        <OptionCards
          options={[
            { value: "system", label: "پیش‌فرض سیستم" },
            { value: "light", label: "روشن" },
            { value: "dark", label: "تاریک" },
          ]}
          value={theme}
          onChange={setThemeState}
        />
        <button className="btn-primary mt-8" onClick={() => { setTheme(theme as "system" | "light" | "dark"); router.back(); }}>ذخیره</button>
      </div>
    </SubPage>
  );
}
