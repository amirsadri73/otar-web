"use client";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Lang = "fa" | "en";

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (fa: string, en: string) => string;
}

export const UI_TITLES: Record<string, string> = {
  "کسب و کارهای من": "My Businesses",
  "کسب‌وکارهای من": "My Businesses",
  "علاقه مندی ها": "Favorites",
  "علاقه‌مندی‌ها": "Favorites",
  "نظرات من": "My Reviews",
  "ویرایش پروفایل": "Edit Profile",
  "اطلاعات حساب کاربری": "Account Info",
  "تغییر رمز عبور": "Change Password",
  "مدیریت دستگاه‌ها": "Manage Devices",
  "پوسته": "Theme",
  "زبان برنامه": "App Language",
  "اعلان‌ها": "Notifications",
  "اعلان ها": "Notifications",
  "تماس با ما": "Contact Us",
  "راهنما و سؤالات متداول": "Help & FAQ",
  "سؤالات متداول": "FAQ",
  "درباره ما": "About Us",
  "قوانین و شرایط": "Terms & Conditions",
  "قوانین و مقررات": "Terms & Conditions",
  "حریم خصوصی": "Privacy",
  "سیاست حفظ حریم خصوصی": "Privacy Policy",
  "تنظیمات": "Settings",
  "پروفایل کاربری": "User Profile",
  "ورود": "Login",
  "ثبت‌نام": "Sign up",
  "بازیابی رمز عبور": "Reset Password",
};

export function translateText(lang: Lang, fa: string): string {
  return lang === "en" ? UI_TITLES[fa] ?? fa : fa;
}

const Ctx = createContext<LangCtx>({ lang: "fa", setLang: () => {}, t: (fa) => fa });
export const useLang = () => useContext(Ctx);

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("fa");

  useEffect(() => {
    const saved = localStorage.getItem("otar_lang") === "en" ? "en" : "fa";
    setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    try { localStorage.setItem("otar_lang", l); } catch {}
    setLangState(l);
  }, []);

  const t = useCallback((fa: string, en: string) => (lang === "en" ? en : fa), [lang]);

  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}
