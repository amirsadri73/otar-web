"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { OptionCards, SubHeader, SubPage } from "@/components/SubHeader";

// Flutter language page (verified in-app 2026-12-05): two option cards
// (فارسی selected by default), full-width purple «ذخیره» at the bottom.
// Desktop (design faq-1.png): centred column, purple «زبان برنامه» title,
// فارسی/English radio rows (purple ring, lime centre when selected),
// purple «ذخیره».
const OPTIONS = [{ value: "fa", label: "فارسی" }, { value: "en", label: "English" }];

export default function LanguagePage() {
  const [lang, setLang] = useState("fa");
  const router = useRouter();
  useEffect(() => { setLang(localStorage.getItem("otar_lang") || "fa"); }, []);
  const save = () => { localStorage.setItem("otar_lang", lang); router.back(); };
  return (
    <>
      {/* ---------- Mobile (Flutter replica, unchanged) ---------- */}
      <div className="lg:hidden">
        <SubPage>
          <SubHeader title="زبان برنامه" />
          <div className="pt-5">
            <OptionCards options={OPTIONS} value={lang} onChange={setLang} />
            <button className="btn-primary mt-8" onClick={save}>ذخیره</button>
          </div>
        </SubPage>
      </div>

      {/* ---------- Desktop (faq-1.png) ---------- */}
      <div className="hidden lg:block">
        <div className="dwrap pb-24 pt-20">
          <div className="mx-auto w-full max-w-[420px]">
            <h1 className="text-center text-[34px] font-extrabold text-[#7c3aed]">زبان برنامه</h1>
            <div className="mt-20 space-y-4">
              {OPTIONS.map((o) => {
                const selected = o.value === lang;
                return (
                  <button key={o.value} onClick={() => setLang(o.value)}
                    className="flex h-[62px] w-full items-center gap-3 rounded-[10px] border border-[#d9d9de] bg-white px-5 text-right dark:border-[#2a2a32] dark:bg-[#1c1c22]">
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-[#7c3aed]" : "border-[#7c3aed]/60"}`}>
                      {selected && <span className="h-3.5 w-3.5 rounded-full bg-[#b8e740]" />}
                    </span>
                    <span className="flex-1 text-[15px] font-medium">{o.label}</span>
                  </button>
                );
              })}
            </div>
            <button className="btn-purple-d mt-24 w-full !py-4" onClick={save}>ذخیره</button>
          </div>
        </div>
      </div>
    </>
  );
}
