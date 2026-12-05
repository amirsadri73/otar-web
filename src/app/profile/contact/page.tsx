"use client";
import { useState } from "react";
import { Icon } from "@/components/icons";

const ROWS = [
  { icon: "phone" as const, label: "موبایل", value: "09184036679", href: "tel:09184036679" },
  { icon: "phone-call" as const, label: "تلفن ثابت", value: "08642226771", href: "tel:08642226771" },
  { icon: "mail" as const, label: "ایمیل", value: "info@otarapp.ir", href: "mailto:info@otarapp.ir" },
  { icon: "globe" as const, label: "اتار در پیام‌رسان‌ها", value: "@otarapp", href: "https://web.bale.ai/chat/search?uid=1578383517" },
];

export default function ContactPage() {
  const [copied, setCopied] = useState("");
  const copy = async (v: string) => { try { await navigator.clipboard.writeText(v); setCopied(v); setTimeout(() => setCopied(""), 1500); } catch {} };
  return (
    <div className="mx-auto max-w-[430px]">
      <h1 className="mb-4 text-xl font-extrabold">تماس با ما</h1>
      <div className="space-y-3">
        {ROWS.map((r) => (
          <div key={r.value} className="card flex items-center gap-3 rounded-2xl px-4 py-3.5 shadow-sm">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ede9fe] text-[#7c3aed]"><Icon name={r.icon} className="h-5 w-5" /></span>
            <div className="flex-1"><p className="text-xs text-gray-500">{r.label}</p><a href={r.href} className="font-bold" dir="ltr">{r.value}</a></div>
            <button onClick={() => copy(r.value)} aria-label="کپی کردن" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-gray-100">
              <Icon name="copy" className="h-5 w-5 text-gray-500" />
            </button>
          </div>
        ))}
      </div>
      {copied && <p className="mt-4 text-center text-sm font-semibold text-[#16a34a]">کپی شد</p>}
    </div>
  );
}
