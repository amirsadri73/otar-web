"use client";
import { useState } from "react";
import { Icon, IconName } from "@/components/icons";
import { SubHeader, SubPage } from "@/components/SubHeader";
import { StaticShell } from "@/components/desktop";

// Flutter contact page (verified in-app 2026-12-05): plain white list, no
// cards, no labels — each row is a LIME-GREEN icon at the right, the value
// in black LTR text, and a copy icon at the far left. The Bale row's icon
// is a lime-green circle with a white check.
const ROWS: { icon: IconName | "bale"; value: string; href: string }[] = [
  { icon: "phone", value: "09184036679", href: "tel:09184036679" },
  { icon: "landline", value: "08642226771", href: "tel:08642226771" },
  { icon: "laptop", value: "info@otarapp.ir", href: "mailto:info@otarapp.ir" },
  { icon: "bale", value: "@otarapp", href: "https://web.bale.ai/chat/search?uid=1578383517" },
];

export default function ContactPage() {
  const [copied, setCopied] = useState("");
  const copy = async (v: string) => { try { await navigator.clipboard.writeText(v); setCopied(v); setTimeout(() => setCopied(""), 1500); } catch {} };
  return (
    <>
    <div className="lg:hidden">
    <SubPage>
      <SubHeader title="تماس با ما" />
      <div className="space-y-2 pt-4">
        {ROWS.map((r) => (
          <div key={r.value} className="flex items-center gap-3 py-3.5">
            {r.icon === "bale" ? (
              <Icon name="bale" className="h-8 w-8 shrink-0 text-[#84cc16]" />
            ) : (
              <Icon name={r.icon} className="h-7 w-7 shrink-0 text-[#84cc16]" />
            )}
            <a href={r.href} className="flex-1 text-[15px] font-medium" dir="ltr">{r.value}</a>
            <button onClick={() => copy(r.value)} aria-label="کپی کردن" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-gray-100">
              <Icon name="copy" className="h-5 w-5 text-gray-500" />
            </button>
          </div>
        ))}
      </div>
      {copied && <p className="mt-2 text-center text-sm font-semibold text-[#16a34a]">کپی شد</p>}
    </SubPage>
    </div>
    {/* Desktop (contact.png): big lime circles with white icons, value to
        their left. The design's third row is a placeholder Tehran address;
        the real page has no address, so the real rows are shown instead. */}
    <div className="hidden lg:block">
      <StaticShell title="تماس با ما" illustration="/images/desktop/contact.png">
        <div className="mx-auto mt-16 w-fit space-y-14">
          {ROWS.map((r) => (
            <div key={r.value} className="flex items-center gap-9">
              <span className="flex h-[92px] w-[92px] shrink-0 items-center justify-center rounded-full bg-[#b8e740]">
                <Icon name={r.icon} className="h-10 w-10 text-white" />
              </span>
              <a href={r.href} dir="ltr"
                className="text-[24px] font-medium transition-colors hover:text-[#7c3aed]">
                {r.value}
              </a>
              <button onClick={() => copy(r.value)} aria-label="کپی کردن"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-gray-100 dark:hover:bg-white/10">
                <Icon name="copy" className="h-5 w-5 text-gray-400" />
              </button>
            </div>
          ))}
        </div>
        {copied && <p className="mt-8 text-center text-[15px] font-semibold text-[#16a34a]">کپی شد</p>}
      </StaticShell>
    </div>
    </>
  );
}
