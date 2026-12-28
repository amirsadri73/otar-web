"use client";
import { useEffect, useState } from "react";
import { OptionCards, SubHeader, SubPage } from "@/components/SubHeader";
import { ProfileDesktop } from "@/components/desktop";
import { useLang, Lang } from "@/lib/i18n";

const OPTIONS = [{ value: "fa", label: "فارسی" }, { value: "en", label: "English" }];

export default function LanguagePage() {
  const { lang: current, setLang, t } = useLang();
  const [lang, setLocalLang] = useState<Lang>(current);
  useEffect(() => { setLocalLang(current); }, [current]);
  const save = () => { setLang(lang); };
  const title = t("زبان برنامه", "App Language");
  return (
    <>
      <div className="lg:hidden">
        <SubPage>
          <SubHeader title={title} />
          <div className="pt-5">
            <OptionCards options={OPTIONS} value={lang} onChange={(v) => setLocalLang(v as Lang)} />
            <button className="btn-primary mt-8" onClick={save}>{t("ذخیره", "Save")}</button>
          </div>
        </SubPage>
      </div>

      <div className="hidden lg:block">
        <ProfileDesktop title={title} active="زبان برنامه">
          <div className="max-w-[420px] space-y-4">
            {OPTIONS.map((o) => {
              const selected = o.value === lang;
              return (
                <button key={o.value} onClick={() => setLocalLang(o.value as Lang)}
                  className="flex h-[62px] w-full items-center gap-3 rounded-[10px] border border-[#d9d9de] bg-white px-5 text-start dark:border-[#2a2a32] dark:bg-[#1c1c22]">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-[#7c3aed]" : "border-[#7c3aed]/60"}`}>
                    {selected && <span className="h-3.5 w-3.5 rounded-full bg-[#b8e740]" />}
                  </span>
                  <span className="flex-1 text-[15px] font-medium">{o.label}</span>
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
