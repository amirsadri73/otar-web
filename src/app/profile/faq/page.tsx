"use client";
import { useState } from "react";
import { Icon } from "@/components/icons";

const FAQS = [
  { q: "چگونه کسب‌وکار ثبت کنم؟", a: "برای ثبت کسب‌وکار جدید، به بخش پروفایل بروید، گزینه «ثبت کسب‌وکار جدید» را انتخاب کنید و اطلاعات موردنیاز را وارد کنید." },
  { q: "چگونه آگهی خود را ویرایش کنم؟", a: "از بخش «کسب‌وکارهای من»، کسب‌وکار را انتخاب کنید و دکمه ویرایش را بزنید." },
  { q: "چگونه در نتایج جستجو ظاهر شوم؟", a: "تکمیل اطلاعات کسب‌وکار – آدرس، تصاویر و دسته‌بندی دقیق – به شما کمک می‌کند در نتایج جستجو رتبه بهتری بگیرید." },
];

export default function FaqPage() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="mx-auto max-w-[430px]">
      <h1 className="mb-4 text-xl font-extrabold">راهنما و سؤالات متداول</h1>
      <div className="space-y-3">
        {FAQS.map((f, i) => (
          <div key={i} className="card rounded-2xl shadow-sm">
            <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between px-4 py-3.5 text-right font-bold">
              {f.q}<Icon name="chevron-down" className={`h-5 w-5 text-gray-400 transition ${open === i ? "rotate-180" : ""}`} />
            </button>
            {open === i && <p className="border-t border-[#ececf1] px-4 py-3 text-sm leading-7 text-gray-600">{f.a}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
