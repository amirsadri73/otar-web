"use client";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { SubHeader, SubPage } from "@/components/SubHeader";

// Flutter FAQ page (verified in-app 2026-12-05): title «سؤالات متداول»,
// separate white cards (rounded ~12px, light-grey border, gaps); question
// right-aligned in black, grey chevron at the left end. Expanding turns
// the card light grey, flips the chevron up and shows the answer in grey
// inside the same card. Below the cards sits the app's own illustration
// (assets/images/guide_screen.png from the Flutter source).
const FAQS = [
  { q: "چگونه کسب‌وکار ثبت کنم؟", a: "برای ثبت کسب‌وکار جدید، به بخش پروفایل بروید، گزینه «ثبت کسب‌وکار جدید» را انتخاب کنید و اطلاعات موردنیاز را وارد کنید." },
  { q: "چگونه آگهی خود را ویرایش کنم؟", a: "از بخش «کسب‌وکارهای من»، کسب‌وکار را انتخاب کنید و دکمه ویرایش را بزنید." },
  { q: "چگونه در نتایج جستجو ظاهر شوم؟", a: "تکمیل اطلاعات کسب‌وکار – آدرس، تصاویر و دسته‌بندی دقیق – به شما کمک می‌کند در نتایج جستجو رتبه بهتری بگیرید." },
];

export default function FaqPage() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <SubPage>
      <SubHeader title="سؤالات متداول" />
      <div className="space-y-3 pt-5">
        {FAQS.map((f, i) => {
          const isOpen = open === i;
          return (
            <div key={i} className={`rounded-xl border p-4 transition-colors ${isOpen ? "border-gray-200 bg-gray-100 dark:border-[#2a2a32] dark:bg-[#1c1c22]" : "border-gray-200 bg-white dark:border-[#2a2a32] dark:bg-transparent"}`}>
              <button onClick={() => setOpen(isOpen ? null : i)} className="flex w-full items-center justify-between gap-3 text-right">
                <span className="flex-1 font-bold">{f.q}</span>
                <Icon name="chevron-down" className={`h-5 w-5 shrink-0 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen && <p className="mt-3 text-sm leading-7 text-gray-500">{f.a}</p>}
            </div>
          );
        })}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/guide.png" alt="" className="mx-auto mt-8 w-72 max-w-full" />
    </SubPage>
  );
}
