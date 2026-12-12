"use client";
import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { SubHeader, SubPage } from "@/components/SubHeader";
import { StaticShell } from "@/components/desktop";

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

// Desktop «راهنما» topics (guide.png): each expands to a short explanation
// and a link to the relevant page.
const TOPICS = [
  { t: "ثبت کسب و کار", d: "برای ثبت کسب‌وکار جدید، اطلاعات پایه، آدرس و موقعیت روی نقشه، اسناد و ساعات کاری را در فرم ثبت وارد کنید؛ کسب‌وکار پس از بررسی مدیران نمایش داده می‌شود.", href: "/register-business", label: "ثبت کسب‌وکار جدید" },
  { t: "جستجو", d: "در صفحه جستجو می‌توانید کسب‌وکارها را بر اساس نام، دسته‌بندی، موقعیت مکانی، فاصله و امتیاز پیدا کنید.", href: "/search", label: "رفتن به جستجو" },
  { t: "مدیریت آگهی ها", d: "کسب‌وکارهای ثبت‌شده‌ی شما در بخش «کسب‌وکارهای من» قابل مشاهده و ویرایش هستند.", href: "/profile/businesses", label: "کسب‌وکارهای من" },
  { t: "حساب کاربری", d: "اطلاعات حساب، کسب‌وکارها و تنظیمات خود را از بخش پروفایل مدیریت کنید.", href: "/profile", label: "رفتن به پروفایل" },
  { t: "سایر", d: "اگر پاسخ سؤال خود را پیدا نکردید، از طریق صفحه تماس با ما با پشتیبانی در ارتباط باشید.", href: "/profile/contact", label: "تماس با ما" },
];

/** Desktop accordion row (guide.png / faq.png): bordered rounded row,
 *  label at the right, chevron at the left end pointing left when closed. */
function DAccordion({ title, isOpen, onToggle, children }: {
  title: string; isOpen: boolean; onToggle: () => void; children: React.ReactNode;
}) {
  return (
    <div className="rounded-[10px] border border-[#c9c9cf] bg-white dark:border-[#2a2a32] dark:bg-[#1c1c22]">
      <button onClick={onToggle} className="flex h-[52px] w-full items-center justify-between gap-3 px-5 text-right">
        <span className={`text-[15px] ${isOpen ? "font-bold text-gray-900 dark:text-gray-100" : "text-gray-600 dark:text-gray-300"}`}>{title}</span>
        <Icon name="chevron-left" className={`h-5 w-5 shrink-0 text-gray-500 transition-transform ${isOpen ? "-rotate-90" : ""}`} />
      </button>
      {isOpen && <div className="px-5 pb-5 text-[14px] leading-7 text-gray-500 dark:text-gray-400">{children}</div>}
    </div>
  );
}

export default function FaqPage() {
  const [open, setOpen] = useState<number | null>(null);
  const [guideOpen, setGuideOpen] = useState<number | null>(null);
  return (
    <>
    <div className="lg:hidden">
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
    </div>
    <div className="hidden lg:block">
      <StaticShell title="راهنما" illustration="/images/desktop/faq.png">
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/desktop/guide-help.png" alt=""
            className="pointer-events-none absolute bottom-0 left-0 hidden w-[300px] xl:block" />
          <div className="mx-auto mt-14 w-[480px] max-w-full space-y-4">
            {TOPICS.map((t, i) => (
              <DAccordion key={t.t} title={t.t} isOpen={guideOpen === i}
                onToggle={() => setGuideOpen(guideOpen === i ? null : i)}>
                <p>{t.d}</p>
                <Link href={t.href} className="mt-2 inline-block font-bold text-[#7c3aed] hover:underline">{t.label}</Link>
              </DAccordion>
            ))}
          </div>
        </div>
        <h2 className="mt-24 text-center text-[34px] font-extrabold text-[#7c3aed]">سوالات متداول</h2>
        <div className="mx-auto mt-14 w-[480px] max-w-full space-y-4">
          {FAQS.map((f, i) => (
            <DAccordion key={i} title={f.q} isOpen={open === i}
              onToggle={() => setOpen(open === i ? null : i)}>
              <p>{f.a}</p>
            </DAccordion>
          ))}
        </div>
      </StaticShell>
    </div>
    </>
  );
}
