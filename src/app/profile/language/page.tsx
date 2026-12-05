"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { OptionCards, SubHeader, SubPage } from "@/components/SubHeader";

// Flutter language page (verified in-app 2026-12-05): two option cards
// (فارسی selected by default), full-width purple «ذخیره» at the bottom.
export default function LanguagePage() {
  const [lang, setLang] = useState("fa");
  const router = useRouter();
  useEffect(() => { setLang(localStorage.getItem("otar_lang") || "fa"); }, []);
  return (
    <SubPage>
      <SubHeader title="زبان برنامه" />
      <div className="pt-5">
        <OptionCards
          options={[{ value: "fa", label: "فارسی" }, { value: "en", label: "English" }]}
          value={lang}
          onChange={setLang}
        />
        <button className="btn-primary mt-8" onClick={() => { localStorage.setItem("otar_lang", lang); router.back(); }}>ذخیره</button>
      </div>
    </SubPage>
  );
}
